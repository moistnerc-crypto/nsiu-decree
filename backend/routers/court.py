"""Court routes: roster, registration, decree PDF, admin ladder controls."""

from datetime import timezone

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from lib.db import db
from lib.decree_pdf import render_decree
from models.court import (
    LADDER,
    CourtState,
    Member,
    OkOut,
    PasswordIn,
    RegisterIn,
    ResignationIn,
)

router = APIRouter()

ADMIN_PASSWORD = "ADMIN"
STATE_ID = "court"

RANK_DEFAULTS: dict[str, dict[str, str]] = {
    "emperor": {"title": "Permanent Sovereign of the Realm",
                "duties": "Reigns. Exists. Approves the vibes of the entire Society by simply being present."},
    "king": {"title": "His Majesty the King",
             "duties": "Executes the Emperor's will, chairs ceremonial meetings, and holds the second-best chair."},
    "prince": {"title": "Heir Apparent (Provisional)",
               "duties": "Waits gracefully. Attends events in a decorative capacity. Practises waving."},
    "disciple": {"title": "Keeper of the Doctrine",
                 "duties": "Memorises the Tenets, recites them unprompted, and corrects others' recitation."},
    "geeker": {"title": "Fellow of Applied Geekery",
               "duties": "Conducts research of no practical value and reports findings at inappropriate length."},
    "jester": {"title": "Jester of the Court",
               "duties": "Provides amusement, absorbs blame, and remains on standby for promotion through loyalty."},
}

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
    {"name": "Caleb Moistner", "rank": "it", "title": "System Architect & Root Access",
     "duties": "Maintains the servers of the Realm, holds root access to all ledgers, and turns things off and on again.",
     "loyalty_status": "CLASSIFIED", "loyalty_score": 99.9, "decree_no": "SYS-ROOT-0000"},
]


async def seed_court() -> None:
    """Idempotent: inserts the founding roster only when the collection is empty."""
    if await db.members.count_documents({}) > 0:
        return
    for i, s in enumerate(SEED):
        d = RANK_DEFAULTS.get(s["rank"], {})
        m = Member(title=s.get("title", d.get("title", "")), duties=s.get("duties", d.get("duties", "")),
                   **{k: v for k, v in s.items() if k not in ("title", "duties")})
        doc = m.model_dump()
        doc["joined_at"] = doc["joined_at"].replace(year=2024, month=1, day=1 + i)
        await db.members.insert_one(doc)


def _member(doc: dict) -> Member:
    doc.pop("_id", None)
    if doc.get("joined_at") and doc["joined_at"].tzinfo is None:
        doc["joined_at"] = doc["joined_at"].replace(tzinfo=timezone.utc)
    return Member(**doc)


def _check(password: str) -> None:
    if password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="The Court does not recognise this password.")


async def _resigned() -> bool:
    st = await db.court_state.find_one({"id": STATE_ID})
    return bool(st and st.get("emperor_resigned"))


async def _get(member_id: str) -> Member:
    doc = await db.members.find_one({"id": member_id})
    if not doc:
        raise HTTPException(status_code=404, detail="No such member of the Court.")
    return _member(doc)


@router.get("/members", response_model=list[Member])
async def list_members():
    docs = await db.members.find().sort("joined_at", 1).to_list(5000)
    return [_member(d) for d in docs]


@router.get("/court/state", response_model=CourtState)
async def court_state():
    return CourtState(emperor_resigned=await _resigned(), member_count=await db.members.count_documents({}))


@router.post("/members/register", response_model=Member)
async def register(body: RegisterIn):
    email = body.email.lower()
    if await db.members.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="This email has already pledged loyalty to the Court.")
    n = await db.members.count_documents({}) + 1
    d = RANK_DEFAULTS["jester"]
    m = Member(name=body.name.strip(), rank="jester", title=d["title"], duties=d["duties"],
               loyalty_status="Probationary", loyalty_score=50.0, pledge=body.pledge.strip(),
               decree_no=f"DECREE-NSIU-{n:04d}")
    await db.members.insert_one({**m.model_dump(), "email": email})
    return m


@router.get("/members/{member_id}/decree.pdf")
async def decree_pdf(member_id: str):
    m = await _get(member_id)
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


async def _move(member_id: str, password: str, step: int) -> Member:
    _check(password)
    m = await _get(member_id)
    if m.rank == "it":
        raise HTTPException(status_code=400, detail="The IT Guy operates outside the ladder. Root access is not rankable.")
    if m.protected and not await _resigned():
        raise HTTPException(status_code=403, detail="The Emperor is permanently locked. Voluntary Resignation required.")
    idx = LADDER.index(m.rank) + step
    if idx < 0:
        raise HTTPException(status_code=400, detail="Already at the lowest rank. There is no rank beneath Jester.")
    if idx >= len(LADDER):
        raise HTTPException(status_code=400, detail="Already at the summit of the Realm.")
    new_rank = LADDER[idx]
    if new_rank == "emperor" and await db.members.find_one({"rank": "emperor"}):
        raise HTTPException(status_code=409, detail="The Imperial Throne is occupied. Only one Emperor may reign.")
    d = RANK_DEFAULTS[new_rank]
    update = {"rank": new_rank, "title": d["title"], "duties": d["duties"]}
    if new_rank == "emperor":
        update["protected"] = True
        update["duties"] = RANK_DEFAULTS["emperor"]["duties"]
    elif m.protected:
        update["protected"] = False  # a resigned Emperor loses the lock once he steps down
    await db.members.update_one({"id": member_id}, {"$set": update})
    if new_rank == "emperor":
        # A new reign begins: the lock is re-armed.
        await db.court_state.update_one({"id": STATE_ID}, {"$set": {"emperor_resigned": False}}, upsert=True)
    return await _get(member_id)


@router.post("/admin/members/{member_id}/promote", response_model=Member)
async def promote(member_id: str, body: PasswordIn):
    return await _move(member_id, body.password, 1)


@router.post("/admin/members/{member_id}/demote", response_model=Member)
async def demote(member_id: str, body: PasswordIn):
    return await _move(member_id, body.password, -1)
