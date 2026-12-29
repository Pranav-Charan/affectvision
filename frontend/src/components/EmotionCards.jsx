import React from "react";
import {
  Angry,
  AlertTriangle,
  Frown,
  Meh,
  Smile,
  Sparkles,
  CircleSlash,
} from "lucide-react";
import { EMOTION_META } from "../data/affectVisionData";

export function EmotionIcon({ emotionKey, size = 24 }) {
  switch (emotionKey) {
    case "angry":
      return <Angry size={size} strokeWidth={2} />;
    case "disgust":
      return <CircleSlash size={size} strokeWidth={2} />;
    case "fear":
      return <AlertTriangle size={size} strokeWidth={2} />;
    case "happy":
      return <Smile size={size} strokeWidth={2} />;
    case "neutral":
      return <Meh size={size} strokeWidth={2} />;
    case "sad":
      return <Frown size={size} strokeWidth={2} />;
    case "surprise":
      return <Sparkles size={size} strokeWidth={2} />;
    default:
      return <Meh size={size} strokeWidth={2} />;
  }
}

export function EmotionCards() {
  return (
    <section
      className="section section-subtle"
      id="emotions"
      aria-labelledby="emotions-title"
    >
      <div className="container">
        <div className="section-header reveal">
          <div className="section-eyebrow">Seven Expression Categories</div>
          <h2 className="section-title" id="emotions-title">
            Recognizing the Full Spectrum of{" "}
            <span className="text-gradient">Human Expression</span>
          </h2>
          <p className="section-subtitle">
            Every prediction evaluates the exact same canonical seven-class taxonomy
            trained on real-world RAF-DB facial imagery.
          </p>
        </div>

        <div className="emotions-grid">
          {EMOTION_META.map((emotion, index) => (
            <article
              key={emotion.key}
              className={`emotion-card reveal reveal-delay-${(index % 3) + 1}`}
              style={{
                "--card-accent": emotion.color,
                "--card-soft": emotion.softBg,
                "--card-border": emotion.border,
              }}
            >
              <div className="emotion-card-head">
                <div className="emotion-icon-wrap">
                  <EmotionIcon emotionKey={emotion.key} size={26} />
                </div>
                <span className="emotion-index">0{index + 1}</span>
              </div>
              <h3>{emotion.label}</h3>
              <p>{emotion.description}</p>
              <span className="emotion-cues">{emotion.cues}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
