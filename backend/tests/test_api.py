"""Pre-model backend tests verifying modular mock & unconnected providers.

These tests intentionally do NOT load any ML model file.
"""

from __future__ import annotations

import cv2
import numpy as np
import pytest

from app.config import EMOTION_CATEGORIES, Settings
from app.services.base import InvalidImageError
from app.services.factory import create_model_provider
from app.services.mock_provider import MockEmotionModelProvider, UnconnectedModelProvider


def _make_blank_png() -> bytes:
    image = np.zeros((120, 120, 3), dtype=np.uint8)
    ok, encoded = cv2.imencode(".png", image)
    assert ok
    return encoded.tobytes()


def test_factory_defaults_to_mock_without_loading_ml_model() -> None:
    cfg = Settings(model_mode="mock", onnx_model_path=None)
    provider = create_model_provider(cfg)
    assert isinstance(provider, MockEmotionModelProvider)
    assert provider.is_mock is True
    provider.load()
    assert provider.is_available() is True
    assert provider.is_loaded() is False  # No real model loaded!


def test_factory_supports_unconnected_mode() -> None:
    cfg = Settings(model_mode="unconnected", onnx_model_path=None)
    provider = create_model_provider(cfg)
    assert isinstance(provider, UnconnectedModelProvider)
    assert provider.is_mock is False
    provider.load()
    assert provider.is_available() is True
    assert provider.is_loaded() is False


def test_onnx_mode_requires_explicit_path() -> None:
    cfg = Settings(model_mode="onnx", onnx_model_path=None)
    with pytest.raises(RuntimeError, match="AFFECTVISION_ONNX_PATH"):
        create_model_provider(cfg)


def test_mock_provider_handles_no_face_cleanly() -> None:
    provider = MockEmotionModelProvider(max_image_pixels=24_000_000)
    provider.load()
    result = provider.predict_from_bytes(_make_blank_png())
    assert result.status == "no_face"
    assert result.face_detected is False
    assert result.face_count == 0
    assert result.is_mock is True
    assert result.prediction_source == "mock"
    assert result.probabilities == {}


def test_mock_provider_returns_clearly_labelled_deterministic_payload(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    provider = MockEmotionModelProvider(max_image_pixels=24_000_000)
    provider.load()
    monkeypatch.setattr(provider._detector, "detect_faces", lambda _img: [(10, 12, 60, 60)])
    result = provider.predict_from_bytes(_make_blank_png())
    assert result.status == "ok"
    assert result.face_detected is True
    assert result.face_count == 1
    assert result.face_box == (10, 12, 60, 60)
    assert result.is_mock is True
    assert result.prediction_source == "mock"
    assert "MOCK API RESPONSE" in result.message
    assert list(result.probabilities.keys()) == list(EMOTION_CATEGORIES)
    assert sum(result.probabilities.values()) == pytest.approx(1.0, abs=1e-6)
    assert result.confidence == pytest.approx(result.probabilities[result.expression])


def test_unconnected_provider_detects_face_without_fake_probabilities(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    provider = UnconnectedModelProvider(max_image_pixels=24_000_000)
    provider.load()
    monkeypatch.setattr(
        provider._detector,
        "detect_faces",
        lambda _img: [(0, 0, 20, 20), (20, 10, 50, 50)],
    )
    result = provider.predict_from_bytes(_make_blank_png())
    assert result.status == "model_not_connected"
    assert result.face_detected is True
    assert result.face_count == 2
    assert result.face_box == (20, 10, 50, 50)
    assert result.expression is None
    assert result.confidence is None
    assert result.probabilities == {}
    assert result.is_mock is False


def test_invalid_and_empty_images_rejected() -> None:
    provider = MockEmotionModelProvider(max_image_pixels=24_000_000)
    provider.load()
    with pytest.raises(InvalidImageError, match="empty"):
        provider.predict_from_bytes(b"")
    with pytest.raises(InvalidImageError, match="readable"):
        provider.predict_from_bytes(b"not-an-image")
