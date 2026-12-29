import React from "react";
import { ArrowRight, Camera, Upload } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { NAV_LINKS } from "../data/affectVisionData";

export function Footer() {
  return (
    <>
      <section className="section" id="contact" aria-labelledby="contact-title">
        <div className="container">
          <div className="contact-band reveal">
            <div className="contact-band-copy">
              <h2 id="contact-title">Ready to Test AffectVision Live?</h2>
              <p>
                Launch the interactive detection studio to analyze real-time facial
                expressions from your webcam or uploaded photographs using our trained
                AffectVisionSENet ONNX model.
              </p>
            </div>
            <div className="contact-band-actions">
              <a href="#emotion-detection" className="btn btn-white btn-lg">
                <Camera size={18} />
                Open Detection Studio
              </a>
              <a href="#how-it-works" className="btn btn-outline-white btn-lg">
                How It Works
                <ArrowRight size={17} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <a href="#home" className="brand-link">
                <BrandLogo size={32} />
                <span>AffectVision</span>
              </a>
              <p>
                An academic AI facial emotion recognition platform combining computer
                vision, a custom RAF-DB Convolutional Neural Network on ONNX Runtime,
                FastAPI, and React.
              </p>
            </div>

            <div className="footer-col">
              <h4>Navigation</h4>
              <ul>
                {NAV_LINKS.map((link) => (
                  <li key={link.id}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-col">
              <h4>Core Stack</h4>
              <ul className="footer-tech-list">
                <li>Python &amp; FastAPI</li>
                <li>ONNX Runtime (CPU)</li>
                <li>OpenCV Haar Cascade</li>
                <li>RAF-DB Custom CNN (RGB 64×64)</li>
                <li>React / Vite / CSS</li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} AffectVision — Academic Computer Vision Project.</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Upload size={14} /> Local CPU inference · AffectVisionSENet ONNX
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
