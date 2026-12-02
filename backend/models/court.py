"""Pydantic models for the NSIU court. Mirrored by hand in frontend/src/lib/court.ts."""

import uuid
from datetime import date, datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, Field

# Ranks are dynamic (stored in `ranks`); "it" is the special off-ladder role.
IT_RANK = "it"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _uid() -> str:
    return str(uuid.uuid4())


class RankDef(BaseModel):
    id: str = Field(default_factory=_uid)
    key: str
    label: str
    plural: str
    abbr: str
    title: str
    duties: str
    order: int  # higher = closer to the throne


class Member(BaseModel):
    id: str = Field(default_factory=_uid)
    name: str
    rank: str
    title: str
    duties: str
    loyalty_status: str
    loyalty_score: float
    pledge: str = ""
    motto: str = ""
    claimed: bool = False  # linked to a signed-in account
    decree_no: str
    protected: bool = False
    joined_at: datetime = Field(default_factory=_now)


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    pledge: str = Field(min_length=1, max_length=500)


class CourtState(BaseModel):
    emperor_resigned: bool = False
    member_count: int = 0


class PasswordIn(BaseModel):
    password: str


class ResignationIn(BaseModel):
    password: str
    resigned: bool


class OkOut(BaseModel):
    ok: bool


# --- Member account actions ---
class Directive(BaseModel):
    id: str = Field(default_factory=_uid)
    member_id: str
    member_name: str
    dispatch_id: Optional[str] = None
    dispatch_headline: str = ""
    note: str
    status: Literal["pending", "approved", "rejected"] = "pending"
    created_at: datetime = Field(default_factory=_now)


class MeOut(BaseModel):
    member: Optional[Member] = None
    next_pledge_at: Optional[datetime] = None
    next_pardon_at: Optional[datetime] = None
    directives: list[Directive] = []
    voted_polls: list[str] = []


class ClaimIn(BaseModel):
    claim_code: str = Field(min_length=4, max_length=32)


class MottoIn(BaseModel):
    motto: str = Field(max_length=120)


class DirectiveIn(BaseModel):
    note: str = Field(min_length=3, max_length=400)
    dispatch_id: Optional[str] = None


class PardonIn(BaseModel):
    target_id: str


class VoteIn(BaseModel):
    option_id: str


# --- Gazette & polls ---
class Dispatch(BaseModel):
    id: str = Field(default_factory=_uid)
    number: str
    date: str  # YYYY-MM-DD
    headline: str
    summary: str
    created_at: datetime = Field(default_factory=_now)


class PollOption(BaseModel):
    id: str
    label: str
    votes: int = 0


class Poll(BaseModel):
    id: str
    question: str
    options: list[PollOption]
    open: bool
    total_votes: int
    created_at: datetime


# --- High Council Chancellery ---
class CodeIn(BaseModel):
    code: str


class RankCreateIn(BaseModel):
    code: str
    label: str = Field(min_length=1, max_length=40)
    plural: str = Field(default="", max_length=60)
    abbr: str = Field(default="", max_length=6)
    title: str = Field(default="", max_length=80)
    duties: str = Field(default="", max_length=400)
    position: int = Field(default=0, ge=0)  # index in the top-first list


class RankUpdateIn(BaseModel):
    code: str
    label: Optional[str] = Field(default=None, min_length=1, max_length=40)
    plural: Optional[str] = Field(default=None, max_length=60)
    abbr: Optional[str] = Field(default=None, max_length=6)
    title: Optional[str] = Field(default=None, max_length=80)
    duties: Optional[str] = Field(default=None, max_length=400)


class MemberUpdateIn(BaseModel):
    code: str
    name: Optional[str] = Field(default=None, min_length=1, max_length=80)
    joined_at: Optional[date] = None  # YYYY-MM-DD
    loyalty_score: Optional[float] = Field(default=None, ge=0, le=100)


class CouncilMember(Member):
    claim_code: Optional[str] = None
    email: Optional[str] = None


class DispatchIn(BaseModel):
    code: str
    headline: str = Field(min_length=1, max_length=140)
    date: date
    summary: str = Field(min_length=1, max_length=1200)


class PollIn(BaseModel):
    code: str
    question: str = Field(min_length=3, max_length=200)
    options: list[str] = Field(min_length=2, max_length=6)
