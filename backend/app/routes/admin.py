from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import require_roles
from app.models import (
    Admission,
    AdmissionStatus,
    Appointment,
    AppointmentStatus,
    BedStatus,
    Bill,
    Department,
    Doctor,
    HospitalBed,
    PaymentStatus,
    Prescription,
    Staff,
    User,
    UserRole,
)
from app.routes.helpers import serialize_appointment

router = APIRouter(prefix="/api/admin", tags=["Admin Dashboard"])


@router.get("/stats")
def get_admin_stats(
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    total_patients = db.query(User).filter(User.role == UserRole.PATIENT.value).count()
    total_doctors = db.query(Doctor).filter(Doctor.is_active.is_(True)).count()
    verified_doctors = (
        db.query(Doctor).filter(Doctor.is_active.is_(True), Doctor.is_verified.is_(True)).count()
    )
    total_departments = db.query(Department).count()
    total_staff = db.query(Staff).count()
    total_appointments = db.query(Appointment).count()
    total_prescriptions = db.query(Prescription).count()
    total_beds = db.query(HospitalBed).count()
    available_beds = db.query(HospitalBed).filter(HospitalBed.status == BedStatus.AVAILABLE.value).count()
    occupied_beds = db.query(HospitalBed).filter(HospitalBed.status == BedStatus.OCCUPIED.value).count()
    reserved_beds = db.query(HospitalBed).filter(HospitalBed.status == BedStatus.RESERVED.value).count()
    maintenance_beds = (
        db.query(HospitalBed).filter(HospitalBed.status == BedStatus.UNDER_MAINTENANCE.value).count()
    )
    icu_available = (
        db.query(HospitalBed)
        .filter(
            HospitalBed.bed_category == "ICU",
            HospitalBed.status == BedStatus.AVAILABLE.value,
        )
        .count()
    )
    current_admissions = (
        db.query(Admission).filter(Admission.status == AdmissionStatus.ADMITTED.value).count()
    )

    status_counts = {
        AppointmentStatus.PENDING.value: 0,
        AppointmentStatus.CONFIRMED.value: 0,
        AppointmentStatus.COMPLETED.value: 0,
        AppointmentStatus.CANCELLED.value: 0,
    }
    rows = db.query(Appointment.status, func.count(Appointment.id)).group_by(Appointment.status).all()
    for status_name, count in rows:
        status_counts[status_name] = count

    paid_revenue = (
        db.query(func.coalesce(func.sum(Bill.amount), 0.0))
        .filter(Bill.payment_status == PaymentStatus.PAID.value)
        .scalar()
    )
    pending_revenue = (
        db.query(func.coalesce(func.sum(Bill.amount), 0.0))
        .filter(Bill.payment_status == PaymentStatus.PENDING.value)
        .scalar()
    )

    recent = (
        db.query(Appointment)
        .options(
            joinedload(Appointment.patient),
            joinedload(Appointment.doctor).joinedload(Doctor.user),
            joinedload(Appointment.doctor).joinedload(Doctor.department),
        )
        .order_by(Appointment.created_at.desc())
        .limit(6)
        .all()
    )

    return {
        "counts": {
            "patients": total_patients,
            "doctors": total_doctors,
            "verified_doctors": verified_doctors,
            "departments": total_departments,
            "staff": total_staff,
            "appointments": total_appointments,
            "prescriptions": total_prescriptions,
            "beds_total": total_beds,
            "beds_available": available_beds,
            "beds_occupied": occupied_beds,
            "beds_reserved": reserved_beds,
            "beds_maintenance": maintenance_beds,
            "icu_available": icu_available,
            "current_admissions": current_admissions,
        },
        "appointments_by_status": status_counts,
        "revenue": {
            "paid": float(paid_revenue or 0.0),
            "pending": float(pending_revenue or 0.0),
        },
        "recent_appointments": [serialize_appointment(a) for a in recent],
    }
