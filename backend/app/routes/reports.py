import csv
import io
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import require_roles
from app.models import Appointment, Bill, Department, Doctor, PaymentStatus, UserRole

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("/summary")
def get_reports_summary(
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    departments = db.query(Department).order_by(Department.id.asc()).all()
    doctors = db.query(Doctor).options(joinedload(Doctor.user), joinedload(Doctor.department)).all()
    appointments = db.query(Appointment).options(joinedload(Appointment.bill)).all()

    dept_map = {
        d.id: {
            "department_id": d.id,
            "department_name": d.name,
            "doctor_count": 0,
            "total_appointments": 0,
            "completed_appointments": 0,
            "collected_revenue": 0.0,
        }
        for d in departments
    }

    doc_map = {}
    for doc in doctors:
        doc_map[doc.id] = {
            "doctor_id": doc.id,
            "doctor_name": doc.user.name,
            "specialization": doc.specialization,
            "department_name": doc.department.name if doc.department else "Unassigned",
            "total_appointments": 0,
            "completed_appointments": 0,
            "cancelled_appointments": 0,
            "collected_revenue": 0.0,
        }
        if doc.department_id in dept_map:
            dept_map[doc.department_id]["doctor_count"] += 1

    doctor_dept_lookup = {doc.id: doc.department_id for doc in doctors}

    billing_summary = {"Paid": 0.0, "Pending": 0.0, "Refunded": 0.0}
    for appt in appointments:
        d_id = doctor_dept_lookup.get(appt.doctor_id)
        if appt.doctor_id in doc_map:
            doc_map[appt.doctor_id]["total_appointments"] += 1
            if appt.status == "Completed":
                doc_map[appt.doctor_id]["completed_appointments"] += 1
            elif appt.status == "Cancelled":
                doc_map[appt.doctor_id]["cancelled_appointments"] += 1

        if d_id in dept_map:
            dept_map[d_id]["total_appointments"] += 1
            if appt.status == "Completed":
                dept_map[d_id]["completed_appointments"] += 1

        if appt.bill:
            billing_summary[appt.bill.payment_status] = (
                billing_summary.get(appt.bill.payment_status, 0.0) + float(appt.bill.amount)
            )
            if appt.bill.payment_status == PaymentStatus.PAID.value:
                if appt.doctor_id in doc_map:
                    doc_map[appt.doctor_id]["collected_revenue"] += float(appt.bill.amount)
                if d_id in dept_map:
                    dept_map[d_id]["collected_revenue"] += float(appt.bill.amount)

    return {
        "department_breakdown": list(dept_map.values()),
        "doctor_workload": list(doc_map.values()),
        "billing_totals": billing_summary,
        "total_appointments": len(appointments),
    }


@router.get("/export/appointments.csv")
def export_appointments_csv(
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    appointments = (
        db.query(Appointment)
        .options(
            joinedload(Appointment.patient),
            joinedload(Appointment.doctor).joinedload(Doctor.user),
            joinedload(Appointment.doctor).joinedload(Doctor.department),
            joinedload(Appointment.bill),
        )
        .order_by(Appointment.appointment_date.desc())
        .all()
    )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Appointment ID",
            "Patient Name",
            "Patient Email",
            "Doctor Name",
            "Department",
            "Date",
            "Time Slot",
            "Status",
            "Bill Amount",
            "Payment Status",
        ]
    )
    for appt in appointments:
        writer.writerow(
            [
                appt.id,
                appt.patient.name,
                appt.patient.email,
                appt.doctor.user.name,
                appt.doctor.department.name if appt.doctor.department else "N/A",
                appt.appointment_date.isoformat(),
                appt.time_slot,
                appt.status,
                appt.bill.amount if appt.bill else 0,
                appt.bill.payment_status if appt.bill else "N/A",
            ]
        )

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=medicare_appointments_report.csv"},
    )
