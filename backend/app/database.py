"""Database engine, session management, and pgvector initialization."""

from collections.abc import Generator
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    """SQLAlchemy declarative base."""


def _normalize_db_url(url: str) -> str:
    """Ensure PostgreSQL URLs explicitly use the psycopg2 driver."""
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg2://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return url


settings = get_settings()

db_url = _normalize_db_url(settings.DATABASE_URL)
connect_args = {"check_same_thread": False} if db_url.startswith("sqlite") else {}
engine = create_engine(db_url, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db() -> None:
    """Enable pgvector extension on PostgreSQL and create all tables."""
    ddl_url = _normalize_db_url(settings.DATABASE_URL_UNPOOLED) if settings.DATABASE_URL_UNPOOLED else db_url
    ddl_engine = engine if ddl_url == db_url else create_engine(ddl_url, pool_pre_ping=True)

    try:
        if ddl_engine.dialect.name == "postgresql":
            with ddl_engine.begin() as conn:
                conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        Base.metadata.create_all(bind=ddl_engine)
    finally:
        if ddl_engine is not engine:
            ddl_engine.dispose()


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
