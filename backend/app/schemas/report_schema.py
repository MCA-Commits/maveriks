from typing import Literal

from pydantic import BaseModel, Field


class ReportIn(BaseModel):
    target_type: Literal["post", "comment"]
    target_id: str
    reason: Literal["spam", "harassment", "inappropriate", "plagiarism", "other"]
    note: str | None = Field(default=None, max_length=300)


class ResolveIn(BaseModel):
    action: Literal["dismiss", "remove"]
