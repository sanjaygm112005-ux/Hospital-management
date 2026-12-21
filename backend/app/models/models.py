import enum
from datetime import datetime, timezone
from sqlalchemy import (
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
    MAINTENANCE = "Maintenance"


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
    beds = relationship("HospitalBed", back_populates="department")


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)
    specialization = Column(String(150), nullable=False)
    qualification = Column(String(200), nullable=False)
    consultation_fee = Column(Float, nullable=False, default=500.0)
    availability = Column(JSON, nullable=False, default=dict)

    user = relationship("User", back_populates="doctor_profile")
    department = relationship("Department", back_populates="doctors")
    appointments = relationship("Appointment", back_populates="doctor", cascade="all, delete-orphan")
    prescriptions = relationship("Prescription", back_populates="doctor")
    medical_records = relationship("MedicalRecord", back_populates="doctor")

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


class HospitalBed(Base):
    __tablename__ = "hospital_beds"

    id = Column(Integer, primary_key=True, index=True)
    bed_code = Column(String(30), unique=True, index=True, nullable=False)
    ward_name = Column(String(100), nullable=False, index=True)
    ward_type = Column(String(50), nullable=False, index=True)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)
    floor_wing = Column(String(80), nullable=False)
    daily_rate = Column(Float, nullable=False, default=1200.0)
    status = Column(String(20), nullable=False, default=BedStatus.AVAILABLE.value, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    admitted_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    department = relationship("Department", back_populates="beds")
    patient = relationship("User", back_populates="assigned_beds", foreign_keys=[patient_id])

    __table_args__ = (
        CheckConstraint("daily_rate >= 0", name="ck_beds_daily_rate_non_negative"),
        CheckConstraint(
            "status IN ('Available', 'Occupied', 'Reserved', 'Maintenance')",
            name="ck_beds_status",
        ),
    )
