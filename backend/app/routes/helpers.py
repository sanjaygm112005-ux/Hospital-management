from typing import Optional
from app.models import (
    Admission,
    Appointment,
    Bill,
    Doctor,
    HospitalBed,
    MedicalRecord,
    Prescription,
    Staff,
    User,
    UserRole,
)
from app.schemas import (
    AdmissionOut,
    AppointmentOut,
    BedOut,
    BillOut,
    DoctorOut,
    MedicalRecordOut,
    PrescriptionOut,
    StaffOut,
)


def serialize_doctor(doctor: Doctor, include_unverified: bool = False) -> DoctorOut:
    raw_avail = dict(doctor.availability or {"days": [], "slots": []})
    show_schedule_and_fee = bool(doctor.is_verified or include_unverified)

    if show_schedule_and_fee:
        avail_out = raw_avail
        fee_out: Optional[float] = float(doctor.consultation_fee)
    else:
        avail_out = {
            "days": [],
            "slots": [],
            "room_number": raw_avail.get("room_number"),
            "bio": raw_avail.get("bio"),
        }
        fee_out = None

    return DoctorOut(
        id=doctor.id,
        user_id=doctor.user_id,
        name=doctor.user.name,
        email=doctor.user.email,
        phone=doctor.user.phone,
        department_id=doctor.department_id,
        department_name=doctor.department.name if doctor.department else None,
        hospital_name=doctor.hospital_name or "Bapuji Hospital, Davangere",
        specialization=doctor.specialization,
        qualification=doctor.qualification,
        experience_years=int(doctor.experience_years or 0),
        photo_url=doctor.photo_url,
        consultation_fee=fee_out,
        is_verified=bool(doctor.is_verified),
        is_active=bool(doctor.is_active),
        verification_source=doctor.verification_source,
        availability=avail_out,
    )


def serialize_appointment(
    appt: Appointment,
    queue_position: Optional[int] = None,
    patients_ahead: Optional[int] = None,
) -> AppointmentOut:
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
        queue_position=queue_position,
        patients_ahead=patients_ahead,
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


def serialize_bed(bed: HospitalBed, viewer: Optional[User] = None) -> BedOut:
    can_see_patient = False
    if viewer is not None:
        if viewer.role in (UserRole.ADMIN.value, UserRole.DOCTOR.value):
            can_see_patient = True
        elif viewer.role == UserRole.PATIENT.value and bed.patient_id == viewer.id:
            can_see_patient = True

    return BedOut(
        id=bed.id,
        bed_code=bed.bed_code,
        ward_id=bed.ward_id,
        ward_name=bed.ward_name,
        ward_type=bed.ward_type,
        bed_category=bed.bed_category or "General Ward",
        department_id=bed.department_id,
        department_name=bed.department.name if bed.department else None,
        floor_wing=bed.floor_wing,
        daily_rate=float(bed.daily_rate),
        status=bed.status,
        patient_id=bed.patient_id if can_see_patient else None,
        patient_name=bed.patient.name if (can_see_patient and bed.patient) else None,
        admitted_at=bed.admitted_at if can_see_patient else None,
        expected_discharge_date=bed.expected_discharge_date if can_see_patient else None,
        notes=bed.notes,
        updated_at=bed.updated_at,
    )


def serialize_admission(admission: Admission) -> AdmissionOut:
    return AdmissionOut(
        id=admission.id,
        patient_id=admission.patient_id,
        patient_name=admission.patient.name if admission.patient else f"Patient #{admission.patient_id}",
        doctor_id=admission.doctor_id,
        doctor_name=admission.doctor.user.name if admission.doctor and admission.doctor.user else None,
        bed_id=admission.bed_id,
        bed_code=admission.bed.bed_code if admission.bed else None,
        ward_name=admission.bed.ward_name if admission.bed else (admission.ward.name if admission.ward else None),
        bed_category=admission.bed.bed_category if admission.bed else None,
        admission_reason=admission.admission_reason,
        status=admission.status,
        admission_date=admission.admission_date,
        expected_discharge_date=admission.expected_discharge_date,
        discharge_date=admission.discharge_date,
        notes=admission.notes,
    )
