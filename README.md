# MediCare — Bapuji Hospital, Davangere HMS (SEPM Academic Project)

> **Academic & Data Accuracy Notice:** MediCare is a Software Engineering and Project Management (SEPM) academic project tailored exclusively for **Bapuji Hospital, Davangere, Karnataka** (attached to J.J.M. Medical College). This application is **not connected to Bapuji Hospital's live clinical systems**. Institutional details and faculty names reference `jjmmc.org`; all patient accounts, appointments, OPD fees, prescriptions, bills, and inpatient bed availability counts are clearly labeled **DEMO DATA**.

---

## 1. Introduction

**MediCare** is a full-stack, role-based Hospital Management System designed to streamline outpatient scheduling, clinical documentation, digital prescriptions, billing workflows, and hospital administration. Built with a decoupled **React + TypeScript + Tailwind CSS** frontend, a modular **FastAPI + SQLAlchemy** backend, and **Neon PostgreSQL** persistence, MediCare demonstrates production-grade software engineering practices tailored for an academic SEPM evaluation.

---

## 2. Problem Statement

Traditional paper-based or fragmented hospital workflows suffer from:
- **Appointment double-booking** and manual schedule conflicts across departments.
- **Siloed patient records**, making prescriptions, consultation notes, and billing difficult to track across visits.
- **Lack of role isolation**, increasing the risk of unauthorized access to sensitive patient information.
- **Delayed administrative reporting** on doctor workload, department utilization, and pending consultation dues.

MediCare solves these challenges through a unified, database-enforced scheduling engine and strict Role-Based Access Control (RBAC).

---

## 3. Objectives

1. Provide a clean, responsive healthcare portal for public visitors, patients, doctors, and administrators—including a searchable **Help Center (`/help`)**.
2. Enforce **zero double-booking** for doctor time slots using both application validation and PostgreSQL partial unique indexing, plus self-service **appointment rescheduling**.
3. Protect sensitive medical records using **bcrypt** password hashing, **JWT** role-based authorization (`patient`, `doctor`, `admin`), and a **strong password policy** (minimum 8 characters with 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character).
4. Automate consultation billing upon appointment booking, support status lifecycle transitions (`Pending` → `Confirmed` → `Completed` / `Cancelled`), and provide **print-ready PDF/print layouts** for visit slips, prescriptions, consultation summaries, and receipts.
5. Deliver real-time administrative analytics charts, exportable CSV operational reports, and an **Admin-only SEPM Blueprint** (`/admin/sepm-blueprint`) showcasing the Waterfall SDLC and visual ER diagram.

---

## 4. Functional Requirements

| Role | Functional Capabilities |
| :--- | :--- |
| **Public Visitor** | View hospital overview with live specialist unit filtering, browse departments and doctors, check **live Ward & Bed Facility availability (`/beds`)**, inspect doctor schedules and fees, check live slot availability, register as a patient (with live password strength validation), search the **Help Center (`/help`)**, and submit contact inquiries. |
| **Patient** | Register/log in, book appointments, **reschedule** eligible (`Pending`/`Confirmed`) visits to open slots, cancel eligible visits, print **Outpatient Visit Slips** (with QR verification pass), view and print **Digital Prescriptions**, search prescribed items & the educational **Hospital Formulary Reference (`Medicine Lookup`)**, inspect ward/bed availability, view medical reports, pay pending bills and print **Official Receipts**, and manage profile/password. |
| **Doctor** | Secure login, view/search/filter assigned appointments, confirm/complete/cancel visits, manage weekly working days and daily time slots, admit/discharge patients on the **Ward & Bed Allocation Board**, view assigned patient profiles, create and print **Consultation Summaries**, and issue/print structured multi-medicine **Prescriptions**. |
| **Admin** | View hospital KPIs, appointment status progress bars, and department revenue charts; manage doctors, patients, departments, appointments, **Hospital Beds & Wards**, hospital staff, and billing records; export CSV operational reports; and inspect the **Admin-only SEPM Blueprint** (`/admin/sepm-blueprint`). |

---

## 5. Non-Functional Requirements

- **Security & Privacy:** Passwords hashed with `bcrypt`; stateless `HS256` JWT authentication; strict strong password enforcement (8+ chars, uppercase, lowercase, digit, special character) on both frontend and Pydantic backend; strict resource ownership checks (patients only view their own records; doctors only view patients under their care; SEPM Blueprint restricted to Admin); environment-driven secrets; strict CORS configuration.
- **Reliability & Integrity:** Relational foreign keys, check constraints, and a partial unique index (`ix_unique_active_doctor_slot`) on `(doctor_id, appointment_date, time_slot) WHERE status != 'Cancelled'`.
- **Performance:** Eager relationship loading (`joinedload`) to prevent N+1 queries; connection pooling (`pool_pre_ping=True`, `pool_recycle=300`) tuned for serverless Neon PostgreSQL.
- **Usability & Responsiveness:** Mobile-first Tailwind CSS layout with accessible contrast, clear status badges, print-isolated `@media print` document cards, and intuitive navigation across desktop and mobile devices.
- **Maintainability:** Modular FastAPI separation (`routes`, `models`, `schemas`, `services`, `middleware`, `database.py`, `main.py`) and strongly typed TypeScript frontend.

---

## 6. Software Development Life Cycle (SDLC): Waterfall Model

MediCare adopts the **Waterfall Model** as its primary SDLC methodology because hospital workflows, regulatory privacy constraints, and relational database schemas benefit from upfront specification, well-defined milestones, and formal phase-gate verification.

![MediCare Waterfall SDLC Model](./docs/diagrams/waterfall-sdlc.png)

```mermaid
flowchart TD
    P1["1. Requirement Analysis (Roles, RBAC, Slot & Billing Rules)"] --> P2["2. System Design (8-Table ER Schema, OpenAPI, JWT/bcrypt)"]
    P2 --> P3["3. Implementation (FastAPI Backend + React TypeScript Frontend)"]
    P3 --> P4["4. Testing (8 Pytest Suites + TypeScript & Vite Build)"]
    P4 --> P5["5. Deployment (Neon PostgreSQL 18.7 Cloud + Env Config)"]
    P5 --> P6["6. Maintenance (Modular Services, New Units, CSV Audits)"]
```

1. **Requirement Analysis:**
   - Gathered functional requirements for three core actors (`Patient`, `Doctor`, `Admin`) and public hospital pages (including Help Center).
   - Defined appointment status rules (`Pending`, `Confirmed`, `Completed`, `Cancelled`), rescheduling & billing rules (`Pending`, `Paid`, `Refunded`), password complexity policy, and privacy boundaries.
2. **System Design:**
   - Designed normalized 8-table relational ER schema (`Users`, `Departments`, `Doctors`, `Appointments`, `Prescriptions`, `MedicalRecords`, `Bills`, `Staff`).
   - Specified REST API contracts, Pydantic DTO schemas, JWT payload structure, and React role-protected route hierarchy.
3. **Implementation:**
   - Built modular FastAPI backend (`models`, `schemas`, `middleware`, `services`, `routes`) and SQLAlchemy integration for Neon PostgreSQL.
   - Built responsive React + TypeScript + Tailwind CSS frontend with shared booking/password-strength/modal components, print-ready document views, and visual admin analytics.
4. **Testing:**
   - Verified registration, strong password enforcement (`422` on weak passwords), RBAC boundaries, slot availability, double-booking prevention (`409 Conflict`), appointment rescheduling & cancellation slot release, prescription creation, hospital formulary lookup, **hospital bed & ward allocation**, billing settlement, and admin CSV reports via `8` automated `pytest` integration suites and TypeScript/Vite production builds.
5. **Deployment:**
   - Configured environment variables via `.env.example`, Neon PostgreSQL `sslmode=require` connection strings (`init_neon.py`), CORS origins, and production Vite bundling.
6. **Maintenance:**
   - Modular service separation enables schema migrations, adding new departments/specialties, updating slot templates, and applying security patches without disrupting existing endpoints.

---

## 7. System Architecture (3D Layered View)

![MediCare 3D Layered System Architecture](./docs/diagrams/system-architecture-3d.png)

```mermaid
flowchart TB
    subgraph T1["Tier 1: Presentation Layer (React 18 + TypeScript + Tailwind CSS)"]
        PUB["Public Pages and Help Center"]
        PAT["Patient Portal (Booking, Reschedule, Print Slip/Rx/Receipt)"]
        DOC["Doctor Workspace (Schedule, Notes, Print Rx)"]
        ADM["Admin Console (KPIs, Charts, CSV, SEPM Blueprint)"]
    end

    subgraph T2["Tier 2: Application & Security Layer (Python + FastAPI)"]
        AUTH["JWT & RBAC Middleware (bcrypt + HS256)"]
        ROUTES["REST API Routes (Auth, Doctors, Appointments, Billing, Reports)"]
        SVC["Business Services (Slot Lock Guard, Reschedule, Auto-Billing)"]
    end

    subgraph T3["Tier 3: Persistence Layer (Neon PostgreSQL 18.7)"]
        ORM["SQLAlchemy 2 ORM + psycopg2 SSL Connection Pool"]
        DB[("Neon Cloud Database (8 Relational Tables + Unique Slot Index)")]
    end

    PUB --> ROUTES
    PAT --> AUTH
    DOC --> AUTH
    ADM --> AUTH
    AUTH --> ROUTES
    ROUTES --> SVC
    SVC --> ORM
    ORM --> DB
```

### End-to-End System Flowchart (3D Styled)

![MediCare End-to-End System Flowchart](./docs/diagrams/system-flowchart.png)

```mermaid
flowchart TD
    Start(["User Opens MediCare"]) --> AuthChoice{"Authenticated?"}
    AuthChoice -- "No" --> RegLogin["Register (Strong Password) or Login"]
    RegLogin --> JWT["Verify bcrypt Hash & Issue JWT"]
    AuthChoice -- "Yes" --> RoleCheck{"Check User Role"}
    JWT --> RoleCheck

    RoleCheck -- "Patient" --> BookFlow["Select Department, Doctor & Date"]
    BookFlow --> SlotCheck["Query /availability for Open Slots"]
    SlotCheck --> ConflictCheck{"Slot Already Booked?"}
    ConflictCheck -- "Yes (409 Conflict)" --> SlotCheck
    ConflictCheck -- "No" --> CreateAppt["Save Appointment (Pending) + Generate Bill"]
    CreateAppt --> PatientActions["Print Visit Slip / Reschedule / Cancel / Pay Bill"]

    RoleCheck -- "Doctor" --> DocFlow["Manage Availability & Daily Queue"]
    DocFlow --> Consult["Confirm Visit -> Add Notes & Prescription (Rx)"]
    Consult --> PrintDoc["Print Rx & Consultation Summary"]

    RoleCheck -- "Admin" --> AdminFlow["Manage Doctors, Staff, Departments & Billing"]
    AdminFlow --> AdminTools["View Revenue Charts / Export CSV / View SEPM Blueprint"]
```

---

## 8. UML Use Case & Class Diagrams

### UML Use Case Diagram

![MediCare UML Use Case Diagram](./docs/diagrams/uml-use-case.png)

### UML Class Diagram (Domain Models)

```mermaid
classDiagram
    class User {
        +int id
        +string name
        +string email
        +string hashed_password
        +string phone
        +string role
        +datetime created_at
    }
    class Department {
        +int id
        +string name
        +string description
    }
    class Doctor {
        +int id
        +int user_id
        +int department_id
        +string specialization
        +string qualification
        +float consultation_fee
        +json availability
    }
    class Appointment {
        +int id
        +int patient_id
        +int doctor_id
        +date appointment_date
        +string time_slot
        +string reason
        +string status
    }
    class Prescription {
        +int id
        +int appointment_id
        +int doctor_id
        +int patient_id
        +string diagnosis
        +json medicines
        +string instructions
    }
    class MedicalRecord {
        +int id
        +int patient_id
        +int doctor_id
        +string record_title
        +string record_description
    }
    class Bill {
        +int id
        +int patient_id
        +int appointment_id
        +float amount
        +string payment_status
        +string payment_method
    }
    class Staff {
        +int id
        +string name
        +string email
        +string designation
        +int department_id
    }

    User "1" --> "0..1" Doctor : profile
    Department "1" --> "0..*" Doctor : assigns
    Department "1" --> "0..*" Staff : employs
    User "1" --> "0..*" Appointment : books
    Doctor "1" --> "0..*" Appointment : attends
    Appointment "1" --> "1" Bill : generates
    Appointment "1" --> "0..*" Prescription : issues
    User "1" --> "0..*" MedicalRecord : owns
    Doctor "1" --> "0..*" MedicalRecord : records
```

---

## 9. Database Design & ER Diagram

![MediCare Entity-Relationship Diagram](./docs/diagrams/er-diagram.png)

```mermaid
erDiagram
    USERS ||--o| DOCTORS : "has profile"
    DEPARTMENTS ||--o{ DOCTORS : "contains"
    DEPARTMENTS ||--o{ STAFF : "employs"
    USERS ||--o{ APPOINTMENTS : "books (patient)"
    DOCTORS ||--o{ APPOINTMENTS : "handles"
    APPOINTMENTS ||--|| BILLS : "generates"
    APPOINTMENTS ||--o{ PRESCRIPTIONS : "produces"
    USERS ||--o{ MEDICAL_RECORDS : "owns"
    DOCTORS ||--o{ MEDICAL_RECORDS : "authors"
```

- **`users`**: `id`, `name`, `email` (unique, indexed), `hashed_password`, `phone`, `role` (`patient|doctor|admin`), `created_at`
- **`departments`**: `id`, `name` (unique), `description`
- **`doctors`**: `id`, `user_id` (FK → `users.id`, unique), `department_id` (FK → `departments.id`), `hospital_name`, `specialization`, `qualification`, `experience_years`, `photo_url`, `consultation_fee`, `is_verified`, `is_active`, `verification_source`, `availability` (JSON)
- **`appointments`**: `id`, `patient_id` (FK → `users.id`), `doctor_id` (FK → `doctors.id`), `appointment_date`, `time_slot`, `reason`, `status`, `created_at` + partial unique index preventing active double-booking
- **`prescriptions`**: `id`, `appointment_id` (FK → `appointments.id`), `doctor_id` (FK → `doctors.id`), `patient_id` (FK → `users.id`), `diagnosis`, `medicines` (JSON), `instructions`, `created_at`
- **`medical_records`**: `id`, `patient_id` (FK → `users.id`), `doctor_id` (FK → `doctors.id`), `record_title`, `record_description`, `created_at`
- **`bills`**: `id`, `patient_id` (FK → `users.id`), `appointment_id` (FK → `appointments.id`, unique), `amount`, `payment_status`, `payment_method`, `created_at`
- **`staff`**: `id`, `name`, `email` (unique), `designation`, `department_id` (FK → `departments.id`)
- **`hospital_wards`**: `id`, `name`, `ward_type`, `floor_block`, `department_id` (FK → `departments.id`), `total_capacity`, `daily_rate`, `is_demo_data`, `source_note`
- **`hospital_beds`**: `id`, `bed_code` (unique), `ward_id` (FK → `hospital_wards.id`), `ward_name`, `ward_type`, `bed_category`, `department_id` (FK → `departments.id`), `floor_wing`, `daily_rate`, `status` (`Available|Occupied|Reserved|Under Maintenance`), `patient_id` (FK → `users.id`), `admitted_at`, `expected_discharge_date`, `notes`, `updated_at`
- **`admissions`**: `id`, `patient_id` (FK → `users.id`), `doctor_id` (FK → `doctors.id`), `bed_id` (FK → `hospital_beds.id`), `ward_id` (FK → `hospital_wards.id`), `admission_reason`, `status` (`Admitted|Discharged|Transferred`), `admission_date`, `expected_discharge_date`, `discharge_date`, `notes`
- **`bed_assignments`**: `id`, `admission_id` (FK → `admissions.id`), `bed_id` (FK → `hospital_beds.id`), `patient_id` (FK → `users.id`), `assigned_by_id` (FK → `users.id`), `action`, `assigned_at`, `released_at`, `notes`

---

## 10. API Documentation

Once the backend is running, interactive OpenAPI (Swagger) documentation is available at:
- **Swagger UI:** `http://127.0.0.1:8001/docs` (or port `8000` if running on `8000`)
- **ReDoc:** `http://127.0.0.1:8001/redoc`

### Key Endpoints
- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `GET /me`, `PUT /me`
- **Departments (`/api/departments`):** `GET /`, `GET /{id}`, `POST /` (Admin), `PUT /{id}` (Admin), `DELETE /{id}` (Admin)
- **Doctors (`/api/doctors`):** `GET /`, `GET /{id}`, `GET /{id}/availability?target_date=YYYY-MM-DD`, `GET /me` (Doctor), `PUT /me/availability` (Doctor), `POST /` (Admin), `PUT /{id}` (Admin), `PATCH /{id}/verify` (Admin), `PATCH /{id}/status` (Admin), `DELETE /{id}` (Admin)
- **Patients (`/api/patients`):** `GET /` (Admin/Doctor-scoped), `GET /{id}`, `PUT /{id}`, `DELETE /{id}` (Admin)
- **Appointments (`/api/appointments`):** `GET /`, `POST /`, `GET /{id}`, `PATCH /{id}/status`, `PATCH /{id}/reschedule`, `DELETE /{id}` (Admin)
- **Prescriptions (`/api/prescriptions`):** `GET /`, `POST /` (Doctor), `GET /{id}`
- **Pharmacy Formulary (`/api/pharmacy`):** `GET /formulary?search=&category=` (Authenticated Educational Reference)
- **Medical Records (`/api/medical-records`):** `GET /`, `POST /` (Doctor), `GET /{id}`
- **Billing (`/api/billing`):** `GET /`, `POST /{id}/pay`, `PUT /{id}` (Admin)
- **Staff (`/api/staff`):** `GET /`, `POST /`, `PUT /{id}`, `DELETE /{id}` (Admin)
- **Hospital Beds & Wards (`/api/beds`):** `GET /summary` (Public DEMO), `GET /wards`, `PATCH /wards/{id}` (Admin), `GET /admissions` (Role-scoped), `GET /report` (Admin), `GET /`, `POST /` (Admin), `PATCH /{id}/assign` (Doctor/Admin), `POST /transfer` (Doctor/Admin), `POST /{id}/discharge` (Doctor/Admin), `DELETE /{id}` (Admin)
- **Admin & Reports (`/api/admin`, `/api/reports`):** `GET /api/admin/stats`, `GET /api/reports/summary`, `GET /api/reports/export/appointments.csv`

---

## 11. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, React Router v6, Axios, Lucide React
- **Backend:** Python, FastAPI, SQLAlchemy 2, Pydantic v2, PyJWT, bcrypt, Uvicorn
- **Database:** Neon PostgreSQL (`psycopg2-binary`)
- **Testing:** Pytest + FastAPI TestClient (`httpx`)

---

## 12. Installation & Execution

### Prerequisites
- Python 3.9+
- Node.js 18+ and npm
- A [Neon PostgreSQL](https://console.neon.tech) database connection string

### Step 1: Configure Environment Variables
1. Copy `backend/.env.example` to `backend/.env` and set your Neon PostgreSQL `DATABASE_URL` and a strong `JWT_SECRET_KEY`:
   ```env
   DATABASE_URL=postgresql+psycopg2://<user>:<password>@<neon-host>/<dbname>?sslmode=require
   JWT_SECRET_KEY=replace-with-a-strong-random-64-char-secret-key
   CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   SEED_DEMO_DATA=true
   ```
2. Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_BASE_URL=http://localhost:8001/api`, matching Vite's `/api` proxy in `frontend/vite.config.ts`).

### Step 2: Initialize Neon & Run the Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python init_neon.py
uvicorn app.main:app --reload --port 8001
```
`init_neon.py` verifies the Neon PostgreSQL connection, creates all tables and indexes, and seeds fictional demonstration data (1 admin, 5 departments, 5 doctors, 10 patients, sample appointments, prescriptions, medical records, bills, and staff).

### Step 3: Run the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### Step 4: Run Automated Tests & Build Check
```bash
backend/.venv/bin/pytest backend/tests -v
npm --prefix frontend run build
```

---

## 13. Fictional Demonstration Credentials

All accounts below are fictional demonstration profiles seeded for SEPM evaluation (each complies with the strong password policy):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@medicare.demo` | `Admin@123` |
| **Doctor (General Medicine HOD)** | `medicine.hod@bapuji.demo` | `Doctor@123` |
| **Doctor (General Surgery HOD)** | `surgery.hod@bapuji.demo` | `Doctor@123` |
| **Patient #1** | `patient1@medicare.demo` | `Patient@123` |
| **Patient #2** | `patient2@medicare.demo` | `Patient@123` |
