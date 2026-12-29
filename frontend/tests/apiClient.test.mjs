import assert from "node:assert/strict";
import test from "node:test";
import { AffectVisionApiClient, isValidPrediction } from "../src/services/apiClient.js";

const CANONICAL = ["angry", "disgust", "fear", "happy", "neutral", "sad", "surprise"];

test("validates clearly labelled mock prediction payload", () => {
  const payload = {
    status: "ok",
    face_detection_status: "detected",
    face_detected: true,
    face_count: 1,
    face_box: [10, 12, 80, 80],
    expression: "happy",
    confidence: 0.42,
    probabilities: {
      angry: 0.04,
      disgust: 0.03,
      fear: 0.05,
      happy: 0.42,
      neutral: 0.28,
      sad: 0.06,
      surprise: 0.12,
    },
    is_mock: true,
    prediction_source: "mock",
    message: "MOCK API RESPONSE — NOT AN AI PREDICTION.",
  };
  assert.equal(isValidPrediction(payload), true);
  assert.deepEqual(Object.keys(payload.probabilities), CANONICAL);
});

test("validates model_not_connected response with face box and empty probabilities", () => {
  const payload = {
    status: "model_not_connected",
    face_detection_status: "detected",
    face_detected: true,
    face_count: 1,
    face_box: [15, 20, 60, 60],
    expression: null,
    confidence: null,
    probabilities: {},
    is_mock: false,
    prediction_source: "none",
    message: "Detected 1 face(s), but the final emotion recognition model is not connected yet.",
  };
  assert.equal(isValidPrediction(payload), true);
});

test("validates canonical no_face payload", () => {
  const payload = {
    status: "no_face",
    face_detection_status: "not_detected",
    face_detected: false,
    face_count: 0,
    face_box: null,
    expression: null,
    confidence: null,
    probabilities: {},
    is_mock: true,
    prediction_source: "mock",
    message: "No face was detected.",
  };
  assert.equal(isValidPrediction(payload), true);
});

test("rejects invalid probability sums, bad face_box, or unknown prediction_source", () => {
  assert.equal(
    isValidPrediction({
      status: "ok",
      face_detection_status: "detected",
      face_detected: true,
      face_count: 1,
      face_box: [0, 0, 50, 50],
      expression: "happy",
      confidence: 0.9,
      probabilities: {
        angry: 0.1,
        disgust: 0.1,
        fear: 0.1,
        happy: 0.9,
        neutral: 0.1,
        sad: 0.1,
        surprise: 0.1,
      },
      is_mock: true,
      prediction_source: "mock",
      message: "Bad sum",
    }),
    false
  );

  assert.equal(
    isValidPrediction({
      status: "no_face",
      face_detection_status: "not_detected",
      face_detected: false,
      face_count: 0,
      face_box: null,
      expression: null,
      confidence: null,
      probabilities: {},
      prediction_source: "random_fake",
      message: "Bad source",
    }),
    false
  );
});

test("client trims trailing slash and handles offline backend safely", async () => {
  const client = new AffectVisionApiClient("http://127.0.0.1:19999///");
  assert.equal(client.baseUrl, "http://127.0.0.1:19999");
  const health = await client.getHealth();
  assert.equal(health.available, false);
  assert.equal(health.modelLoaded, false);
  assert.equal(health.mode, "offline");
});
