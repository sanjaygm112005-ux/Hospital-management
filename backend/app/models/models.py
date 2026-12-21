import enum
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    Integer,
    String,
    Text,
    Float,
    Date,
    DateTime,
    ForeignKey,
    JSON,
    Index,
    CheckConstraint,
    text,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class UserRole(str, enum.Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"


class AppointmentStatus(str, enum.Enum):
    PENDING = "Pending"
    CONFIRMED = "Confirmed"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"


class PaymentStatus(str, enum.Enum):
    PENDING = "Pending"
    PAID = "Paid"
    REFUNDED = "Refunded"


class BedStatus(str, enum.Enum):
    AVAILABLE = "Available"
    OCCUPIED = "Occupied"
    RESERVED = "Reserved"
    UNDER_MAINTENANCE = "Under Maintenance"


class AdmissionStatus(str, enum.Enum):
    ADMITTED = "Admitted"
    DISCHARGED = "Discharged"
    TRANSFERRED = "Transferred"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    phone = Column(String(30), nullable=True)
    role = Column(String(20), nullable=False, default=UserRole.PATIENT.value, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    doctor_profile = relationship(
        "Doctor",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    patient_appointments = relationship(
        "Appointment",
        back_populates="patient",
        foreign_keys="Appointment.patient_id",
        cascade="all, delete-orphan",
    )
    patient_prescriptions = relationship(
        "Prescription",
        back_populates="patient",
        foreign_keys="Prescription.patient_id",
        cascade="all, delete-orphan",
    )
    patient_medical_records = relationship(
        "MedicalRecord",
        back_populates="patient",
        foreign_keys="MedicalRecord.patient_id",
        cascade="all, delete-orphan",
    )
    patient_bills = relationship(
        "Bill",
        back_populates="patient",
        foreign_keys="Bill.patient_id",
        cascade="all, delete-orphan",
    )
    assigned_beds = relationship(
        "HospitalBed",
        back_populates="patient",
        foreign_keys="HospitalBed.patient_id",
    )
    admissions = relationship(
        "Admission",
        back_populates="patient",
        foreign_keys="Admission.patient_id",
        cascade="all, delete-orphan",
    )
    notifications = relationship(
        "Notification",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        CheckConstraint("role IN ('patient', 'doctor', 'admin')", name="ck_users_role"),
    )


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)

    doctors = relationship("Doctor", back_populates="department")
    staff_members = relationship("Staff", back_populates="department")
    wards = relationship("HospitalWard", back_populates="department")
    beds = relationship("HospitalBed", back_populates="department")


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)
    hospital_name = Column(String(150), nullable=False, default="Bapuji Hospital, Davangere")
    specialization = Column(String(150), nullable=False)
    qualification = Column(String(200), nullable=False)
    experience_years = Column(Integer, nullable=False, default=0)
    photo_url = Column(String(500), nullable=True)
    consultation_fee = Column(Float, nullable=False, default=500.0)
    is_verified = Column(Boolean, nullable=False, default=False, index=True)
    is_active = Column(Boolean, nullable=False, default=True, index=True)
    verification_source = Column(String(255), nullable=True)
    availability = Column(JSON, nullable=False, default=dict)

    user = relationship("User", back_populates="doctor_profile")
    department = relationship("Department", back_populates="doctors")
    appointments = relationship("Appointment", back_populates="doctor", cascade="all, delete-orphan")
    prescriptions = relationship("Prescription", back_populates="doctor")
    medical_records = relationship("MedicalRecord", back_populates="doctor")
    admissions = relationship("Admission", back_populates="doctor")

    __table_args__ = (
        CheckConstraint("consultation_fee >= 0", name="ck_doctors_fee_non_negative"),
    )


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False, index=True)
    appointment_date = Column(Date, nullable=False, index=True)
    time_slot = Column(String(30), nullable=False)
    reason = Column(Text, nullable=False)
    status = Column(String(20), nullable=False, default=AppointmentStatus.PENDING.value, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    patient = relationship("User", back_populates="patient_appointments", foreign_keys=[patient_id])
    doctor = relationship("Doctor", back_populates="appointments")
    prescriptions = relationship("Prescription", back_populates="appointment", cascade="all, delete-orphan")
    bill = relationship("Bill", back_populates="appointment", uselist=False, cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint(
            "status IN ('Pending', 'Confirmed', 'Completed', 'Cancelled')",
            name="ck_appointments_status",
        ),
        # Partial unique index prevents double-booking active slots for a doctor
        Index(
            "ix_unique_active_doctor_slot",
            "doctor_id",
            "appointment_date",
            "time_slot",
            unique=True,
            sqlite_where=text("status != 'Cancelled'"),
            postgresql_where=text("status != 'Cancelled'"),
        ),
    )


class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    diagnosis = Column(Text, nullable=False)
    medicines = Column(JSON, nullable=False, default=list)
    instructions = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    appointment = relationship("Appointment", back_populates="prescriptions")
    doctor = relationship("Doctor", back_populates="prescriptions")
    patient = relationship("User", back_populates="patient_prescriptions", foreign_keys=[patient_id])


class MedicalRecord(Base):
    __tablename__ = "medical_records"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False, index=True)
    record_title = Column(String(200), nullable=False)
    record_description = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    patient = relationship("User", back_populates="patient_medical_records", foreign_keys=[patient_id])
    doctor = relationship("Doctor", back_populates="medical_records")


class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    amount = Column(Float, nullable=False)
    payment_status = Column(String(20), nullable=False, default=PaymentStatus.PENDING.value, index=True)
    payment_method = Column(String(50), nullable=True, default="Pending")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    patient = relationship("User", back_populates="patient_bills", foreign_keys=[patient_id])
    appointment = relationship("Appointment", back_populates="bill")

    __table_args__ = (
        CheckConstraint("amount >= 0", name="ck_bills_amount_non_negative"),
        CheckConstraint(
            "payment_status IN ('Pending', 'Paid', 'Refunded')",
            name="ck_bills_payment_status",
        ),
    )


class Staff(Base):
    __tablename__ = "staff"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    designation = Column(String(120), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)

    department = relationship("Department", back_populates="staff_members")


class HospitalWard(Base):
    __tablename__ = "hospital_wards"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), unique=True, index=True, nullable=False)
    ward_type = Column(String(50), nullable=False, index=True)
    floor_block = Column(String(100), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)
    total_capacity = Column(Integer, nullable=False, default=0)
    daily_rate = Column(Float, nullable=False, default=1200.0)
    is_demo_data = Column(Boolean, nullable=False, default=True)
    source_note = Column(String(255), nullable=True)

    department = relationship("Department", back_populates="wards")
    beds = relationship("HospitalBed", back_populates="ward")
    admissions = relationship("Admission", back_populates="ward")

    __table_args__ = (
        CheckConstraint("daily_rate >= 0", name="ck_wards_daily_rate_non_negative"),
        CheckConstraint("total_capacity >= 0", name="ck_wards_capacity_non_negative"),
    )


class HospitalBed(Base):
    __tablename__ = "hospital_beds"

    id = Column(Integer, primary_key=True, index=True)
    bed_code = Column(String(30), unique=True, index=True, nullable=False)
    ward_id = Column(Integer, ForeignKey("hospital_wards.id", ondelete="SET NULL"), nullable=True, index=True)
    ward_name = Column(String(100), nullable=False, index=True)
    ward_type = Column(String(50), nullable=False, index=True)
    bed_category = Column(String(50), nullable=False, default="General Ward", index=True)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)
    floor_wing = Column(String(80), nullable=False)
    daily_rate = Column(Float, nullable=False, default=1200.0)
    status = Column(String(25), nullable=False, default=BedStatus.AVAILABLE.value, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    admitted_at = Column(DateTime(timezone=True), nullable=True)
    expected_discharge_date = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    ward = relationship("HospitalWard", back_populates="beds")
    department = relationship("Department", back_populates="beds")
    patient = relationship("User", back_populates="assigned_beds", foreign_keys=[patient_id])
    admissions = relationship("Admission", back_populates="bed")
    assignments = relationship("BedAssignment", back_populates="bed", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("daily_rate >= 0", name="ck_beds_daily_rate_non_negative"),
        CheckConstraint(
            "status IN ('Available', 'Occupied', 'Reserved', 'Under Maintenance')",
            name="ck_beds_status",
        ),
    )


class Admission(Base):
    __tablename__ = "admissions"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="SET NULL"), nullable=True, index=True)
    bed_id = Column(Integer, ForeignKey("hospital_beds.id", ondelete="SET NULL"), nullable=True, index=True)
    ward_id = Column(Integer, ForeignKey("hospital_wards.id", ondelete="SET NULL"), nullable=True, index=True)
    admission_reason = Column(Text, nullable=False)
    status = Column(String(25), nullable=False, default=AdmissionStatus.ADMITTED.value, index=True)
    admission_date = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    expected_discharge_date = Column(Date, nullable=True)
    discharge_date = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)

    patient = relationship("User", back_populates="admissions", foreign_keys=[patient_id])
    doctor = relationship("Doctor", back_populates="admissions")
    bed = relationship("HospitalBed", back_populates="admissions")
    ward = relationship("HospitalWard", back_populates="admissions")
    bed_assignments = relationship("BedAssignment", back_populates="admission", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint(
            "status IN ('Admitted', 'Discharged', 'Transferred')",
            name="ck_admissions_status",
        ),
    )


class BedAssignment(Base):
    __tablename__ = "bed_assignments"

    id = Column(Integer, primary_key=True, index=True)
    admission_id = Column(Integer, ForeignKey("admissions.id", ondelete="CASCADE"), nullable=False, index=True)
    bed_id = Column(Integer, ForeignKey("hospital_beds.id", ondelete="CASCADE"), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(30), nullable=False)
    assigned_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    released_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)

    admission = relationship("Admission", back_populates="bed_assignments")
    bed = relationship("HospitalBed", back_populates="assignments")
    patient = relationship("User", foreign_keys=[patient_id])
    assigned_by = relationship("User", foreign_keys=[assigned_by_id])


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id", ondelete="CASCADE"), nullable=True, index=True)
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(40), nullable=False, default="queue_alert", index=True)
    channel = Column(String(40), nullable=False, default="In-App & Demo SMS")
    is_read = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")
