import React from "react";
import { CheckCircle2 } from "lucide-react";
import { EMOTION_META, MODEL_SPECS } from "../data/affectVisionData";

export function AboutSection() {
  return (
    <section
      className="section section-subtle"
      id="about"
      aria-labelledby="about-title"
    >
      <div className="container">
        <div className="about-layout">
          <div className="about-copy reveal">
            <div className="section-eyebrow">About AffectVision</div>
            <h2 id="about-title">
              Making Human Emotions Understandable{" "}
              <span className="text-gradient">Through AI.</span>
            </h2>
            <p>
              AffectVision is an AI-powered facial emotion recognition system that uses
              computer vision and deep learning to classify facial expressions into seven
              emotion categories. It supports live webcam detection and image-based
              emotion analysis.
            </p>
            <p>
              Developed as an academic computer vision project, AffectVision integrates a
              custom Squeeze-and-Excitation Residual CNN (AffectVisionSENet, 523K
              parameters) trained on RAF-DB and exported to ONNX Runtime with a local
              FastAPI inference service — keeping camera streams private while delivering
              transparent seven-class probability distributions.
            </p>

            <div className="about-highlights">
              {[
                "Custom AffectVisionSENet ONNX model (523K params)",
                "Unified pipeline for webcam & photos",
                "Local CPU inference — no external AI APIs",
                "Full 7-class probability transparency",
              ].map((item) => (
                <div key={item} className="about-highlight-item">
                  <CheckCircle2 size={18} className="about-highlight-icon" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <aside className="specs-card reveal reveal-delay-2" aria-label="Trained AffectVisionSENet model specifications">
            <div className="specs-card-head">
              <h3>Model &amp; Evaluation Summary</h3>
              <span className="specs-pill">RAF-DB · ONNX</span>
            </div>

            <div className="specs-grid">
              {MODEL_SPECS.map((spec) => (
                <div key={spec.label} className="spec-box">
                  <div className="spec-label">{spec.label}</div>
                  <div className="spec-value">{spec.value}</div>
                  <div className="spec-note">{spec.note}</div>
                </div>
              ))}
            </div>

            <div className="specs-classes" aria-label="Canonical emotion order">
              {EMOTION_META.map((emotion, idx) => (
                <span key={emotion.key} className="specs-class-chip">
                  {idx + 1}. {emotion.label}
                </span>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
