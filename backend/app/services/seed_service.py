from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models import (
    Admission,
    AdmissionStatus,
    Appointment,
    AppointmentStatus,
    BedAssignment,
    BedStatus,
    Bill,
    Department,
    Doctor,
    HospitalBed,
    HospitalWard,
    MedicalRecord,
    PaymentStatus,
    Prescription,
    Staff,
    User,
    UserRole,
)
from app.services.auth_service import hash_password

BAPUJI_HOSPITAL_NAME = "Bapuji Hospital, Davangere"
JJMMC_SOURCE = "Official JJMMC Portal (jjmmc.org) — Academic Demo OPD Schedule"


def seed_demo_data(db: Session) -> None:
    """
    Populate the database for Bapuji Hospital, Davangere (SEPM academic demonstration).
    Doctor names/affiliations reflect public JJMMC listings; appointments, patients,
    OPD fees, prescriptions, bills, and bed occupancy are clearly labeled DEMO DATA.
    """
    if db.query(User).first() is not None:
        sync_bapuji_hospital_data(db)
        return

    # 1. Admin
    admin_user = User(
        name="Bapuji HMS Administrator (Demo)",
        email="admin@medicare.demo",
        hashed_password=hash_password("Admin@123"),
        phone="+91-8192-253850",
        role=UserRole.ADMIN.value,
    )
    db.add(admin_user)

    # 2. Bapuji Hospital Clinical Departments (per jjmmc.org)
    departments_data = [
        (
            "General Medicine",
            "Comprehensive outpatient and inpatient adult medicine, metabolic disorders, infectious disease care, and preventive screening at Bapuji Hospital, Davangere.",
        ),
        (
            "General Surgery",
            "Surgical evaluation, peri-operative care, minimally invasive procedures, and post-surgical recovery.",
        ),
        (
            "Paediatrics",
            "Infant, child, and adolescent clinical services in coordination with Bapuji Child Health Institute.",
        ),
        (
            "Orthopaedics",
            "Musculoskeletal trauma, joint mobility care, fracture management, and orthopaedic rehabilitation.",
        ),
        (
            "Dermatology",
            "Department of Dermatology, Venereology & Leprosy offering clinical skin, hair, and allergy care.",
        ),
        (
            "Emergency & Trauma Medicine",
            "24/7 acute triage, emergency stabilization, and casualty care.",
        ),
    ]
    departments = {}
    for name, desc in departments_data:
        dept = Department(name=name, description=desc)
        db.add(dept)
        db.flush()
        departments[name] = dept

    # 3. Bapuji Hospital / JJMMC Doctors (No invented doctor names/qualifications/contacts)
    doctors_seed = [
        {
            "name": "Dr. D. S. Kumar",
            "email": "medicine.ms@bapuji.demo",
            "phone": "+91-8192-253850",
            "department": "General Medicine",
            "specialization": "Medical Superintendent & General Medicine",
            "qualification": "M.D. (General Medicine) — JJMMC / Bapuji Hospital",
            "experience_years": 0,
            "consultation_fee": 300.0,
            "is_verified": True,
            "is_active": True,
            "verification_source": JJMMC_SOURCE,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "02:00 PM", "02:30 PM"],
                "room_number": "OPD Block - Room 101",
                "bio": "Listed Medical Superintendent (M.D. General Medicine) on jjmmc.org. Consultation slots and fee below are academic demo settings.",
            },
        },
        {
            "name": "Dr. Harisha E. J.",
            "email": "medicine.hod@bapuji.demo",
            "phone": "+91-8192-253850",
            "department": "General Medicine",
            "specialization": "Professor & Head — General Medicine",
            "qualification": "Professor & Head, General Medicine — JJMMC / Bapuji Hospital",
            "experience_years": 0,
            "consultation_fee": 300.0,
            "is_verified": True,
            "is_active": True,
            "verification_source": JJMMC_SOURCE,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["09:30 AM", "10:00 AM", "11:00 AM", "11:30 AM", "03:00 PM", "03:30 PM"],
                "room_number": "OPD Block - Room 104",
                "bio": "Listed Head of General Medicine on jjmmc.org. Appointment timings are demonstration data.",
            },
        },
        {
            "name": "Dr. Deepak G. Udapudi",
            "email": "surgery.hod@bapuji.demo",
            "phone": "+91-8192-253850",
            "department": "General Surgery",
            "specialization": "Professor & Head — General Surgery",
            "qualification": "Professor & Head, General Surgery — JJMMC / Bapuji Hospital",
            "experience_years": 0,
            "consultation_fee": 350.0,
            "is_verified": True,
            "is_active": True,
            "verification_source": JJMMC_SOURCE,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["10:00 AM", "10:30 AM", "11:00 AM", "02:00 PM", "02:30 PM", "04:00 PM"],
                "room_number": "Surgical OPD - Room 202",
                "bio": "Listed Head of General Surgery on jjmmc.org. Appointment timings are demonstration data.",
            },
        },
        {
            "name": "Dr. Muganagowda Patil",
            "email": "paediatrics.hod@bapuji.demo",
            "phone": "+91-8192-253850",
            "department": "Paediatrics",
            "specialization": "Professor & Head — Paediatrics",
            "qualification": "Professor & Head, Paediatrics — JJMMC / Bapuji Hospital",
            "experience_years": 0,
            "consultation_fee": 250.0,
            "is_verified": True,
            "is_active": True,
            "verification_source": JJMMC_SOURCE,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["09:00 AM", "09:30 AM", "10:30 AM", "11:00 AM", "04:00 PM", "04:30 PM"],
                "room_number": "Paediatrics Wing - Room 112",
                "bio": "Listed Head of Paediatrics on jjmmc.org. Appointment timings are demonstration data.",
            },
        },
        {
            "name": "Dr. T. M. Ravinath",
            "email": "orthopaedics.hod@bapuji.demo",
            "phone": "+91-8192-253850",
            "department": "Orthopaedics",
            "specialization": "Professor & Head — Orthopaedics",
            "qualification": "Professor & Head, Orthopaedics — JJMMC / Bapuji Hospital",
            "experience_years": 0,
            "consultation_fee": 300.0,
            "is_verified": True,
            "is_active": True,
            "verification_source": JJMMC_SOURCE,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Sunday"],
                "slots": ["10:00 AM", "10:30 AM", "11:00 AM", "02:00 PM", "02:30 PM", "04:00 PM"],
                "room_number": "Ortho Wing - Room 105",
                "bio": "Listed Head of Orthopaedics on jjmmc.org. Appointment timings are demonstration data.",
            },
        },
        {
            "name": "Dr. Sugareddy",
            "email": "dermatology.hod@bapuji.demo",
            "phone": "+91-8192-253850",
            "department": "Dermatology",
            "specialization": "Professor & Head — Dermatology, Venereology & Leprosy",
            "qualification": "Professor & Head, Dermatology — JJMMC / Bapuji Hospital",
            "experience_years": 0,
            "consultation_fee": 250.0,
            "is_verified": True,
            "is_active": True,
            "verification_source": JJMMC_SOURCE,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["10:00 AM", "10:30 AM", "11:30 AM", "02:00 PM", "03:30 PM"],
                "room_number": "Skin & VD Block - Room 214",
                "bio": "Listed Head of Dermatology on jjmmc.org. Appointment timings are demonstration data.",
            },
        },
        {
            "name": "Emergency Unit Duty Slot (Demo — Pending Verification)",
            "email": "emergency.pending@bapuji.demo",
            "phone": None,
            "department": "Emergency & Trauma Medicine",
            "specialization": "Emergency & Casualty Medicine",
            "qualification": "DEMO DATA — Verification Pending",
            "experience_years": 0,
            "consultation_fee": 400.0,
            "is_verified": False,
            "is_active": True,
            "verification_source": "DEMO DATA — Pending Admin Verification",
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                "slots": ["09:00 AM", "10:00 AM"],
                "room_number": "Casualty Block",
                "bio": "Sample unverified specialist profile demonstrating that fees & slots remain hidden until Admin verifies the doctor.",
            },
        },
    ]

    doctors = []
    doctor_pw = hash_password("Doctor@123")
    for item in doctors_seed:
        doc_user = User(
            name=item["name"],
            email=item["email"],
            hashed_password=doctor_pw,
            phone=item["phone"],
            role=UserRole.DOCTOR.value,
        )
        db.add(doc_user)
        db.flush()
        doctor = Doctor(
            user_id=doc_user.id,
            department_id=departments[item["department"]].id,
            hospital_name=BAPUJI_HOSPITAL_NAME,
            specialization=item["specialization"],
            qualification=item["qualification"],
            experience_years=item["experience_years"],
            consultation_fee=item["consultation_fee"],
            is_verified=item["is_verified"],
            is_active=item["is_active"],
            verification_source=item["verification_source"],
            availability=item["availability"],
        )
        db.add(doctor)
        db.flush()
        doctors.append(doctor)

    # 4. Fictional Demonstration Patients
    patient_pw = hash_password("Patient@123")
    fictional_patients_data = [
        ("Demo Patient 01 (Academic Test)", "patient1@medicare.demo", "+91-90000-10001"),
        ("Demo Patient 02 (Academic Test)", "patient2@medicare.demo", "+91-90000-10002"),
        ("Demo Patient 03 (Academic Test)", "patient3@medicare.demo", "+91-90000-10003"),
        ("Demo Patient 04 (Academic Test)", "patient4@medicare.demo", "+91-90000-10004"),
        ("Demo Patient 05 (Academic Test)", "patient5@medicare.demo", "+91-90000-10005"),
        ("Demo Patient 06 (Academic Test)", "patient6@medicare.demo", "+91-90000-10006"),
    ]
    patients = []
    for name, email, phone in fictional_patients_data:
        p = User(
            name=name,
            email=email,
            hashed_password=patient_pw,
            phone=phone,
            role=UserRole.PATIENT.value,
        )
        db.add(p)
        db.flush()
        patients.append(p)

    # 5. Demo Appointments, Prescriptions, Records & Bills
    today = date.today()

    def next_weekday(start: date, offset_days: int) -> date:
        candidate = start + timedelta(days=offset_days)
        while candidate.weekday() == 6:
            candidate += timedelta(days=1)
        return candidate

    appointments_seed = [
        {
            "patient": patients[0],
            "doctor": doctors[1],
            "date": today - timedelta(days=5),
            "slot": "09:30 AM",
            "reason": "[Demo] General Medicine outpatient checkup",
            "status": AppointmentStatus.COMPLETED.value,
            "bill_status": PaymentStatus.PAID.value,
            "payment_method": "UPI",
        },
        {
            "patient": patients[1],
            "doctor": doctors[2],
            "date": today - timedelta(days=3),
            "slot": "10:00 AM",
            "reason": "[Demo] Surgical OPD follow-up consultation",
            "status": AppointmentStatus.COMPLETED.value,
            "bill_status": PaymentStatus.PAID.value,
            "payment_method": "Card",
        },
        {
            "patient": patients[2],
            "doctor": doctors[4],
            "date": next_weekday(today, 0),
            "slot": "10:30 AM",
            "reason": "[Demo] Orthopaedics knee mobility checkup",
            "status": AppointmentStatus.CONFIRMED.value,
            "bill_status": PaymentStatus.PAID.value,
            "payment_method": "Online",
        },
        {
            "patient": patients[0],
            "doctor": doctors[3],
            "date": next_weekday(today, 1),
            "slot": "09:00 AM",
            "reason": "[Demo] Paediatrics wellness visit",
            "status": AppointmentStatus.CONFIRMED.value,
            "bill_status": PaymentStatus.PENDING.value,
            "payment_method": "Pending",
        },
        {
            "patient": patients[3],
            "doctor": doctors[5],
            "date": next_weekday(today, 1),
            "slot": "10:00 AM",
            "reason": "[Demo] Dermatology skin consultation",
            "status": AppointmentStatus.PENDING.value,
            "bill_status": PaymentStatus.PENDING.value,
            "payment_method": "Pending",
        },
    ]

    created_appointments = []
    for item in appointments_seed:
        appt = Appointment(
            patient_id=item["patient"].id,
            doctor_id=item["doctor"].id,
            appointment_date=item["date"],
            time_slot=item["slot"],
            reason=item["reason"],
            status=item["status"],
        )
        db.add(appt)
        db.flush()
        created_appointments.append(appt)

        db.add(
            Bill(
                patient_id=item["patient"].id,
                appointment_id=appt.id,
                amount=item["doctor"].consultation_fee,
                payment_status=item["bill_status"],
                payment_method=item["payment_method"],
            )
        )

    db.add(
        Prescription(
            appointment_id=created_appointments[0].id,
            doctor_id=doctors[1].id,
            patient_id=patients[0].id,
            diagnosis="[Demo Record] Routine outpatient wellness screening — lifestyle counseling.",
            medicines=[
                {
                    "name": "Demo Wellness Supplement Omega-3",
                    "dosage": "500 mg",
                    "frequency": "Once daily after meal",
                    "duration": "30 days",
                },
                {
                    "name": "Demo Electrolyte Hydration Pack",
                    "dosage": "1 sachet",
                    "frequency": "As advised",
                    "duration": "14 days",
                },
            ],
            instructions="Academic demonstration entry only — not real clinical medical advice.",
        )
    )
    db.add(
        Prescription(
            appointment_id=created_appointments[1].id,
            doctor_id=doctors[2].id,
            patient_id=patients[1].id,
            diagnosis="[Demo Record] Post-visit general wellness follow-up.",
            medicines=[
                {
                    "name": "Demo Vitamin B-Complex Tablet",
                    "dosage": "1 tablet",
                    "frequency": "Once daily in morning",
                    "duration": "21 days",
                }
            ],
            instructions="Academic demonstration entry only — maintain adequate hydration.",
        )
    )

    db.add(
        MedicalRecord(
            patient_id=patients[0].id,
            doctor_id=doctors[1].id,
            record_title="[Demo] Baseline Outpatient Vitals Summary",
            record_description="Academic demonstration entry: Vitals recorded during mock OPD visit.",
        )
    )
    db.add(
        MedicalRecord(
            patient_id=patients[1].id,
            doctor_id=doctors[2].id,
            record_title="[Demo] General Surgery Consultation Note",
            record_description="Academic demonstration entry: Routine outpatient follow-up summary.",
        )
    )

    staff_seed = [
        ("OPD Nursing Desk (Demo Staff)", "opd.nurse@bapuji.demo", "OPD Nursing Coordinator", departments["General Medicine"].id),
        ("Surgical Ward Desk (Demo Staff)", "surgery.staff@bapuji.demo", "Ward Coordinator", departments["General Surgery"].id),
        ("Paediatrics Desk (Demo Staff)", "paediatrics.staff@bapuji.demo", "Child Care Coordinator", departments["Paediatrics"].id),
        ("Admission & Billing Desk (Demo Staff)", "billing.staff@bapuji.demo", "Admission Desk Officer", departments["Emergency & Trauma Medicine"].id),
    ]
    for s_name, s_email, s_desig, s_dept in staff_seed:
        db.add(Staff(name=s_name, email=s_email, designation=s_desig, department_id=s_dept))

    db.commit()
    seed_bapuji_wards_and_beds(db)


def sync_bapuji_hospital_data(db: Session) -> None:
    """
    Idempotently migrate an existing pre-Bapuji Neon DB so all records represent
    Bapuji Hospital, Davangere without breaking existing appointments/bills FKs.
    """
    # Map legacy generic demo departments/doctors if present in existing Neon DB
    legacy_dept_map = {
        "Cardiology": ("General Medicine", "Comprehensive outpatient and inpatient adult medicine at Bapuji Hospital, Davangere."),
        "Neurology": ("General Surgery", "Surgical evaluation, peri-operative care, and recovery at Bapuji Hospital, Davangere."),
        "Pediatrics": ("Paediatrics", "Infant, child, and adolescent clinical services at Bapuji Hospital, Davangere."),
        "Orthopedics": ("Orthopaedics", "Musculoskeletal trauma, joint mobility care, and rehabilitation."),
    }
    for old_name, (new_name, new_desc) in legacy_dept_map.items():
        old_dept = db.query(Department).filter(Department.name == old_name).first()
        target_exists = db.query(Department).filter(Department.name == new_name).first()
        if old_dept and not target_exists:
            old_dept.name = new_name
            old_dept.description = new_desc
            db.flush()

    if not db.query(Department).filter(Department.name == "Emergency & Trauma Medicine").first():
        db.add(
            Department(
                name="Emergency & Trauma Medicine",
                description="24/7 acute triage, emergency stabilization, and casualty care.",
            )
        )
        db.flush()

    # Update legacy fictional doctor names if they exist from pre-Bapuji seeds
    legacy_doctor_updates = {
        "aarav.sharma@medicare.demo": (
            "Dr. Harisha E. J.",
            "medicine.hod@bapuji.demo",
            "Professor & Head — General Medicine",
            "Professor & Head, General Medicine — JJMMC / Bapuji Hospital",
            300.0,
        ),
        "priya.nair@medicare.demo": (
            "Dr. Deepak G. Udapudi",
            "surgery.hod@bapuji.demo",
            "Professor & Head — General Surgery",
            "Professor & Head, General Surgery — JJMMC / Bapuji Hospital",
            350.0,
        ),
        "vikram.patel@medicare.demo": (
            "Dr. T. M. Ravinath",
            "orthopaedics.hod@bapuji.demo",
            "Professor & Head — Orthopaedics",
            "Professor & Head, Orthopaedics — JJMMC / Bapuji Hospital",
            300.0,
        ),
        "meera.iyer@medicare.demo": (
            "Dr. Muganagowda Patil",
            "paediatrics.hod@bapuji.demo",
            "Professor & Head — Paediatrics",
            "Professor & Head, Paediatrics — JJMMC / Bapuji Hospital",
            250.0,
        ),
        "rohan.deshmukh@medicare.demo": (
            "Dr. Sugareddy",
            "dermatology.hod@bapuji.demo",
            "Professor & Head — Dermatology, Venereology & Leprosy",
            "Professor & Head, Dermatology — JJMMC / Bapuji Hospital",
            250.0,
        ),
    }

    for old_email, (new_name, new_email, spec, qual, fee) in legacy_doctor_updates.items():
        u = db.query(User).filter(User.email == old_email).first()
        if u and not db.query(User).filter(User.email == new_email).first():
            u.name = new_name
            u.email = new_email
            u.phone = "+91-8192-253850"
            if u.doctor_profile:
                u.doctor_profile.hospital_name = BAPUJI_HOSPITAL_NAME
                u.doctor_profile.specialization = spec
                u.doctor_profile.qualification = qual
                u.doctor_profile.consultation_fee = fee
                u.doctor_profile.is_verified = True
                u.doctor_profile.is_active = True
                u.doctor_profile.verification_source = JJMMC_SOURCE
                u.doctor_profile.experience_years = 0
                if isinstance(u.doctor_profile.availability, dict):
                    avail = dict(u.doctor_profile.availability)
                    avail["bio"] = "Listed Head of Department on jjmmc.org. Appointment timings are academic demonstration data."
                    u.doctor_profile.availability = avail

    # Ensure all doctors carry Bapuji Hospital affiliation
    for doc in db.query(Doctor).all():
        doc.hospital_name = BAPUJI_HOSPITAL_NAME
        if not doc.verification_source and "Pending" not in (doc.user.name if doc.user else ""):
            doc.is_verified = True
            doc.verification_source = JJMMC_SOURCE

    # Ensure Dr. D. S. Kumar & pending demo slot exist on upgraded Neon DB
    gen_med = db.query(Department).filter(Department.name == "General Medicine").first()
    emg_dept = db.query(Department).filter(Department.name == "Emergency & Trauma Medicine").first()
    doctor_pw = hash_password("Doctor@123")

    if not db.query(User).filter(User.email == "medicine.ms@bapuji.demo").first():
        ms_user = User(
            name="Dr. D. S. Kumar",
            email="medicine.ms@bapuji.demo",
            hashed_password=doctor_pw,
            phone="+91-8192-253850",
            role=UserRole.DOCTOR.value,
        )
        db.add(ms_user)
        db.flush()
        db.add(
            Doctor(
                user_id=ms_user.id,
                department_id=gen_med.id if gen_med else None,
                hospital_name=BAPUJI_HOSPITAL_NAME,
                specialization="Medical Superintendent & General Medicine",
                qualification="M.D. (General Medicine) — JJMMC / Bapuji Hospital",
                experience_years=0,
                consultation_fee=300.0,
                is_verified=True,
                is_active=True,
                verification_source=JJMMC_SOURCE,
                availability={
                    "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                    "slots": ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "02:00 PM"],
                    "room_number": "OPD Block - Room 101",
                    "bio": "Listed Medical Superintendent (M.D. General Medicine) on jjmmc.org. Schedule is academic demonstration data.",
                },
            )
        )

    if not db.query(User).filter(User.email == "emergency.pending@bapuji.demo").first():
        unv_user = User(
            name="Emergency Unit Duty Slot (Demo — Pending Verification)",
            email="emergency.pending@bapuji.demo",
            hashed_password=doctor_pw,
            phone=None,
            role=UserRole.DOCTOR.value,
        )
        db.add(unv_user)
        db.flush()
        db.add(
            Doctor(
                user_id=unv_user.id,
                department_id=emg_dept.id if emg_dept else None,
                hospital_name=BAPUJI_HOSPITAL_NAME,
                specialization="Emergency & Casualty Medicine",
                qualification="DEMO DATA — Verification Pending",
                experience_years=0,
                consultation_fee=400.0,
                is_verified=False,
                is_active=True,
                verification_source="DEMO DATA — Pending Admin Verification",
                availability={
                    "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                    "slots": ["09:00 AM", "10:00 AM"],
                    "room_number": "Casualty Block",
                    "bio": "Sample unverified profile demonstrating fee/schedule gating until Admin verification.",
                },
            )
        )

    db.commit()
    seed_bapuji_wards_and_beds(db)


def seed_bapuji_wards_and_beds(db: Session) -> None:
    """
    Idempotently seed Bapuji Hospital (DEMO DATA) wards, beds, admissions & bed assignments.
    """
    dept_by_name = {d.name: d.id for d in db.query(Department).all()}
    patient_by_email = {
        u.email: u.id
        for u in db.query(User).filter(User.role == UserRole.PATIENT.value).all()
    }
    first_doc = db.query(Doctor).filter(Doctor.is_verified.is_(True)).first()
    admin_user = db.query(User).filter(User.role == UserRole.ADMIN.value).first()
    now = datetime.now(timezone.utc)

    # 1. Wards
    if db.query(HospitalWard).first() is None:
        wards_seed = [
            {
                "name": "Intensive Care Unit (ICU)",
                "ward_type": "ICU",
                "floor_block": "Main Block • Floor 3",
                "department_id": dept_by_name.get("General Medicine"),
                "total_capacity": 4,
                "daily_rate": 4500.0,
                "is_demo_data": True,
                "source_note": "DEMO DATA — Not live Bapuji Hospital ICU telemetry",
            },
            {
                "name": "General Ward",
                "ward_type": "General Ward",
                "floor_block": "East Wing • Floor 1",
                "department_id": dept_by_name.get("General Medicine"),
                "total_capacity": 6,
                "daily_rate": 800.0,
                "is_demo_data": True,
                "source_note": "DEMO DATA — Reference jjmmc.org lists ~700 total operational teaching beds",
            },
            {
                "name": "Private Room Ward",
                "ward_type": "Private Room",
                "floor_block": "Special Ward Block • Floor 2",
                "department_id": dept_by_name.get("General Surgery"),
                "total_capacity": 3,
                "daily_rate": 3200.0,
                "is_demo_data": True,
                "source_note": "DEMO DATA — Admin configurable capacity",
            },
            {
                "name": "Semi-Private Room Ward",
                "ward_type": "Semi-Private Room",
                "floor_block": "Special Ward Block • Floor 1",
                "department_id": dept_by_name.get("Orthopaedics"),
                "total_capacity": 4,
                "daily_rate": 1800.0,
                "is_demo_data": True,
                "source_note": "DEMO DATA — Admin configurable capacity",
            },
            {
                "name": "Emergency & Casualty Bay",
                "ward_type": "Emergency",
                "floor_block": "Casualty Block • Ground Floor",
                "department_id": dept_by_name.get("Emergency & Trauma Medicine"),
                "total_capacity": 3,
                "daily_rate": 2000.0,
                "is_demo_data": True,
                "source_note": "DEMO DATA — jjmmc.org notes 50 Emergency / 40 Casualty reference capacity",
            },
        ]
        for w in wards_seed:
            db.add(HospitalWard(**w))
        db.commit()

    ward_by_type = {w.ward_type: w for w in db.query(HospitalWard).all()}

    # If upgrading pre-existing beds that missed ward_id / bed_category, normalize & add missing categories
    existing_beds = db.query(HospitalBed).all()
    if existing_beds:
        for b in existing_beds:
            if b.status == "Maintenance":
                b.status = BedStatus.UNDER_MAINTENANCE.value
            if not b.bed_category or b.bed_category == "General Ward":
                if b.ward_type == "ICU":
                    b.bed_category = "ICU"
                elif b.ward_type == "Emergency":
                    b.bed_category = "Emergency"
                elif b.ward_type in ("Private", "Private Room"):
                    b.bed_category = "Private Room"
                elif b.ward_type in ("Semi-Private", "Semi-Private Room", "Pediatric", "Orthopedic"):
                    b.bed_category = "Semi-Private Room"
                elif b.ward_type == "Cardiac":
                    b.bed_category = "Private Room"
                else:
                    b.bed_category = "General Ward"
            if not b.ward_id and ward_by_type.get(b.bed_category):
                b.ward_id = ward_by_type[b.bed_category].id
        db.flush()

        # Ensure Private Room & Semi-Private Room categories have sample beds
        existing_cats = {b.bed_category for b in existing_beds}
        extra_beds = []
        if "Private Room" not in existing_cats:
            w_priv = ward_by_type.get("Private Room")
            extra_beds.extend([
                HospitalBed(
                    bed_code="PVT-601",
                    ward_id=w_priv.id if w_priv else None,
                    ward_name="Private Room Ward",
                    ward_type="Private Room",
                    bed_category="Private Room",
                    department_id=dept_by_name.get("General Surgery"),
                    floor_wing="Special Ward Block • Floor 2",
                    daily_rate=3200.0,
                    status=BedStatus.AVAILABLE.value,
                    notes="[DEMO DATA] Single-occupancy private room",
                ),
                HospitalBed(
                    bed_code="PVT-602",
                    ward_id=w_priv.id if w_priv else None,
                    ward_name="Private Room Ward",
                    ward_type="Private Room",
                    bed_category="Private Room",
                    department_id=dept_by_name.get("General Medicine"),
                    floor_wing="Special Ward Block • Floor 2",
                    daily_rate=3200.0,
                    status=BedStatus.AVAILABLE.value,
                    notes="[DEMO DATA] Single-occupancy private suite",
                ),
            ])
        if "Semi-Private Room" not in existing_cats:
            w_semi = ward_by_type.get("Semi-Private Room")
            extra_beds.append(
                HospitalBed(
                    bed_code="SEM-701",
                    ward_id=w_semi.id if w_semi else None,
                    ward_name="Semi-Private Room Ward",
                    ward_type="Semi-Private Room",
                    bed_category="Semi-Private Room",
                    department_id=dept_by_name.get("Orthopaedics"),
                    floor_wing="Special Ward Block • Floor 1",
                    daily_rate=1800.0,
                    status=BedStatus.AVAILABLE.value,
                    notes="[DEMO DATA] Twin-sharing semi-private recovery room",
                )
            )
        for eb in extra_beds:
            if not db.query(HospitalBed).filter(HospitalBed.bed_code == eb.bed_code).first():
                db.add(eb)
        db.commit()
    else:
        beds_seed = [
            # ICU (4)
            ("ICU-101", "Intensive Care Unit (ICU)", "ICU", "ICU", "General Medicine", "Main Block • Floor 3", 4500.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Ventilator & monitor ready"),
            ("ICU-102", "Intensive Care Unit (ICU)", "ICU", "ICU", "General Medicine", "Main Block • Floor 3", 4500.0, BedStatus.OCCUPIED.value, "patient2@medicare.demo", 3, "[DEMO DATA] Critical telemetry monitoring"),
            ("ICU-103", "Intensive Care Unit (ICU)", "ICU", "ICU", "General Surgery", "Main Block • Floor 3", 4500.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Post-surgical ICU bay"),
            ("ICU-104", "Intensive Care Unit (ICU)", "ICU", "ICU", "General Medicine", "Main Block • Floor 3", 4500.0, BedStatus.UNDER_MAINTENANCE.value, None, None, "[DEMO DATA] Biomedical equipment check"),
            # General Ward (6)
            ("GEN-201", "General Ward", "General Ward", "General Ward", "General Medicine", "East Wing • Floor 1", 800.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] General inpatient bed"),
            ("GEN-202", "General Ward", "General Ward", "General Ward", "General Medicine", "East Wing • Floor 1", 800.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] General inpatient bed"),
            ("GEN-203", "General Ward", "General Ward", "General Ward", "Paediatrics", "East Wing • Floor 1", 800.0, BedStatus.OCCUPIED.value, "patient3@medicare.demo", 2, "[DEMO DATA] General ward inpatient stay"),
            ("GEN-204", "General Ward", "General Ward", "General Ward", "General Medicine", "East Wing • Floor 1", 800.0, BedStatus.OCCUPIED.value, "patient4@medicare.demo", 2, "[DEMO DATA] Overnight observation stay"),
            ("GEN-205", "General Ward", "General Ward", "General Ward", "Dermatology", "East Wing • Floor 1", 800.0, BedStatus.RESERVED.value, "patient6@medicare.demo", 4, "[DEMO DATA] Reserved for scheduled admission"),
            ("GEN-206", "General Ward", "General Ward", "General Ward", "General Surgery", "East Wing • Floor 1", 800.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] General surgical recovery bed"),
            # Private Room (3)
            ("PVT-301", "Private Room Ward", "Private Room", "Private Room", "General Surgery", "Special Ward Block • Floor 2", 3200.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Single private room with attendant couch"),
            ("PVT-302", "Private Room Ward", "Private Room", "Private Room", "General Medicine", "Special Ward Block • Floor 2", 3200.0, BedStatus.OCCUPIED.value, "patient5@medicare.demo", 3, "[DEMO DATA] Private ward inpatient observation"),
            ("PVT-303", "Private Room Ward", "Private Room", "Private Room", "Paediatrics", "Special Ward Block • Floor 2", 3200.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Private family suite"),
            # Semi-Private Room (4)
            ("SEM-401", "Semi-Private Room Ward", "Semi-Private Room", "Semi-Private Room", "Orthopaedics", "Special Ward Block • Floor 1", 1800.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Twin-sharing orthopaedic bed"),
            ("SEM-402", "Semi-Private Room Ward", "Semi-Private Room", "Semi-Private Room", "Orthopaedics", "Special Ward Block • Floor 1", 1800.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Twin-sharing recovery bed"),
            ("SEM-403", "Semi-Private Room Ward", "Semi-Private Room", "Semi-Private Room", "General Medicine", "Special Ward Block • Floor 1", 1800.0, BedStatus.RESERVED.value, None, None, "[DEMO DATA] Held for morning admission"),
            ("SEM-404", "Semi-Private Room Ward", "Semi-Private Room", "Semi-Private Room", "General Surgery", "Special Ward Block • Floor 1", 1800.0, BedStatus.UNDER_MAINTENANCE.value, None, None, "[DEMO DATA] Room sanitization in progress"),
            # Emergency (3)
            ("EMG-001", "Emergency & Casualty Bay", "Emergency", "Emergency", "Emergency & Trauma Medicine", "Casualty Block • Ground Floor", 2000.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Acute stabilization bay"),
            ("EMG-002", "Emergency & Casualty Bay", "Emergency", "Emergency", "Emergency & Trauma Medicine", "Casualty Block • Ground Floor", 2000.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Emergency observation stretcher"),
            ("EMG-003", "Emergency & Casualty Bay", "Emergency", "Emergency", "Emergency & Trauma Medicine", "Casualty Block • Ground Floor", 2000.0, BedStatus.AVAILABLE.value, None, None, "[DEMO DATA] Rapid triage bed"),
        ]
        for (
            code,
            w_name,
            w_type,
            cat,
            dept_name,
            floor,
            rate,
            st,
            p_email,
            discharge_days,
            note,
        ) in beds_seed:
            pid = patient_by_email.get(p_email) if p_email else None
            effective_status = st if (pid or st in (BedStatus.AVAILABLE.value, BedStatus.UNDER_MAINTENANCE.value, BedStatus.RESERVED.value)) else BedStatus.AVAILABLE.value
            w_obj = ward_by_type.get(cat)
            db.add(
                HospitalBed(
                    bed_code=code,
                    ward_id=w_obj.id if w_obj else None,
                    ward_name=w_name,
                    ward_type=w_type,
                    bed_category=cat,
                    department_id=dept_by_name.get(dept_name),
                    floor_wing=floor,
                    daily_rate=rate,
                    status=effective_status,
                    patient_id=pid,
                    admitted_at=(now - timedelta(days=1)) if effective_status == BedStatus.OCCUPIED.value else None,
                    expected_discharge_date=(date.today() + timedelta(days=discharge_days)) if (discharge_days and pid) else None,
                    notes=note,
                )
            )
        db.commit()

    # Seed Admission & BedAssignment records for any Occupied beds missing an active Admission
    if db.query(Admission).first() is None:
        occupied_beds = (
            db.query(HospitalBed)
            .filter(
                HospitalBed.status == BedStatus.OCCUPIED.value,
                HospitalBed.patient_id.isnot(None),
            )
            .all()
        )
        for ob in occupied_beds:
            adm = Admission(
                patient_id=ob.patient_id,
                doctor_id=first_doc.id if first_doc else None,
                bed_id=ob.id,
                ward_id=ob.ward_id,
                admission_reason=ob.notes or "[DEMO DATA] Inpatient ward admission",
                status=AdmissionStatus.ADMITTED.value,
                admission_date=ob.admitted_at or now,
                expected_discharge_date=ob.expected_discharge_date,
                notes="Initial seeded demo admission",
            )
            db.add(adm)
            db.flush()
            db.add(
                BedAssignment(
                    admission_id=adm.id,
                    bed_id=ob.id,
                    patient_id=ob.patient_id,
                    assigned_by_id=admin_user.id if admin_user else None,
                    action="Admitted",
                    assigned_at=ob.admitted_at or now,
                    notes="Seeded demo bed assignment",
                )
            )
        db.commit()
