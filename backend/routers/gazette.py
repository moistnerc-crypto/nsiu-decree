"""The Imperial Gazette (dispatches) and Council polls — public reads + shared helpers."""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter

from lib.dates import today_iso
from lib.db import db
from models.court import Dispatch, Poll, PollOption

router = APIRouter()

SEED_DISPATCHES = [
    {"date": "2024-01-01", "headline": "Society Founded; Emperor Declared Permanent",
     "summary": "At a solemn ceremony attended by seven members and one folding table, the New Society of Illuminati "
                "United was formally chartered. Hunter Gunn was declared Emperor in perpetuity, a decision ratified "
                "unanimously by Hunter Gunn."},
    {"date": "2024-03-14", "headline": "Council Approves Second, Slightly Smaller Pyramid",
     "summary": "Following eleven hours of deliberation, the High Council has approved construction of an auxiliary "
                "pyramid, to be drawn on the whiteboard adjacent to the existing pyramid. Directive: all members are to "
                "salute both pyramids at least once this week."},
    {"date": "2024-06-02", "headline": "IT Guy Restores Wi-Fi; Jesters Blamed Regardless",
     "summary": "Root Access holder Caleb Moistner restored the Realm's connectivity after an outage of four minutes. "
                "An internal inquiry has concluded the Jesters were responsible, on principle. Directive: every Jester "
                "is to apologise to the router."},
]

SEED_POLL = {
    "question": "Should the Society adopt an official ceremonial snack?",
    "options": ["Yes — Gold-wrapped chocolate coins", "Yes — Triangle-cut sandwiches only", "No — Snacks are a distraction from loyalty"],
}


async def add_dispatch(headline: str, summary: str, date: str | None = None) -> Dispatch:
    last = await db.dispatches.find_one({}, sort=[("seq", -1)])
    seq = (last["seq"] if last else 0) + 1
    d = Dispatch(number=f"DISPATCH-{seq:04d}", date=date or today_iso(), headline=headline, summary=summary)
    await db.dispatches.insert_one({**d.model_dump(), "seq": seq})
    return d


async def seed_gazette() -> None:
    if await db.dispatches.count_documents({}) == 0:
        for s in SEED_DISPATCHES:
            await add_dispatch(**s)
    if await db.polls.count_documents({}) == 0:
        await create_poll(SEED_POLL["question"], SEED_POLL["options"])


async def create_poll(question: str, options: list[str]) -> dict:
    doc = {
        "id": str(uuid.uuid4()),
        "question": question.strip(),
        "options": [{"id": uuid.uuid4().hex[:8], "label": o.strip()} for o in options if o.strip()],
        "ballots": [],
        "open": True,
        "created_at": datetime.now(timezone.utc),
    }
    await db.polls.insert_one(doc)
    return doc


def poll_out(doc: dict) -> Poll:
    counts: dict[str, int] = {}
    for b in doc.get("ballots", []):
        counts[b["option_id"]] = counts.get(b["option_id"], 0) + 1
    created = doc["created_at"]
    if created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    return Poll(
        id=doc["id"],
        question=doc["question"],
        options=[PollOption(id=o["id"], label=o["label"], votes=counts.get(o["id"], 0)) for o in doc["options"]],
        open=bool(doc.get("open")),
        total_votes=len(doc.get("ballots", [])),
        created_at=created,
    )


def dispatch_out(doc: dict) -> Dispatch:
    doc = {k: v for k, v in doc.items() if k not in ("_id", "seq")}
    if doc["created_at"].tzinfo is None:
        doc["created_at"] = doc["created_at"].replace(tzinfo=timezone.utc)
    return Dispatch(**doc)


@router.get("/gazette", response_model=list[Dispatch])
async def list_gazette():
    docs = await db.dispatches.find().sort([("date", -1), ("seq", -1)]).to_list(500)
    return [dispatch_out(d) for d in docs]


@router.get("/polls", response_model=list[Poll])
async def list_polls():
    docs = await db.polls.find().sort("created_at", -1).to_list(100)
    return [poll_out(d) for d in docs]
