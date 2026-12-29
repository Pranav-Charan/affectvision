"""Application settings and canonical AffectVision configuration.

Default mode is now `onnx`, loading the newly trained AffectVisionSENet model
from `<project_root>/models/affectvision_senet.onnx`. You can still switch modes
using AFFECTVISION_MODEL_MODE=mock|unconnected|onnx and override the model path
with AFFECTVISION_ONNX_PATH.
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

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_ONNX_MODEL_PATH = PROJECT_ROOT / "models" / "affectvision_senet.onnx"


def _default_model_mode() -> str:
    mode = os.getenv("AFFECTVISION_MODEL_MODE", "onnx").strip().lower()
    if mode not in SUPPORTED_MODEL_MODES:
        return "onnx"
    return mode


def _default_onnx_path() -> Path | None:
    """Resolve explicit AFFECTVISION_ONNX_PATH or default project ONNX model."""
    configured = os.getenv("AFFECTVISION_ONNX_PATH", "").strip()
    if configured:
        return Path(configured).expanduser().resolve()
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
