import React from "react";
import { HOW_IT_WORKS_STEPS } from "../data/affectVisionData";

function StepIllustration({ type }) {
  if (type === "detect") {
    return (
      <svg viewBox="0 0 220 120" width="220" height="120" fill="none" aria-hidden="true">
        <rect x="20" y="14" width="180" height="92" rx="12" fill="#ffffff" stroke="#dbeafe" strokeWidth="1.5" />
        <circle cx="110" cy="56" r="24" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1.6" />
        <circle cx="101" cy="52" r="2.5" fill="#2563eb" />
        <circle cx="119" cy="52" r="2.5" fill="#2563eb" />
        <path d="M101 64C106 68 114 68 119 64" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
        <path d="M74 34V24H84M146 34V24H136M74 82V92H84M146 82V92H136" stroke="#2563eb" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="74" y="24" width="72" height="68" rx="4" stroke="#7c3aed" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
      </svg>
    );
  }
  if (type === "cnn") {
    return (
      <svg viewBox="0 0 220 120" width="220" height="120" fill="none" aria-hidden="true">
        <rect x="20" y="28" width="38" height="64" rx="8" fill="#dbeafe" stroke="#60a5fa" strokeWidth="1.5" />
        <rect x="30" y="38" width="18" height="44" rx="4" fill="#2563eb" opacity="0.28" />
        <path d="M62 60H78" stroke="#64748b" strokeWidth="1.5" strokeDasharray="3 3" />
        <rect x="82" y="20" width="28" height="80" rx="7" fill="#ede9fe" stroke="#8b5cf6" strokeWidth="1.5" />
        <rect x="118" y="28" width="24" height="64" rx="7" fill="#e0e7ff" stroke="#6366f1" strokeWidth="1.5" />
        <path d="M146 60H162" stroke="#64748b" strokeWidth="1.5" strokeDasharray="3 3" />
        <rect x="166" y="36" width="34" height="48" rx="8" fill="#2563eb" opacity="0.14" stroke="#2563eb" strokeWidth="1.5" />
        <circle cx="183" cy="48" r="3" fill="#2563eb" />
        <circle cx="183" cy="60" r="3" fill="#7c3aed" />
        <circle cx="183" cy="72" r="3" fill="#2563eb" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 120" width="220" height="120" fill="none" aria-hidden="true">
      <rect x="20" y="14" width="180" height="92" rx="12" fill="#ffffff" stroke="#dbeafe" strokeWidth="1.5" />
      {[
        { x: 40, h: 32, c: "#ef4444" },
        { x: 62, h: 18, c: "#10b981" },
        { x: 84, h: 26, c: "#8b5cf6" },
        { x: 106, h: 62, c: "#f59e0b" },
        { x: 128, h: 42, c: "#64748b" },
        { x: 150, h: 24, c: "#3b82f6" },
        { x: 172, h: 36, c: "#ec4899" },
      ].map((bar) => (
        <g key={bar.x}>
          <rect x={bar.x} y={28} width="12" height="64" rx="4" fill="#f1f5f9" />
          <rect x={bar.x} y={92 - bar.h} width="12" height={bar.h} rx="4" fill={bar.c} />
        </g>
      ))}
    </svg>
  );
}

export function HowItWorks() {
  return (
    <section className="section" id="how-it-works" aria-labelledby="how-title">
      <div className="container">
        <div className="section-header reveal">
          <div className="section-eyebrow">Pipeline Overview</div>
          <h2 className="section-title" id="how-title">
            How <span className="text-gradient">AffectVision</span> Works
          </h2>
          <p className="section-subtitle">
            From raw pixels to seven calibrated emotion probabilities — a clean,
            three-stage computer vision and deep learning pipeline running locally.
          </p>
        </div>

        <div className="steps-grid">
          {HOW_IT_WORKS_STEPS.map((item, idx) => (
            <article
              key={item.key}
              className={`step-card reveal reveal-delay-${idx + 1}`}
            >
              <div className="step-badge-row">
                <span className="step-tag">{item.step}</span>
              </div>
              <div className="step-illustration">
                <StepIllustration type={item.key} />
              </div>
              <h3 className="step-title">{item.title}</h3>
              <p className="step-desc">{item.description}</p>
              <p className="step-detail">{item.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
