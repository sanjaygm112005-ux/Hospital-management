from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models import (
    Appointment,
    AppointmentStatus,
    BedStatus,
    Bill,
    Department,
    Doctor,
    HospitalBed,
    MedicalRecord,
    PaymentStatus,
    Prescription,
    Staff,
    User,
    UserRole,
)
from app.services.auth_service import hash_password


def seed_demo_data(db: Session) -> None:
    """
    Populate the database with clearly labeled FICTIONAL demonstration data
    if no users exist yet. Safe to call repeatedly (idempotent).
    """
    if db.query(User).first() is not None:
        seed_hospital_beds(db)
        return

    # 1. One Admin (Demo)
    admin_user = User(
        name="System Administrator (Demo)",
        email="admin@medicare.demo",
        hashed_password=hash_password("Admin@123"),
        phone="+91-90000-00001",
        role=UserRole.ADMIN.value,
    )
    db.add(admin_user)

    # 2. Five Departments
    departments_data = [
        (
            "Cardiology",
            "Comprehensive cardiac diagnostics, preventive heart care, arrhythmia management, and non-invasive cardiovascular consultations.",
        ),
        (
            "Neurology",
            "Specialized evaluation and ongoing care for migraines, epilepsy, neuropathy, stroke recovery, and movement disorders.",
        ),
        (
            "Orthopedics",
            "Diagnosis and rehabilitation for joint pain, sports injuries, fractures, spine health, and musculoskeletal mobility.",
        ),
        (
            "Pediatrics",
            "Compassionate child and adolescent healthcare covering preventive wellness, immunizations, and developmental guidance.",
        ),
        (
            "Dermatology",
            "Clinical skin, hair, and nail care including allergy testing, acne therapy, and dermatological screening.",
        ),
    ]
    departments = {}
    for name, desc in departments_data:
        dept = Department(name=name, description=desc)
        db.add(dept)
        db.flush()
        departments[name] = dept

    # 3. Five Doctors (Fictional Demonstration Profiles)
    doctors_seed = [
        {
            "name": "Dr. Aarav Sharma (Demo)",
            "email": "aarav.sharma@medicare.demo",
            "phone": "+91-98100-10101",
            "department": "Cardiology",
            "specialization": "Senior Interventional Cardiologist",
            "qualification": "MD, DM (Cardiology), FACC",
            "consultation_fee": 1200.0,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "02:00 PM", "02:30 PM", "03:00 PM"],
                "experience_years": 14,
                "room_number": "Wing A - 204",
                "bio": "Fictional demo specialist focused on preventive cardiology, hypertension care, and ECG evaluation.",
            },
        },
        {
            "name": "Dr. Priya Nair (Demo)",
            "email": "priya.nair@medicare.demo",
            "phone": "+91-98100-10102",
            "department": "Neurology",
            "specialization": "Consultant Neurologist",
            "qualification": "MD, DM (Neurology)",
            "consultation_fee": 1100.0,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["09:30 AM", "10:00 AM", "11:00 AM", "11:30 AM", "03:00 PM", "03:30 PM", "04:00 PM"],
                "experience_years": 11,
                "room_number": "Wing B - 308",
                "bio": "Fictional demo neurologist experienced in chronic headache management and sleep neurology.",
            },
        },
        {
            "name": "Dr. Vikram Patel (Demo)",
            "email": "vikram.patel@medicare.demo",
            "phone": "+91-98100-10103",
            "department": "Orthopedics",
            "specialization": "Orthopedic & Sports Medicine Specialist",
            "qualification": "MS (Orthopedics), Fellowship in Arthroscopy",
            "consultation_fee": 950.0,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Sunday"],
                "slots": ["10:00 AM", "10:30 AM", "11:00 AM", "02:00 PM", "02:30 PM", "04:00 PM", "04:30 PM"],
                "experience_years": 12,
                "room_number": "Wing C - 105",
                "bio": "Fictional demo orthopedic specialist handling joint preservation, sports rehabilitation, and posture care.",
            },
        },
        {
            "name": "Dr. Meera Iyer (Demo)",
            "email": "meera.iyer@medicare.demo",
            "phone": "+91-98100-10104",
            "department": "Pediatrics",
            "specialization": "Lead Pediatrician",
            "qualification": "MD (Pediatrics), DCH",
            "consultation_fee": 800.0,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["09:00 AM", "09:30 AM", "10:30 AM", "11:00 AM", "11:30 AM", "04:00 PM", "04:30 PM"],
                "experience_years": 9,
                "room_number": "Wing A - 112",
                "bio": "Fictional demo pediatrician dedicated to child wellness, nutrition guidance, and preventive checkups.",
            },
        },
        {
            "name": "Dr. Rohan Deshmukh (Demo)",
            "email": "rohan.deshmukh@medicare.demo",
            "phone": "+91-98100-10105",
            "department": "Dermatology",
            "specialization": "Clinical Dermatologist",
            "qualification": "MD (Dermatology, Venereology & Leprosy)",
            "consultation_fee": 850.0,
            "availability": {
                "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
                "slots": ["10:00 AM", "10:30 AM", "11:30 AM", "02:00 PM", "02:30 PM", "03:30 PM", "04:00 PM"],
                "experience_years": 8,
                "room_number": "Wing B - 214",
                "bio": "Fictional demo dermatologist specializing in eczema, allergy diagnostics, and clinical skin wellness.",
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
            specialization=item["specialization"],
            qualification=item["qualification"],
            consultation_fee=item["consultation_fee"],
            availability=item["availability"],
        )
        db.add(doctor)
        db.flush()
        doctors.append(doctor)

    # 4. Ten Fictional Patients (Clearly labeled Demo)
    patient_pw = hash_password("Patient@123")
    fictional_patients_data = [
        ("Ananya Verma (Demo Patient)", "patient1@medicare.demo", "+91-98200-20001"),
        ("Siddharth Rao (Demo Patient)", "patient2@medicare.demo", "+91-98200-20002"),
        ("Kavya Menon (Demo Patient)", "patient3@medicare.demo", "+91-98200-20003"),
        ("Arjun Kulkarni (Demo Patient)", "patient4@medicare.demo", "+91-98200-20004"),
        ("Neha Gupta (Demo Patient)", "patient5@medicare.demo", "+91-98200-20005"),
        ("Karan Malhotra (Demo Patient)", "patient6@medicare.demo", "+91-98200-20006"),
        ("Sneha Joshi (Demo Patient)", "patient7@medicare.demo", "+91-98200-20007"),
        ("Rahul Bansal (Demo Patient)", "patient8@medicare.demo", "+91-98200-20008"),
        ("Divya Krishnan (Demo Patient)", "patient9@medicare.demo", "+91-98200-20009"),
        ("Aditya Chatterjee (Demo Patient)", "patient10@medicare.demo", "+91-98200-20010"),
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

    # 5. Sample Appointments, Prescriptions, Medical Records, and Bills
    today = date.today()
    # Pick weekday-safe dates (Mon-Fri) relative to today so demos match schedules cleanly
    def next_weekday(start: date, offset_days: int) -> date:
        candidate = start + timedelta(days=offset_days)
        while candidate.weekday() == 6:  # avoid Sunday unless needed
            candidate += timedelta(days=1)
        return candidate

    appointments_seed = [
        {
            "patient": patients[0],
            "doctor": doctors[0],
            "date": today - timedelta(days=5),
            "slot": "09:30 AM",
            "reason": "[Demo] Routine blood pressure and preventive heart checkup",
            "status": AppointmentStatus.COMPLETED.value,
            "bill_status": PaymentStatus.PAID.value,
            "payment_method": "UPI",
        },
        {
            "patient": patients[1],
            "doctor": doctors[1],
            "date": today - timedelta(days=3),
            "slot": "10:00 AM",
            "reason": "[Demo] Recurring tension headache consultation",
            "status": AppointmentStatus.COMPLETED.value,
            "bill_status": PaymentStatus.PAID.value,
            "payment_method": "Card",
        },
        {
            "patient": patients[2],
            "doctor": doctors[2],
            "date": next_weekday(today, 0),
            "slot": "10:30 AM",
            "reason": "[Demo] Mild knee stiffness after morning jogging",
            "status": AppointmentStatus.CONFIRMED.value,
            "bill_status": PaymentStatus.PAID.value,
            "payment_method": "Online",
        },
        {
            "patient": patients[0],
            "doctor": doctors[3],
            "date": next_weekday(today, 1),
            "slot": "09:00 AM",
            "reason": "[Demo] Annual pediatric wellness consultation",
            "status": AppointmentStatus.CONFIRMED.value,
            "bill_status": PaymentStatus.PENDING.value,
            "payment_method": "Pending",
        },
        {
            "patient": patients[3],
            "doctor": doctors[4],
            "date": next_weekday(today, 1),
            "slot": "10:00 AM",
            "reason": "[Demo] Seasonal dry skin and allergy evaluation",
            "status": AppointmentStatus.PENDING.value,
            "bill_status": PaymentStatus.PENDING.value,
            "payment_method": "Pending",
        },
        {
            "patient": patients[4],
            "doctor": doctors[0],
            "date": next_weekday(today, 2),
            "slot": "11:00 AM",
            "reason": "[Demo] Cholesterol screening follow-up",
            "status": AppointmentStatus.PENDING.value,
            "bill_status": PaymentStatus.PENDING.value,
            "payment_method": "Pending",
        },
        {
            "patient": patients[5],
            "doctor": doctors[2],
            "date": today - timedelta(days=1),
            "slot": "02:00 PM",
            "reason": "[Demo] Shoulder posture assessment (rescheduled)",
            "status": AppointmentStatus.CANCELLED.value,
            "bill_status": PaymentStatus.REFUNDED.value,
            "payment_method": "Card",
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

        bill = Bill(
            patient_id=item["patient"].id,
            appointment_id=appt.id,
            amount=item["doctor"].consultation_fee,
            payment_status=item["bill_status"],
            payment_method=item["payment_method"],
        )
        db.add(bill)

    # Sample Prescriptions for the 2 completed demo appointments
    db.add(
        Prescription(
            appointment_id=created_appointments[0].id,
            doctor_id=doctors[0].id,
            patient_id=patients[0].id,
            diagnosis="[Fictional Demo Record] Mild borderline elevated blood pressure — lifestyle counseling provided.",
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
            instructions="Fictional academic demonstration entry only — not real medical advice. Maintain regular walking and balanced low-sodium meals.",
        )
    )
    db.add(
        Prescription(
            appointment_id=created_appointments[1].id,
            doctor_id=doctors[1].id,
            patient_id=patients[1].id,
            diagnosis="[Fictional Demo Record] Episodic tension-type headache associated with screen fatigue.",
            medicines=[
                {
                    "name": "Demo Vitamin B-Complex Tablet",
                    "dosage": "1 tablet",
                    "frequency": "Once daily in morning",
                    "duration": "21 days",
                }
            ],
            instructions="Fictional academic demonstration entry only — practice 20-20-20 eye breaks and regular hydration.",
        )
    )

    # Sample Medical Records
    db.add(
        MedicalRecord(
            patient_id=patients[0].id,
            doctor_id=doctors[0].id,
            record_title="[Demo] Baseline Preventive ECG & Vitals Summary",
            record_description="Fictional demonstration record: Resting heart rate 72 bpm, normal sinus rhythm observed during mock academic screening.",
        )
    )
    db.add(
        MedicalRecord(
            patient_id=patients[1].id,
            doctor_id=doctors[1].id,
            record_title="[Demo] Neurological Consultation Note",
            record_description="Fictional demonstration record: Normal neurological screening; recommended sleep hygiene and ergonomics review.",
        )
    )
    db.add(
        MedicalRecord(
            patient_id=patients[2].id,
            doctor_id=doctors[2].id,
            record_title="[Demo] Knee Mobility Assessment",
            record_description="Fictional demonstration record: Full range of motion noted; recommended warm-up stretches prior to running.",
        )
    )

    # Sample Hospital Staff
    staff_seed = [
        ("Sunita Kulkarni (Demo)", "sunita.staff@medicare.demo", "Head Nurse - Cardiology", departments["Cardiology"].id),
        ("Rajesh Nair (Demo)", "rajesh.staff@medicare.demo", "Neurodiagnostic Technician", departments["Neurology"].id),
        ("Pooja Hegde (Demo)", "pooja.staff@medicare.demo", "Senior Physiotherapist", departments["Orthopedics"].id),
        ("Manoj Verma (Demo)", "manoj.staff@medicare.demo", "Pediatric Care Coordinator", departments["Pediatrics"].id),
        ("Shreya Sen (Demo)", "shreya.staff@medicare.demo", "Front Desk & Billing Officer", departments["Dermatology"].id),
    ]
    for s_name, s_email, s_desig, s_dept in staff_seed:
        db.add(
            Staff(
                name=s_name,
                email=s_email,
                designation=s_desig,
                department_id=s_dept,
            )
        )

    db.commit()
    seed_hospital_beds(db)


def seed_hospital_beds(db: Session) -> None:
    """
    Idempotently seed hospital ward & bed facility data if no beds exist yet.
    Safe to run against existing Neon PostgreSQL databases without touching users.
    """
    if db.query(HospitalBed).first() is not None:
        return

    dept_by_name = {d.name: d.id for d in db.query(Department).all()}
    patient_by_email = {
        u.email: u.id
        for u in db.query(User).filter(User.role == UserRole.PATIENT.value).all()
    }
    now = datetime.now(timezone.utc)

    beds_seed = [
        {
            "bed_code": "ICU-101",
            "ward_name": "Intensive Care Unit (ICU)",
            "ward_type": "ICU",
            "department_id": dept_by_name.get("Cardiology"),
            "floor_wing": "Wing A • Floor 3",
            "daily_rate": 4500.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Ventilator & multiparameter monitor ready",
        },
        {
            "bed_code": "ICU-102",
            "ward_name": "Intensive Care Unit (ICU)",
            "ward_type": "ICU",
            "department_id": dept_by_name.get("Cardiology"),
            "floor_wing": "Wing A • Floor 3",
            "daily_rate": 4500.0,
            "status": BedStatus.OCCUPIED.value if patient_by_email.get("patient2@medicare.demo") else BedStatus.AVAILABLE.value,
            "patient_id": patient_by_email.get("patient2@medicare.demo"),
            "admitted_at": now - timedelta(days=1) if patient_by_email.get("patient2@medicare.demo") else None,
            "notes": "24/7 telemetry & central oxygen line active (Demo)",
        },
        {
            "bed_code": "ICU-103",
            "ward_name": "Intensive Care Unit (ICU)",
            "ward_type": "ICU",
            "department_id": dept_by_name.get("Neurology"),
            "floor_wing": "Wing A • Floor 3",
            "daily_rate": 4500.0,
            "status": BedStatus.MAINTENANCE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Scheduled biomedical sensor calibration",
        },
        {
            "bed_code": "CRD-201",
            "ward_name": "Cardiac Care Unit (CCU)",
            "ward_type": "Cardiac",
            "department_id": dept_by_name.get("Cardiology"),
            "floor_wing": "Wing A • Floor 2",
            "daily_rate": 3200.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Continuous ECG step-down monitoring bed",
        },
        {
            "bed_code": "CRD-202",
            "ward_name": "Cardiac Care Unit (CCU)",
            "ward_type": "Cardiac",
            "department_id": dept_by_name.get("Cardiology"),
            "floor_wing": "Wing A • Floor 2",
            "daily_rate": 3200.0,
            "status": BedStatus.OCCUPIED.value if patient_by_email.get("patient5@medicare.demo") else BedStatus.AVAILABLE.value,
            "patient_id": patient_by_email.get("patient5@medicare.demo"),
            "admitted_at": now - timedelta(hours=18) if patient_by_email.get("patient5@medicare.demo") else None,
            "notes": "Preventive cardiac telemetry observation (Demo)",
        },
        {
            "bed_code": "GEN-301",
            "ward_name": "General Medicine Ward",
            "ward_type": "General",
            "department_id": None,
            "floor_wing": "Wing B • Floor 1",
            "daily_rate": 1200.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Semi-private bed with wall oxygen outlet",
        },
        {
            "bed_code": "GEN-302",
            "ward_name": "General Medicine Ward",
            "ward_type": "General",
            "department_id": None,
            "floor_wing": "Wing B • Floor 1",
            "daily_rate": 1200.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Semi-private recovery bed with nurse call button",
        },
        {
            "bed_code": "GEN-303",
            "ward_name": "General Medicine Ward",
            "ward_type": "General",
            "department_id": dept_by_name.get("Neurology"),
            "floor_wing": "Wing B • Floor 1",
            "daily_rate": 1200.0,
            "status": BedStatus.OCCUPIED.value if patient_by_email.get("patient4@medicare.demo") else BedStatus.AVAILABLE.value,
            "patient_id": patient_by_email.get("patient4@medicare.demo"),
            "admitted_at": now - timedelta(hours=10) if patient_by_email.get("patient4@medicare.demo") else None,
            "notes": "Overnight migraine observation stay (Demo)",
        },
        {
            "bed_code": "GEN-304",
            "ward_name": "General Medicine Ward",
            "ward_type": "General",
            "department_id": dept_by_name.get("Dermatology"),
            "floor_wing": "Wing B • Floor 1",
            "daily_rate": 1500.0,
            "status": BedStatus.RESERVED.value if patient_by_email.get("patient6@medicare.demo") else BedStatus.AVAILABLE.value,
            "patient_id": patient_by_email.get("patient6@medicare.demo"),
            "admitted_at": None,
            "notes": "Reserved for scheduled morning day-care procedure (Demo)",
        },
        {
            "bed_code": "PED-401",
            "ward_name": "Pediatric Care Ward",
            "ward_type": "Pediatric",
            "department_id": dept_by_name.get("Pediatrics"),
            "floor_wing": "Wing A • Floor 1",
            "daily_rate": 1800.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Child-safe crib/bed with parent attendant recliner",
        },
        {
            "bed_code": "PED-402",
            "ward_name": "Pediatric Care Ward",
            "ward_type": "Pediatric",
            "department_id": dept_by_name.get("Pediatrics"),
            "floor_wing": "Wing A • Floor 1",
            "daily_rate": 1800.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Pediatric observation & nebulizer unit ready",
        },
        {
            "bed_code": "ORT-501",
            "ward_name": "Orthopedic Recovery Ward",
            "ward_type": "Orthopedic",
            "department_id": dept_by_name.get("Orthopedics"),
            "floor_wing": "Wing C • Floor 1",
            "daily_rate": 2200.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Motorized orthopedic traction recovery bed",
        },
        {
            "bed_code": "ORT-502",
            "ward_name": "Orthopedic Recovery Ward",
            "ward_type": "Orthopedic",
            "department_id": dept_by_name.get("Orthopedics"),
            "floor_wing": "Wing C • Floor 1",
            "daily_rate": 2200.0,
            "status": BedStatus.OCCUPIED.value if patient_by_email.get("patient3@medicare.demo") else BedStatus.AVAILABLE.value,
            "patient_id": patient_by_email.get("patient3@medicare.demo"),
            "admitted_at": now - timedelta(days=2) if patient_by_email.get("patient3@medicare.demo") else None,
            "notes": "Post-arthroscopy mobility rehab monitoring (Demo)",
        },
        {
            "bed_code": "EMG-001",
            "ward_name": "Emergency & Trauma Bay",
            "ward_type": "Emergency",
            "department_id": None,
            "floor_wing": "Wing A • Ground Floor",
            "daily_rate": 2500.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "Rapid triage stabilization & crash-cart bay ready",
        },
        {
            "bed_code": "EMG-002",
            "ward_name": "Emergency & Trauma Bay",
            "ward_type": "Emergency",
            "department_id": None,
            "floor_wing": "Wing A • Ground Floor",
            "daily_rate": 2500.0,
            "status": BedStatus.AVAILABLE.value,
            "patient_id": None,
            "admitted_at": None,
            "notes": "24/7 emergency observation stretcher bed",
        },
    ]

    for item in beds_seed:
        db.add(HospitalBed(**item))
    db.commit()
