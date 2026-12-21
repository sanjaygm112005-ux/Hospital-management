import re
from datetime import date, datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator


def validate_strong_password(value: str) -> str:
    """Enforce strong password rules: 8+ chars, upper, lower, digit, and special character."""
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters long")
    if not re.search(r"[A-Z]", value):
        raise ValueError("Password must include at least 1 uppercase letter (A-Z)")
    if not re.search(r"[a-z]", value):
        raise ValueError("Password must include at least 1 lowercase letter (a-z)")
    if not re.search(r"\d", value):
        raise ValueError("Password must include at least 1 number (0-9)")
    if not re.search(r"[^A-Za-z0-9]", value):
        raise ValueError("Password must include at least 1 special character (e.g. @, #, $, !)")
    return value


# ---------- Auth & Users ----------

class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=30)

    @field_validator("password")
    @classmethod
    def check_password(cls, v: str) -> str:
        return validate_strong_password(v)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    password: Optional[str] = Field(default=None, min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def check_password(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_strong_password(v)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    phone: Optional[str] = None
    role: str
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Departments ----------

class DepartmentBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = None


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    description: Optional[str] = None


class DepartmentOut(DepartmentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    doctor_count: int = 0


# ---------- Doctors ----------

class DoctorAvailability(BaseModel):
    days: List[str] = Field(
        default_factory=lambda: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    )
    slots: List[str] = Field(
        default_factory=lambda: [
            "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
            "11:00 AM", "11:30 AM", "02:00 PM", "02:30 PM",
            "03:00 PM", "03:30 PM", "04:00 PM"
        ]
    )
    experience_years: Optional[int] = 5
    bio: Optional[str] = None
    room_number: Optional[str] = None


class DoctorCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=30)
    department_id: Optional[int] = None
    hospital_name: str = Field(default="Bapuji Hospital, Davangere", max_length=150)
    specialization: str = Field(..., min_length=2, max_length=150)
    qualification: str = Field(..., min_length=2, max_length=200)
    experience_years: int = Field(default=0, ge=0, le=70)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    consultation_fee: float = Field(..., ge=0)
    is_verified: bool = False
    is_active: bool = True
    verification_source: Optional[str] = Field(default=None, max_length=255)
    availability: Optional[Dict[str, Any]] = None

    @field_validator("password")
    @classmethod
    def check_password(cls, v: str) -> str:
        return validate_strong_password(v)


class DoctorUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    department_id: Optional[int] = None
    hospital_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    specialization: Optional[str] = Field(default=None, min_length=2, max_length=150)
    qualification: Optional[str] = Field(default=None, min_length=2, max_length=200)
    experience_years: Optional[int] = Field(default=None, ge=0, le=70)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    is_verified: Optional[bool] = None
    is_active: Optional[bool] = None
    verification_source: Optional[str] = Field(default=None, max_length=255)
    availability: Optional[Dict[str, Any]] = None


class DoctorVerifyUpdate(BaseModel):
    is_verified: bool
    verification_source: Optional[str] = Field(default=None, max_length=255)


class DoctorActiveUpdate(BaseModel):
    is_active: bool


class DoctorAvailabilityUpdate(BaseModel):
    days: List[str]
    slots: List[str]
    experience_years: Optional[int] = None
    bio: Optional[str] = None
    room_number: Optional[str] = None


class DoctorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    name: str
    email: str
    phone: Optional[str] = None
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    hospital_name: str = "Bapuji Hospital, Davangere"
    specialization: str
    qualification: str
    experience_years: int = 0
    photo_url: Optional[str] = None
    consultation_fee: Optional[float] = None
    is_verified: bool = False
    is_active: bool = True
    verification_source: Optional[str] = None
    availability: Dict[str, Any]


# ---------- Appointments ----------

class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: date
    time_slot: str = Field(..., min_length=3, max_length=30)
    reason: str = Field(..., min_length=3, max_length=1000)
    patient_id: Optional[int] = None  # Only admin can specify another patient_id


class AppointmentStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(Pending|Confirmed|Completed|Cancelled)$")


class AppointmentReschedule(BaseModel):
    appointment_date: date
    time_slot: str = Field(..., min_length=3, max_length=30)


class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    patient_name: str
    patient_email: str
    patient_phone: Optional[str] = None
    doctor_id: int
    doctor_name: str
    doctor_specialization: str
    department_name: Optional[str] = None
    consultation_fee: float
    appointment_date: date
    time_slot: str
    reason: str
    status: str
    queue_position: Optional[int] = None
    patients_ahead: Optional[int] = None
    created_at: datetime


class AvailableSlotsResponse(BaseModel):
    doctor_id: int
    appointment_date: date
    weekday: str
    is_working_day: bool
    all_slots: List[str]
    booked_slots: List[str]
    available_slots: List[str]


# ---------- Prescriptions ----------

class MedicineItem(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    dosage: str = Field(..., min_length=1, max_length=100)
    frequency: str = Field(..., min_length=1, max_length=100)
    duration: str = Field(..., min_length=1, max_length=100)


class PrescriptionCreate(BaseModel):
    appointment_id: int
    diagnosis: str = Field(..., min_length=2, max_length=2000)
    medicines: List[MedicineItem] = Field(..., min_length=1)
    instructions: Optional[str] = Field(default=None, max_length=2000)


class PrescriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    appointment_id: int
    doctor_id: int
    doctor_name: str
    doctor_specialization: str
    patient_id: int
    patient_name: str
    diagnosis: str
    medicines: List[Dict[str, Any]]
    instructions: Optional[str] = None
    created_at: datetime


# ---------- Medical Records ----------

class MedicalRecordCreate(BaseModel):
    patient_id: int
    record_title: str = Field(..., min_length=2, max_length=200)
    record_description: str = Field(..., min_length=3, max_length=4000)


class MedicalRecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    patient_name: str
    doctor_id: int
    doctor_name: str
    doctor_specialization: str
    record_title: str
    record_description: str
    created_at: datetime


# ---------- Billing ----------

class BillUpdate(BaseModel):
    payment_status: Optional[str] = Field(default=None, pattern="^(Pending|Paid|Refunded)$")
    payment_method: Optional[str] = Field(default=None, max_length=50)
    amount: Optional[float] = Field(default=None, ge=0)


class BillPayRequest(BaseModel):
    payment_method: str = Field(..., min_length=2, max_length=50)


class BillOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    patient_name: str
    appointment_id: int
    appointment_date: Optional[date] = None
    doctor_name: Optional[str] = None
    amount: float
    payment_status: str
    payment_method: Optional[str] = None
    created_at: datetime


# ---------- Staff ----------

class StaffCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    designation: str = Field(..., min_length=2, max_length=120)
    department_id: Optional[int] = None


class StaffUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    email: Optional[EmailStr] = None
    designation: Optional[str] = Field(default=None, min_length=2, max_length=120)
    department_id: Optional[int] = None


class StaffOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    designation: str
    department_id: Optional[int] = None
    department_name: Optional[str] = None


# ---------- Hospital Pharmacy Formulary Reference ----------

class FormularyItemOut(BaseModel):
    id: str
    name: str
    generic_name: str
    category: str
    dosage_form: str
    standard_strength: str
    prescription_status: str
    storage_note: str
    precaution_note: str


class FormularyResponse(BaseModel):
    educational_demo_only: bool = True
    disclaimer: str
    categories: List[str]
    items: List[FormularyItemOut]


# ---------- Hospital Bed & Ward Facility ----------

class WardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    ward_type: str
    floor_block: str
    department_id: Optional[int] = None
    total_capacity: int
    daily_rate: float
    is_demo_data: bool = True
    source_note: Optional[str] = None


class WardCapacityUpdate(BaseModel):
    total_capacity: Optional[int] = Field(default=None, ge=0)
    daily_rate: Optional[float] = Field(default=None, ge=0)
    source_note: Optional[str] = Field(default=None, max_length=255)


class BedCreate(BaseModel):
    bed_code: str = Field(..., min_length=2, max_length=30)
    ward_id: Optional[int] = None
    ward_name: str = Field(..., min_length=2, max_length=100)
    ward_type: str = Field(..., min_length=2, max_length=50)
    bed_category: str = Field(default="General Ward", min_length=2, max_length=50)
    department_id: Optional[int] = None
    floor_wing: str = Field(..., min_length=2, max_length=80)
    daily_rate: float = Field(..., ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class BedAssignUpdate(BaseModel):
    status: str = Field(..., pattern="^(Available|Occupied|Reserved|Under Maintenance)$")
    patient_id: Optional[int] = None
    doctor_id: Optional[int] = None
    admission_reason: Optional[str] = Field(default=None, max_length=1000)
    expected_discharge_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BedTransferRequest(BaseModel):
    from_bed_id: int
    to_bed_id: int
    notes: Optional[str] = Field(default=None, max_length=500)


class BedOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    bed_code: str
    ward_id: Optional[int] = None
    ward_name: str
    ward_type: str
    bed_category: str
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    floor_wing: str
    daily_rate: float
    status: str
    patient_id: Optional[int] = None
    patient_name: Optional[str] = None
    admitted_at: Optional[datetime] = None
    expected_discharge_date: Optional[date] = None
    notes: Optional[str] = None
    updated_at: datetime


class AdmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    patient_name: str
    doctor_id: Optional[int] = None
    doctor_name: Optional[str] = None
    bed_id: Optional[int] = None
    bed_code: Optional[str] = None
    ward_name: Optional[str] = None
    bed_category: Optional[str] = None
    admission_reason: str
    status: str
    admission_date: datetime
    expected_discharge_date: Optional[date] = None
    discharge_date: Optional[datetime] = None
    notes: Optional[str] = None


class WardSummaryOut(BaseModel):
    ward_id: Optional[int] = None
    ward_name: str
    ward_type: str
    floor_wing: str
    daily_rate: float
    configured_capacity: int = 0
    total: int
    available: int
    occupied: int
    reserved: int
    maintenance: int


class CategoryBreakdownOut(BaseModel):
    category: str
    total: int
    available: int
    occupied: int
    reserved: int
    maintenance: int


class BedsSummaryResponse(BaseModel):
    hospital_name: str = "Bapuji Hospital, Davangere, Karnataka"
    is_demo_data: bool = True
    demo_notice: str
    official_reference_note: str
    total_beds: int
    available_beds: int
    occupied_beds: int
    reserved_beds: int
    maintenance_beds: int
    icu_total: int
    icu_available: int
    general_ward_total: int
    private_room_total: int
    semi_private_room_total: int
    emergency_total: int
    current_admissions: int
    occupancy_rate: float
    categories: List[CategoryBreakdownOut]
    wards: List[WardSummaryOut]


# ---------- Queue Notifications ----------

class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    appointment_id: Optional[int] = None
    title: str
    message: str
    notification_type: str
    channel: str
    is_read: bool
    created_at: datetime


class NotificationsResponse(BaseModel):
    unread_count: int
    items: List[NotificationOut]
