from functools import lru_cache

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    frontend_url: str = "http://localhost:5173"
    database_url: str = "sqlite:///./bantudata.db"

    allow_case_storage: bool = True
    data_retention_days: int = Field(30, ge=1, le=365)

    ai_enabled: bool = True
    gemini_api_key: SecretStr = SecretStr("")
    ai_model: str = Field("", pattern=r"^[A-Za-z0-9._-]*$")

    rate_limit_per_minute: int = Field(60, ge=1)
    ai_rate_limit_per_minute: int = Field(10, ge=1)

    @property
    def ai_available(self) -> bool:
        return bool(self.ai_enabled and self.gemini_api_key.get_secret_value() and self.ai_model)

    @property
    def sqlalchemy_url(self) -> str:
        # Supabase and most hosts hand out postgresql:// URLs; use the psycopg 3 driver.
        for prefix in ("postgres://", "postgresql://"):
            if self.database_url.startswith(prefix):
                return "postgresql+psycopg://" + self.database_url[len(prefix):]
        return self.database_url

    @model_validator(mode="after")
    def check_production(self):
        if self.app_env == "production":
            if not self.frontend_url.startswith("https://"):
                raise ValueError("FRONTEND_URL harus memakai https:// pada mode production.")
            if self.allow_case_storage and self.database_url.startswith("sqlite"):
                raise ValueError(
                    "Mode production dengan penyimpanan kasus membutuhkan DATABASE_URL PostgreSQL."
                )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
