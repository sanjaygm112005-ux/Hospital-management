from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user, require_roles
from app.models import Appointment, Doctor, User, UserRole
from app.schemas import UserOut, UserUpdate
from app.services.auth_service import hash_password

router = APIRouter(prefix="/api/patients", tags=["Patients"])


@router.get("/", response_model=List[UserOut])
def list_patients(
    current_user: User = Depends(require_roles([UserRole.ADMIN.value, UserRole.DOCTOR.value])),
    db: Session = Depends(get_db),
):
    if current_user.role == UserRole.ADMIN.value:
        patients = (
            db.query(User)
            .filter(User.role == UserRole.PATIENT.value)
            .order_by(User.id.asc())
            .all()
        )
        return [UserOut.model_validate(p) for p in patients]

    # Doctor: only patients who have at least one appointment with this doctor
    doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
    if not doctor:
        return []
    patient_ids = [
        row[0]
        for row in db.query(Appointment.patient_id)
        .filter(Appointment.doctor_id == doctor.id)
        .distinct()
        .all()
    ]
    if not patient_ids:
        return []
    patients = db.query(User).filter(User.id.in_(patient_ids)).order_by(User.name.asc()).all()
    return [UserOut.model_validate(p) for p in patients]


@router.get("/{patient_id}", response_model=UserOut)
def get_patient(
    patient_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    patient = (
        db.query(User)
        .filter(User.id == patient_id, User.role == UserRole.PATIENT.value)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    if current_user.role == UserRole.PATIENT.value:
        if current_user.id != patient_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    elif current_user.role == UserRole.DOCTOR.value:
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        has_relation = (
            db.query(Appointment)
            .filter(Appointment.doctor_id == doctor.id, Appointment.patient_id == patient_id)
            .first()
            if doctor
            else None
        )
        if not has_relation:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Doctors can only view patients under their care",
            )

    return UserOut.model_validate(patient)


@router.put("/{patient_id}", response_model=UserOut)
def update_patient(
    patient_id: int,
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == UserRole.PATIENT.value and current_user.id != patient_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if current_user.role == UserRole.DOCTOR.value:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    patient = (
        db.query(User)
        .filter(User.id == patient_id, User.role == UserRole.PATIENT.value)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    if payload.name is not None:
        patient.name = payload.name.strip()
    if payload.phone is not None:
        patient.phone = payload.phone.strip()
    if payload.password is not None:
        patient.hashed_password = hash_password(payload.password)

    db.commit()
    db.refresh(patient)
    return UserOut.model_validate(patient)


@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(
    patient_id: int,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    patient = (
        db.query(User)
        .filter(User.id == patient_id, User.role == UserRole.PATIENT.value)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    db.delete(patient)
    db.commit()
