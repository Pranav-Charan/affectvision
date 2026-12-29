"""FastAPI application for AffectVision facial emotion recognition.

By default, serves real-time CPU ONNX inference using the project's trained
AffectVisionSENet model (`models/affectvision_senet.onnx`). Set
AFFECTVISION_MODEL_MODE=mock or unconnected to switch providers if needed.
"""

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from .config import EMOTION_CATEGORIES, settings
from .schemas import HealthResponse, ModelStatusResponse, PredictionResponse
from .services.base import (
    EmotionModelProvider,
    InvalidImageError,
    ModelInferenceError,
    ModelNotLoadedError,
)
from .services.factory import create_model_provider


@asynccontextmanager
async def lifespan(application: FastAPI) -> AsyncIterator[None]:
    """Initialize the selected provider (mock by default; zero ML model access)."""
    provider = create_model_provider(settings)
    provider.load()
    application.state.model_service = provider
    yield
    provider.close()
    application.state.model_service = None


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "AffectVision FastAPI backend serving CPU ONNX facial emotion recognition "
        "powered by AffectVisionSENet (RAF-DB)."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def get_model_service(request: Request) -> EmotionModelProvider:
    provider = getattr(request.app.state, "model_service", None)
    if provider is None or not provider.is_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AffectVision prediction service is not ready.",
        )
    return provider


@app.get("/status", response_model=HealthResponse, include_in_schema=False)
@app.get("/health", response_model=HealthResponse)
def health_check(request: Request) -> HealthResponse:
    provider: EmotionModelProvider | None = getattr(request.app.state, "model_service", None)
    if provider is None:
        return HealthResponse(
            status="ok",
            model_loaded=False,
            is_mock=False,
            mode="unconnected",
            provider="None",
            message="AffectVision API is starting up; no model is connected.",
        )

    model_loaded = provider.is_loaded()
    if provider.mode == "mock":
        msg = "AffectVision API ready in MOCK testing mode. Final ML model is NOT connected."
    elif provider.mode == "onnx" and model_loaded:
        msg = "AffectVision API ready with connected ONNX model."
    else:
        msg = "AffectVision API ready (face detection only; final ML model is NOT connected)."

    return HealthResponse(
        status="ok",
        model_loaded=model_loaded,
        is_mock=provider.is_mock,
        mode=provider.mode,
        provider=provider.provider_label,
        message=msg,
    )


@app.get("/api/v1/model/status", response_model=ModelStatusResponse)
def model_status(
    provider: EmotionModelProvider = Depends(get_model_service),
) -> ModelStatusResponse:
    if provider.mode == "onnx" and provider.is_loaded():
        api_status = "ready"
        msg = f"{provider.model_name} loaded and ready for CPU inference."
    elif provider.mode == "mock":
        api_status = "mock"
        msg = (
            "Running MOCK API provider for frontend/backend testing. "
            "No trained ML model is loaded."
        )
    else:
        api_status = "unconnected"
        msg = "No emotion recognition model is connected yet."

    return ModelStatusResponse(
        status=api_status,
        model_loaded=provider.is_loaded(),
        is_mock=provider.is_mock,
        mode=provider.mode,
        model_name=provider.model_name,
        input_spec="RGB 64x64 float32 normalized to [-1, 1]",
        categories=list(EMOTION_CATEGORIES),
        message=msg,
    )


@app.post("/api/v1/predict", response_model=PredictionResponse, include_in_schema=False)
@app.post("/predict", response_model=PredictionResponse)
async def predict_expression(
    file: UploadFile = File(...),
    provider: EmotionModelProvider = Depends(get_model_service),
) -> PredictionResponse:
    image_bytes = await file.read(settings.max_upload_bytes + 1)
    await file.close()
    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image is empty.",
        )
    if len(image_bytes) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image upload exceeds the {settings.max_upload_bytes // (1024 * 1024)} MB limit.",
        )

    try:
        result = await run_in_threadpool(provider.predict_from_bytes, image_bytes)
    except InvalidImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except ModelNotLoadedError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ModelInferenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AffectVision inference failed.",
        ) from exc

    return PredictionResponse(
        status=result.status,
        face_detection_status="detected" if result.face_detected else "not_detected",
        face_detected=result.face_detected,
        face_count=result.face_count,
        face_box=result.face_box,
        expression=result.expression,
        confidence=result.confidence,
        probabilities=result.probabilities,
        is_mock=result.is_mock,
        prediction_source=result.prediction_source,
        message=result.message,
    )
