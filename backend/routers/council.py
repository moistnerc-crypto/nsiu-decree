"""High Council Chancellery: unrestricted executive overrides (access code 122310)."""

import re
import secrets
import uuid
from datetime import datetime, time, timezone

from fastapi import APIRouter, HTTPException

from lib.db import db
from lib.clearance import DIRECTIVE_BONUS, clamp
from models.court import (
    IT_RANK,
    CodeIn,
    CouncilMember,
    Directive,
    Dispatch,
    DispatchIn,
    Member,
    MemberUpdateIn,
    OkOut,
    Poll,
    PollIn,
    RankCreateIn,
    RankDef,
    RankUpdateIn,
)
from routers.court import _member, get_member, ladder, move_member
from routers.gazette import add_dispatch, create_poll, poll_out

router = APIRouter(prefix="/council")

COUNCIL_CODE = "122310"


def _check(code: str) -> None:
    if code != COUNCIL_CODE:
        raise HTTPException(status_code=401, detail="The High Council does not recognise this access code.")


async def _renumber(top_first: list[RankDef]) -> None:
    n = len(top_first)
    for i, r in enumerate(top_first):
        await db.ranks.update_one({"key": r.key}, {"$set": {"order": n - 1 - i}})


async def _get_rank(key: str) -> RankDef:
    doc = await db.ranks.find_one({"key": key}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="No such rank exists in the hierarchy.")
    return RankDef(**doc)


@router.post("/verify", response_model=OkOut)
async def council_verify(body: CodeIn):
    _check(body.code)
    return OkOut(ok=True)


@router.post("/members/{member_id}/promote", response_model=Member)
async def council_promote(member_id: str, body: CodeIn):
    _check(body.code)
    return await move_member(member_id, 1, override=True)


@router.post("/members/{member_id}/demote", response_model=Member)
async def council_demote(member_id: str, body: CodeIn):
    _check(body.code)
    return await move_member(member_id, -1, override=True)


@router.patch("/members/{member_id}", response_model=Member)
async def council_edit_member(member_id: str, body: MemberUpdateIn):
    _check(body.code)
    await get_member(member_id)
    fields: dict = {}
    if body.name is not None and body.name.strip():
        fields["name"] = body.name.strip()
    if body.joined_at is not None:
        fields["joined_at"] = datetime.combine(body.joined_at, time(12, 0), tzinfo=timezone.utc)
    if body.loyalty_score is not None:
        fields["loyalty_score"] = clamp(body.loyalty_score)
    if fields:
        await db.members.update_one({"id": member_id}, {"$set": fields})
    return await get_member(member_id)


@router.post("/ranks", response_model=list[RankDef])
async def create_rank(body: RankCreateIn):
    _check(body.code)
    label = body.label.strip()
    slug = re.sub(r"[^a-z0-9]+", "-", label.lower()).strip("-") or "rank"
    key = f"{slug}-{uuid.uuid4().hex[:4]}"
    if key == IT_RANK:
        key = f"rank-{uuid.uuid4().hex[:4]}"
    rank = RankDef(
        key=key,
        label=label,
        plural=body.plural.strip() or f"The {label}s",
        abbr=(body.abbr.strip() or re.sub(r"[^A-Za-z]", "", label)[:3] or "RNK").upper(),
        title=body.title.strip() or f"{label} of the Court",
        duties=body.duties.strip() or "Duties to be decreed by the High Council in due course.",
        order=0,
    )
    top_first = list(reversed(await ladder()))
    pos = min(body.position, len(top_first))
    await db.ranks.insert_one(rank.model_dump())
    top_first.insert(pos, rank)
    await _renumber(top_first)
    return list(reversed(await ladder()))


@router.patch("/ranks/{key}", response_model=list[RankDef])
async def update_rank(key: str, body: RankUpdateIn):
    _check(body.code)
    old = await _get_rank(key)
    fields = {k: v.strip() for k, v in body.model_dump(exclude={"code"}).items() if v is not None and v.strip()}
    if "abbr" in fields:
        fields["abbr"] = fields["abbr"].upper()
    if fields:
        await db.ranks.update_one({"key": key}, {"$set": fields})
        # Members still carrying the rank's previous title/duties follow the rename live.
        for f in ("title", "duties"):
            if f in fields:
                await db.members.update_many({"rank": key, f: getattr(old, f)}, {"$set": {f: fields[f]}})
    return list(reversed(await ladder()))


@router.post("/ranks/{key}/delete", response_model=list[RankDef])
async def delete_rank(key: str, body: CodeIn):
    _check(body.code)
    await _get_rank(key)
    bottom_first = await ladder()
    if len(bottom_first) <= 1:
        raise HTTPException(status_code=400, detail="The hierarchy must retain at least one rank.")
    keys = [r.key for r in bottom_first]
    i = keys.index(key)
    target = bottom_first[i - 1] if i > 0 else bottom_first[i + 1]
    await db.members.update_many(
        {"rank": key},
        {"$set": {"rank": target.key, "title": target.title, "duties": target.duties, "protected": target.key == "emperor"}},
    )
    await db.ranks.delete_one({"key": key})
    remaining = [r for r in bottom_first if r.key != key]
    await _renumber(list(reversed(remaining)))
    return list(reversed(await ladder()))


# --- Accounts: claim codes ---
def _council_member(doc: dict) -> CouncilMember:
    return CouncilMember(**_member(doc).model_dump(), claim_code=doc.get("claim_code"), email=doc.get("email"))


@router.post("/members/list", response_model=list[CouncilMember])
async def council_members(body: CodeIn):
    _check(body.code)
    docs = await db.members.find().sort("joined_at", 1).to_list(5000)
    return [_council_member(d) for d in docs]


@router.post("/members/{member_id}/claim-code", response_model=CouncilMember)
async def issue_claim_code(member_id: str, body: CodeIn):
    _check(body.code)
    doc = await db.members.find_one({"id": member_id})
    if not doc:
        raise HTTPException(status_code=404, detail="No such member of the Court.")
    if doc.get("user_id"):
        raise HTTPException(status_code=409, detail="This profile is already bound to an account. Unbind it first.")
    code = "NSIU-" + "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(6))
    await db.members.update_one({"id": member_id}, {"$set": {"claim_code": code}})
    return _council_member(await db.members.find_one({"id": member_id}))


@router.post("/members/{member_id}/unlink", response_model=CouncilMember)
async def unlink_account(member_id: str, body: CodeIn):
    _check(body.code)
    await get_member(member_id)
    await db.members.update_one({"id": member_id}, {"$unset": {"user_id": "", "email": ""}})
    return _council_member(await db.members.find_one({"id": member_id}))


# --- Directive proofs ---
@router.post("/directives/list", response_model=list[Directive])
async def list_directives(body: CodeIn):
    _check(body.code)
    docs = await db.directives.find({}, {"_id": 0}).sort("created_at", -1).to_list(300)
    return [Directive(**d) for d in docs]


async def _decide(directive_id: str, status: str) -> Directive:
    d = await db.directives.find_one({"id": directive_id}, {"_id": 0})
    if not d:
        raise HTTPException(status_code=404, detail="No such directive proof.")
    if d["status"] != "pending":
        raise HTTPException(status_code=409, detail="This proof has already been judged.")
    await db.directives.update_one({"id": directive_id}, {"$set": {"status": status}})
    if status == "approved":
        m = await db.members.find_one({"id": d["member_id"]})
        if m:
            await db.members.update_one({"id": m["id"]}, {"$set": {"loyalty_score": clamp(m.get("loyalty_score", 0) + DIRECTIVE_BONUS)}})
    return Directive(**{**d, "status": status})


@router.post("/directives/{directive_id}/approve", response_model=Directive)
async def approve_directive(directive_id: str, body: CodeIn):
    _check(body.code)
    return await _decide(directive_id, "approved")


@router.post("/directives/{directive_id}/reject", response_model=Directive)
async def reject_directive(directive_id: str, body: CodeIn):
    _check(body.code)
    return await _decide(directive_id, "rejected")


# --- Imperial Gazette ---
@router.post("/gazette", response_model=Dispatch)
async def publish_dispatch(body: DispatchIn):
    _check(body.code)
    return await add_dispatch(headline=body.headline.strip(), summary=body.summary.strip(), date=body.date.isoformat())


@router.post("/gazette/{dispatch_id}/delete", response_model=OkOut)
async def delete_dispatch(dispatch_id: str, body: CodeIn):
    _check(body.code)
    res = await db.dispatches.delete_one({"id": dispatch_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="No such dispatch.")
    return OkOut(ok=True)


# --- Council polls ---
@router.post("/polls", response_model=Poll)
async def council_create_poll(body: PollIn):
    _check(body.code)
    opts = [o for o in body.options if o.strip()]
    if len(opts) < 2:
        raise HTTPException(status_code=400, detail="A poll requires at least two answers.")
    return poll_out(await create_poll(body.question, opts))


@router.post("/polls/{poll_id}/toggle", response_model=Poll)
async def toggle_poll(poll_id: str, body: CodeIn):
    _check(body.code)
    doc = await db.polls.find_one({"id": poll_id})
    if not doc:
        raise HTTPException(status_code=404, detail="No such poll.")
    await db.polls.update_one({"id": poll_id}, {"$set": {"open": not doc.get("open")}})
    return poll_out(await db.polls.find_one({"id": poll_id}))


@router.post("/polls/{poll_id}/delete", response_model=OkOut)
async def delete_poll(poll_id: str, body: CodeIn):
    _check(body.code)
    res = await db.polls.delete_one({"id": poll_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="No such poll.")
    return OkOut(ok=True)
