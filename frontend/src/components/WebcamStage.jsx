import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Info,
  RefreshCw,
  ScanFace,
  Sparkles,
  Video,
} from "lucide-react";
import { BoundingBoxOverlay } from "./BoundingBoxOverlay";
import { EMOTION_BY_KEY } from "../data/affectVisionData";

export function WebcamStage({
  videoRef,
  isStreaming,
  isStarting,
  capturedPhoto,
  isAnalyzing,
  prediction,
  feedback,
  modelConnected,
  apiAvailable,
  onStartCamera,
  onStopCamera,
  onCapturePhoto,
  onAnalyzeCaptured,
  onRetakePhoto,
}) {
  const viewportRef = useRef(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [sourceSize, setSourceSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;

    const update = () => {
      setViewportSize({ width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track frame/photo dimensions for accurate bounding box overlay alignment
  useEffect(() => {
    if (capturedPhoto) {
      setSourceSize({ width: capturedPhoto.width, height: capturedPhoto.height });
    } else if (isStreaming && videoRef.current?.videoWidth) {
      setSourceSize({
        width: videoRef.current.videoWidth,
        height: videoRef.current.videoHeight,
      });
    }
  }, [capturedPhoto, isStreaming, videoRef, prediction]);

  const dominantMeta = prediction?.expression
    ? EMOTION_BY_KEY[prediction.expression]
    : null;
  const bboxLabel =
    dominantMeta && typeof prediction?.confidence === "number"
      ? `${dominantMeta.label} ${(prediction.confidence * 100).toFixed(0)}%`
      : null;

  return (
    <div className="stage-card">
      <div className="media-viewport" ref={viewportRef}>
        {/* Top Overlay Chips */}
        {(isStreaming || capturedPhoto) && (
          <div className="viewport-badge-top">
            {capturedPhoto ? (
              <span className="overlay-chip">
                <Camera size={13} />
                Captured Snapshot
              </span>
            ) : (
              <span className="overlay-chip">
                <span className="live-dot" />
                LIVE
              </span>
            )}

            {prediction?.face_detected ? (
              <span className="overlay-chip">
                <ScanFace size={13} />
                {prediction.face_count} {prediction.face_count === 1 ? "Face" : "Faces"}
              </span>
            ) : null}
          </div>
        )}

        {/* Live video element */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          aria-label="Live webcam preview"
          className={!isStreaming || capturedPhoto ? "is-hidden" : undefined}
        />

        {/* Captured photograph preview */}
        {capturedPhoto && (
          <img
            src={capturedPhoto.url}
            alt="Captured webcam frame"
            className="captured-photo-img"
          />
        )}

        {/* Placeholder when camera is off */}
        {!isStreaming && !capturedPhoto && (
          <div className="viewport-placeholder">
            <div className="viewport-placeholder-icon">
              <Video size={28} />
            </div>
            <h3>{isStarting ? "Requesting Camera Access…" : "Camera Is Off"}</h3>
            <p>
              {isStarting
                ? "Please allow webcam permission in your browser prompt to start the live preview."
                : "Click Start Camera to stream locally in your browser. You can also capture any frame for snapshot analysis."}
            </p>
          </div>
        )}

        {/* Face bounding box overlay */}
        {(isStreaming || capturedPhoto) && prediction?.face_detected && (
          <BoundingBoxOverlay
            faceBox={prediction.face_box}
            sourceWidth={prediction.frameWidth || sourceSize.width}
            sourceHeight={prediction.frameHeight || sourceSize.height}
            containerWidth={viewportSize.width}
            containerHeight={viewportSize.height}
            label={bboxLabel}
            color={dominantMeta?.color || "#2563eb"}
          />
        )}

        {/* Loading indicator */}
        {(isAnalyzing || isStarting) && (
          <div className="loading-scrim">
            <div className="spinner" />
            <span>{isStarting ? "Initializing camera…" : "Analyzing facial expression…"}</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="controls-row">
        {!capturedPhoto ? (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onStartCamera}
              disabled={isStreaming || isStarting}
            >
              <Camera size={17} />
              Start Camera
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onStopCamera}
              disabled={!isStreaming && !isStarting}
            >
              <CameraOff size={17} />
              Stop Camera
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCapturePhoto}
              disabled={!isStreaming}
            >
              <ScanFace size={17} />
              Capture Photo
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onAnalyzeCaptured}
              disabled={isAnalyzing}
            >
              <Sparkles size={17} />
              {isAnalyzing ? "Analyzing…" : "Analyze Photo"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onRetakePhoto}
              disabled={isAnalyzing}
            >
              <RefreshCw size={17} />
              Retake Photo
            </button>
          </>
        )}

        <span className="controls-meta">
          {capturedPhoto
            ? `${capturedPhoto.width}×${capturedPhoto.height} snapshot`
            : isStreaming
            ? modelConnected
              ? "Live ~0.45s · smoothed"
              : apiAvailable
              ? "Mock API ~0.45s"
              : "Preview mode"
            : "Idle"}
        </span>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className={`studio-alert is-${feedback.type}`} role="status">
          {feedback.type === "error" || feedback.type === "warning" ? (
            <AlertCircle size={18} />
          ) : feedback.type === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <Info size={18} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
}
