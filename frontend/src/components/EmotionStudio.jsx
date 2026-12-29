import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Upload } from "lucide-react";
import { WebcamStage } from "./WebcamStage";
import { UploadStage } from "./UploadStage";
import { AnalyticsPanel } from "./AnalyticsPanel";

import { EMOTION_ORDER } from "../data/affectVisionData";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);
const ALLOWED_EXT = /\.(jpe?g|png)$/i;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_CAPTURE_SIDE = 960;
const LIVE_SAMPLE_INTERVAL_MS = 450;
const LIVE_EMA_ALPHA = 0.45;
const LIVE_WARMUP_MS = 400;

/**
 * Interactive Emotion Detection Studio.
 * Works cleanly across all three backend modes:
 * - `mock` (default pre-model): Real OpenCV face detection + clearly labelled mock API payload
 * - `unconnected`: Real OpenCV face detection + empty probabilities
 * - `onnx` (future): Final trained ONNX model inference
 */
export function EmotionStudio({ apiClient = null }) {
  const [mode, setMode] = useState("webcam"); // "webcam" | "upload"
  const [backendStatus, setBackendStatus] = useState({
    checked: false,
    available: false,
    modelLoaded: false,
    isMock: false,
    mode: "offline",
  });

  // Webcam state
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const liveAbortRef = useRef(null);
  const liveTimerRef = useRef(null);
  const emaProbsRef = useRef(null);
  const noFaceStreakRef = useRef(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [webcamPrediction, setWebcamPrediction] = useState(null);
  const [webcamAnalyzing, setWebcamAnalyzing] = useState(false);
  const [webcamFeedback, setWebcamFeedback] = useState({
    type: "info",
    text: "Click Start Camera to activate your webcam locally in the browser.",
  });

  // Upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState("");
  const uploadPreviewUrlRef = useRef("");
  const [uploadDims, setUploadDims] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [uploadPrediction, setUploadPrediction] = useState(null);
  const [uploadAnalyzing, setUploadAnalyzing] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState({
    type: "info",
    text: "No image selected. Upload a JPG, JPEG, or PNG photo to analyze.",
  });

  const apiAvailable = Boolean(apiClient && backendStatus.available);
  const realModelConnected = Boolean(apiAvailable && backendStatus.modelLoaded);

  useEffect(() => {
    uploadPreviewUrlRef.current = uploadPreviewUrl;
  }, [uploadPreviewUrl]);

  // Probe backend health
  useEffect(() => {
    if (!apiClient) {
      setBackendStatus({
        checked: true,
        available: false,
        modelLoaded: false,
        isMock: false,
        mode: "offline",
      });
      return undefined;
    }
    let active = true;
    const probe = async () => {
      const health = await apiClient.getHealth();
      if (!active) return;
      setBackendStatus({
        checked: true,
        available: health.available,
        modelLoaded: health.modelLoaded,
        isMock: Boolean(health.isMock),
        mode: health.mode || "offline",
      });
    };
    probe();
    const interval = setInterval(probe, 15_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [apiClient]);

  const stopLiveLoop = useCallback(() => {
    if (liveTimerRef.current) {
      clearTimeout(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    if (liveAbortRef.current) {
      liveAbortRef.current.abort();
      liveAbortRef.current = null;
    }
  }, []);

  const stopCameraTracks = useCallback(() => {
    stopLiveLoop();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    emaProbsRef.current = null;
    noFaceStreakRef.current = 0;
    setIsStreaming(false);
    setIsStartingCamera(false);
  }, [stopLiveLoop]);

  const revokeCapturedPhoto = useCallback(() => {
    setCapturedPhoto((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCameraTracks();
      if (uploadPreviewUrlRef.current) URL.revokeObjectURL(uploadPreviewUrlRef.current);
    };
  }, [stopCameraTracks]);

  const formatPredictionFeedback = useCallback((result, contextLabel) => {
    if (result.status === "no_face") {
      return {
        type: "warning",
        text: `No face detected in ${contextLabel}. Ensure a clear, front-facing view.`,
      };
    }
    if (result.status === "model_not_connected") {
      return {
        type: "info",
        text: `OpenCV detected ${result.face_count} face(s). Final ML model is not connected yet.`,
      };
    }
    if (result.is_mock || result.prediction_source === "mock") {
      return {
        type: "warning",
        text: `MOCK API RESPONSE (not an AI prediction): OpenCV detected ${result.face_count} face(s). Placeholder probabilities displayed to verify integration.`,
      };
    }
    if (result.face_count > 1) {
      return {
        type: "info",
        text: `Analysis successful — ${result.face_count} faces detected (largest face box shown).`,
      };
    }
    return {
      type: "success",
      text: "Analysis successful — prediction returned by the connected ONNX model.",
    };
  }, []);

  // Start camera
  const handleStartCamera = async () => {
    if (isStreaming || isStartingCamera) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setWebcamFeedback({
        type: "error",
        text: "Your browser does not support webcam access. Try a modern browser on localhost or HTTPS.",
      });
      return;
    }

    setIsStartingCamera(true);
    setWebcamFeedback({ type: "info", text: "Requesting webcam permission…" });
    revokeCapturedPhoto();
    setWebcamPrediction(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsStreaming(true);
      setIsStartingCamera(false);
      setWebcamFeedback(
        realModelConnected
          ? { type: "success", text: "Camera active. Live ONNX emotion recognition running." }
          : apiAvailable
          ? {
              type: "warning",
              text: "Camera active — connected to FastAPI MOCK mode (OpenCV face detection live; final ML model NOT connected).",
            }
          : {
              type: "warning",
              text: "Camera active (UI preview — backend offline). You can still capture a photo.",
            }
      );
    } catch (error) {
      setIsStartingCamera(false);
      const name = error?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setWebcamFeedback({
          type: "error",
          text: "Camera permission was denied. Please allow camera access in your browser settings and try again.",
        });
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setWebcamFeedback({
          type: "error",
          text: "No camera device was detected. Connect a webcam or switch to Upload Image mode.",
        });
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        setWebcamFeedback({
          type: "error",
          text: "Your camera is currently in use by another application. Close it and try again.",
        });
      } else {
        setWebcamFeedback({
          type: "error",
          text: "Could not start the camera. Check browser permissions and try again.",
        });
      }
    }
  };

  const handleStopCamera = useCallback(() => {
    stopCameraTracks();
    revokeCapturedPhoto();
    setWebcamAnalyzing(false);
    setWebcamPrediction(null);
    setWebcamFeedback({
      type: "info",
      text: "Camera stopped and resources released.",
    });
  }, [stopCameraTracks, revokeCapturedPhoto]);

  const captureFrameBlob = useCallback(async (maxSide = MAX_CAPTURE_SIDE) => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return null;
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, width, height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
    if (!blob) return null;
    return { blob, width, height };
  }, []);

  const handleCapturePhoto = async () => {
    if (!isStreaming) return;
    stopLiveLoop();
    const frame = await captureFrameBlob(1024);
    if (!frame) {
      setWebcamFeedback({
        type: "error",
        text: "Could not capture a frame yet. Wait a moment for the video feed to stabilize.",
      });
      return;
    }
    const url = URL.createObjectURL(frame.blob);
    setCapturedPhoto((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return { ...frame, url };
    });
    setWebcamPrediction(null);
    setWebcamFeedback({
      type: "success",
      text: "Photo captured! Click Analyze Photo to test backend submission or Retake Photo to continue live.",
    });
  };

  const handleRetakePhoto = () => {
    revokeCapturedPhoto();
    emaProbsRef.current = null;
    noFaceStreakRef.current = 0;
    setWebcamPrediction(null);
    setWebcamFeedback({ type: "info", text: "Returned to live webcam preview." });
  };

  const handleAnalyzeCaptured = async () => {
    if (!capturedPhoto?.blob) return;
    if (!apiAvailable) {
      setWebcamFeedback({
        type: "error",
        text: "Backend connection failure — start the FastAPI server on port 8000 and try again.",
      });
      return;
    }

    setWebcamAnalyzing(true);
    setWebcamFeedback({ type: "info", text: "Analysis in progress…" });
    try {
      const file = new File([capturedPhoto.blob], "captured-frame.jpg", {
        type: "image/jpeg",
      });
      const result = await apiClient.predictExpression(file);
      setWebcamPrediction({
        ...result,
        frameWidth: capturedPhoto.width,
        frameHeight: capturedPhoto.height,
      });
      setWebcamFeedback(formatPredictionFeedback(result, "the captured photo"));
    } catch (error) {
      setWebcamPrediction(null);
      setWebcamFeedback({
        type: "error",
        text: error?.message || "Backend connection failure. Check that FastAPI is running.",
      });
    } finally {
      setWebcamAnalyzing(false);
    }
  };

  // Non-overlapping live sampling loop with EMA temporal smoothing
  useEffect(() => {
    if (!isStreaming || capturedPhoto || !apiAvailable || mode !== "webcam") {
      stopLiveLoop();
      emaProbsRef.current = null;
      noFaceStreakRef.current = 0;
      return undefined;
    }

    let cancelled = false;
    const smoothLiveResult = (raw) => {
      if (raw.status !== "ok" || !raw.face_detected || !raw.probabilities) {
        noFaceStreakRef.current += 1;
        if (noFaceStreakRef.current >= 3) {
          emaProbsRef.current = null;
        }
        return raw;
      }
      noFaceStreakRef.current = 0;
      const prev = emaProbsRef.current;
      const next = {};
      let sum = 0;
      for (const emo of EMOTION_ORDER) {
        const val = typeof raw.probabilities[emo] === "number" ? raw.probabilities[emo] : 0;
        const blended = prev ? LIVE_EMA_ALPHA * val + (1 - LIVE_EMA_ALPHA) * prev[emo] : val;
        next[emo] = blended;
        sum += blended;
      }
      if (sum > 0) {
        for (const emo of EMOTION_ORDER) next[emo] /= sum;
      }
      emaProbsRef.current = next;

      let bestEmo = raw.expression;
      let bestVal = -1;
      for (const emo of EMOTION_ORDER) {
        if (next[emo] > bestVal) {
          bestVal = next[emo];
          bestEmo = emo;
        }
      }
      return {
        ...raw,
        expression: bestEmo,
        confidence: bestVal,
        probabilities: next,
      };
    };

    const runLoop = async () => {
      if (cancelled) return;
      const frame = await captureFrameBlob(MAX_CAPTURE_SIDE);
      if (cancelled || !frame) {
        liveTimerRef.current = setTimeout(runLoop, 300);
        return;
      }

      const controller = new AbortController();
      liveAbortRef.current = controller;
      try {
        const rawResult = await apiClient.predictExpression(frame.blob, controller.signal);
        if (cancelled) return;
        const smoothed = smoothLiveResult(rawResult);
        setWebcamPrediction({
          ...smoothed,
          frameWidth: frame.width,
          frameHeight: frame.height,
        });
        setWebcamFeedback(formatPredictionFeedback(smoothed, "the live webcam feed"));
        liveTimerRef.current = setTimeout(runLoop, LIVE_SAMPLE_INTERVAL_MS);
      } catch (error) {
        if (cancelled || error?.name === "AbortError") return;
        setWebcamFeedback({
          type: "error",
          text: error?.message || "Backend connection lost. Retrying shortly…",
        });
        liveTimerRef.current = setTimeout(runLoop, 3000);
      } finally {
        liveAbortRef.current = null;
      }
    };

    // Short warmup so webcam auto-exposure settles before analyzing the first frame
    liveTimerRef.current = setTimeout(runLoop, LIVE_WARMUP_MS);
    return () => {
      cancelled = true;
      stopLiveLoop();
    };
  }, [
    isStreaming,
    capturedPhoto,
    apiAvailable,
    mode,
    apiClient,
    captureFrameBlob,
    stopLiveLoop,
    formatPredictionFeedback,
  ]);

  // Stop webcam automatically when switching to Upload mode
  const handleSwitchMode = (nextMode) => {
    if (nextMode === mode) return;
    if (nextMode === "upload" && (isStreaming || isStartingCamera || capturedPhoto)) {
      stopCameraTracks();
      revokeCapturedPhoto();
      setWebcamPrediction(null);
      setWebcamFeedback({
        type: "info",
        text: "Camera stopped automatically when switching to Upload Image mode.",
      });
    }
    setMode(nextMode);
  };

  // Upload handlers
  const handleFileSelected = (file) => {
    if (!file) {
      setUploadFeedback({ type: "warning", text: "No image selected." });
      return;
    }
    const validMime = ALLOWED_TYPES.has(file.type);
    const validExt = ALLOWED_EXT.test(file.name);
    if (!validMime && !validExt) {
      setUploadFeedback({
        type: "error",
        text: "Unsupported image format. Please choose a JPG, JPEG, or PNG image.",
      });
      return;
    }
    if (file.size === 0) {
      setUploadFeedback({ type: "error", text: "The selected file is empty." });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadFeedback({
        type: "error",
        text: "Image exceeds the 10 MB upload limit. Please select a smaller file.",
      });
      return;
    }

    if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
    const nextUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setUploadDims({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = nextUrl;

    setSelectedFile(file);
    setUploadPreviewUrl(nextUrl);
    setUploadPrediction(null);
    setUploadFeedback({
      type: "success",
      text: `Image "${file.name}" uploaded successfully. Click Analyze Image to run detection.`,
    });
  };

  const handleRemoveImage = () => {
    if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
    setSelectedFile(null);
    setUploadPreviewUrl("");
    setUploadDims({ width: 0, height: 0 });
    setUploadPrediction(null);
    setUploadFeedback({
      type: "info",
      text: "Image removed. Drop or browse another JPG, JPEG, or PNG photo.",
    });
  };

  const handleAnalyzeImage = async () => {
    if (!selectedFile) {
      setUploadFeedback({ type: "warning", text: "No image selected." });
      return;
    }
    if (!apiAvailable) {
      setUploadFeedback({
        type: "error",
        text: "Backend connection failure — start the FastAPI server on port 8000 and try again.",
      });
      return;
    }

    setUploadAnalyzing(true);
    setUploadFeedback({ type: "info", text: "Analysis in progress…" });
    try {
      const result = await apiClient.predictExpression(selectedFile);
      setUploadPrediction(result);
      setUploadFeedback(formatPredictionFeedback(result, "the uploaded photograph"));
    } catch (error) {
      setUploadPrediction(null);
      setUploadFeedback({
        type: "error",
        text: error?.message || "Backend connection failure. Check that FastAPI is running.",
      });
    } finally {
      setUploadAnalyzing(false);
    }
  };

  const activePrediction = mode === "webcam" ? webcamPrediction : uploadPrediction;
  const activeAnalyzing = mode === "webcam" ? webcamAnalyzing : uploadAnalyzing;

  return (
    <section
      className="section section-subtle"
      id="emotion-detection"
      aria-labelledby="studio-title"
    >
      <div className="container">
        <div className="section-header reveal">
          <div className="section-eyebrow">Interactive AI Studio</div>
          <h2 className="section-title" id="studio-title">
            Emotion Detection <span className="text-gradient">Studio</span>
          </h2>
          <p className="section-subtitle">
            Switch seamlessly between real-time webcam analysis, snapshot capture, and
            uploaded photograph detection — all powered by the same trained
            AffectVisionSENet ONNX model.
          </p>
        </div>

        <div className="studio-wrapper reveal">
          <div className="studio-toolbar">
            <div className="mode-switcher" role="tablist" aria-label="Detection mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "webcam"}
                className={`mode-tab ${mode === "webcam" ? "is-active" : ""}`}
                onClick={() => handleSwitchMode("webcam")}
              >
                <Camera size={16} />
                LIVE WEBCAM
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "upload"}
                className={`mode-tab ${mode === "upload" ? "is-active" : ""}`}
                onClick={() => handleSwitchMode("upload")}
              >
                <Upload size={16} />
                UPLOAD IMAGE
              </button>
            </div>

            <div className="studio-status-group">
              {mode === "webcam" && isStreaming && !capturedPhoto && (
                <span className="status-pill is-live">
                  <span className="dot" />
                  LIVE
                </span>
              )}

              {realModelConnected ? (
                <span className="status-pill is-ready">
                  <span className="dot" />
                  Model Connected
                </span>
              ) : apiAvailable ? (
                <span className="status-pill is-warning">
                  <span className="dot" />
                  {backendStatus.mode === "mock"
                    ? "Mock API Mode · No Model"
                    : "API Ready · Model Not Connected"}
                </span>
              ) : (
                <span className="status-pill is-danger">
                  <span className="dot" />
                  {backendStatus.checked ? "Backend Offline" : "Checking API…"}
                </span>
              )}
            </div>
          </div>

          <div className="studio-grid">
            {mode === "webcam" ? (
              <WebcamStage
                videoRef={videoRef}
                isStreaming={isStreaming}
                isStarting={isStartingCamera}
                capturedPhoto={capturedPhoto}
                isAnalyzing={webcamAnalyzing}
                prediction={webcamPrediction}
                feedback={webcamFeedback}
                modelConnected={realModelConnected}
                apiAvailable={apiAvailable}
                onStartCamera={handleStartCamera}
                onStopCamera={handleStopCamera}
                onCapturePhoto={handleCapturePhoto}
                onAnalyzeCaptured={handleAnalyzeCaptured}
                onRetakePhoto={handleRetakePhoto}
              />
            ) : (
              <UploadStage
                selectedFile={selectedFile}
                previewUrl={uploadPreviewUrl}
                imageDims={uploadDims}
                isDragging={isDragging}
                isAnalyzing={uploadAnalyzing}
                prediction={uploadPrediction}
                feedback={uploadFeedback}
                onFileSelected={handleFileSelected}
                onDragStateChange={setIsDragging}
                onRemoveImage={handleRemoveImage}
                onAnalyzeImage={handleAnalyzeImage}
              />
            )}

            <AnalyticsPanel
              backendStatus={backendStatus}
              prediction={activePrediction}
              isAnalyzing={activeAnalyzing}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
