"""Factory selecting the active AffectVision model provider cleanly."""

from __future__ import annotations

from ..config import Settings
from .base import EmotionModelProvider
from .mock_provider import MockEmotionModelProvider, UnconnectedModelProvider


def create_model_provider(app_settings: Settings) -> EmotionModelProvider:
    """Create the configured provider without touching any ML model in mock mode."""
    mode = app_settings.model_mode

    if mode == "onnx":
        if app_settings.onnx_model_path is None:
            raise RuntimeError(
                "AFFECTVISION_MODEL_MODE=onnx requires AFFECTVISION_ONNX_PATH to be set."
            )
        # Lazy import ensures ONNX Runtime and model files are untouched in mock mode.
        from .onnx_provider import ONNXEmotionModelProvider

        return ONNXEmotionModelProvider(
            model_path=app_settings.onnx_model_path,
            max_image_pixels=app_settings.max_image_pixels,
        )

    if mode == "unconnected":
        return UnconnectedModelProvider(max_image_pixels=app_settings.max_image_pixels)

    return MockEmotionModelProvider(max_image_pixels=app_settings.max_image_pixels)
