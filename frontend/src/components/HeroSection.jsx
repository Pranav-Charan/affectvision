import React from "react";
import { ArrowRight, Compass, Cpu, ScanFace, Sparkles } from "lucide-react";
import { EMOTION_META } from "../data/affectVisionData";

export function HeroSection() {
  return (
    <section className="hero" id="home" aria-labelledby="hero-heading">
      <div className="hero-grid-bg" aria-hidden="true" />
      <div className="container hero-inner">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            <span>Deep Learning · RAF-DB CNN · Real-Time Computer Vision</span>
          </div>

          <h1 className="hero-title" id="hero-heading">
            Understand Emotions.{" "}
            <span className="text-gradient">See Beyond Expressions.</span>
          </h1>

          <p className="hero-desc">
            Experience intelligent facial emotion recognition powered by deep learning.
            Analyze facial expressions in real time using your webcam or uploaded
            photographs.
          </p>

          <div className="hero-ctas">
            <a href="#emotion-detection" className="btn btn-primary btn-lg">
              Start Detection
              <ArrowRight size={18} />
            </a>
            <a href="#technology" className="btn btn-secondary btn-lg">
              <Compass size={18} />
              Explore Technology
            </a>
          </div>

          <div className="hero-metrics">
            <div>
              <div className="hero-metric-value">7 Classes</div>
              <div className="hero-metric-label">Canonical emotion categories</div>
            </div>
            <div>
              <div className="hero-metric-value">79.34%</div>
              <div className="hero-metric-label">RAF-DB official test accuracy</div>
            </div>
            <div>
              <div className="hero-metric-value">Live + Photo</div>
              <div className="hero-metric-label">SE-ResNet ONNX CPU inference</div>
            </div>
          </div>
        </div>

        <div className="hero-visual" aria-label="Illustrated preview of the AffectVision detection studio">
          <div className="hero-orb hero-orb-blue" aria-hidden="true" />
          <div className="hero-orb hero-orb-violet" aria-hidden="true" />

          <div className="hero-chip hero-chip-top">
            <div className="hero-chip-icon">
              <ScanFace size={18} />
            </div>
            <div>
              <div className="hero-chip-label">Face Detection</div>
              <div className="hero-chip-val">OpenCV Haar</div>
            </div>
          </div>

          <div className="hero-chip hero-chip-bottom">
            <div className="hero-chip-icon">
              <Cpu size={18} />
            </div>
            <div>
              <div className="hero-chip-label">Model Input</div>
              <div className="hero-chip-val">RGB 64×64 ONNX</div>
            </div>
          </div>

          <div className="hero-card">
            <div className="hero-card-bar">
              <div className="hero-card-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="hero-card-pill">
                <Sparkles size={12} />
                Interface Preview
              </div>
            </div>

            <div className="hero-viewport">
              <div className="hero-scan-line" aria-hidden="true" />
              <svg
                viewBox="0 0 360 270"
                width="100%"
                height="100%"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Stylized illustration of facial expression landmark scanning"
              >
                <defs>
                  <linearGradient id="face-bg" x1="0" y1="0" x2="360" y2="270" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#ede9fe" stopOpacity="0.6" />
                  </linearGradient>
                  <linearGradient id="frame-grad" x1="90" y1="30" x2="270" y2="230" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#7c3aed" />
                  </linearGradient>
                </defs>
                {/* Soft geometric portrait silhouette */}
                <circle cx="180" cy="135" r="96" fill="url(#face-bg)" />
                <circle cx="180" cy="135" r="76" fill="#ffffff" stroke="rgba(37,99,235,0.12)" strokeWidth="2" />
                {/* Stylized shoulders */}
                <path
                  d="M114 218C124 188 150 176 180 176C210 176 236 188 246 218"
                  fill="#dbeafe"
                  stroke="#93c5fd"
                  strokeWidth="1.5"
                />
                {/* Stylized head */}
                <ellipse cx="180" cy="126" rx="44" ry="54" fill="#eff6ff" stroke="#60a5fa" strokeWidth="1.8" />
                {/* Hair arc */}
                <path
                  d="M138 118C140 82 158 70 180 70C202 70 220 82 222 118C210 100 194 94 180 94C166 94 150 100 138 118Z"
                  fill="url(#frame-grad)"
                  opacity="0.22"
                />
                {/* Facial landmarks mesh */}
                <g stroke="#2563eb" strokeWidth="0.9" opacity="0.35">
                  <line x1="162" y1="118" x2="198" y2="118" />
                  <line x1="162" y1="118" x2="180" y2="136" />
                  <line x1="198" y1="118" x2="180" y2="136" />
                  <line x1="180" y1="136" x2="164" y2="152" />
                  <line x1="180" y1="136" x2="196" y2="152" />
                  <line x1="164" y1="152" x2="196" y2="152" />
                </g>
                {/* Eyes */}
                <circle cx="162" cy="118" r="4" fill="#2563eb" />
                <circle cx="198" cy="118" r="4" fill="#2563eb" />
                {/* Eyebrows */}
                <path d="M152 108C157 104 166 104 171 108" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M189 108C194 104 203 104 208 108" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                {/* Nose */}
                <path d="M180 122V138" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
                {/* Gentle neutral-warm mouth curve */}
                <path d="M164 152C172 160 188 160 196 152" stroke="#7c3aed" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                {/* Bounding box corner reticles */}
                <g stroke="url(#frame-grad)" strokeWidth="3.5" strokeLinecap="round" fill="none">
                  <path d="M108 72V54C108 50.7 110.7 48 114 48H132" />
                  <path d="M252 72V54C252 50.7 249.3 48 246 48H228" />
                  <path d="M108 192V210C108 213.3 110.7 216 114 216H132" />
                  <path d="M252 192V210C252 213.3 249.3 216 246 216H228" />
                </g>
                {/* Bounding box dashed edge */}
                <rect
                  x="108"
                  y="48"
                  width="144"
                  height="168"
                  rx="8"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="1"
                  strokeDasharray="5 5"
                  opacity="0.35"
                />
                {/* Landmark dots */}
                <circle cx="152" cy="108" r="2.2" fill="#7c3aed" />
                <circle cx="208" cy="108" r="2.2" fill="#7c3aed" />
                <circle cx="164" cy="152" r="2.2" fill="#7c3aed" />
                <circle cx="196" cy="152" r="2.2" fill="#7c3aed" />
                <circle cx="180" cy="136" r="2.2" fill="#2563eb" />
              </svg>
            </div>

            <div className="hero-card-footer" aria-label="Seven supported emotion categories">
              {EMOTION_META.map((emotion) => (
                <div className="hero-mini-bar" key={emotion.key}>
                  <div className="hero-mini-track">
                    <div
                      className="hero-mini-fill"
                      style={{ width: "100%", background: emotion.color }}
                    />
                  </div>
                  <span className="hero-mini-label">{emotion.label.slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
