"""Pydantic models for the NSIU court. Mirrored by hand in frontend/src/lib/court.ts."""

import uuid
from datetime import date, datetime, timezone
from typing import Optional

from pydantic import BaseModel, EmailStr, Field

# Ranks are dynamic (stored in `ranks`); "it" is the special off-ladder role.
IT_RANK = "it"


class RankDef(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    key: str
    label: str
    plural: str
    abbr: str
    title: str
    duties: str
    order: int  # higher = closer to the throne


class Member(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    rank: str
    title: str
    duties: str
    loyalty_status: str
    loyalty_score: float
    pledge: str = ""
    decree_no: str
    protected: bool = False
    joined_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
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
