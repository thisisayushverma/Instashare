from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    MAX_PEERS_PER_ROOM: int = 2
    MAX_ROOMS: int = 50
    MAX_MESSAGE_BYTES: int = 65536
    IDLE_TIMEOUT_SECONDS: int = 300
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:5173,http://192.168.1.104:3000"
    RESOLVE_MDNS_LOCAL: bool = True

    @property
    def allowed_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]


settings = Settings()
