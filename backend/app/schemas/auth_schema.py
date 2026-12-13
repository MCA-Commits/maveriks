import re

from pydantic import BaseModel, Field, field_validator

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
