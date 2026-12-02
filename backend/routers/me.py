"""Signed-in member routes: profile recognition, claiming, daily pledge, motto, directives, pardons, voting."""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException

try:
    from backend.clerk_auth import require_user
except ModuleNotFoundError:
    from clerk_auth import require_user

from lib.clearance import (
    MOTTO_MIN,
    PARDON_MIN,
    PARDON_RESTORES_TO,
    PLEDGE_BONUS,
    SCRUTINY_BELOW,
    VOTE_MIN,
    clamp,
)
from lib.db import db
from models.court import (
    ClaimIn,
    Directive,
    DirectiveIn,
    MeOut,
    Member,
    MottoIn,
    PardonIn,
    Poll,
    VoteIn,
)
from routers.court import _clerk_email, _member, get_member
from routers.gazette import add_dispatch, poll_out
from starlette.concurrency import run_in_threadpool

router = APIRouter(prefix="/me")

DAY = timedelta(hours=24)


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


async def _my_doc(user: dict) -> dict | None:
    return await db.members.find_one({"user_id": user["user_id"]})


async def _require_doc(user: dict) -> dict:
    doc = await _my_doc(user)
    if not doc:
        raise HTTPException(status_code=404, detail="You have not yet sworn into the Court.")
    return doc


async def _me_out(doc: dict | None) -> MeOut:
    if not doc:
        return MeOut()
    now = datetime.now(timezone.utc)
    lp = _aware(doc.get("last_pledge_at"))
    lpd = _aware(doc.get("last_pardon_at"))
    dirs = await db.directives.find({"member_id": doc["id"]}, {"_id": 0}).sort("created_at", -1).to_list(10)
    voted = await db.polls.find({"ballots.member_id": doc["id"]}, {"id": 1, "_id": 0}).to_list(500)
    return MeOut(
        member=_member(doc),
        next_pledge_at=lp + DAY if lp and lp + DAY > now else None,
        next_pardon_at=lpd + DAY if lpd and lpd + DAY > now else None,
        directives=[Directive(**d) for d in dirs],
        voted_polls=[v["id"] for v in voted],
    )


@router.get("", response_model=MeOut)
async def me(user: dict = Depends(require_user)):
    return await _me_out(await _my_doc(user))


@router.post("/claim", response_model=MeOut)
async def claim(body: ClaimIn, user: dict = Depends(require_user)):
    if await _my_doc(user):
        raise HTTPException(status_code=409, detail="Your account is already bound to a profile.")
    code = body.claim_code.strip().upper()
    doc = await db.members.find_one({"claim_code": code, "user_id": {"$in": [None, ""]}})
    if not doc:
        raise HTTPException(status_code=404, detail="This claim code is unknown or has already been used.")
    email = await run_in_threadpool(_clerk_email, user["user_id"])
    await db.members.update_one({"id": doc["id"]}, {"$set": {"user_id": user["user_id"], "email": email}, "$unset": {"claim_code": ""}})
    return await _me_out(await _my_doc(user))


@router.post("/pledge", response_model=MeOut)
async def daily_pledge(user: dict = Depends(require_user)):
    doc = await _require_doc(user)
    now = datetime.now(timezone.utc)
    lp = _aware(doc.get("last_pledge_at"))
    if lp and lp + DAY > now:
        raise HTTPException(status_code=429, detail="You have already pledged fealty today. The Court values restraint.")
    await db.members.update_one(
        {"id": doc["id"]},
        {"$set": {"loyalty_score": clamp(doc.get("loyalty_score", 0) + PLEDGE_BONUS), "last_pledge_at": now}},
    )
    return await _me_out(await _my_doc(user))


@router.put("/motto", response_model=MeOut)
async def set_motto(body: MottoIn, user: dict = Depends(require_user)):
    doc = await _require_doc(user)
    if doc.get("loyalty_score", 0) < MOTTO_MIN:
        raise HTTPException(status_code=403, detail=f"A personal motto requires {MOTTO_MIN}% loyalty clearance.")
    await db.members.update_one({"id": doc["id"]}, {"$set": {"motto": body.motto.strip()}})
    return await _me_out(await _my_doc(user))


@router.post("/directives", response_model=MeOut)
async def submit_directive(body: DirectiveIn, user: dict = Depends(require_user)):
    doc = await _require_doc(user)
    headline = ""
    if body.dispatch_id:
        d = await db.dispatches.find_one({"id": body.dispatch_id})
        if not d:
            raise HTTPException(status_code=404, detail="No such Gazette dispatch.")
        headline = d["headline"]
    if await db.directives.count_documents({"member_id": doc["id"], "status": "pending"}) >= 5:
        raise HTTPException(status_code=429, detail="You have five proofs awaiting the Council already. Patience is loyalty.")
    dv = Directive(member_id=doc["id"], member_name=doc["name"], dispatch_id=body.dispatch_id,
                   dispatch_headline=headline, note=body.note.strip())
    await db.directives.insert_one(dv.model_dump())
    return await _me_out(doc)


@router.post("/pardon", response_model=Member)
async def royal_pardon(body: PardonIn, user: dict = Depends(require_user)):
    doc = await _require_doc(user)
    if doc.get("loyalty_score", 0) < PARDON_MIN:
        raise HTTPException(status_code=403, detail=f"Issuing a Royal Pardon requires {PARDON_MIN}% loyalty clearance.")
    if body.target_id == doc["id"]:
        raise HTTPException(status_code=400, detail="One may not pardon oneself. That would be a coup.")
    now = datetime.now(timezone.utc)
    lpd = _aware(doc.get("last_pardon_at"))
    if lpd and lpd + DAY > now:
        raise HTTPException(status_code=429, detail="Only one Royal Pardon may be issued per day.")
    target = await get_member(body.target_id)
    if target.loyalty_score >= SCRUTINY_BELOW:
        raise HTTPException(status_code=400, detail="This member is not under scrutiny and requires no pardon.")
    await db.members.update_one({"id": target.id}, {"$set": {"loyalty_score": PARDON_RESTORES_TO}})
    await db.members.update_one({"id": doc["id"]}, {"$set": {"last_pardon_at": now}})
    await add_dispatch(
        headline=f"Royal Pardon Granted to {target.name}",
        summary=f"By the clemency of {doc['name']}, {target.name} has been released from scrutiny and restored to "
                f"{int(PARDON_RESTORES_TO)}% loyalty. The Court reminds all members that mercy is rare and paperwork is eternal.",
    )
    return await get_member(target.id)


@router.post("/polls/{poll_id}/vote", response_model=Poll)
async def vote(poll_id: str, body: VoteIn, user: dict = Depends(require_user)):
    doc = await _require_doc(user)
    if doc.get("loyalty_score", 0) < VOTE_MIN:
        raise HTTPException(status_code=403, detail=f"Voting in Council polls requires {VOTE_MIN}% loyalty clearance.")
    poll = await db.polls.find_one({"id": poll_id})
    if not poll:
        raise HTTPException(status_code=404, detail="No such poll.")
    if not poll.get("open"):
        raise HTTPException(status_code=400, detail="This poll has been closed by the Council.")
    if body.option_id not in {o["id"] for o in poll["options"]}:
        raise HTTPException(status_code=400, detail="That is not one of the permitted answers.")
    res = await db.polls.update_one(
        {"id": poll_id, "ballots.member_id": {"$ne": doc["id"]}},
        {"$push": {"ballots": {"member_id": doc["id"], "option_id": body.option_id}}},
    )
    if res.modified_count == 0:
        raise HTTPException(status_code=409, detail="You have already cast your vote. The Council remembers.")
    return poll_out(await db.polls.find_one({"id": poll_id}))
