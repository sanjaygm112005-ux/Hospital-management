"""Initialize Neon PostgreSQL schema, seed demo data, and verify connectivity."""
import sys
from sqlalchemy import text

from app.database import Base, DATABASE_URL, SessionLocal, engine, ensure_schema_columns
from app.models import (
    Admission,
    Appointment,
    BedAssignment,
    Bill,
    Department,
    Doctor,
    HospitalBed,
    HospitalWard,
    MedicalRecord,
    Prescription,
    Staff,
    User,
)
from app.services.seed_service import seed_demo_data


def main() -> int:
    if (
        DATABASE_URL.startswith("sqlite")
        or "ep-example-pooler" in DATABASE_URL
        or "your_password" in DATABASE_URL
    ):
        print(
            "ERROR: DATABASE_URL in backend/.env is still using the example placeholder.\n"
            "Open https://console.neon.tech -> Connect -> copy your real PostgreSQL connection string,\n"
            "and replace line 3 in backend/.env, for example:\n"
            "  DATABASE_URL=postgresql://neondb_owner:ACTUAL_PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require"
        )
        return 1

    print("Connecting to Neon PostgreSQL...")
    with engine.connect() as conn:
        version = conn.execute(text("SELECT version();")).scalar()
        print(f"Connected: {version}")

    print("Creating relational tables and indexes...")
    Base.metadata.create_all(bind=engine)
    ensure_schema_columns(engine)

    db = SessionLocal()
    try:
        seed_demo_data(db)
        print("Database ready! Record counts:")
        print(f"  Users:         {db.query(User).count()}")
        print(f"  Departments:   {db.query(Department).count()}")
        print(f"  Doctors:       {db.query(Doctor).count()}")
        print(f"  Appointments:  {db.query(Appointment).count()}")
        print(f"  Prescriptions: {db.query(Prescription).count()}")
        print(f"  Records:       {db.query(MedicalRecord).count()}")
        print(f"  Bills:         {db.query(Bill).count()}")
        print(f"  Staff:         {db.query(Staff).count()}")
        print(f"  Hospital Beds: {db.query(HospitalBed).count()}")
        print(f"  Wards:         {db.query(HospitalWard).count()}")
        print(f"  Admissions:    {db.query(Admission).count()}")
        print(f"  Assignments:   {db.query(BedAssignment).count()}")
    finally:
        db.close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
