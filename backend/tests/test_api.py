from datetime import date, timedelta


def _next_monday() -> str:
    today = date.today()
    days_ahead = (0 - today.weekday()) % 7
    if days_ahead == 0:
        days_ahead = 7
    return (today + timedelta(days=days_ahead)).isoformat()


def _login(client, email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_public_listings(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

    depts = client.get("/api/departments/")
    assert depts.status_code == 200
    assert len(depts.json()) == 6

    docs = client.get("/api/doctors/")
    assert docs.status_code == 200
    assert len(docs.json()) == 7

    # Unverified doctor masks consultation_fee and availability slots for public viewers
    pending_doc = next(d for d in docs.json() if not d["is_verified"])
    assert pending_doc["consultation_fee"] is None
    assert pending_doc["availability"]["slots"] == []
    assert pending_doc["hospital_name"] == "Bapuji Hospital, Davangere"


def test_patient_registration_and_login(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Test Demo Patient",
            "email": "newpatient@medicare.demo",
            "password": "Password@123",
            "phone": "+91-99999-11111",
        },
    )
    assert reg.status_code == 201, reg.text
    data = reg.json()
    assert data["user"]["role"] == "patient"
    assert "access_token" in data

    # Duplicate email blocked
    dup = client.post(
        "/api/auth/register",
        json={
            "name": "Duplicate",
            "email": "newpatient@medicare.demo",
            "password": "Password@123",
        },
    )
    assert dup.status_code == 409

    # Login succeeds
    token = _login(client, "newpatient@medicare.demo", "Password@123")
    me = client.get("/api/auth/me", headers=_auth_headers(token))
    assert me.status_code == 200
    assert me.json()["email"] == "newpatient@medicare.demo"


def test_password_policy_validation(client):
    weak_passwords = [
        "short@1A",       # 8 chars? wait: len("short@1A") == 8, let's test < 8:
        "Ab1@xyz",        # too short (< 8)
        "alllower@123",   # missing uppercase
        "ALLUPPER@123",   # missing lowercase
        "NoNumber@Here",  # missing digit
        "NoSpecial123A",  # missing special character
    ]
    for idx, pw in enumerate(weak_passwords[1:]):
        res = client.post(
            "/api/auth/register",
            json={
                "name": "Weak PW User",
                "email": f"weak{idx}@medicare.demo",
                "password": pw,
            },
        )
        assert res.status_code == 422, f"Expected 422 for weak password {pw}, got {res.status_code}"


def test_appointment_booking_double_booking_and_cancellation(client):
    patient1_token = _login(client, "patient1@medicare.demo", "Patient@123")
    patient2_token = _login(client, "patient2@medicare.demo", "Patient@123")

    doctors = client.get("/api/doctors/").json()
    verified_doc = next(d for d in doctors if d["is_verified"])
    doctor_id = verified_doc["id"]
    target_date = _next_monday()

    # Check availability
    avail_res = client.get(f"/api/doctors/{doctor_id}/availability?target_date={target_date}")
    assert avail_res.status_code == 200
    avail_data = avail_res.json()
    assert avail_data["is_working_day"] is True
    slot = avail_data["available_slots"][0]

    # Patient 1 books slot
    book_res = client.post(
        "/api/appointments/",
        headers=_auth_headers(patient1_token),
        json={
            "doctor_id": doctor_id,
            "appointment_date": target_date,
            "time_slot": slot,
            "reason": "Demo chest wellness checkup",
        },
    )
    assert book_res.status_code == 201, book_res.text
    appt_id = book_res.json()["id"]
    assert book_res.json()["status"] == "Pending"

    # Patient 2 tries same doctor, date, and slot -> 409 Conflict
    double_book = client.post(
        "/api/appointments/",
        headers=_auth_headers(patient2_token),
        json={
            "doctor_id": doctor_id,
            "appointment_date": target_date,
            "time_slot": slot,
            "reason": "Double booking attempt",
        },
    )
    assert double_book.status_code == 409

    # Slot no longer listed in available_slots
    avail_after = client.get(f"/api/doctors/{doctor_id}/availability?target_date={target_date}").json()
    assert slot not in avail_after["available_slots"]
    assert slot in avail_after["booked_slots"]

    # Patient 2 cannot cancel Patient 1's appointment
    forbidden_cancel = client.patch(
        f"/api/appointments/{appt_id}/status",
        headers=_auth_headers(patient2_token),
        json={"status": "Cancelled"},
    )
    assert forbidden_cancel.status_code == 403

    # Patient 1 reschedules to second available slot -> old slot opens, new slot locks
    new_slot = avail_data["available_slots"][1]
    resched_res = client.patch(
        f"/api/appointments/{appt_id}/reschedule",
        headers=_auth_headers(patient1_token),
        json={"appointment_date": target_date, "time_slot": new_slot},
    )
    assert resched_res.status_code == 200, resched_res.text
    assert resched_res.json()["time_slot"] == new_slot

    avail_resched = client.get(f"/api/doctors/{doctor_id}/availability?target_date={target_date}").json()
    assert slot in avail_resched["available_slots"]
    assert new_slot not in avail_resched["available_slots"]

    # Patient 1 cancels own appointment -> frees slot
    cancel_res = client.patch(
        f"/api/appointments/{appt_id}/status",
        headers=_auth_headers(patient1_token),
        json={"status": "Cancelled"},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Cancelled"

    avail_reopened = client.get(f"/api/doctors/{doctor_id}/availability?target_date={target_date}").json()
    assert new_slot in avail_reopened["available_slots"]


def test_role_based_access_and_doctor_workflow(client):
    patient_token = _login(client, "patient1@medicare.demo", "Patient@123")
    doctor_token = _login(client, "medicine.hod@bapuji.demo", "Doctor@123")
    other_doctor_token = _login(client, "surgery.hod@bapuji.demo", "Doctor@123")

    # Patient cannot access admin stats or staff endpoint
    assert client.get("/api/admin/stats", headers=_auth_headers(patient_token)).status_code == 403
    assert client.get("/api/staff/", headers=_auth_headers(patient_token)).status_code == 403

    # Patient books appointment with Dr. Harisha E. J. (General Medicine HOD)
    doctors = client.get("/api/doctors/").json()
    hod_med = next(d for d in doctors if d["email"] == "medicine.hod@bapuji.demo")
    target_date = _next_monday()
    slot = hod_med["availability"]["slots"][1]

    appt = client.post(
        "/api/appointments/",
        headers=_auth_headers(patient_token),
        json={
            "doctor_id": hod_med["id"],
            "appointment_date": target_date,
            "time_slot": slot,
            "reason": "Demo outpatient wellness checkup",
        },
    ).json()

    # Other doctor cannot confirm or prescribe for Dr. Aarav's appointment
    assert (
        client.patch(
            f"/api/appointments/{appt['id']}/status",
            headers=_auth_headers(other_doctor_token),
            json={"status": "Confirmed"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/prescriptions/",
            headers=_auth_headers(other_doctor_token),
            json={
                "appointment_id": appt["id"],
                "diagnosis": "Unauthorized",
                "medicines": [{"name": "X", "dosage": "1", "frequency": "1", "duration": "1"}],
            },
        ).status_code
        == 403
    )

    # Dr. Aarav confirms appointment, creates prescription, and adds consultation record
    confirm = client.patch(
        f"/api/appointments/{appt['id']}/status",
        headers=_auth_headers(doctor_token),
        json={"status": "Confirmed"},
    )
    assert confirm.status_code == 200
    assert confirm.json()["status"] == "Confirmed"

    rx = client.post(
        "/api/prescriptions/",
        headers=_auth_headers(doctor_token),
        json={
            "appointment_id": appt["id"],
            "diagnosis": "Demo normal cardiac rhythm",
            "medicines": [
                {
                    "name": "Demo Vitamin D3",
                    "dosage": "1000 IU",
                    "frequency": "Once daily",
                    "duration": "30 days",
                }
            ],
            "instructions": "Demo follow-up in 4 weeks.",
        },
    )
    assert rx.status_code == 201, rx.text

    record = client.post(
        "/api/medical-records/",
        headers=_auth_headers(doctor_token),
        json={
            "patient_id": appt["patient_id"],
            "record_title": "Demo Consultation Summary",
            "record_description": "Vitals stable during demonstration visit.",
        },
    )
    assert record.status_code == 201, record.text

    # Patient pays their pending bill
    bills = client.get("/api/billing/", headers=_auth_headers(patient_token)).json()
    pending_bill = next(b for b in bills if b["appointment_id"] == appt["id"])
    assert pending_bill["payment_status"] == "Pending"

    paid = client.post(
        f"/api/billing/{pending_bill['id']}/pay",
        headers=_auth_headers(patient_token),
        json={"payment_method": "UPI"},
    )
    assert paid.status_code == 200
    assert paid.json()["payment_status"] == "Paid"
    assert paid.json()["payment_method"] == "UPI"


def test_admin_management_and_reports(client):
    admin_token = _login(client, "admin@medicare.demo", "Admin@123")
    headers = _auth_headers(admin_token)

    stats = client.get("/api/admin/stats", headers=headers)
    assert stats.status_code == 200
    assert stats.json()["counts"]["doctors"] == 7
    assert stats.json()["counts"]["verified_doctors"] == 6
    assert stats.json()["counts"]["patients"] == 6
    assert stats.json()["counts"]["departments"] == 6
    assert stats.json()["counts"]["beds_total"] == 20

    # Create department
    dept = client.post(
        "/api/departments/",
        headers=headers,
        json={"name": "Ophthalmology", "description": "Eye care & vision diagnostics"},
    )
    assert dept.status_code == 201
    dept_id = dept.json()["id"]

    # Create unverified doctor -> verify -> deactivate -> reactivate
    new_doc = client.post(
        "/api/doctors/",
        headers=headers,
        json={
            "name": "Demo Faculty Test Profile",
            "email": "ophth.demo@bapuji.demo",
            "password": "Doctor@123",
            "phone": "+91-8192-253850",
            "department_id": dept_id,
            "hospital_name": "Bapuji Hospital, Davangere",
            "specialization": "Ophthalmology Consultant (Demo)",
            "qualification": "DEMO DATA",
            "experience_years": 5,
            "consultation_fee": 300.0,
            "is_verified": False,
        },
    )
    assert new_doc.status_code == 201, new_doc.text
    doc_id = new_doc.json()["id"]

    # Unverified doctor slots blocked from public availability & booking
    assert client.get(f"/api/doctors/{doc_id}/availability?target_date={_next_monday()}").status_code == 400

    verified = client.patch(
        f"/api/doctors/{doc_id}/verify",
        headers=headers,
        json={"is_verified": True, "verification_source": "Verified by Admin"},
    )
    assert verified.status_code == 200
    assert verified.json()["is_verified"] is True
    assert client.get(f"/api/doctors/{doc_id}/availability?target_date={_next_monday()}").status_code == 200

    deactivated = client.patch(
        f"/api/doctors/{doc_id}/status",
        headers=headers,
        json={"is_active": False},
    )
    assert deactivated.status_code == 200
    assert deactivated.json()["is_active"] is False
    assert client.get(f"/api/doctors/{doc_id}").status_code == 404

    reactivated = client.patch(
        f"/api/doctors/{doc_id}/status",
        headers=headers,
        json={"is_active": True},
    )
    assert reactivated.status_code == 200

    # Create staff member
    staff = client.post(
        "/api/staff/",
        headers=headers,
        json={
            "name": "Demo Nursing Staff",
            "email": "nurse.demo@bapuji.demo",
            "designation": "Ward Nurse",
            "department_id": dept_id,
        },
    )
    assert staff.status_code == 201

    # Reports summary & CSV export
    report = client.get("/api/reports/summary", headers=headers)
    assert report.status_code == 200
    assert len(report.json()["department_breakdown"]) == 7

    csv_res = client.get("/api/reports/export/appointments.csv", headers=headers)
    assert csv_res.status_code == 200
    assert "Appointment ID" in csv_res.text


def test_pharmacy_formulary_lookup(client):
    # Requires authentication
    assert client.get("/api/pharmacy/formulary").status_code == 401

    patient_token = _login(client, "patient1@medicare.demo", "Patient@123")
    headers = _auth_headers(patient_token)

    all_res = client.get("/api/pharmacy/formulary", headers=headers)
    assert all_res.status_code == 200, all_res.text
    payload = all_res.json()
    assert payload["educational_demo_only"] is True
    assert "Not Medical Advice" in payload["disclaimer"]
    assert len(payload["items"]) >= 5
    assert len(payload["categories"]) >= 3

    # Search filter matches seeded medicine reference
    search_res = client.get("/api/pharmacy/formulary?search=Omega", headers=headers)
    assert search_res.status_code == 200
    matched = search_res.json()["items"]
    assert len(matched) == 1
    assert "Omega-3" in matched[0]["name"]

    # Category filter narrows results accurately
    cat_res = client.get(
        "/api/pharmacy/formulary?category=Hydration%20%26%20Electrolytes",
        headers=headers,
    )
    assert cat_res.status_code == 200
    assert len(cat_res.json()["items"]) == 1
    assert cat_res.json()["items"][0]["id"] == "FORM-002"


def test_hospital_beds_and_ward_allocation(client):
    # Public endpoints work without login, include demo disclaimer, and redact patient PII
    summary = client.get("/api/beds/summary")
    assert summary.status_code == 200, summary.text
    sum_data = summary.json()
    assert sum_data["is_demo_data"] is True
    assert "Bapuji Hospital" in sum_data["hospital_name"]
    assert sum_data["total_beds"] == 20
    assert sum_data["icu_total"] == 4
    assert sum_data["general_ward_total"] == 6
    assert sum_data["private_room_total"] == 3
    assert sum_data["semi_private_room_total"] == 4
    assert sum_data["emergency_total"] == 3

    public_beds = client.get("/api/beds/")
    assert public_beds.status_code == 200
    beds_list = public_beds.json()
    assert len(beds_list) == 20
    assert all(b["patient_name"] is None for b in beds_list)

    # Patients cannot create or assign beds
    patient_token = _login(client, "patient1@medicare.demo", "Patient@123")
    assert (
        client.post(
            "/api/beds/",
            headers=_auth_headers(patient_token),
            json={
                "bed_code": "ICU-999",
                "ward_name": "Intensive Care Unit (ICU)",
                "ward_type": "ICU",
                "bed_category": "ICU",
                "floor_wing": "Main Block",
                "daily_rate": 4500,
            },
        ).status_code
        == 403
    )

    # Admin creates two beds, admits patient1, transfers patient1, and discharges
    admin_token = _login(client, "admin@medicare.demo", "Admin@123")
    doctor_token = _login(client, "medicine.hod@bapuji.demo", "Doctor@123")

    created_bed = client.post(
        "/api/beds/",
        headers=_auth_headers(admin_token),
        json={
            "bed_code": "PVT-901",
            "ward_name": "Private Room Ward",
            "ward_type": "Private Room",
            "bed_category": "Private Room",
            "floor_wing": "Special Ward Block • Floor 2",
            "daily_rate": 3200.0,
            "notes": "[DEMO DATA] Spare private room",
        },
    )
    assert created_bed.status_code == 201, created_bed.text
    bed_id = created_bed.json()["id"]

    spare_bed = client.post(
        "/api/beds/",
        headers=_auth_headers(admin_token),
        json={
            "bed_code": "SEM-902",
            "ward_name": "Semi-Private Room Ward",
            "ward_type": "Semi-Private Room",
            "bed_category": "Semi-Private Room",
            "floor_wing": "Special Ward Block • Floor 1",
            "daily_rate": 1800.0,
        },
    )
    assert spare_bed.status_code == 201
    spare_bed_id = spare_bed.json()["id"]

    me_p1 = client.get("/api/auth/me", headers=_auth_headers(patient_token)).json()
    patient_id = me_p1["id"]

    # Admin/Doctor admits patient1 to PVT-901
    assign = client.patch(
        f"/api/beds/{bed_id}/assign",
        headers=_auth_headers(admin_token),
        json={
            "status": "Occupied",
            "patient_id": patient_id,
            "admission_reason": "Demo observation admission",
            "expected_discharge_date": _next_monday(),
            "notes": "Monitoring vitals",
        },
    )
    assert assign.status_code == 200, assign.text
    assert assign.json()["status"] == "Occupied"
    assert assign.json()["patient_name"] == me_p1["name"]

    # Patient sees their own admission record via role-based /admissions
    my_adm = client.get("/api/beds/admissions", headers=_auth_headers(patient_token))
    assert my_adm.status_code == 200
    assert any(a["bed_code"] == "PVT-901" and a["status"] == "Admitted" for a in my_adm.json())

    # Double-assigning an occupied bed to another patient returns 409 Conflict
    patients = client.get("/api/patients/", headers=_auth_headers(admin_token)).json()
    other_patient = next(p for p in patients if p["id"] != patient_id)
    conflict = client.patch(
        f"/api/beds/{bed_id}/assign",
        headers=_auth_headers(admin_token),
        json={"status": "Occupied", "patient_id": other_patient["id"]},
    )
    assert conflict.status_code == 409

    # Transfer patient1 from PVT-901 to SEM-902
    transfer = client.post(
        "/api/beds/transfer",
        headers=_auth_headers(admin_token),
        json={"from_bed_id": bed_id, "to_bed_id": spare_bed_id, "notes": "Step-down transfer"},
    )
    assert transfer.status_code == 200, transfer.text
    assert transfer.json()["bed_code"] == "SEM-902"
    assert transfer.json()["status"] == "Occupied"

    # Old bed PVT-901 automatically became Available
    all_after_transfer = client.get("/api/beds/", headers=_auth_headers(admin_token)).json()
    old_bed_state = next(b for b in all_after_transfer if b["id"] == bed_id)
    assert old_bed_state["status"] == "Available"
    assert old_bed_state["patient_id"] is None

    # Under Maintenance bed cannot be assigned directly
    maint_bed = next(b for b in beds_list if b["status"] == "Under Maintenance")
    maint_err = client.patch(
        f"/api/beds/{maint_bed['id']}/assign",
        headers=_auth_headers(admin_token),
        json={"status": "Occupied", "patient_id": patient_id},
    )
    assert maint_err.status_code == 400

    # Discharge SEM-902 -> automatically marks bed Available and closes admission
    discharge = client.post(f"/api/beds/{spare_bed_id}/discharge", headers=_auth_headers(doctor_token))
    assert discharge.status_code == 200
    assert discharge.json()["status"] == "Available"
    assert discharge.json()["patient_id"] is None

    # Admin bed occupancy report & ward capacity update
    report = client.get("/api/beds/report", headers=_auth_headers(admin_token))
    assert report.status_code == 200
    assert report.json()["is_demo_data"] is True

    wards = client.get("/api/beds/wards").json()
    ward_upd = client.patch(
        f"/api/beds/wards/{wards[0]['id']}",
        headers=_auth_headers(admin_token),
        json={"total_capacity": wards[0]["total_capacity"] + 1},
    )
    assert ward_upd.status_code == 200

    assert client.delete(f"/api/beds/{bed_id}", headers=_auth_headers(admin_token)).status_code == 204
    assert client.delete(f"/api/beds/{spare_bed_id}", headers=_auth_headers(admin_token)).status_code == 204


def test_queue_notification_one_person_before(client):
    p1_token = _login(client, "patient1@medicare.demo", "Patient@123")
    p2_token = _login(client, "patient2@medicare.demo", "Patient@123")
    p3_token = _login(client, "patient3@medicare.demo", "Patient@123")
    doc_token = _login(client, "medicine.hod@bapuji.demo", "Doctor@123")

    doctors = client.get("/api/doctors/").json()
    hod = next(d for d in doctors if d["email"] == "medicine.hod@bapuji.demo")
    target_date = _next_monday()
    slots = hod["availability"]["slots"]

    # Patient 1 takes slot 0, Patient 2 takes slot 1 (1 person before P2!), Patient 3 takes slot 2
    a1 = client.post(
        "/api/appointments/",
        headers=_auth_headers(p1_token),
        json={"doctor_id": hod["id"], "appointment_date": target_date, "time_slot": slots[0], "reason": "Queue #1"},
    )
    assert a1.status_code == 201
    assert a1.json()["patients_ahead"] == 0

    a2 = client.post(
        "/api/appointments/",
        headers=_auth_headers(p2_token),
        json={"doctor_id": hod["id"], "appointment_date": target_date, "time_slot": slots[1], "reason": "Queue #2"},
    )
    assert a2.status_code == 201
    assert a2.json()["patients_ahead"] == 1

    # Patient 2 immediately receives "1 Person Ahead of You" notification on booking
    p2_notifs = client.get("/api/notifications/", headers=_auth_headers(p2_token)).json()
    assert p2_notifs["unread_count"] >= 1
    assert any(n["notification_type"] == "one_person_before" for n in p2_notifs["items"])

    a3 = client.post(
        "/api/appointments/",
        headers=_auth_headers(p3_token),
        json={"doctor_id": hod["id"], "appointment_date": target_date, "time_slot": slots[2], "reason": "Queue #3"},
    )
    assert a3.status_code == 201
    assert a3.json()["patients_ahead"] == 2

    # Doctor marks Patient 1 Completed -> Patient 2 gets "turn_next" AND Patient 3 gets "one_person_before"!
    comp = client.patch(
        f"/api/appointments/{a1.json()['id']}/status",
        headers=_auth_headers(doc_token),
        json={"status": "Completed"},
    )
    assert comp.status_code == 200

    p2_after = client.get("/api/notifications/", headers=_auth_headers(p2_token)).json()
    assert any(n["notification_type"] == "turn_next" for n in p2_after["items"])

    p3_after = client.get("/api/notifications/", headers=_auth_headers(p3_token)).json()
    assert any(n["notification_type"] == "one_person_before" for n in p3_after["items"])

    # Mark all read works
    assert client.post("/api/notifications/read-all", headers=_auth_headers(p2_token)).status_code == 200
    assert client.get("/api/notifications/", headers=_auth_headers(p2_token)).json()["unread_count"] == 0
