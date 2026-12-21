from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import get_optional_user, require_roles
from app.models import BedStatus, Department, HospitalBed, User, UserRole
from app.routes.helpers import serialize_bed
from app.schemas import (
    BedAssignUpdate,
    BedCreate,
    BedOut,
    BedsSummaryResponse,
    WardSummaryOut,
)

router = APIRouter(prefix="/api/beds", tags=["Hospital Beds & Wards"])


def _bed_query(db: Session):
    return db.query(HospitalBed).options(
        joinedload(HospitalBed.department),
        joinedload(HospitalBed.patient),
    )


@router.get("/summary", response_model=BedsSummaryResponse)
def get_beds_summary(db: Session = Depends(get_db)):
    """Public aggregated hospital ward & bed capacity metrics (zero patient PII)."""
    beds = db.query(HospitalBed).order_by(HospitalBed.ward_name, HospitalBed.bed_code).all()

    total_beds = len(beds)
    available_beds = sum(1 for b in beds if b.status == BedStatus.AVAILABLE.value)
    occupied_beds = sum(1 for b in beds if b.status == BedStatus.OCCUPIED.value)
    reserved_beds = sum(1 for b in beds if b.status == BedStatus.RESERVED.value)
    maintenance_beds = sum(1 for b in beds if b.status == BedStatus.MAINTENANCE.value)
    occupancy_rate = round(((occupied_beds + reserved_beds) / total_beds) * 100, 1) if total_beds else 0.0

    ward_map = {}
    for b in beds:
        key = b.ward_name
        if key not in ward_map:
            ward_map[key] = {
                "ward_name": b.ward_name,
                "ward_type": b.ward_type,
                "floor_wing": b.floor_wing,
                "daily_rate": float(b.daily_rate),
                "total": 0,
                "available": 0,
                "occupied": 0,
                "reserved": 0,
                "maintenance": 0,
            }
        entry = ward_map[key]
        entry["total"] += 1
        if b.status == BedStatus.AVAILABLE.value:
            entry["available"] += 1
        elif b.status == BedStatus.OCCUPIED.value:
            entry["occupied"] += 1
        elif b.status == BedStatus.RESERVED.value:
            entry["reserved"] += 1
        elif b.status == BedStatus.MAINTENANCE.value:
            entry["maintenance"] += 1

    return BedsSummaryResponse(
        total_beds=total_beds,
        available_beds=available_beds,
        occupied_beds=occupied_beds,
        reserved_beds=reserved_beds,
        maintenance_beds=maintenance_beds,
        occupancy_rate=occupancy_rate,
        wards=[WardSummaryOut(**w) for w in ward_map.values()],
    )


@router.get("/", response_model=List[BedOut])
def list_beds(
    ward_type: Optional[str] = Query(default=None, max_length=50),
    status_filter: Optional[str] = Query(default=None, alias="status", max_length=20),
    search: Optional[str] = Query(default=None, max_length=100),
    viewer: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """List hospital beds; patient assignment details are redacted unless viewer is Doctor/Admin or that patient."""
    query = _bed_query(db)
    if ward_type and ward_type.strip() and ward_type.strip().lower() != "all":
        query = query.filter(HospitalBed.ward_type.ilike(ward_type.strip()))
    if status_filter and status_filter.strip() and status_filter.strip().lower() != "all":
        query = query.filter(HospitalBed.status == status_filter.strip())

    beds = query.order_by(HospitalBed.ward_name, HospitalBed.bed_code).all()

    if search and search.strip():
        q = search.strip().lower()
        can_search_patient = viewer is not None and viewer.role in (
            UserRole.ADMIN.value,
            UserRole.DOCTOR.value,
        )
        filtered = []
        for b in beds:
            if (
                q in b.bed_code.lower()
                or q in b.ward_name.lower()
                or q in b.ward_type.lower()
                or q in b.floor_wing.lower()
                or (b.notes and q in b.notes.lower())
                or (can_search_patient and b.patient and q in b.patient.name.lower())
            ):
                filtered.append(b)
        beds = filtered

    return [serialize_bed(b, viewer=viewer) for b in beds]


@router.post("/", response_model=BedOut, status_code=status.HTTP_201_CREATED)
def create_bed(
    payload: BedCreate,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    code = payload.bed_code.strip().upper()
    existing = db.query(HospitalBed).filter(HospitalBed.bed_code == code).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Bed code '{code}' already exists",
        )

    if payload.department_id is not None:
        dept = db.query(Department).filter(Department.id == payload.department_id).first()
        if not dept:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    bed = HospitalBed(
        bed_code=code,
        ward_name=payload.ward_name.strip(),
        ward_type=payload.ward_type.strip(),
        department_id=payload.department_id,
        floor_wing=payload.floor_wing.strip(),
        daily_rate=payload.daily_rate,
        status=BedStatus.AVAILABLE.value,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(bed)
    db.commit()
    loaded = _bed_query(db).filter(HospitalBed.id == bed.id).first()
    return serialize_bed(loaded)


@router.patch("/{bed_id}/assign", response_model=BedOut)
def update_bed_assignment(
    bed_id: int,
    payload: BedAssignUpdate,
    current_user: User = Depends(require_roles([UserRole.DOCTOR.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    bed = _bed_query(db).filter(HospitalBed.id == bed_id).first()
    if not bed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found")

    target_status = payload.status

    if target_status in (BedStatus.OCCUPIED.value, BedStatus.RESERVED.value):
        if bed.status == BedStatus.MAINTENANCE.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot assign a bed that is currently under Maintenance",
            )
        if payload.patient_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A valid patient_id is required to occupy or reserve a bed",
            )
        if bed.status == BedStatus.OCCUPIED.value and bed.patient_id not in (None, payload.patient_id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Bed is already occupied. Discharge the current patient before reassigning.",
            )
        patient = (
            db.query(User)
            .filter(User.id == payload.patient_id, User.role == UserRole.PATIENT.value)
            .first()
        )
        if not patient:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient account not found")
        bed.patient_id = patient.id
        bed.status = target_status
        if target_status == BedStatus.OCCUPIED.value:
            bed.admitted_at = bed.admitted_at or datetime.now(timezone.utc)
        else:
            bed.admitted_at = None
    else:
        # Releasing bed to Available or Maintenance
        if target_status == BedStatus.MAINTENANCE.value and bed.status == BedStatus.OCCUPIED.value:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Discharge the occupied bed before switching it to Maintenance",
            )
        bed.patient_id = None
        bed.admitted_at = None
        bed.status = target_status

    if payload.notes is not None:
        bed.notes = payload.notes.strip() or None

    db.commit()
    loaded = _bed_query(db).filter(HospitalBed.id == bed.id).first()
    return serialize_bed(loaded, viewer=current_user)


@router.delete("/{bed_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bed(
    bed_id: int,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    bed = db.query(HospitalBed).filter(HospitalBed.id == bed_id).first()
    if not bed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found")
    if bed.status == BedStatus.OCCUPIED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete an occupied bed. Discharge the patient first.",
        )
    db.delete(bed)
    db.commit()
    return None
