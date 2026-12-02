"""Court routes: roster, ranks, registration, decree PDF, admin ladder controls."""

from datetime import timezone

import os

import requests
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from starlette.concurrency import run_in_threadpool

try:
    from backend.clerk_auth import require_user
except ModuleNotFoundError:
    from clerk_auth import require_user

from lib.db import db
from lib.decree_pdf import render_decree
from models.court import (
    IT_RANK,
    CourtState,
    Member,
    OkOut,
    PasswordIn,
    RankDef,
    RegisterIn,
    ResignationIn,
)

router = APIRouter()

ADMIN_PASSWORD = "ADMIN"
STATE_ID = "court"
EMPEROR = "emperor"

# Bottom → top.
SEED_RANKS: list[dict] = [
    {"key": "jester", "label": "Jester", "plural": "The Jesters", "abbr": "JST", "title": "Jester of the Court",
     "duties": "Provides amusement, absorbs blame, and remains on standby for promotion through loyalty."},
    {"key": "geeker", "label": "Geeker", "plural": "The Geekers", "abbr": "GKR", "title": "Fellow of Applied Geekery",
     "duties": "Conducts research of no practical value and reports findings at inappropriate length."},
    {"key": "disciple", "label": "Disciple", "plural": "The Clergy", "abbr": "DSC", "title": "Keeper of the Doctrine",
     "duties": "Memorises the Tenets, recites them unprompted, and corrects others' recitation."},
    {"key": "prince", "label": "Prince", "plural": "The Heirs", "abbr": "PRN", "title": "Heir Apparent (Provisional)",
     "duties": "Waits gracefully. Attends events in a decorative capacity. Practises waving."},
    {"key": "king", "label": "King", "plural": "The Crown", "abbr": "REX", "title": "His Majesty the King",
     "duties": "Executes the Emperor's will, chairs ceremonial meetings, and holds the second-best chair."},
    {"key": "emperor", "label": "Emperor", "plural": "The Emperor", "abbr": "IMP", "title": "Permanent Sovereign of the Realm",
     "duties": "Reigns. Exists. Approves the vibes of the entire Society by simply being present."},
]
SEED_BY_KEY = {r["key"]: r for r in SEED_RANKS}

SEED: list[dict] = [
    {"name": "Hunter Gunn", "rank": "emperor", "protected": True, "loyalty_status": "Sovereign — Beyond Measure",
     "loyalty_score": 100.0, "decree_no": "DECREE-NSIU-0001",
     "duties": "Reigns in perpetuity. Cannot be interchanged, demoted, or replaced unless he voluntarily resigns."},
    {"name": "Braylynn", "rank": "king", "loyalty_status": "Unwavering", "loyalty_score": 98.7,
     "decree_no": "DECREE-NSIU-0002"},
    {"name": "Ayden Young", "rank": "prince", "loyalty_status": "Steadfast", "loyalty_score": 94.2,
     "decree_no": "DECREE-NSIU-0003"},
    {"name": "Brody May", "rank": "disciple", "loyalty_status": "Devout", "loyalty_score": 91.5,
     "decree_no": "DECREE-NSIU-0004"},
    {"name": "Hunter Michael", "rank": "geeker", "loyalty_status": "Curiously Loyal", "loyalty_score": 86.3,
     "decree_no": "DECREE-NSIU-0005"},
    {"name": "Colin Ryan", "rank": "geeker", "loyalty_status": "Loyal (Pending Peer Review)", "loyalty_score": 84.9,
     "decree_no": "DECREE-NSIU-0006"},
    {"name": "Caleb Moistner", "rank": IT_RANK, "title": "System Architect & Root Access",
     "duties": "Maintains the servers of the Realm, holds root access to all ledgers, and turns things off and on again.",
     "loyalty_status": "CLASSIFIED", "loyalty_score": 99.9, "decree_no": "SYS-ROOT-0000"},
]


async def seed_court() -> None:
    """Idempotent: seeds the rank ladder and founding roster only when their collections are empty."""
    if await db.ranks.count_documents({}) == 0:
        for i, r in enumerate(SEED_RANKS):
            await db.ranks.insert_one(RankDef(order=i, **r).model_dump())
    if await db.members.count_documents({}) > 0:
        return
    for i, s in enumerate(SEED):
        d = SEED_BY_KEY.get(s["rank"], {})
        m = Member(title=s.get("title", d.get("title", "")), duties=s.get("duties", d.get("duties", "")),
                   **{k: v for k, v in s.items() if k not in ("title", "duties")})
        doc = m.model_dump()
        doc["joined_at"] = doc["joined_at"].replace(year=2024, month=1, day=1 + i)
        await db.members.insert_one(doc)


async def ladder() -> list[RankDef]:
    """Bottom → top."""
    docs = await db.ranks.find({}, {"_id": 0}).sort("order", 1).to_list(200)
    return [RankDef(**d) for d in docs]


PRIVATE_FIELDS = ("_id", "email", "user_id", "claim_code", "last_pledge_at", "last_pardon_at")


def _member(doc: dict) -> Member:
    doc = dict(doc)
    doc["claimed"] = bool(doc.get("user_id"))
    for f in PRIVATE_FIELDS:
        doc.pop(f, None)
    if doc.get("joined_at") and doc["joined_at"].tzinfo is None:
        doc["joined_at"] = doc["joined_at"].replace(tzinfo=timezone.utc)
    return Member(**doc)


def _check(password: str) -> None:
    if password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="The Court does not recognise this password.")


async def _resigned() -> bool:
    st = await db.court_state.find_one({"id": STATE_ID})
    return bool(st and st.get("emperor_resigned"))


async def get_member(member_id: str) -> Member:
    doc = await db.members.find_one({"id": member_id})
    if not doc:
        raise HTTPException(status_code=404, detail="No such member of the Court.")
    return _member(doc)


async def move_member(member_id: str, step: int, override: bool) -> Member:
    """Moves a member one rung. `override` (High Council) bypasses the Imperial lock and throne occupancy."""
    m = await get_member(member_id)
    if m.rank == IT_RANK:
        raise HTTPException(status_code=400, detail="The IT Guy operates outside the ladder. Root access is not rankable.")
    if not override and m.protected and not await _resigned():
        raise HTTPException(status_code=403, detail="The Emperor is permanently locked. Voluntary Resignation required.")
    ranks = await ladder()
    keys = [r.key for r in ranks]
    if m.rank not in keys:
        raise HTTPException(status_code=400, detail="This member holds a rank no longer recognised by the Court.")
    idx = keys.index(m.rank) + step
    if idx < 0:
        raise HTTPException(status_code=400, detail="Already at the lowest rank. There is no rank beneath it.")
    if idx >= len(ranks):
        raise HTTPException(status_code=400, detail="Already at the summit of the Realm.")
    new = ranks[idx]
    if not override and new.key == EMPEROR and await db.members.find_one({"rank": EMPEROR}):
        raise HTTPException(status_code=409, detail="The Imperial Throne is occupied. Only one Emperor may reign.")
    update = {"rank": new.key, "title": new.title, "duties": new.duties, "protected": new.key == EMPEROR}
    await db.members.update_one({"id": member_id}, {"$set": update})
    if new.key == EMPEROR:
        # A new reign begins: the lock is re-armed.
        await db.court_state.update_one({"id": STATE_ID}, {"$set": {"emperor_resigned": False}}, upsert=True)
    return await get_member(member_id)


@router.get("/ranks", response_model=list[RankDef])
async def list_ranks():
    """Top → bottom, as displayed."""
    return list(reversed(await ladder()))


@router.get("/members", response_model=list[Member])
async def list_members():
    docs = await db.members.find().sort("joined_at", 1).to_list(5000)
    return [_member(d) for d in docs]


@router.get("/court/state", response_model=CourtState)
async def court_state():
    return CourtState(emperor_resigned=await _resigned(), member_count=await db.members.count_documents({}))


def _clerk_email(user_id: str) -> str:
    r = requests.get(f"https://api.clerk.com/v1/users/{user_id}", timeout=10,
                     headers={"Authorization": f"Bearer {os.environ['CLERK_SECRET_KEY']}", "User-Agent": "nsiu-app"})
    r.raise_for_status()
    data = r.json()
    primary = data.get("primary_email_address_id")
    for e in data.get("email_addresses", []):
        if e.get("id") == primary:
            return e["email_address"].lower()
    emails = data.get("email_addresses") or []
    return emails[0]["email_address"].lower() if emails else ""


@router.post("/members/register", response_model=Member)
async def register(body: RegisterIn, user: dict = Depends(require_user)):
    """Signed-in visitors swear in as the lowest rank; their Google account becomes their login."""
    if await db.members.find_one({"user_id": user["user_id"]}):
        raise HTTPException(status_code=409, detail="Your account has already pledged loyalty to the Court.")
    email = await run_in_threadpool(_clerk_email, user["user_id"])
    ranks = await ladder()
    if not ranks:
        raise HTTPException(status_code=503, detail="The Court has no ranks. Consult the High Council.")
    bottom = ranks[0]
    n = await db.members.count_documents({}) + 1
    m = Member(name=body.name.strip(), rank=bottom.key, title=bottom.title, duties=bottom.duties,
               loyalty_status="Probationary", loyalty_score=50.0, pledge=body.pledge.strip(),
               decree_no=f"DECREE-NSIU-{n:04d}")
    await db.members.insert_one({**m.model_dump(), "email": email, "user_id": user["user_id"]})
    return await get_member(m.id)


@router.get("/members/{member_id}/decree.pdf")
async def decree_pdf(member_id: str):
    m = await get_member(member_id)
    pdf = render_decree(m.name, m.decree_no, m.joined_at)
    fname = f"NSIU-Decree-{m.name.replace(' ', '-')}.pdf"
    return Response(content=pdf, media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{fname}"'})


@router.post("/admin/verify", response_model=OkOut)
async def admin_verify(body: PasswordIn):
    _check(body.password)
    return OkOut(ok=True)


@router.post("/admin/resignation", response_model=CourtState)
async def set_resignation(body: ResignationIn):
    _check(body.password)
    await db.court_state.update_one({"id": STATE_ID}, {"$set": {"emperor_resigned": body.resigned}}, upsert=True)
    return await court_state()


@router.post("/admin/members/{member_id}/promote", response_model=Member)
async def promote(member_id: str, body: PasswordIn):
    _check(body.password)
    return await move_member(member_id, 1, override=False)


@router.post("/admin/members/{member_id}/demote", response_model=Member)
async def demote(member_id: str, body: PasswordIn):
    _check(body.password)
    return await move_member(member_id, -1, override=False)
