from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine, ensure_schema_columns
from app.routes import (
    admin,
    appointments,
    auth,
    beds,
    billing,
    departments,
    doctors,
    medical_records,
    notifications,
    patients,
    pharmacy,
    prescriptions,
    reports,
    staff,
)
from app.services.seed_service import seed_demo_data


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_schema_columns(engine)
    if settings.SEED_DEMO_DATA:
        db = SessionLocal()
        try:
            seed_demo_data(db)
        finally:
            db.close()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Bapuji Hospital, Davangere — MediCare Hospital Management System REST API (SEPM Academic Project)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
    }


app.include_router(auth.router)
app.include_router(departments.router)
app.include_router(doctors.router)
app.include_router(patients.router)
app.include_router(appointments.router)
app.include_router(prescriptions.router)
app.include_router(pharmacy.router)
app.include_router(beds.router)
app.include_router(medical_records.router)
app.include_router(notifications.router)
app.include_router(billing.router)
app.include_router(staff.router)
app.include_router(admin.router)
app.include_router(reports.router)
