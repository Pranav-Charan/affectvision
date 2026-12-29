/**
 * HTTP client for the AffectVision FastAPI backend.
 * Strictly validates responses and preserves explicit `is_mock` / `prediction_source`
 * flags so mock test payloads are never presented as real AI predictions.
 */
import { EMOTION_ORDER } from "../data/affectVisionData.js";

const DEFAULT_LOCAL_API_URL = "http://127.0.0.1:8000";
const DEFAULT_PROD_API_URL = "/api";
const REQUEST_TIMEOUT_MS = 12_000;

function resolveDefaultApiUrl() {
  if (typeof window !== "undefined") {
    const host = window.location?.hostname || "";
    if (host === "localhost" || host === "127.0.0.1") {
      return DEFAULT_LOCAL_API_URL;
    }
    return DEFAULT_PROD_API_URL;
  }
  return DEFAULT_LOCAL_API_URL;
}

function isFiniteProbability(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

export function isValidPrediction(payload) {
  if (!payload || typeof payload !== "object") return false;
  if (typeof payload.message !== "string" || !Number.isInteger(payload.face_count)) {
    return false;
  }
  if (payload.face_count < 0 || typeof payload.face_detected !== "boolean") {
    return false;
  }
  if (payload.is_mock !== undefined && typeof payload.is_mock !== "boolean") {
    return false;
  }
  if (
    payload.prediction_source !== undefined &&
    !["mock", "onnx", "none"].includes(payload.prediction_source)
  ) {
    return false;
  }

  if (payload.status === "no_face") {
    return (
      payload.face_detection_status === "not_detected" &&
      payload.face_detected === false &&
      payload.face_count === 0 &&
      payload.face_box === null &&
      payload.expression === null &&
      payload.confidence === null &&
      payload.probabilities &&
      typeof payload.probabilities === "object" &&
      !Array.isArray(payload.probabilities) &&
      Object.keys(payload.probabilities).length === 0
    );
  }

  if (payload.status === "model_not_connected") {
    return (
      payload.face_detection_status === "detected" &&
      payload.face_detected === true &&
      payload.face_count >= 1 &&
      Array.isArray(payload.face_box) &&
      payload.face_box.length === 4 &&
      payload.expression === null &&
      payload.confidence === null &&
      payload.probabilities &&
      typeof payload.probabilities === "object" &&
      Object.keys(payload.probabilities).length === 0
    );
  }

  if (
    payload.status !== "ok" ||
    payload.face_detection_status !== "detected" ||
    payload.face_detected !== true ||
    payload.face_count < 1 ||
    !EMOTION_ORDER.includes(payload.expression) ||
    !isFiniteProbability(payload.confidence) ||
    !Array.isArray(payload.face_box) ||
    payload.face_box.length !== 4 ||
    !payload.face_box.every((value) => Number.isInteger(value) && value >= 0)
  ) {
    return false;
  }

  const [, , width, height] = payload.face_box;
  if (width <= 0 || height <= 0) return false;

  const probabilities = payload.probabilities;
  if (!probabilities || typeof probabilities !== "object" || Array.isArray(probabilities)) {
    return false;
  }
  if (Object.keys(probabilities).length !== EMOTION_ORDER.length) return false;
  if (EMOTION_ORDER.some((emotion) => !isFiniteProbability(probabilities[emotion]))) {
    return false;
  }

  const total = EMOTION_ORDER.reduce((sum, emotion) => sum + probabilities[emotion], 0);
  return (
    Math.abs(total - 1) <= 1e-4 &&
    Math.abs(probabilities[payload.expression] - payload.confidence) <= 1e-6
  );
}

export class AffectVisionApiClient {
  constructor(baseUrl) {
    const resolved =
      baseUrl ||
      (typeof window !== "undefined" && window.AFFECTVISION_API_URL) ||
      import.meta.env?.VITE_API_URL ||
      resolveDefaultApiUrl();
    this.baseUrl = String(resolved).replace(/\/+$/, "");
  }

  async getHealth() {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        return {
          available: false,
          modelLoaded: false,
          isMock: false,
          mode: "offline",
          message: "",
        };
      }
      const payload = await response.json();
      if (payload?.status !== "ok" || typeof payload.model_loaded !== "boolean") {
        return {
          available: false,
          modelLoaded: false,
          isMock: false,
          mode: "offline",
          message: "",
        };
      }
      return {
        available: true,
        modelLoaded: payload.model_loaded,
        isMock: Boolean(payload.is_mock),
        mode: payload.mode || (payload.model_loaded ? "onnx" : "mock"),
        message: payload.message || "",
      };
    } catch {
      return {
        available: false,
        modelLoaded: false,
        isMock: false,
        mode: "offline",
        message: "",
      };
    }
  }

  /**
   * Sends a webcam frame Blob or uploaded image File as multipart field `file`
   * to `POST /predict`.
   */
  async predictExpression(image, signal) {
    const formData = new FormData();
    formData.append("file", image, image?.name || "webcam-frame.jpg");

    const controller = new AbortController();
    const abortFromCaller = () => controller.abort();
    if (signal?.aborted) controller.abort();
    else signal?.addEventListener("abort", abortFromCaller, { once: true });

    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(`${this.baseUrl}/predict`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
        signal: controller.signal,
      });
    } catch {
      if (signal?.aborted) {
        const aborted = new Error("Prediction request was cancelled.");
        aborted.name = "AbortError";
        throw aborted;
      }
      if (controller.signal.aborted) {
        throw new Error(
          "The prediction service is taking too long. Check the backend and try again."
        );
      }
      throw new Error(
        `Backend connection failure. Ensure the FastAPI server is running at ${this.baseUrl}.`
      );
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", abortFromCaller);
    }

    if (!response.ok) {
      if (response.status === 413) {
        throw new Error("The image is too large. Choose an image no larger than 10 MB.");
      }
      if (response.status === 400 || response.status === 422) {
        throw new Error(
          "This image could not be processed. Try a clear JPG, JPEG, or PNG photograph."
        );
      }
      if (response.status === 503) {
        throw new Error(
          "The AffectVision backend service is not ready. Check the server logs."
        );
      }
      throw new Error("Prediction is temporarily unavailable. Check the backend and try again.");
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error("The prediction service returned an invalid JSON response.");
    }

    if (!isValidPrediction(payload)) {
      throw new Error("The prediction service returned an unexpected response format.");
    }
    return payload;
  }
}

export const defaultApiClient = new AffectVisionApiClient();
