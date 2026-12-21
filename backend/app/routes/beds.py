from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import get_current_user, get_optional_user, require_roles
from app.models import (
    Admission,
    AdmissionStatus,
    Appointment,
    BedAssignment,
    BedStatus,
    Department,
    Doctor,
    HospitalBed,
    HospitalWard,
    User,
    UserRole,
)
from app.routes.helpers import serialize_admission, serialize_bed
from app.schemas import (
    AdmissionOut,
    BedAssignUpdate,
    BedCreate,
    BedOut,
    BedsSummaryResponse,
    BedTransferRequest,
    CategoryBreakdownOut,
    WardCapacityUpdate,
    WardOut,
    WardSummaryOut,
)

router = APIRouter(prefix="/api/beds", tags=["Bapuji Hospital Beds & Wards"])

DEMO_NOTICE = (
    "Academic Demonstration Notice: Bed counts, room availability, and patient admissions "
    "shown in this portal are clearly labeled DEMO DATA. This application is NOT connected "
    "to Bapuji Hospital's live hospital management systems."
)
OFFICIAL_REFERENCE_NOTE = (
    "Reference Profile (jjmmc.org): Bapuji Hospital, Davangere is a teaching hospital "
    "attached to J.J.M. Medical College (reported reference capacity ~700 operational / "
    "720 sanctioned beds including ICU, Emergency & Casualty)."
)


def _bed_query(db: Session):
    return db.query(HospitalBed).options(
        joinedload(HospitalBed.department),
        joinedload(HospitalBed.patient),
        joinedload(HospitalBed.ward),
    )


def _admission_query(db: Session):
    return db.query(Admission).options(
        joinedload(Admission.patient),
        joinedload(Admission.doctor).joinedload(Doctor.user),
        joinedload(Admission.bed),
        joinedload(Admission.ward),
    )


@router.get("/summary", response_model=BedsSummaryResponse)
def get_beds_summary(db: Session = Depends(get_db)):
    """Public aggregated Bapuji Hospital (Demo) ward & bed capacity metrics (zero patient PII)."""
    beds = db.query(HospitalBed).order_by(HospitalBed.ward_name, HospitalBed.bed_code).all()
    wards = {w.id: w for w in db.query(HospitalWard).all()}
    current_admissions = (
        db.query(Admission).filter(Admission.status == AdmissionStatus.ADMITTED.value).count()
    )

    total_beds = len(beds)
    available_beds = sum(1 for b in beds if b.status == BedStatus.AVAILABLE.value)
    occupied_beds = sum(1 for b in beds if b.status == BedStatus.OCCUPIED.value)
    reserved_beds = sum(1 for b in beds if b.status == BedStatus.RESERVED.value)
    maintenance_beds = sum(1 for b in beds if b.status == BedStatus.UNDER_MAINTENANCE.value)
    occupancy_rate = round(((occupied_beds + reserved_beds) / total_beds) * 100, 1) if total_beds else 0.0

    def _cat_counts(cat_name: str):
        subset = [b for b in beds if (b.bed_category or "General Ward").lower() == cat_name.lower()]
        return CategoryBreakdownOut(
            category=cat_name,
            total=len(subset),
            available=sum(1 for b in subset if b.status == BedStatus.AVAILABLE.value),
            occupied=sum(1 for b in subset if b.status == BedStatus.OCCUPIED.value),
            reserved=sum(1 for b in subset if b.status == BedStatus.RESERVED.value),
            maintenance=sum(1 for b in subset if b.status == BedStatus.UNDER_MAINTENANCE.value),
        )

    categories_list = [
        _cat_counts("ICU"),
        _cat_counts("General Ward"),
        _cat_counts("Private Room"),
        _cat_counts("Semi-Private Room"),
        _cat_counts("Emergency"),
    ]

    ward_map = {}
    for b in beds:
        key = b.ward_name
        if key not in ward_map:
            ward_obj = wards.get(b.ward_id) if b.ward_id else None
            ward_map[key] = {
                "ward_id": b.ward_id,
                "ward_name": b.ward_name,
                "ward_type": b.ward_type,
                "floor_wing": b.floor_wing,
                "daily_rate": float(ward_obj.daily_rate if ward_obj else b.daily_rate),
                "configured_capacity": int(ward_obj.total_capacity if ward_obj else 0),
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
        elif b.status == BedStatus.UNDER_MAINTENANCE.value:
            entry["maintenance"] += 1

    return BedsSummaryResponse(
        hospital_name="Bapuji Hospital, Davangere, Karnataka",
        is_demo_data=True,
        demo_notice=DEMO_NOTICE,
        official_reference_note=OFFICIAL_REFERENCE_NOTE,
        total_beds=total_beds,
        available_beds=available_beds,
        occupied_beds=occupied_beds,
        reserved_beds=reserved_beds,
        maintenance_beds=maintenance_beds,
        icu_total=categories_list[0].total,
        icu_available=categories_list[0].available,
        general_ward_total=categories_list[1].total,
        private_room_total=categories_list[2].total,
        semi_private_room_total=categories_list[3].total,
        emergency_total=categories_list[4].total,
        current_admissions=current_admissions,
        occupancy_rate=occupancy_rate,
        categories=categories_list,
        wards=[WardSummaryOut(**w) for w in ward_map.values()],
    )


@router.get("/wards", response_model=List[WardOut])
def list_wards(db: Session = Depends(get_db)):
    wards = db.query(HospitalWard).order_by(HospitalWard.id.asc()).all()
    return [WardOut.model_validate(w) for w in wards]


@router.patch("/wards/{ward_id}", response_model=WardOut)
def update_ward_capacity(
    ward_id: int,
    payload: WardCapacityUpdate,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    ward = db.query(HospitalWard).filter(HospitalWard.id == ward_id).first()
    if not ward:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ward not found")
    if payload.total_capacity is not None:
        ward.total_capacity = payload.total_capacity
    if payload.daily_rate is not None:
        ward.daily_rate = payload.daily_rate
    if payload.source_note is not None:
        ward.source_note = payload.source_note.strip() or None
    db.commit()
    db.refresh(ward)
    return WardOut.model_validate(ward)


@router.get("/admissions", response_model=List[AdmissionOut])
def list_admissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = _admission_query(db)
    if current_user.role == UserRole.PATIENT.value:
        query = query.filter(Admission.patient_id == current_user.id)
    elif current_user.role == UserRole.DOCTOR.value:
        doctor = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
        if not doctor:
            return []
        appt_patient_ids = [
            row[0]
            for row in db.query(Appointment.patient_id)
            .filter(Appointment.doctor_id == doctor.id)
            .distinct()
            .all()
        ]
        if appt_patient_ids:
            query = query.filter(
                (Admission.doctor_id == doctor.id) | (Admission.patient_id.in_(appt_patient_ids))
            )
        else:
            query = query.filter(Admission.doctor_id == doctor.id)

    rows = query.order_by(Admission.admission_date.desc()).all()
    return [serialize_admission(a) for a in rows]


@router.get("/report")
def get_bed_occupancy_report(
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    summary = get_beds_summary(db)
    beds = db.query(HospitalBed).all()
    admissions = _admission_query(db).order_by(Admission.admission_date.desc()).limit(25).all()
    estimated_daily_revenue = sum(
        float(b.daily_rate) for b in beds if b.status == BedStatus.OCCUPIED.value
    )
    return {
        "hospital_name": summary.hospital_name,
        "is_demo_data": True,
        "demo_notice": DEMO_NOTICE,
        "summary": summary.model_dump(),
        "estimated_daily_inpatient_revenue": round(estimated_daily_revenue, 2),
        "recent_admissions": [serialize_admission(a).model_dump() for a in admissions],
    }


@router.get("/", response_model=List[BedOut])
def list_beds(
    ward_name: Optional[str] = Query(default=None, max_length=100),
    ward_type: Optional[str] = Query(default=None, max_length=50),
    bed_category: Optional[str] = Query(default=None, max_length=50),
    status_filter: Optional[str] = Query(default=None, alias="status", max_length=30),
    search: Optional[str] = Query(default=None, max_length=100),
    viewer: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """List hospital beds; patient assignment details are redacted unless viewer is Doctor/Admin or that patient."""
    query = _bed_query(db)
    if ward_name and ward_name.strip() and ward_name.strip().lower() != "all":
        query = query.filter(HospitalBed.ward_name.ilike(ward_name.strip()))
    if ward_type and ward_type.strip() and ward_type.strip().lower() != "all":
        query = query.filter(HospitalBed.ward_type.ilike(ward_type.strip()))
    if bed_category and bed_category.strip() and bed_category.strip().lower() != "all":
        query = query.filter(HospitalBed.bed_category.ilike(bed_category.strip()))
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
                or q in (b.bed_category or "").lower()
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

    ward_id = payload.ward_id
    if ward_id is None:
        matched_ward = (
            db.query(HospitalWard)
            .filter(HospitalWard.name.ilike(payload.ward_name.strip()))
            .first()
        )
        if matched_ward:
            ward_id = matched_ward.id

    bed = HospitalBed(
        bed_code=code,
        ward_id=ward_id,
        ward_name=payload.ward_name.strip(),
        ward_type=payload.ward_type.strip(),
        bed_category=payload.bed_category.strip(),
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
    now = datetime.now(timezone.utc)

    if target_status in (BedStatus.OCCUPIED.value, BedStatus.RESERVED.value):
        if bed.status == BedStatus.UNDER_MAINTENANCE.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot assign a bed that is currently Under Maintenance",
            )
        if payload.patient_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A valid patient_id is required to occupy or reserve a bed",
            )
        if bed.status == BedStatus.OCCUPIED.value and bed.patient_id not in (None, payload.patient_id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Bed is already occupied. Discharge or transfer the current patient before reassigning.",
            )
        patient = (
            db.query(User)
            .filter(User.id == payload.patient_id, User.role == UserRole.PATIENT.value)
            .first()
        )
        if not patient:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient account not found")

        doctor_id = payload.doctor_id
        if doctor_id is None and current_user.role == UserRole.DOCTOR.value:
            doc = db.query(Doctor).filter(Doctor.user_id == current_user.id).first()
            if doc:
                doctor_id = doc.id

        bed.patient_id = patient.id
        bed.status = target_status
        bed.expected_discharge_date = payload.expected_discharge_date
        if target_status == BedStatus.OCCUPIED.value:
            bed.admitted_at = bed.admitted_at or now
            active_adm = (
                db.query(Admission)
                .filter(
                    Admission.bed_id == bed.id,
                    Admission.patient_id == patient.id,
                    Admission.status == AdmissionStatus.ADMITTED.value,
                )
                .first()
            )
            if not active_adm:
                adm = Admission(
                    patient_id=patient.id,
                    doctor_id=doctor_id,
                    bed_id=bed.id,
                    ward_id=bed.ward_id,
                    admission_reason=(
                        payload.admission_reason.strip()
                        if payload.admission_reason
                        else "Inpatient admission (Academic Demo)"
                    ),
                    status=AdmissionStatus.ADMITTED.value,
                    admission_date=now,
                    expected_discharge_date=payload.expected_discharge_date,
                    notes=payload.notes.strip() if payload.notes else None,
                )
                db.add(adm)
                db.flush()
                db.add(
                    BedAssignment(
                        admission_id=adm.id,
                        bed_id=bed.id,
                        patient_id=patient.id,
                        assigned_by_id=current_user.id,
                        action="Admitted",
                        assigned_at=now,
                        notes=payload.notes.strip() if payload.notes else None,
                    )
                )
        else:
            bed.admitted_at = None
    else:
        if target_status == BedStatus.UNDER_MAINTENANCE.value and bed.status == BedStatus.OCCUPIED.value:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Discharge the occupied bed before switching it to Under Maintenance",
            )
        # Close active admission if bed is being freed
        if bed.patient_id is not None and target_status == BedStatus.AVAILABLE.value:
            active_adm = (
                db.query(Admission)
                .filter(
                    Admission.bed_id == bed.id,
                    Admission.status == AdmissionStatus.ADMITTED.value,
                )
                .first()
            )
            if active_adm:
                active_adm.status = AdmissionStatus.DISCHARGED.value
                active_adm.discharge_date = now
                db.add(
                    BedAssignment(
                        admission_id=active_adm.id,
                        bed_id=bed.id,
                        patient_id=active_adm.patient_id,
                        assigned_by_id=current_user.id,
                        action="Discharged",
                        assigned_at=now,
                        released_at=now,
                        notes=payload.notes.strip() if payload.notes else "Patient discharged",
                    )
                )
        bed.patient_id = None
        bed.admitted_at = None
        bed.expected_discharge_date = None
        bed.status = target_status

    if payload.notes is not None:
        bed.notes = payload.notes.strip() or None

    db.commit()
    loaded = _bed_query(db).filter(HospitalBed.id == bed.id).first()
    return serialize_bed(loaded, viewer=current_user)


@router.post("/transfer", response_model=BedOut)
def transfer_patient_bed(
    payload: BedTransferRequest,
    current_user: User = Depends(require_roles([UserRole.DOCTOR.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    if payload.from_bed_id == payload.to_bed_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Source and destination beds must be different",
        )

    from_bed = _bed_query(db).filter(HospitalBed.id == payload.from_bed_id).first()
    to_bed = _bed_query(db).filter(HospitalBed.id == payload.to_bed_id).first()
    if not from_bed or not to_bed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bed not found")

    if from_bed.status != BedStatus.OCCUPIED.value or from_bed.patient_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Source bed does not have an admitted patient to transfer",
        )
    if to_bed.status != BedStatus.AVAILABLE.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Target bed {to_bed.bed_code} is {to_bed.status} and cannot accept a transfer",
        )

    now = datetime.now(timezone.utc)
    patient_id = from_bed.patient_id
    active_adm = (
        db.query(Admission)
        .filter(
            Admission.bed_id == from_bed.id,
            Admission.patient_id == patient_id,
            Admission.status == AdmissionStatus.ADMITTED.value,
        )
        .first()
    )

    to_bed.patient_id = patient_id
    to_bed.status = BedStatus.OCCUPIED.value
    to_bed.admitted_at = from_bed.admitted_at or now
    to_bed.expected_discharge_date = from_bed.expected_discharge_date
    if payload.notes:
        to_bed.notes = payload.notes.strip()

    from_bed.patient_id = None
    from_bed.admitted_at = None
    from_bed.expected_discharge_date = None
    from_bed.status = BedStatus.AVAILABLE.value

    if active_adm:
        active_adm.bed_id = to_bed.id
        active_adm.ward_id = to_bed.ward_id
        db.add(
            BedAssignment(
                admission_id=active_adm.id,
                bed_id=from_bed.id,
                patient_id=patient_id,
                assigned_by_id=current_user.id,
                action="Transferred Out",
                assigned_at=now,
                released_at=now,
                notes=f"Transferred to {to_bed.bed_code}",
            )
        )
        db.add(
            BedAssignment(
                admission_id=active_adm.id,
                bed_id=to_bed.id,
                patient_id=patient_id,
                assigned_by_id=current_user.id,
                action="Transferred In",
                assigned_at=now,
                notes=payload.notes.strip() if payload.notes else f"Transferred from {from_bed.bed_code}",
            )
        )

    db.commit()
    loaded = _bed_query(db).filter(HospitalBed.id == to_bed.id).first()
    return serialize_bed(loaded, viewer=current_user)


@router.post("/{bed_id}/discharge", response_model=BedOut)
def discharge_bed(
    bed_id: int,
    current_user: User = Depends(require_roles([UserRole.DOCTOR.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    return update_bed_assignment(
        bed_id=bed_id,
        payload=BedAssignUpdate(status=BedStatus.AVAILABLE.value, notes="Patient discharged — Bed ready"),
        current_user=current_user,
        db=db,
    )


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
