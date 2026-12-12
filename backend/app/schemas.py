import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

LC_URL = re.compile(r"^https://(www\.)?leetcode\.(com|cn)/")


EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: str = Field(max_length=120)
    password: str = Field(min_length=8, max_length=72)
    department: str | None = Field(default=None, max_length=30)

    @field_validator("email")
    @classmethod
    def valid_email(cls, v):
        if not EMAIL.match(v.strip()):
            raise ValueError("Enter a valid email address")
        return v.strip().lower()

    @field_validator("password")
    @classmethod
    def bcrypt_limit(cls, v):
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v


class LoginIn(BaseModel):
    email: str = Field(max_length=120)
    password: str = Field(max_length=72)


class PostIn(BaseModel):
    kind: Literal["solution", "question", "discussion"] = "solution"
    title: str = Field(min_length=2, max_length=120)
    number: int | None = Field(default=None, ge=1, le=99999)
    difficulty: Literal["Easy", "Medium", "Hard"] | None = None
    url: str | None = Field(default=None, max_length=300)
    explanation: str = Field(min_length=20, max_length=5000)
    language: str | None = Field(default=None, max_length=20)
    code: str | None = Field(default=None, max_length=8000)
    time_complexity: str | None = Field(default=None, max_length=40)
    space_complexity: str | None = Field(default=None, max_length=40)
    tags: list[str] = Field(default_factory=list, max_length=6)

    @field_validator("url")
    @classmethod
    def leetcode_only(cls, v):
        if v and not LC_URL.match(v):
            raise ValueError("Link must be a leetcode.com URL")
        return v or None

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, v):
        out = []
        for t in v:
            t = t.strip().lstrip("#")[:24]
            if t and t not in out:
                out.append(t)
        return out

    @model_validator(mode="after")
    def need_difficulty(self):
        if self.kind == "solution" and not self.difficulty:
            raise ValueError("Pick a difficulty for solutions")
        return self


class CommentIn(BaseModel):
    text: str = Field(default="", max_length=2000)
    parent_id: str | None = None
    audio: str | None = Field(default=None, max_length=1_500_000)  # base64 voice note
    audio_mime: Literal["audio/webm", "audio/ogg", "audio/mp4"] | None = None
    duration: int | None = Field(default=None, ge=1, le=120)

    @model_validator(mode="after")
    def need_content(self):
        if not self.text.strip() and not self.audio:
            raise ValueError("Write something or record a voice note")
        return self
