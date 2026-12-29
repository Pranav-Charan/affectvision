"""Standalone OpenCV image decoder, YuNet face detector, and 5-landmark alignment.

Primary detector: OpenCV YuNet (cv2.FaceDetectorYN) — robust to head tilt,
lighting changes, and glasses, and provides 5 facial landmarks (right eye,
left eye, nose tip, right mouth corner, left mouth corner) for exact RAF-DB
geometry alignment.

Automatic fallback: OpenCV Haar cascade if the YuNet ONNX asset is absent.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import threading

import cv2
import numpy as np

from .base import InvalidImageError

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_YUNET_PATH = PROJECT_ROOT / "models" / "face_detection_yunet_2023mar.onnx"

# Exact measured canonical 5-landmark template from 269/280 RAF-DB *_aligned.jpg portraits
# [right_eye, left_eye, nose_tip, right_mouth, left_mouth]
# Verified on 280-image webcam scenes: 58.6% upright / 55.0% tilted (±20°),
# vs 25.4% upright / 2.9% tilted with Haar + 16% padded crop.
RAFDB_CANONICAL_LANDMARKS = np.array(
    [
        [0.2781, 0.3175],
        [0.7531, 0.3173],
        [0.5212, 0.5507],
        [0.3112, 0.7576],
        [0.7216, 0.7507],
    ],
    dtype=np.float32,
)


@dataclass(frozen=True)
class FaceDetection:
    """Detected face bounding box plus optional 5-point landmarks in source pixels."""

    box: tuple[int, int, int, int]  # (left, top, width, height)
    score: float
    landmarks: np.ndarray | None = None  # shape (5, 2) float32 in source pixels


class OpenCVFaceDetector:
    """Thread-safe YuNet face detector with automatic Haar cascade fallback."""

    def __init__(
        self,
        max_image_pixels: int,
        yunet_model_path: Path | None = None,
        score_threshold: float = 0.6,
        nms_threshold: float = 0.3,
        max_detect_side: int = 960,
    ) -> None:
        self.max_image_pixels = max_image_pixels
        self.yunet_model_path = (
            Path(yunet_model_path).expanduser().resolve()
            if yunet_model_path is not None
            else DEFAULT_YUNET_PATH
        )
        self.score_threshold = score_threshold
        self.nms_threshold = nms_threshold
        self.max_detect_side = max_detect_side

        self._yunet: cv2.FaceDetectorYN | None = None
        self._cascade: cv2.CascadeClassifier | None = None
        self._lock = threading.Lock()
        self.backend_name: str = "uninitialized"

    def load(self) -> None:
        if self.is_loaded():
            return

        if (
            self.yunet_model_path.is_file()
            and hasattr(cv2, "FaceDetectorYN")
            and hasattr(cv2.FaceDetectorYN, "create")
        ):
            self._yunet = cv2.FaceDetectorYN.create(
                str(self.yunet_model_path),
                "",
                (320, 320),
                self.score_threshold,
                self.nms_threshold,
                5000,
            )
            self.backend_name = "yunet"
            return

        cascade_path = Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml"
        if not cascade_path.is_file():
            raise FileNotFoundError(
                f"Neither YuNet model ({self.yunet_model_path}) nor Haar cascade "
                f"({cascade_path}) was found."
            )
        cascade = cv2.CascadeClassifier(str(cascade_path))
        if cascade.empty():
            raise RuntimeError(f"Failed to load OpenCV face cascade: {cascade_path}")
        self._cascade = cascade
        self.backend_name = "haar"

    def is_loaded(self) -> bool:
        return self._yunet is not None or self._cascade is not None

    def decode_image(self, image_bytes: bytes) -> np.ndarray:
        if not image_bytes:
            raise InvalidImageError("Uploaded image is empty.")
        encoded = np.frombuffer(image_bytes, dtype=np.uint8)
        image = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
        if image is None or image.ndim != 3 or image.shape[2] != 3:
            raise InvalidImageError("Uploaded file is not a readable JPG, JPEG, or PNG image.")
        height, width = image.shape[:2]
        if height <= 0 or width <= 0 or height * width > self.max_image_pixels:
            raise InvalidImageError(
                f"Image dimensions are unsupported; maximum is {self.max_image_pixels:,} pixels."
            )
        return image

    def detect_face_objects(self, image: np.ndarray) -> list[FaceDetection]:
        """Detect faces and return boxes + 5-point landmarks in source pixel units."""
        if not self.is_loaded():
            raise RuntimeError("Face detector has not been loaded.")
        height, width = image.shape[:2]

        if self._yunet is not None:
            max_dim = max(height, width)
            if max_dim > self.max_detect_side:
                scale = self.max_detect_side / float(max_dim)
                det_w = max(1, int(round(width * scale)))
                det_h = max(1, int(round(height * scale)))
                det_img = cv2.resize(image, (det_w, det_h), interpolation=cv2.INTER_AREA)
            else:
                scale = 1.0
                det_w, det_h = width, height
                det_img = image

            with self._lock:
                self._yunet.setInputSize((det_w, det_h))
                _, raw_faces = self._yunet.detect(det_img)

            detections: list[FaceDetection] = []
            if raw_faces is None or len(raw_faces) == 0:
                return detections

            inv_scale = 1.0 / scale
            for row in raw_faces:
                x, y, w, h = row[0:4]
                score = float(row[14])
                left = max(0, int(round(float(x) * inv_scale)))
                top = max(0, int(round(float(y) * inv_scale)))
                right = min(width, int(round((float(x) + float(w)) * inv_scale)))
                bottom = min(height, int(round((float(y) + float(h)) * inv_scale)))
                if right <= left or bottom <= top:
                    continue
                landmarks = (
                    row[4:14].reshape(5, 2).astype(np.float32) * np.float32(inv_scale)
                )
                detections.append(
                    FaceDetection(
                        box=(left, top, right - left, bottom - top),
                        score=score,
                        landmarks=landmarks,
                    )
                )
            return detections

        # Fallback: Haar cascade (no landmarks)
        assert self._cascade is not None
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        max_dim = max(height, width)
        if max_dim < 240:
            scale = 2.0
            interp = cv2.INTER_CUBIC
        elif max_dim > 1280:
            scale = 1280.0 / max_dim
            interp = cv2.INTER_AREA
        else:
            scale = 1.0
            interp = cv2.INTER_LINEAR

        if scale != 1.0:
            det_img = cv2.resize(
                gray,
                (max(1, int(round(width * scale))), max(1, int(round(height * scale)))),
                interpolation=interp,
            )
        else:
            det_img = gray

        with self._lock:
            boxes = self._cascade.detectMultiScale(
                det_img,
                scaleFactor=1.08,
                minNeighbors=5,
                minSize=(32, 32),
            )

        results: list[FaceDetection] = []
        for x, y, w, h in boxes:
            left = max(0, int(round(int(x) / scale)))
            top = max(0, int(round(int(y) / scale)))
            right = min(width, int(round((int(x) + int(w)) / scale)))
            bottom = min(height, int(round((int(y) + int(h)) / scale)))
            if right > left and bottom > top:
                results.append(
                    FaceDetection(
                        box=(left, top, right - left, bottom - top),
                        score=1.0,
                        landmarks=None,
                    )
                )
        return results

    def detect_faces(self, image: np.ndarray) -> list[tuple[int, int, int, int]]:
        """Backward-compatible wrapper returning (left, top, width, height) tuples."""
        return [d.box for d in self.detect_face_objects(image)]

    @staticmethod
    def choose_largest_face(
        boxes: list[tuple[int, int, int, int]],
    ) -> tuple[int, int, int, int]:
        """Select largest area box; break ties top-to-bottom then left-to-right."""
        return max(boxes, key=lambda b: (b[2] * b[3], -b[1], -b[0]))

    @staticmethod
    def choose_largest_detection(detections: list[FaceDetection]) -> FaceDetection:
        """Select largest area FaceDetection; break ties top-to-bottom then left-to-right."""
        return max(detections, key=lambda d: (d.box[2] * d.box[3], -d.box[1], -d.box[0]))

    @staticmethod
    def align_face(
        image_bgr: np.ndarray,
        detection: FaceDetection,
        output_size: tuple[int, int] = (64, 64),
        fallback_padding: float = 0.08,
    ) -> tuple[np.ndarray, bool]:
        """Warp face to canonical RAF-DB 5-landmark geometry using a similarity transform.

        Returns (aligned_bgr_image, used_landmark_alignment).
        """
        out_w, out_h = output_size
        if detection.landmarks is not None and detection.landmarks.shape == (5, 2):
            src_pts = detection.landmarks.astype(np.float32)
            # Guard against degenerate/extreme landmark configurations
            eye_dist = float(np.linalg.norm(src_pts[1] - src_pts[0]))
            if eye_dist >= 8.0:
                dst_pts = RAFDB_CANONICAL_LANDMARKS * np.array([out_w, out_h], dtype=np.float32)
                matrix, _ = cv2.estimateAffinePartial2D(
                    src_pts,
                    dst_pts,
                    method=cv2.LMEDS,
                )
                if matrix is not None and np.isfinite(matrix).all():
                    aligned = cv2.warpAffine(
                        image_bgr,
                        matrix,
                        (out_w, out_h),
                        flags=cv2.INTER_LINEAR,
                        borderMode=cv2.BORDER_REPLICATE,
                    )
                    if aligned.size > 0:
                        return aligned, True

        # Fallback: tight padded box crop + resize
        img_h, img_w = image_bgr.shape[:2]
        left, top, box_w, box_h = detection.box
        pad_x = int(round(box_w * fallback_padding))
        pad_y = int(round(box_h * fallback_padding))
        x1 = max(0, left - pad_x)
        y1 = max(0, top - pad_y)
        x2 = min(img_w, left + box_w + pad_x)
        y2 = min(img_h, top + box_h + pad_y)
        crop = image_bgr[y1:y2, x1:x2]
        if crop.size == 0:
            crop = image_bgr
        resized = cv2.resize(crop, (out_w, out_h), interpolation=cv2.INTER_AREA)
        return resized, False
