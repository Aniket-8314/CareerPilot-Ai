"""Application configuration using Pydantic settings."""

from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=(".env", str(ROOT_ENV)),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "CareerPilot AI"
    DEBUG: bool = False

    DATABASE_URL: str = "postgresql+psycopg2://careerpilot:careerpilot_secret@localhost:5432/careerpilot"
    DATABASE_URL_UNPOOLED: str = ""

    JWT_SECRET_KEY: str = "careerpilot-dev-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    LLM_PROVIDER: str = "gemini"  # "gemini", "openai", or "local"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIM: int = 384

    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()


settings = get_settings()
