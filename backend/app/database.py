import logging
from sqlalchemy import create_engine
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
