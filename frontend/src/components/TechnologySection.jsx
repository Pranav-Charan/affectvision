import React from "react";
import {
  Brain,
  Code2,
  Cpu,
  Eye,
  FileCode2,
  Layers,
  Palette,
  Server,
  Terminal,
} from "lucide-react";
import { TECHNOLOGIES } from "../data/affectVisionData";

function TechIcon({ name }) {
  switch (name) {
    case "Python":
      return <Terminal size={22} />;
    case "Deep Learning":
      return <Brain size={22} />;
    case "Convolutional Neural Networks":
      return <Layers size={22} />;
    case "OpenCV":
      return <Eye size={22} />;
    case "ONNX Runtime":
      return <Cpu size={22} />;
    case "FastAPI":
      return <Server size={22} />;
    case "React / JavaScript":
      return <Code2 size={22} />;
    case "HTML":
      return <FileCode2 size={22} />;
    case "CSS":
      return <Palette size={22} />;
    default:
      return <Cpu size={22} />;
  }
}

export function TechnologySection() {
  return (
    <section className="section" id="technology" aria-labelledby="technology-title">
      <div className="container">
        <div className="section-header reveal">
          <div className="section-eyebrow">Technology Stack</div>
          <h2 className="section-title" id="technology-title">
            Engineered With Modern{" "}
            <span className="text-gradient">AI &amp; Web Technologies</span>
          </h2>
          <p className="section-subtitle">
            Combining efficient computer vision, a custom ONNX-exported CNN, a fast
            Python API, and a polished React interface for responsive real-time analysis.
          </p>
        </div>

        <div className="tech-grid">
          {TECHNOLOGIES.map((tech, idx) => (
            <article
              key={tech.name}
              className={`tech-card reveal reveal-delay-${(idx % 3) + 1}`}
            >
              <div className="tech-card-top">
                <div
                  className="tech-icon"
                  style={{ background: tech.soft, color: tech.accent }}
                >
                  <TechIcon name={tech.name} />
                </div>
                <div>
                  <div className="tech-role">{tech.role}</div>
                  <h3>{tech.name}</h3>
                </div>
              </div>
              <p>{tech.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
