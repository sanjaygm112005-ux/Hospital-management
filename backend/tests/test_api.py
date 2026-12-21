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
    assert len(depts.json()) == 5

    docs = client.get("/api/doctors/")
    assert docs.status_code == 200
    assert len(docs.json()) == 5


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
    doctor_id = doctors[0]["id"]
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
    doctor_token = _login(client, "aarav.sharma@medicare.demo", "Doctor@123")
    other_doctor_token = _login(client, "priya.nair@medicare.demo", "Doctor@123")

    # Patient cannot access admin stats or doctor availability endpoint
    assert client.get("/api/admin/stats", headers=_auth_headers(patient_token)).status_code == 403
    assert client.get("/api/staff/", headers=_auth_headers(patient_token)).status_code == 403

    # Patient books appointment with Dr. Aarav (doctor 1)
    doctors = client.get("/api/doctors/").json()
    aarav = next(d for d in doctors if d["email"] == "aarav.sharma@medicare.demo")
    target_date = _next_monday()
    slot = aarav["availability"]["slots"][1]

    appt = client.post(
        "/api/appointments/",
        headers=_auth_headers(patient_token),
        json={
            "doctor_id": aarav["id"],
            "appointment_date": target_date,
            "time_slot": slot,
            "reason": "Demo ECG follow up",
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
    assert stats.json()["counts"]["doctors"] == 5
    assert stats.json()["counts"]["patients"] == 10
    assert stats.json()["counts"]["departments"] == 5

    # Create department
    dept = client.post(
        "/api/departments/",
        headers=headers,
        json={"name": "Ophthalmology", "description": "Eye care & vision diagnostics"},
    )
    assert dept.status_code == 201
    dept_id = dept.json()["id"]

    # Create doctor in new department
    new_doc = client.post(
        "/api/doctors/",
        headers=headers,
        json={
            "name": "Dr. Kavita Sen (Demo)",
            "email": "kavita.sen@medicare.demo",
            "password": "Doctor@123",
            "phone": "+91-98100-99999",
            "department_id": dept_id,
            "specialization": "Ophthalmologist",
            "qualification": "MS (Ophthalmology)",
            "consultation_fee": 900.0,
        },
    )
    assert new_doc.status_code == 201, new_doc.text

    # Create staff member
    staff = client.post(
        "/api/staff/",
        headers=headers,
        json={
            "name": "Amitabh Roy (Demo)",
            "email": "amitabh.staff@medicare.demo",
            "designation": "Optometry Technician",
            "department_id": dept_id,
        },
    )
    assert staff.status_code == 201

    # Reports summary & CSV export
    report = client.get("/api/reports/summary", headers=headers)
    assert report.status_code == 200
    assert len(report.json()["department_breakdown"]) == 6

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
    # Public endpoints work without login and redact patient PII
    summary = client.get("/api/beds/summary")
    assert summary.status_code == 200, summary.text
    assert summary.json()["total_beds"] == 15
    assert summary.json()["available_beds"] >= 9

    public_beds = client.get("/api/beds/")
    assert public_beds.status_code == 200
    beds_list = public_beds.json()
    assert len(beds_list) == 15
    assert all(b["patient_name"] is None for b in beds_list)

    # Patients cannot create or assign beds
    patient_token = _login(client, "patient1@medicare.demo", "Patient@123")
    assert (
        client.post(
            "/api/beds/",
            headers=_auth_headers(patient_token),
            json={
                "bed_code": "ICU-999",
                "ward_name": "Test Ward",
                "ward_type": "ICU",
                "floor_wing": "Wing A",
                "daily_rate": 4000,
            },
        ).status_code
        == 403
    )

    # Admin creates a new bed and assigns it to Patient 1
    admin_token = _login(client, "admin@medicare.demo", "Admin@123")
    doctor_token = _login(client, "aarav.sharma@medicare.demo", "Doctor@123")

    created_bed = client.post(
        "/api/beds/",
        headers=_auth_headers(admin_token),
        json={
            "bed_code": "CCU-299",
            "ward_name": "Cardiac Care Unit (CCU)",
            "ward_type": "Cardiac",
            "floor_wing": "Wing A • Floor 2",
            "daily_rate": 3200.0,
            "notes": "Demo spare step-down bed",
        },
    )
    assert created_bed.status_code == 201, created_bed.text
    bed_id = created_bed.json()["id"]

    me_p1 = client.get("/api/auth/me", headers=_auth_headers(patient_token)).json()
    patient_id = me_p1["id"]

    # Doctor assigns bed to Patient 1
    assign = client.patch(
        f"/api/beds/{bed_id}/assign",
        headers=_auth_headers(doctor_token),
        json={"status": "Occupied", "patient_id": patient_id, "notes": "Overnight observation"},
    )
    assert assign.status_code == 200, assign.text
    assert assign.json()["status"] == "Occupied"
    assert assign.json()["patient_name"] == me_p1["name"]

    # Double-assigning an occupied bed to another patient returns 409 Conflict
    patients = client.get("/api/patients/", headers=_auth_headers(admin_token)).json()
    other_patient = next(p for p in patients if p["id"] != patient_id)
    conflict = client.patch(
        f"/api/beds/{bed_id}/assign",
        headers=_auth_headers(admin_token),
        json={"status": "Occupied", "patient_id": other_patient["id"]},
    )
    assert conflict.status_code == 409

    # Maintenance bed cannot be assigned directly
    maint_bed = next(b for b in beds_list if b["status"] == "Maintenance")
    maint_err = client.patch(
        f"/api/beds/{maint_bed['id']}/assign",
        headers=_auth_headers(admin_token),
        json={"status": "Occupied", "patient_id": patient_id},
    )
    assert maint_err.status_code == 400

    # Discharge bed back to Available, then delete it
    release = client.patch(
        f"/api/beds/{bed_id}/assign",
        headers=_auth_headers(doctor_token),
        json={"status": "Available"},
    )
    assert release.status_code == 200
    assert release.json()["status"] == "Available"
    assert release.json()["patient_id"] is None

    deleted = client.delete(f"/api/beds/{bed_id}", headers=_auth_headers(admin_token))
    assert deleted.status_code == 204
