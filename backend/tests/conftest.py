import os
import tempfile
from pathlib import Path

_db = Path(tempfile.mkdtemp()) / "test.db"
os.environ.update(
    # Set TEST_DATABASE_URL to run the suite against an EMPTY, disposable PostgreSQL database.
    DATABASE_URL=os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{_db.as_posix()}",
    APP_ENV="test",
    GEMINI_API_KEY="",
    AI_MODEL="",
    ALLOW_CASE_STORAGE="true",
    RATE_LIMIT_PER_MINUTE="1000",
    AI_RATE_LIMIT_PER_MINUTE="1000",
)

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.demo import DEMO_CASE
from app.main import app, reset_rate_limits

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="session", autouse=True)
def migrated():
    config = Config(str(ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(ROOT / "alembic"))
    command.upgrade(config, "head")


@pytest.fixture
def client():
    reset_rate_limits()
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def demo():
    return DEMO_CASE.model_dump(mode="json")
