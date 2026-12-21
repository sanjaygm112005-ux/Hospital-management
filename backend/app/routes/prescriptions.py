from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import get_current_doctor, get_current_user
from app.models import Appointment, AppointmentStatus, Doctor, Prescription, User, UserRole
from app.routes.helpers import serialize_prescription
from app.schemas import PrescriptionCreate, PrescriptionOut
from app.services.notification_service import notify_queue_progression

router = APIRouter(prefix="/api/prescriptions", tags=["Prescriptions"])


def _rx_query(db: Session):
    return db.query(Prescription).options(
        joinedload(Prescription.patient),
        joinedload(Prescription.doctor).joinedload(Doctor.user),
    )


@router.get("/", response_model=List[PrescriptionOut])
def list_prescriptions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = _rx_query(db)
    if current_user.role == UserRole.PATIENT.value:
        query = query.filter(Prescription.patient_id == current_user.id)
    elif current_user.role == UserRole.DOCTOR.value:
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if not doctor:
            return []
        query = query.filter(Prescription.doctor_id == doctor.id)

    items = query.order_by(Prescription.created_at.desc()).all()
    return [serialize_prescription(item) for item in items]


@router.post("/", response_model=PrescriptionOut, status_code=status.HTTP_201_CREATED)
def create_prescription(
    payload: PrescriptionCreate,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    appointment = db.query(Appointment).filter(Appointment.id == payload.appointment_id).first()
    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    if appointment.doctor_id != doctor.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only issue prescriptions for your own appointments",
        )

    if appointment.status == AppointmentStatus.CANCELLED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot issue a prescription for a cancelled appointment",
        )

    rx = Prescription(
        appointment_id=appointment.id,
        doctor_id=doctor.id,
        patient_id=appointment.patient_id,
        diagnosis=payload.diagnosis.strip(),
        medicines=[m.model_dump() for m in payload.medicines],
        instructions=payload.instructions.strip() if payload.instructions else None,
    )
    db.add(rx)

    # Mark appointment completed if still Pending or Confirmed when prescription is issued
    completed_now = False
    if appointment.status in (AppointmentStatus.PENDING.value, AppointmentStatus.CONFIRMED.value):
        appointment.status = AppointmentStatus.COMPLETED.value
        completed_now = True

    db.commit()
    if completed_now:
        notify_queue_progression(
            db,
            doctor_id=appointment.doctor_id,
            appointment_date=appointment.appointment_date,
            changed_appointment=appointment,
        )
    loaded = _rx_query(db).filter(Prescription.id == rx.id).first()
    return serialize_prescription(loaded)


@router.get("/{prescription_id}", response_model=PrescriptionOut)
def get_prescription(
    prescription_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rx = _rx_query(db).filter(Prescription.id == prescription_id).first()
    if not rx:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found")

    if current_user.role == UserRole.PATIENT.value and rx.patient_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if current_user.role == UserRole.DOCTOR.value and rx.doctor.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    return serialize_prescription(rx)
