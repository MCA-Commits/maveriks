from typing import Literal

from pydantic import BaseModel, Field, model_validator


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
