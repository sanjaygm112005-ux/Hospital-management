from datetime import date
from typing import Dict, List
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    Appointment,
    AppointmentStatus,
    Bill,
    Doctor,
    PaymentStatus,
    User,
    UserRole,
)


def get_doctor_available_slots(db: Session, doctor_id: int, target_date: date) -> Dict:
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor or not doctor.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found",
        )
    if not doctor.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Doctor profile is pending verification. Schedule and consultation fee are hidden until verified.",
        )

    weekday = target_date.strftime("%A")
    availability = doctor.availability or {}
    configured_days: List[str] = availability.get("days", [])
    configured_slots: List[str] = availability.get("slots", [])

    is_working_day = any(d.lower() == weekday.lower() for d in configured_days)

    active_appointments = (
        db.query(Appointment)
        .filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == target_date,
            Appointment.status != AppointmentStatus.CANCELLED.value,
        )
        .all()
    )
    booked_slots = [appt.time_slot for appt in active_appointments]

    if not is_working_day or target_date < date.today():
        available_slots: List[str] = []
    else:
        available_slots = [slot for slot in configured_slots if slot not in booked_slots]

    return {
        "doctor_id": doctor.id,
        "appointment_date": target_date,
        "weekday": weekday,
        "is_working_day": is_working_day,
        "all_slots": configured_slots,
        "booked_slots": booked_slots,
        "available_slots": available_slots,
    }


def _validate_doctor_schedule_slot(doctor: Doctor, target_date: date, time_slot: str) -> None:
    if target_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointment date cannot be in the past",
        )
    availability = doctor.availability or {}
    configured_days: List[str] = availability.get("days", [])
    configured_slots: List[str] = availability.get("slots", [])
    weekday = target_date.strftime("%A")

    if not any(d.lower() == weekday.lower() for d in configured_days):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Dr. {doctor.user.name} is not available on {weekday}s",
        )

    if time_slot not in configured_slots:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Time slot '{time_slot}' is not part of the doctor's schedule",
        )


def book_appointment(
    db: Session,
    patient_id: int,
    doctor_id: int,
    appointment_date: date,
    time_slot: str,
    reason: str,
) -> Appointment:
    patient = db.query(User).filter(User.id == patient_id, User.role == UserRole.PATIENT.value).first()
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient account not found",
        )

    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor or not doctor.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found or inactive",
        )
    if not doctor.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bookings are disabled until this doctor profile is verified by Administration",
        )

    _validate_doctor_schedule_slot(doctor, appointment_date, time_slot)

    existing = (
        db.query(Appointment)
        .filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == appointment_date,
            Appointment.time_slot == time_slot,
            Appointment.status != AppointmentStatus.CANCELLED.value,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This time slot is already booked for the selected doctor. Please choose another slot.",
        )

    appointment = Appointment(
        patient_id=patient_id,
        doctor_id=doctor_id,
        appointment_date=appointment_date,
        time_slot=time_slot,
        reason=reason.strip(),
        status=AppointmentStatus.PENDING.value,
    )
    db.add(appointment)

    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This time slot was just booked by another patient. Please select a different slot.",
        )

    bill = Bill(
        patient_id=patient_id,
        appointment_id=appointment.id,
        amount=float(doctor.consultation_fee),
        payment_status=PaymentStatus.PENDING.value,
        payment_method="Pending",
    )
    db.add(bill)
    db.commit()
    db.refresh(appointment)
    return appointment


def reschedule_appointment(
    db: Session,
    appointment: Appointment,
    new_date: date,
    new_slot: str,
    current_user: User,
) -> Appointment:
    if current_user.role == UserRole.PATIENT.value and appointment.patient_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only reschedule your own appointments",
        )
    if current_user.role == UserRole.DOCTOR.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctors cannot reschedule patient slots directly",
        )

    if appointment.status not in (
        AppointmentStatus.PENDING.value,
        AppointmentStatus.CONFIRMED.value,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reschedule an appointment with status '{appointment.status}'",
        )

    _validate_doctor_schedule_slot(appointment.doctor, new_date, new_slot)

    conflict = (
        db.query(Appointment)
        .filter(
            Appointment.id != appointment.id,
            Appointment.doctor_id == appointment.doctor_id,
            Appointment.appointment_date == new_date,
            Appointment.time_slot == new_slot,
            Appointment.status != AppointmentStatus.CANCELLED.value,
        )
        .first()
    )
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The selected time slot is already booked. Please choose another slot.",
        )

    appointment.appointment_date = new_date
    appointment.time_slot = new_slot
    appointment.status = AppointmentStatus.PENDING.value

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This time slot was just booked by another patient.",
        )

    db.refresh(appointment)
    return appointment


def update_appointment_status(
    db: Session,
    appointment: Appointment,
    new_status: str,
    current_user: User,
) -> Appointment:
    role = current_user.role

    if role == UserRole.PATIENT.value:
        if appointment.patient_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only manage your own appointments",
            )
        if new_status != AppointmentStatus.CANCELLED.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients can only cancel their appointments",
            )
        if appointment.status not in (
            AppointmentStatus.PENDING.value,
            AppointmentStatus.CONFIRMED.value,
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot cancel an appointment with status '{appointment.status}'",
            )

    elif role == UserRole.DOCTOR.value:
        if appointment.doctor.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only update appointments assigned to you",
            )
        if appointment.status == AppointmentStatus.CANCELLED.value and new_status != AppointmentStatus.CANCELLED.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot reactivate a cancelled appointment",
            )

    appointment.status = new_status

    if new_status == AppointmentStatus.CANCELLED.value and appointment.bill:
        if appointment.bill.payment_status == PaymentStatus.PAID.value:
            appointment.bill.payment_status = PaymentStatus.REFUNDED.value

    db.commit()
    db.refresh(appointment)
    return appointment


def reschedule_appointment(
    db: Session,
    appointment: Appointment,
    new_date: date,
    new_slot: str,
    current_user: User,
) -> Appointment:
    if current_user.role == UserRole.PATIENT.value and appointment.patient_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only reschedule your own appointments",
        )
    if current_user.role == UserRole.DOCTOR.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctors cannot reschedule patient slots directly",
        )

    if appointment.status not in (
        AppointmentStatus.PENDING.value,
        AppointmentStatus.CONFIRMED.value,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reschedule an appointment with status '{appointment.status}'",
        )

    _validate_doctor_schedule_slot(appointment.doctor, new_date, new_slot)

    conflict = (
        db.query(Appointment)
        .filter(
            Appointment.id != appointment.id,
            Appointment.doctor_id == appointment.doctor_id,
            Appointment.appointment_date == new_date,
            Appointment.time_slot == new_slot,
            Appointment.status != AppointmentStatus.CANCELLED.value,
        )
        .first()
    )
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The selected time slot is already booked. Please choose another slot.",
        )

    appointment.appointment_date = new_date
    appointment.time_slot = new_slot
    appointment.status = AppointmentStatus.PENDING.value

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This time slot was just booked by another patient.",
        )

    db.refresh(appointment)
    return appointment
