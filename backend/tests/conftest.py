import os
import sys
from pathlib import Path

# Use fast deterministic embeddings and SQLite for isolated tests
os.environ["CAREERPILOT_FAKE_EMBEDDINGS"] = "1"
os.environ["LLM_PROVIDER"] = "local"
os.environ["DATABASE_URL"] = "sqlite:///./test_careerpilot.db"

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    db_file = Path("test_careerpilot.db")
    if db_file.exists():
        try:
            db_file.unlink()
        except OSError:
            pass


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c
