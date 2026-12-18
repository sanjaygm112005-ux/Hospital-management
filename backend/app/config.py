import os
from pathlib import Path
from typing import List
from dotenv import load_dotenv

_BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(_BACKEND_DIR / ".env")
load_dotenv()


class Settings:
    PROJECT_NAME: str = "MediCare Hospital Management System API"
    VERSION: str = "1.0.0"

    # Neon PostgreSQL connection string (falls back to local SQLite only if unset for local dev preview)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./medicare_local.db")

    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "medicare-dev-secret-change-in-production")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))

    SEED_DEMO_DATA: bool = os.getenv("SEED_DEMO_DATA", "true").lower() in ("1", "true", "yes")

    @property
    def cors_origins_list(self) -> List[str]:
        raw = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        return [
            origin.strip().strip('"').strip("'").rstrip("/")
            for origin in raw.split(",")
            if origin.strip()
        ]


settings = Settings()
