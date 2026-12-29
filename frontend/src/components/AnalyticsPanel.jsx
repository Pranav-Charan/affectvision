import React from "react";
import { Activity, AlertTriangle, CheckCircle2, ScanFace } from "lucide-react";
import { EMOTION_BY_KEY, EMOTION_META } from "../data/affectVisionData";
import { EmotionIcon } from "./EmotionCards";

function formatPct(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return `${(value * 100).toFixed(1)}%`;
}

function getDominantEmotion(prediction) {
  if (
    !prediction ||
    prediction.status !== "ok" ||
    !prediction.face_detected ||
    !prediction.probabilities
  ) {
    return null;
  }
  let bestKey = null;
  let bestVal = -1;
  for (const item of EMOTION_META) {
    const val = prediction.probabilities[item.key];
    if (typeof val === "number" && Number.isFinite(val) && val > bestVal) {
      bestVal = val;
      bestKey = item.key;
    }
  }
  if (!bestKey) return null;
  return { key: bestKey, confidence: bestVal };
}

export function AnalyticsPanel({
  backendStatus,
  prediction,
  isAnalyzing,
}) {
  const realModelConnected = Boolean(backendStatus?.available && backendStatus?.modelLoaded);
  const isMockMode = Boolean(backendStatus?.available && !backendStatus?.modelLoaded);
  const isMockPrediction = Boolean(prediction?.is_mock || prediction?.prediction_source === "mock");

  const dominant = getDominantEmotion(prediction);
  const dominantMeta = dominant ? EMOTION_BY_KEY[dominant.key] : null;
  const hasProbs = Boolean(prediction?.status === "ok" && prediction?.face_detected);
  const faceCount =
    typeof prediction?.face_count === "number" ? prediction.face_count : null;

  let detectionStatusText = "Awaiting Input";
  if (isAnalyzing) detectionStatusText = "Analyzing…";
  else if (prediction?.status === "no_face") detectionStatusText = "No Face Detected";
  else if (prediction?.status === "model_not_connected")
    detectionStatusText = `${faceCount} Face(s) · No Model`;
  else if (hasProbs && isMockPrediction)
    detectionStatusText = `Mock Test (${faceCount} Face${faceCount === 1 ? "" : "s"})`;
  else if (hasProbs && faceCount > 1) detectionStatusText = `${faceCount} Faces Found`;
  else if (hasProbs) detectionStatusText = "Face Detected";
  else if (!backendStatus?.available) detectionStatusText = "Backend Offline";
  else if (isMockMode) detectionStatusText = "Mock API Ready";

  return (
    <aside className="analytics-panel" aria-label="Emotion analytics dashboard" aria-live="polite">
      <div className="analytics-head">
        <h3>Emotion Analytics</h3>
        {realModelConnected ? (
          <span className="status-pill is-ready" style={{ padding: "4px 10px", fontSize: 11 }}>
            <CheckCircle2 size={12} />
            Model Connected
          </span>
        ) : (
          <span className="preview-notice-badge">
            <AlertTriangle size={12} />
            {isMockMode ? "Mock API – Model Not Connected" : "UI Preview – Model Not Connected"}
          </span>
        )}
      </div>

      {/* Explicit warning banner whenever mock data is rendered */}
      {isMockPrediction && hasProbs && (
        <div className="studio-alert is-warning" role="note" style={{ padding: "10px 12px", fontSize: "0.82rem" }}>
          <AlertTriangle size={16} />
          <span>
            <strong>MOCK API RESPONSE — NOT AN AI PREDICTION.</strong> Deterministic placeholder
            values returned by the backend solely to test API &amp; chart rendering.
          </span>
        </div>
      )}

      {/* Dominant Emotion Hero Tile */}
      <div className="dominant-card">
        <div className="dominant-left">
          <div
            className="dominant-icon"
            style={
              dominantMeta
                ? {
                    background: dominantMeta.softBg,
                    color: dominantMeta.color,
                    border: `1px solid ${dominantMeta.border}`,
                  }
                : undefined
            }
          >
            {dominantMeta ? (
              <EmotionIcon emotionKey={dominantMeta.key} size={26} />
            ) : (
              <ScanFace size={26} />
            )}
          </div>
          <div>
            <div className="dominant-label">
              {isMockPrediction && hasProbs ? "Mock Dominant Label" : "Dominant Emotion"}
            </div>
            <div className="dominant-value">
              {dominantMeta
                ? dominantMeta.label
                : isAnalyzing
                ? "Analyzing…"
                : prediction?.status === "no_face"
                ? "No Face"
                : prediction?.status === "model_not_connected"
                ? "Model Pending"
                : "No Result Yet"}
            </div>
          </div>
        </div>
        <div className="dominant-conf">
          <div
            className="dominant-conf-value"
            style={dominantMeta ? { color: dominantMeta.color } : undefined}
          >
            {dominant ? formatPct(dominant.confidence) : "—"}
          </div>
          <div className="dominant-conf-label">
            {isMockPrediction && hasProbs ? "Mock Score" : "Confidence"}
          </div>
        </div>
      </div>

      {/* Face Count & Status */}
      <div className="analytics-stats">
        <div className="stat-tile">
          <div className="stat-tile-label">Faces Detected</div>
          <div className="stat-tile-value">{faceCount !== null ? faceCount : "—"}</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Detection Status</div>
          <div className="stat-tile-value">{detectionStatusText}</div>
        </div>
      </div>

      {/* Seven Emotion Probability Bars + Column Chart */}
      <div className="probs-card">
        <div className="probs-card-title">
          <span>
            {isMockPrediction && hasProbs
              ? "Mock Distribution (Test Only)"
              : "Probability Distribution"}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Activity size={13} /> 7 Classes
          </span>
        </div>

        <div className="prob-list">
          {EMOTION_META.map((emotion) => {
            const rawVal = hasProbs ? prediction.probabilities?.[emotion.key] : null;
            const hasVal = typeof rawVal === "number" && Number.isFinite(rawVal);
            const isDom = dominant?.key === emotion.key;
            const pctWidth = hasVal ? Math.max(0, Math.min(100, rawVal * 100)) : 0;

            return (
              <div key={emotion.key} className="prob-row">
                <div className="prob-row-top">
                  <span className={`prob-name ${isDom ? "is-dominant" : ""}`}>
                    <span className="prob-dot" style={{ background: emotion.color }} />
                    {emotion.label}
                  </span>
                  <span className={`prob-pct ${isDom ? "is-dominant" : ""}`}>
                    {hasVal ? formatPct(rawVal) : "—"}
                  </span>
                </div>
                <div
                  className="prob-track"
                  role="progressbar"
                  aria-valuenow={hasVal ? Math.round(pctWidth) : 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${emotion.label} probability`}
                >
                  <div
                    className="prob-fill"
                    style={{
                      width: `${pctWidth}%`,
                      background: isDom ? emotion.color : `${emotion.color}cc`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Column Chart */}
        <div className="mini-chart-wrap" aria-hidden="true">
          <div className="mini-chart-cols">
            {EMOTION_META.map((emotion) => {
              const rawVal = hasProbs ? prediction.probabilities?.[emotion.key] : null;
              const pctHeight =
                typeof rawVal === "number" && Number.isFinite(rawVal)
                  ? Math.max(4, Math.min(100, rawVal * 100))
                  : 0;
              return (
                <div key={emotion.key} className="mini-chart-col">
                  <div className="mini-chart-bar-track">
                    <div
                      className="mini-chart-bar-fill"
                      style={{
                        height: `${pctHeight}%`,
                        background: emotion.color,
                      }}
                    />
                  </div>
                  <span className="mini-chart-label">{emotion.label.slice(0, 3)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="analytics-footnote">
        {prediction?.message
          ? prediction.message
          : realModelConnected
          ? "Start the webcam or analyze an uploaded photo to view real seven-class probabilities."
          : "No final ML model is connected yet. In mock API mode, OpenCV performs real face detection while returning clearly labelled placeholder probabilities for UI/API testing."}
      </p>
    </aside>
  );
}
