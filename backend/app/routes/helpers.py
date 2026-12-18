from app.models import Appointment, Bill, Doctor, MedicalRecord, Prescription, Staff
from app.schemas import (
    AppointmentOut,
    BillOut,
    DoctorOut,
    MedicalRecordOut,
    PrescriptionOut,
    StaffOut,
)


def serialize_doctor(doctor: Doctor) -> DoctorOut:
    return DoctorOut(
        id=doctor.id,
        user_id=doctor.user_id,
        name=doctor.user.name,
        email=doctor.user.email,
        phone=doctor.user.phone,
        department_id=doctor.department_id,
        department_name=doctor.department.name if doctor.department else None,
        specialization=doctor.specialization,
        qualification=doctor.qualification,
        consultation_fee=float(doctor.consultation_fee),
        availability=doctor.availability or {"days": [], "slots": []},
    )


def serialize_appointment(appt: Appointment) -> AppointmentOut:
    return AppointmentOut(
        id=appt.id,
        patient_id=appt.patient_id,
        patient_name=appt.patient.name,
        patient_email=appt.patient.email,
        patient_phone=appt.patient.phone,
        doctor_id=appt.doctor_id,
        doctor_name=appt.doctor.user.name,
        doctor_specialization=appt.doctor.specialization,
        department_name=appt.doctor.department.name if appt.doctor.department else None,
        consultation_fee=float(appt.doctor.consultation_fee),
        appointment_date=appt.appointment_date,
        time_slot=appt.time_slot,
        reason=appt.reason,
        status=appt.status,
        created_at=appt.created_at,
    )


def serialize_prescription(rx: Prescription) -> PrescriptionOut:
    return PrescriptionOut(
        id=rx.id,
        appointment_id=rx.appointment_id,
        doctor_id=rx.doctor_id,
        doctor_name=rx.doctor.user.name,
        doctor_specialization=rx.doctor.specialization,
        patient_id=rx.patient_id,
        patient_name=rx.patient.name,
        diagnosis=rx.diagnosis,
        medicines=rx.medicines if isinstance(rx.medicines, list) else [],
        instructions=rx.instructions,
        created_at=rx.created_at,
    )


def serialize_medical_record(record: MedicalRecord) -> MedicalRecordOut:
    return MedicalRecordOut(
        id=record.id,
        patient_id=record.patient_id,
        patient_name=record.patient.name,
        doctor_id=record.doctor_id,
        doctor_name=record.doctor.user.name,
        doctor_specialization=record.doctor.specialization,
        record_title=record.record_title,
        record_description=record.record_description,
        created_at=record.created_at,
    )


def serialize_bill(bill: Bill) -> BillOut:
    return BillOut(
        id=bill.id,
        patient_id=bill.patient_id,
        patient_name=bill.patient.name,
        appointment_id=bill.appointment_id,
        appointment_date=bill.appointment.appointment_date if bill.appointment else None,
        doctor_name=bill.appointment.doctor.user.name if bill.appointment and bill.appointment.doctor else None,
        amount=float(bill.amount),
        payment_status=bill.payment_status,
        payment_method=bill.payment_method,
        created_at=bill.created_at,
    )


def serialize_staff(staff: Staff) -> StaffOut:
    return StaffOut(
        id=staff.id,
        name=staff.name,
        email=staff.email,
        designation=staff.designation,
        department_id=staff.department_id,
        department_name=staff.department.name if staff.department else None,
    )
