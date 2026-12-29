"""Shared service interface and exceptions for AffectVision model providers."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Literal


class InvalidImageError(ValueError):
    """Raised when uploaded bytes do not contain a supported readable image."""


class ModelNotLoadedError(RuntimeError):
    """Raised if inference is requested before the provider is initialized."""


class ModelInferenceError(RuntimeError):
    """Raised when inference returns an invalid result."""


@dataclass(frozen=True)
class PredictionResult:
    status: Literal["ok", "no_face", "model_not_connected"]
    face_detected: bool
    face_count: int
    face_box: tuple[int, int, int, int] | None
    expression: str | None
    confidence: float | None
    probabilities: dict[str, float]
    is_mock: bool
    prediction_source: Literal["mock", "onnx", "none"]
    message: str


class EmotionModelProvider(ABC):
    """Abstract provider interface so mock and final ONNX models are swappable."""

    mode: Literal["mock", "unconnected", "onnx"]
    model_name: str
    provider_label: str
    is_mock: bool

    @abstractmethod
    def load(self) -> None:
        """Initialize provider resources once during FastAPI startup."""

    @abstractmethod
    def is_loaded(self) -> bool:
        """Return True only when an actual trained model is loaded and ready."""

    @abstractmethod
    def is_available(self) -> bool:
        """Return True when the provider can handle `/predict` requests."""

    @abstractmethod
    def predict_from_bytes(self, image_bytes: bytes) -> PredictionResult:
        """Decode image bytes, detect faces, and return a structured PredictionResult."""

    def close(self) -> None:
        """Optional cleanup hook called on FastAPI shutdown."""
