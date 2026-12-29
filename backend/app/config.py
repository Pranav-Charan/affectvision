"""Application settings and canonical AffectVision configuration.

Reads optional environment overrides from `backend/.env` (without overriding
real OS environment variables set by Render or your shell).

Default mode is `onnx`, loading `backend/models/affectvision_senet.onnx`.
"""

from dataclasses import dataclass, field
import os
from pathlib import Path


EMOTION_CATEGORIES: tuple[str, ...] = (
    "angry",
    "disgust",
    "fear",
    "happy",
    "neutral",
    "sad",
    "surprise",
)

SUPPORTED_MODEL_MODES: tuple[str, ...] = ("mock", "unconnected", "onnx")

BACKEND_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_ONNX_MODEL_PATH = BACKEND_ROOT / "models" / "affectvision_senet.onnx"


def _load_dotenv(env_path: Path) -> None:
    """Minimal zero-dependency .env loader that preserves existing OS env vars."""
    if not env_path.is_file():
        return
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key:
                os.environ.setdefault(key, value)
    except OSError:
        pass


_load_dotenv(BACKEND_ROOT / ".env")


def _default_model_mode() -> str:
    mode = os.getenv("AFFECTVISION_MODEL_MODE", "onnx").strip().lower()
    if mode not in SUPPORTED_MODEL_MODES:
        return "onnx"
    return mode


def _default_onnx_path() -> Path | None:
    """Resolve explicit AFFECTVISION_ONNX_PATH (relative to backend/) or default."""
    configured = os.getenv("AFFECTVISION_ONNX_PATH", "").strip()
    if configured:
        candidate = Path(configured).expanduser()
        if not candidate.is_absolute():
            candidate = BACKEND_ROOT / candidate
        return candidate.resolve()
    if _default_model_mode() == "onnx":
        return DEFAULT_ONNX_MODEL_PATH.resolve()
    return None


def _default_allowed_origins() -> tuple[str, ...]:
    defaults = (
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "https://affectvision.vercel.app",
    )
    extra_raw = os.getenv("AFFECTVISION_ALLOWED_ORIGINS", "").strip()
    if not extra_raw:
        return defaults
    extras = tuple(item.strip().rstrip("/") for item in extra_raw.split(",") if item.strip())
    return defaults + tuple(item for item in extras if item not in defaults)


@dataclass(frozen=True)
class Settings:
    app_name: str = "AffectVision API"
    app_version: str = "1.0.0"
    model_mode: str = field(default_factory=_default_model_mode)
    onnx_model_path: Path | None = field(default_factory=_default_onnx_path)
    max_upload_bytes: int = 10 * 1024 * 1024
    max_image_pixels: int = 24_000_000
    allowed_origins: tuple[str, ...] = field(default_factory=_default_allowed_origins)


settings = Settings()
