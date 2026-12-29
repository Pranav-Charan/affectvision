"""Clearly labelled mock & unconnected providers for pre-model development.

Neither provider touches any ML model file or runs neural network inference.
- `MockEmotionModelProvider`: Runs REAL image decoding & OpenCV face detection,
  then returns a deterministic, explicitly labelled mock probability payload
  (`is_mock=True`, `prediction_source="mock"`) solely to verify frontend ↔
  backend communication and analytics rendering.
- `UnconnectedModelProvider`: Runs REAL image decoding & OpenCV face detection,
  then returns `status="model_not_connected"` with empty probabilities.
"""

from __future__ import annotations

from ..config import EMOTION_CATEGORIES
from .base import EmotionModelProvider, PredictionResult
from .face_detector import OpenCVFaceDetector


# Deterministic, NON-random mock test probabilities strictly for UI/API contract testing.
# Sum == 1.0000 exactly across the 7 canonical classes.
_MOCK_TEST_PROBABILITIES: dict[str, float] = {
    "angry": 0.04,
    "disgust": 0.03,
    "fear": 0.05,
    "happy": 0.42,
    "neutral": 0.28,
    "sad": 0.06,
    "surprise": 0.12,
}


class MockEmotionModelProvider(EmotionModelProvider):
    """Pre-model API testing provider. Does NOT load any ML model."""

    mode = "mock"
    model_name = "Mock API Provider (Final Model Not Connected)"
    provider_label = "MockPipelineProvider (No ML Model)"
    is_mock = True

    def __init__(self, max_image_pixels: int) -> None:
        self._detector = OpenCVFaceDetector(max_image_pixels=max_image_pixels)

    def load(self) -> None:
        self._detector.load()

    def is_loaded(self) -> bool:
        # Always False because NO trained ML model is loaded.
        return False

    def is_available(self) -> bool:
        return self._detector.is_loaded()

    def predict_from_bytes(self, image_bytes: bytes) -> PredictionResult:
        image = self._detector.decode_image(image_bytes)
        faces = self._detector.detect_faces(image)

        if not faces:
            return PredictionResult(
                status="no_face",
                face_detected=False,
                face_count=0,
                face_box=None,
                expression=None,
                confidence=None,
                probabilities={},
                is_mock=True,
                prediction_source="mock",
                message=(
                    "No face was detected by OpenCV. (Mock API mode — final ML model "
                    "is not connected yet.)"
                ),
            )

        face_box = self._detector.choose_largest_face(faces)
        probs = {emo: _MOCK_TEST_PROBABILITIES[emo] for emo in EMOTION_CATEGORIES}
        dominant = max(probs, key=lambda key: probs[key])
        face_note = (
            f"Detected {len(faces)} faces (largest face box shown)."
            if len(faces) > 1
            else "Detected 1 face."
        )
        return PredictionResult(
            status="ok",
            face_detected=True,
            face_count=len(faces),
            face_box=face_box,
            expression=dominant,
            confidence=probs[dominant],
            probabilities=probs,
            is_mock=True,
            prediction_source="mock",
            message=(
                f"MOCK API RESPONSE — NOT AN AI PREDICTION. {face_note} "
                "Placeholder probabilities returned solely to test frontend/backend integration."
            ),
        )


class UnconnectedModelProvider(EmotionModelProvider):
    """Face-detection-only provider returning empty probabilities until model integration."""

    mode = "unconnected"
    model_name = "No Model Connected"
    provider_label = "OpenCVFaceDetectorOnly (No ML Model)"
    is_mock = False

    def __init__(self, max_image_pixels: int) -> None:
        self._detector = OpenCVFaceDetector(max_image_pixels=max_image_pixels)

    def load(self) -> None:
        self._detector.load()

    def is_loaded(self) -> bool:
        return False

    def is_available(self) -> bool:
        return self._detector.is_loaded()

    def predict_from_bytes(self, image_bytes: bytes) -> PredictionResult:
        image = self._detector.decode_image(image_bytes)
        faces = self._detector.detect_faces(image)

        if not faces:
            return PredictionResult(
                status="no_face",
                face_detected=False,
                face_count=0,
                face_box=None,
                expression=None,
                confidence=None,
                probabilities={},
                is_mock=False,
                prediction_source="none",
                message="No face was detected. Upload a clear, front-facing face image.",
            )

        face_box = self._detector.choose_largest_face(faces)
        return PredictionResult(
            status="model_not_connected",
            face_detected=True,
            face_count=len(faces),
            face_box=face_box,
            expression=None,
            confidence=None,
            probabilities={},
            is_mock=False,
            prediction_source="none",
            message=(
                f"Detected {len(faces)} face(s), but the final emotion recognition model "
                "is not connected yet."
            ),
        )
