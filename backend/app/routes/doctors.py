from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import get_current_doctor, get_optional_user, require_roles
from app.models import Department, Doctor, User, UserRole
from app.routes.helpers import serialize_doctor
from app.schemas import (
    AvailableSlotsResponse,
    DoctorActiveUpdate,
    DoctorAvailability,
    DoctorAvailabilityUpdate,
    DoctorCreate,
    DoctorOut,
    DoctorUpdate,
    DoctorVerifyUpdate,
)
from app.services.appointment_service import get_doctor_available_slots
from app.services.auth_service import hash_password

router = APIRouter(prefix="/api/doctors", tags=["Doctors"])


@router.get("/", response_model=List[DoctorOut])
def list_doctors(
    department_id: Optional[int] = Query(default=None),
    specialization: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    include_inactive: bool = Query(default=False),
    viewer: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    is_admin = viewer is not None and viewer.role == UserRole.ADMIN.value
    query = db.query(Doctor).options(joinedload(Doctor.user), joinedload(Doctor.department))
    if not (include_inactive and is_admin):
        query = query.filter(Doctor.is_active.is_(True))
    if department_id is not None:
        query = query.filter(Doctor.department_id == department_id)
    doctors = query.order_by(Doctor.id.asc()).all()

    if specialization and specialization.strip() and specialization.strip().lower() != "all":
        spec_term = specialization.strip().lower()
        doctors = [d for d in doctors if spec_term in d.specialization.lower()]

    if search and search.strip():
        term = search.strip().lower()
        doctors = [
            d
            for d in doctors
            if term in d.user.name.lower()
            or term in d.specialization.lower()
            or term in d.qualification.lower()
            or (d.department and term in d.department.name.lower())
        ]

    return [serialize_doctor(d, include_unverified=is_admin) for d in doctors]


@router.get("/me", response_model=DoctorOut)
def get_my_doctor_profile(
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    doc = (
        db.query(Doctor)
        .options(joinedload(Doctor.user), joinedload(Doctor.department))
        .filter(Doctor.id == doctor.id)
        .first()
    )
    return serialize_doctor(doc, include_unverified=True)


@router.put("/me/availability", response_model=DoctorOut)
def update_my_availability(
    payload: DoctorAvailabilityUpdate,
    doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db),
):
    current = dict(doctor.availability or {})
    current["days"] = payload.days
    current["slots"] = payload.slots
    if payload.experience_years is not None:
        current["experience_years"] = payload.experience_years
        doctor.experience_years = payload.experience_years
    if payload.bio is not None:
        current["bio"] = payload.bio
    if payload.room_number is not None:
        current["room_number"] = payload.room_number

    doctor.availability = current
    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, include_unverified=True)


@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor(
    doctor_id: int,
    viewer: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    doctor = (
        db.query(Doctor)
        .options(joinedload(Doctor.user), joinedload(Doctor.department))
        .filter(Doctor.id == doctor_id)
        .first()
    )
    is_admin = viewer is not None and viewer.role == UserRole.ADMIN.value
    if not doctor or (not doctor.is_active and not is_admin):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")
    return serialize_doctor(doctor, include_unverified=is_admin)


@router.get("/{doctor_id}/availability", response_model=AvailableSlotsResponse)
def check_doctor_availability(
    doctor_id: int,
    target_date: date = Query(..., description="YYYY-MM-DD"),
    db: Session = Depends(get_db),
):
    return get_doctor_available_slots(db, doctor_id=doctor_id, target_date=target_date)


@router.post("/", response_model=DoctorOut, status_code=status.HTTP_201_CREATED)
def create_doctor(
    payload: DoctorCreate,
    db: Session = Depends(get_db),
    _=Depends(require_roles([UserRole.ADMIN.value])),
):
    existing_user = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists",
        )

    if payload.department_id is not None:
        dept = db.query(Department).filter(Department.id == payload.department_id).first()
        if not dept:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    user = User(
        name=payload.name.strip(),
        email=payload.email.lower(),
        hashed_password=hash_password(payload.password),
        phone=payload.phone,
        role=UserRole.DOCTOR.value,
    )
    db.add(user)
    db.flush()

    default_avail = DoctorAvailability().model_dump()
    avail = payload.availability if payload.availability else default_avail

    doctor = Doctor(
        user_id=user.id,
        department_id=payload.department_id,
        hospital_name=payload.hospital_name.strip() or "Bapuji Hospital, Davangere",
        specialization=payload.specialization.strip(),
        qualification=payload.qualification.strip(),
        experience_years=payload.experience_years,
        photo_url=payload.photo_url.strip() if payload.photo_url else None,
        consultation_fee=payload.consultation_fee,
        is_verified=payload.is_verified,
        is_active=payload.is_active,
        verification_source=payload.verification_source.strip() if payload.verification_source else None,
        availability=avail,
    )
    db.add(doctor)
    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, include_unverified=True)


@router.put("/{doctor_id}", response_model=DoctorOut)
def update_doctor(
    doctor_id: int,
    payload: DoctorUpdate,
    db: Session = Depends(get_db),
    _=Depends(require_roles([UserRole.ADMIN.value])),
):
    doctor = (
        db.query(Doctor)
        .options(joinedload(Doctor.user), joinedload(Doctor.department))
        .filter(Doctor.id == doctor_id)
        .first()
    )
    if not doctor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")

    if payload.name is not None:
        doctor.user.name = payload.name.strip()
    if payload.phone is not None:
        doctor.user.phone = payload.phone
    if payload.department_id is not None:
        dept = db.query(Department).filter(Department.id == payload.department_id).first()
        if not dept:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
        doctor.department_id = payload.department_id
    if payload.hospital_name is not None:
        doctor.hospital_name = payload.hospital_name.strip()
    if payload.specialization is not None:
        doctor.specialization = payload.specialization.strip()
    if payload.qualification is not None:
        doctor.qualification = payload.qualification.strip()
    if payload.experience_years is not None:
        doctor.experience_years = payload.experience_years
    if payload.photo_url is not None:
        doctor.photo_url = payload.photo_url.strip() or None
    if payload.consultation_fee is not None:
        doctor.consultation_fee = payload.consultation_fee
    if payload.is_verified is not None:
        doctor.is_verified = payload.is_verified
    if payload.is_active is not None:
        doctor.is_active = payload.is_active
    if payload.verification_source is not None:
        doctor.verification_source = payload.verification_source.strip() or None
    if payload.availability is not None:
        doctor.availability = payload.availability

    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, include_unverified=True)


@router.patch("/{doctor_id}/verify", response_model=DoctorOut)
def verify_doctor_profile(
    doctor_id: int,
    payload: DoctorVerifyUpdate,
    db: Session = Depends(get_db),
    _=Depends(require_roles([UserRole.ADMIN.value])),
):
    doctor = (
        db.query(Doctor)
        .options(joinedload(Doctor.user), joinedload(Doctor.department))
        .filter(Doctor.id == doctor_id)
        .first()
    )
    if not doctor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")
    doctor.is_verified = payload.is_verified
    if payload.verification_source is not None:
        doctor.verification_source = payload.verification_source.strip() or None
    elif payload.is_verified and not doctor.verification_source:
        doctor.verification_source = "Verified by Bapuji Hospital HMS Admin (Demo)"
    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, include_unverified=True)


@router.patch("/{doctor_id}/status", response_model=DoctorOut)
def toggle_doctor_active(
    doctor_id: int,
    payload: DoctorActiveUpdate,
    db: Session = Depends(get_db),
    _=Depends(require_roles([UserRole.ADMIN.value])),
):
    doctor = (
        db.query(Doctor)
        .options(joinedload(Doctor.user), joinedload(Doctor.department))
        .filter(Doctor.id == doctor_id)
        .first()
    )
    if not doctor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")
    doctor.is_active = payload.is_active
    db.commit()
    db.refresh(doctor)
    return serialize_doctor(doctor, include_unverified=True)


@router.delete("/{doctor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_roles([UserRole.ADMIN.value])),
):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")
    user = db.query(User).filter(User.id == doctor.user_id).first()
    if user:
        db.delete(user)
    else:
        db.delete(doctor)
    db.commit()
