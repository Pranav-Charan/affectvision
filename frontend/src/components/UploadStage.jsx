import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Info,
  ScanFace,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { BoundingBoxOverlay } from "./BoundingBoxOverlay";
import { EMOTION_BY_KEY } from "../data/affectVisionData";

export function UploadStage({
  selectedFile,
  previewUrl,
  imageDims,
  isDragging,
  isAnalyzing,
  prediction,
  feedback,
  onFileSelected,
  onDragStateChange,
  onRemoveImage,
  onAnalyzeImage,
}) {
  const inputRef = useRef(null);
  const viewportRef = useRef(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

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
  }, [previewUrl]);

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onDragStateChange(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onDragStateChange(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onDragStateChange(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) onFileSelected(file);
    event.target.value = "";
  };

  const triggerBrowse = () => {
    inputRef.current?.click();
  };

  const dominantMeta = prediction?.expression
    ? EMOTION_BY_KEY[prediction.expression]
    : null;
  const bboxLabel =
    dominantMeta && typeof prediction?.confidence === "number"
      ? `${dominantMeta.label} ${(prediction.confidence * 100).toFixed(0)}%`
      : null;

  return (
    <div className="stage-card">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="hidden-file-input"
        onChange={handleInputChange}
        aria-label="Upload a JPG, JPEG, or PNG photograph"
      />

      {!previewUrl ? (
        <div
          className={`dropzone ${isDragging ? "is-dragging" : ""}`}
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerBrowse}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              triggerBrowse();
            }
          }}
          aria-label="Drop a JPG, JPEG, or PNG image here or click to browse"
        >
          <div className="dropzone-icon">
            <ImagePlus size={30} />
          </div>
          <h3>Drop Your Photograph Here</h3>
          <p>Drag and drop a clear, front-facing photo to analyze facial expressions.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={(e) => {
              e.stopPropagation();
              triggerBrowse();
            }}
          >
            <Upload size={17} />
            Browse Files
          </button>
          <div className="dropzone-formats">
            <span className="format-pill">JPG</span>
            <span className="format-pill">JPEG</span>
            <span className="format-pill">PNG</span>
            <span className="format-pill">MAX 10 MB</span>
          </div>
        </div>
      ) : (
        <div className="media-viewport" ref={viewportRef}>
          <div className="viewport-badge-top">
            <span className="overlay-chip">
              <Upload size={13} />
              {selectedFile?.name || "Uploaded Photo"}
            </span>
            {prediction?.face_detected ? (
              <span className="overlay-chip">
                <ScanFace size={13} />
                {prediction.face_count} {prediction.face_count === 1 ? "Face" : "Faces"}
              </span>
            ) : null}
          </div>

          <img
            src={previewUrl}
            alt="Uploaded photograph preview"
            className="upload-preview-img"
          />

          {prediction?.face_detected && (
            <BoundingBoxOverlay
              faceBox={prediction.face_box}
              sourceWidth={imageDims.width}
              sourceHeight={imageDims.height}
              containerWidth={viewportSize.width}
              containerHeight={viewportSize.height}
              label={bboxLabel}
              color={dominantMeta?.color || "#2563eb"}
            />
          )}

          {isAnalyzing && (
            <div className="loading-scrim">
              <div className="spinner" />
              <span>Analyzing uploaded photograph…</span>
            </div>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="controls-row">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onAnalyzeImage}
          disabled={!selectedFile || isAnalyzing}
        >
          <Sparkles size={17} />
          {isAnalyzing ? "Analyzing…" : "Analyze Image"}
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={triggerBrowse}
          disabled={isAnalyzing}
        >
          <Upload size={17} />
          {selectedFile ? "Upload Another" : "Browse Files"}
        </button>

        {selectedFile && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={onRemoveImage}
            disabled={isAnalyzing}
          >
            <Trash2 size={17} />
            Remove Image
          </button>
        )}

        <span className="controls-meta">
          {selectedFile
            ? `${(selectedFile.size / 1024).toFixed(0)} KB · ${imageDims.width || "—"}×${imageDims.height || "—"}`
            : "No file selected"}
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
