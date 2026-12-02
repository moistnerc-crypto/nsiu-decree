"""Pre-scaffolded pytest fixtures for the FastAPI backend.

Tests hit the live uvicorn process managed by supervisor (not an in-process ASGI app), so
the app under test is the same one the frontend and Playwright see. Do NOT re-create this
file — add app-specific fixtures below the marker at the bottom.
"""

import os
from pathlib import Path

import httpx
import pytest
import pytest_asyncio
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")

BACKEND_URL = os.environ.get("BACKEND_URL", "http://localhost:8001")
API_URL = f"{BACKEND_URL}/api"


def api_url(path: str = "") -> str:
    """Absolute URL for an /api route: api_url("/status") -> http://localhost:8001/api/status."""
    return f"{API_URL}{path}"


@pytest.fixture(scope="session")
def backend_url() -> str:
    return BACKEND_URL


@pytest.fixture
def client():
    """Sync httpx client rooted at /api — the default for endpoint tests.

    Example:
        def test_status(client):
            assert client.get("/status").status_code == 200
    """
    with httpx.Client(base_url=API_URL, timeout=30.0) as c:
        yield c


@pytest_asyncio.fixture
async def aclient():
    """Async variant, for tests that also await motor/backend helpers directly."""
    async with httpx.AsyncClient(base_url=API_URL, timeout=30.0) as c:
        yield c


# --- app-specific fixtures below this line ---

CLERK_SECRET_KEY = os.environ.get("CLERK_SECRET_KEY", "")
CLERK_API = "https://api.clerk.com/v1"
_UA = {"User-Agent": "nsiu-app-tests"}

JESTER_A_USER_ID = "user_3MwD9LolHWi08CItFEIgvrTidMz"  # jester.a+clerk_test@example.com
JESTER_B_USER_ID = "user_3MwD9RSDAmrR2qfpJ6VerQYtI1G"  # jester.b+clerk_test@example.com


def _clerk_headers() -> dict:
    return {"Authorization": f"Bearer {CLERK_SECRET_KEY}", **_UA}


def fresh_token_for(user_id: str) -> str:
    """Create a Clerk session + short-lived JWT for a test user (tokens expire ~60s)."""
    with httpx.Client(timeout=30.0) as c:
        sess = c.post(f"{CLERK_API}/sessions", headers=_clerk_headers(), json={"user_id": user_id})
        sess.raise_for_status()
        sid = sess.json()["id"]
        tok = c.post(f"{CLERK_API}/sessions/{sid}/tokens", headers=_clerk_headers(), json={})
        tok.raise_for_status()
        return tok.json()["jwt"]


def account_lock(user_id: str):
    """Cross-process lock so two test files never drive the same Clerk test account
    concurrently (pytest-xdist runs modules in parallel; only 2 Clerk test accounts exist)."""
    from filelock import FileLock

    return FileLock(f"/tmp/tscheck_clerk_{user_id}.lock", timeout=180)


@pytest.fixture
def jester_a_token() -> str:
    return fresh_token_for(JESTER_A_USER_ID)


@pytest.fixture
def jester_b_token() -> str:
    return fresh_token_for(JESTER_B_USER_ID)


@pytest.fixture
def council_code() -> str:
    return "122310"


@pytest.fixture
def mongo_cleanup():
    """Collect (collection, id) pairs during a test; delete them by exact id afterwards.
    Used only for rows the test itself created (no API delete exists for members)."""
    from pymongo import MongoClient

    to_delete: list[tuple[str, str]] = []
    mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
    db_name = os.environ.get("DB_NAME", "test_database")
    mc = MongoClient(mongo_url)
    mdb = mc[db_name]

    def _register(collection: str, _id: str) -> None:
        to_delete.append((collection, _id))

    yield _register

    for collection, _id in to_delete:
        mdb[collection].delete_one({"id": _id})
    mc.close()
