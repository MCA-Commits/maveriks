import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

LC_URL = re.compile(r"^https://(www\.)?leetcode\.(com|cn)/")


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
