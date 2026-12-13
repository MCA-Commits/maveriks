"""Application settings, read from environment variables / the .env file."""
import os

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    # Database
    mongo_uri: str = "mongodb://localhost:27017"
    mongo_db: str = "leetblog"
    mongo_max_pool: int = 10

    # Auth
    allowed_domain: str = "kongu.edu"
    jwt_secret: str
    jwt_hours: int = 24 * 7
    cookie_secure: bool = bool(os.getenv("VERCEL"))  # HTTPS-only cookie on Vercel automatically
    admin_emails: str = ""  # comma-separated; these accounts can review reports

    # Web
    cors_origins: str = "http://localhost:5173"


settings = Settings()
