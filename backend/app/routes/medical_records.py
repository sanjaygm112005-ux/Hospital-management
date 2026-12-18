from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import get_current_doctor, get_current_user
from app.models import Appointment, Doctor, MedicalRecord, User, UserRole
from app.routes.helpers import serialize_medical_record
from app.schemas import MedicalRecordCreate, MedicalRecordOut

router = APIRouter(prefix="/api/medical-records", tags=["Medical Records"])


def _record_query(db: Session):
    return db.query(MedicalRecord).options(
        joinedload(MedicalRecord.patient),
        joinedload(MedicalRecord.doctor).joinedload(Doctor.user),
    )


@router.get("/", response_model=List[MedicalRecordOut])
def list_medical_records(
    patient_id: Optional[int] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = _record_query(db)

    if current_user.role == UserRole.PATIENT.value:
        query = query.filter(MedicalRecord.patient_id == current_user.id)
    elif current_user.role == UserRole.DOCTOR.value:
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if not doctor:
            return []
        assigned_patient_ids = [
            row[0]
            for row in db.query(Appointment.patient_id)
            .filter(Appointment.doctor_id == doctor.id)
            .distinct()
            .all()
        ]
        if patient_id is not None:
            if patient_id not in assigned_patient_ids:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Doctors can only view medical records for assigned patients",
                )
            query = query.filter(MedicalRecord.patient_id == patient_id)
        else:
            query = query.filter(
                (MedicalRecord.doctor_id == doctor.id)
                | (MedicalRecord.patient_id.in_(assigned_patient_ids or [-1]))
            )
    elif current_user.role == UserRole.ADMIN.value and patient_id is not None:
        query = query.filter(MedicalRecord.patient_id == patient_id)

    records = query.order_by(MedicalRecord.created_at.desc()).all()
    return [serialize_medical_record(r) for r in records]


@router.post("/", response_model=MedicalRecordOut, status_code=status.HTTP_201_CREATED)
def create_medical_record(
    payload: MedicalRecordCreate,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    patient = (
        db.query(User)
        .filter(User.id == payload.patient_id, User.role == UserRole.PATIENT.value)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    has_appointment = (
        db.query(Appointment)
        .filter(Appointment.doctor_id == doctor.id, Appointment.patient_id == payload.patient_id)
        .first()
    )
    if not has_appointment:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only add consultation records for patients with an appointment under your care",
        )

    record = MedicalRecord(
        patient_id=payload.patient_id,
        doctor_id=doctor.id,
        record_title=payload.record_title.strip(),
        record_description=payload.record_description.strip(),
    )
    db.add(record)
    db.commit()
    loaded = _record_query(db).filter(MedicalRecord.id == record.id).first()
    return serialize_medical_record(loaded)


@router.get("/{record_id}", response_model=MedicalRecordOut)
def get_medical_record(
    record_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = _record_query(db).filter(MedicalRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medical record not found")

    if current_user.role == UserRole.PATIENT.value and record.patient_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if current_user.role == UserRole.DOCTOR.value:
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        has_appointment = (
            db.query(Appointment)
            .filter(Appointment.doctor_id == doctor.id, Appointment.patient_id == record.patient_id)
            .first()
            if doctor
            else None
        )
        if not doctor or (record.doctor_id != doctor.id and not has_appointment):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    return serialize_medical_record(record)
