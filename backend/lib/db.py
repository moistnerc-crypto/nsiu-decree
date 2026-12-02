"""Shared Mongo handle — import `client`/`db` from here (server.py, routers, seed.py)."""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).parent.parent / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logger = logging.getLogger(__name__)

# One entry per collection: every field a route filters, sorts, or dedupes on. Applied by ensure_indexes() at startup.
INDEXES: dict[str, list[IndexModel]] = {
    "status_checks": [IndexModel([("timestamp", DESCENDING)], name="timestamp_desc")],
    "members": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("email", ASCENDING)], name="email"),
        IndexModel([("user_id", ASCENDING)], name="user_id", sparse=True),
        IndexModel([("claim_code", ASCENDING)], name="claim_code", sparse=True),
        IndexModel([("rank", ASCENDING)], name="rank"),
        IndexModel([("joined_at", ASCENDING)], name="joined_at"),
    ],
    "ranks": [
        IndexModel([("key", ASCENDING)], name="key", unique=True),
        IndexModel([("order", ASCENDING)], name="order"),
    ],
    "dispatches": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("date", DESCENDING), ("seq", DESCENDING)], name="date_seq"),
    ],
    "directives": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("member_id", ASCENDING), ("created_at", DESCENDING)], name="member_created"),
        IndexModel([("created_at", DESCENDING)], name="created"),
    ],
    "polls": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("ballots.member_id", ASCENDING)], name="ballot_member"),
        IndexModel([("created_at", DESCENDING)], name="created"),
    ],
    "court_state": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:  # one at a time so a bad spec skips only itself
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # never block boot on an index; the log line names what to fix
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
