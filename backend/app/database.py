import logging
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, declarative_base

from app.config import settings

logger = logging.getLogger("medicare.database")


def _normalize_database_url(url: str) -> str:
    """Ensure Neon / Heroku style postgres:// URLs use psycopg2 dialect."""
    cleaned = url.strip().strip('"').strip("'")
    if cleaned.startswith("postgres://"):
        return cleaned.replace("postgres://", "postgresql+psycopg2://", 1)
    if cleaned.startswith("postgresql://") and "+psycopg2" not in cleaned:
        return cleaned.replace("postgresql://", "postgresql+psycopg2://", 1)
    return cleaned


DATABASE_URL = _normalize_database_url(settings.DATABASE_URL)

if DATABASE_URL.startswith("sqlite"):
    logger.warning(
        "DATABASE_URL is not configured for PostgreSQL; using local SQLite (%s). "
        "Configure Neon PostgreSQL in backend/.env for production.",
        DATABASE_URL,
    )
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
    )
else:
    # Neon PostgreSQL serverless pool settings
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=5,
        max_overflow=10,
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """FastAPI dependency that provides a transactional SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_schema_columns(target_engine=None) -> None:
    """Idempotently add new columns/constraints on existing Neon PostgreSQL or SQLite tables."""
    eng = target_engine or engine
    dialect = eng.dialect.name

    with eng.begin() as conn:
        inspector = inspect(conn)
        if inspector.has_table("doctors"):
            doc_cols = {col["name"] for col in inspector.get_columns("doctors")}
            doc_alters = [
                ("hospital_name", "VARCHAR(150) NOT NULL DEFAULT 'Bapuji Hospital, Davangere'"),
                ("experience_years", "INTEGER NOT NULL DEFAULT 0"),
                ("photo_url", "VARCHAR(500)"),
                ("is_verified", "BOOLEAN NOT NULL DEFAULT FALSE"),
                ("is_active", "BOOLEAN NOT NULL DEFAULT TRUE"),
                ("verification_source", "VARCHAR(255)"),
            ]
            for col_name, col_def in doc_alters:
                if col_name not in doc_cols:
                    conn.execute(text(f"ALTER TABLE doctors ADD COLUMN {col_name} {col_def}"))

        if inspector.has_table("hospital_beds"):
            bed_cols = {col["name"] for col in inspector.get_columns("hospital_beds")}
            bed_alters = [
                ("ward_id", "INTEGER"),
                ("bed_category", "VARCHAR(50) NOT NULL DEFAULT 'General Ward'"),
                ("expected_discharge_date", "DATE"),
            ]
            for col_name, col_def in bed_alters:
                if col_name not in bed_cols:
                    conn.execute(text(f"ALTER TABLE hospital_beds ADD COLUMN {col_name} {col_def}"))

            if dialect == "postgresql":
                conn.execute(
                    text("ALTER TABLE hospital_beds DROP CONSTRAINT IF EXISTS ck_beds_status")
                )
            conn.execute(
                text(
                    "UPDATE hospital_beds SET status = 'Under Maintenance' WHERE status = 'Maintenance'"
                )
            )
            if dialect == "postgresql":
                conn.execute(
                    text(
                        "ALTER TABLE hospital_beds ADD CONSTRAINT ck_beds_status "
                        "CHECK (status IN ('Available', 'Occupied', 'Reserved', 'Under Maintenance'))"
                    )
                )
