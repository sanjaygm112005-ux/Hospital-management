from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import get_current_user, require_roles
from app.models import Appointment, Doctor, User, UserRole
from app.routes.helpers import serialize_appointment
from app.schemas import AppointmentCreate, AppointmentOut, AppointmentReschedule, AppointmentStatusUpdate
from app.services.appointment_service import (
    book_appointment,
    reschedule_appointment,
    update_appointment_status,
)
from app.services.notification_service import get_queue_info

router = APIRouter(prefix="/api/appointments", tags=["Appointments"])


def _appointment_query(db: Session):
    return db.query(Appointment).options(
        joinedload(Appointment.patient),
        joinedload(Appointment.doctor).joinedload(Doctor.user),
        joinedload(Appointment.doctor).joinedload(Doctor.department),
        joinedload(Appointment.bill),
    )


@router.get("/", response_model=List[AppointmentOut])
def list_appointments(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    date_filter: Optional[date] = Query(default=None, alias="date"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = _appointment_query(db)

    if current_user.role == UserRole.PATIENT.value:
        query = query.filter(Appointment.patient_id == current_user.id)
    elif current_user.role == UserRole.DOCTOR.value:
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if not doctor:
            return []
        query = query.filter(Appointment.doctor_id == doctor.id)

    if status_filter:
        query = query.filter(Appointment.status == status_filter)
    if date_filter:
        query = query.filter(Appointment.appointment_date == date_filter)

    appointments = query.order_by(Appointment.appointment_date.desc(), Appointment.id.desc()).all()
    results = []
    for a in appointments:
        q_pos, ahead = get_queue_info(db, a)
        results.append(serialize_appointment(a, queue_position=q_pos, patients_ahead=ahead))
    return results


@router.post("/", response_model=AppointmentOut, status_code=status.HTTP_201_CREATED)
def create_appointment(
    payload: AppointmentCreate,
    current_user: User = Depends(require_roles([UserRole.PATIENT.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    if current_user.role == UserRole.PATIENT.value:
        target_patient_id = current_user.id
    else:
        if payload.patient_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admin booking must specify patient_id",
            )
        target_patient_id = payload.patient_id

    appt = book_appointment(
        db=db,
        patient_id=target_patient_id,
        doctor_id=payload.doctor_id,
        appointment_date=payload.appointment_date,
        time_slot=payload.time_slot,
        reason=payload.reason,
    )
    loaded = _appointment_query(db).filter(Appointment.id == appt.id).first()
    q_pos, ahead = get_queue_info(db, loaded)
    return serialize_appointment(loaded, queue_position=q_pos, patients_ahead=ahead)


@router.get("/{appointment_id}", response_model=AppointmentOut)
def get_appointment(
    appointment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = _appointment_query(db).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    if current_user.role == UserRole.PATIENT.value and appt.patient_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if current_user.role == UserRole.DOCTOR.value and appt.doctor.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    return serialize_appointment(appt, *get_queue_info(db, appt))


@router.patch("/{appointment_id}/status", response_model=AppointmentOut)
def patch_appointment_status(
    appointment_id: int,
    payload: AppointmentStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = _appointment_query(db).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    updated = update_appointment_status(
        db=db,
        appointment=appt,
        new_status=payload.status,
        current_user=current_user,
    )
    loaded = _appointment_query(db).filter(Appointment.id == updated.id).first()
    q_pos, ahead = get_queue_info(db, loaded)
    return serialize_appointment(loaded, queue_position=q_pos, patients_ahead=ahead)


@router.patch("/{appointment_id}/reschedule", response_model=AppointmentOut)
def patch_reschedule_appointment(
    appointment_id: int,
    payload: AppointmentReschedule,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = _appointment_query(db).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    updated = reschedule_appointment(
        db=db,
        appointment=appt,
        new_date=payload.appointment_date,
        new_slot=payload.time_slot,
        current_user=current_user,
    )
    loaded = _appointment_query(db).filter(Appointment.id == updated.id).first()
    q_pos, ahead = get_queue_info(db, loaded)
    return serialize_appointment(loaded, queue_position=q_pos, patients_ahead=ahead)


@router.delete("/{appointment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_appointment(
    appointment_id: int,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")
    db.delete(appt)
    db.commit()
