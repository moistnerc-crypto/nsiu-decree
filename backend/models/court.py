"""Pydantic models for the NSIU court. Mirrored by hand in frontend/src/lib/court.ts."""

import uuid
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, EmailStr, Field

Rank = Literal["emperor", "king", "prince", "disciple", "geeker", "jester", "it"]

# Bottom → top. "it" sits outside the ladder.
LADDER: list[str] = ["jester", "geeker", "disciple", "prince", "king", "emperor"]


class Member(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    rank: Rank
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
