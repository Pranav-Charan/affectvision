"""Pydantic response models for the AffectVision API.

Preserves backward-compatible fields (`status`, `face_detection_status`,
`face_detected`, `face_count`, `face_box`, `expression`, `confidence`,
`probabilities`, `message`) while explicitly identifying mock/unconnected
responses so placeholder data can never be confused with real AI predictions.
"""

from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok"]
    model_loaded: bool
    is_mock: bool = False
    mode: Literal["mock", "unconnected", "onnx"] = "mock"
    provider: str
    message: str


class ModelStatusResponse(BaseModel):
    status: Literal["ready", "mock", "unconnected"]
    model_loaded: bool
    is_mock: bool = False
    mode: Literal["mock", "unconnected", "onnx"] = "mock"
    model_name: str
    input_spec: str
    categories: list[str]
    message: str


class PredictionResponse(BaseModel):
    status: Literal["ok", "no_face", "model_not_connected"]
    face_detection_status: Literal["detected", "not_detected"]
    face_detected: bool
    face_count: int = Field(ge=0)
    face_box: tuple[int, int, int, int] | None = None
    expression: str | None = None
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    probabilities: dict[str, float] = Field(default_factory=dict)
    is_mock: bool = False
    prediction_source: Literal["mock", "onnx", "none"] = "none"
    message: str
