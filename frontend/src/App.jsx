import React from "react";
import { Navbar } from "./components/Navbar";
import { HeroSection } from "./components/HeroSection";
import { EmotionStudio } from "./components/EmotionStudio";
import { HowItWorks } from "./components/HowItWorks";
import { EmotionCards } from "./components/EmotionCards";
import { TechnologySection } from "./components/TechnologySection";
import { AboutSection } from "./components/AboutSection";
import { Footer } from "./components/Footer";
import { useScrollReveal } from "./hooks/useReveal";

export function App({ apiClient = null }) {
  useScrollReveal();

  return (
    <div className="app-root">
      <Navbar />
      <main>
        <HeroSection />
        <EmotionStudio apiClient={apiClient} />
        <HowItWorks />
        <EmotionCards />
        <TechnologySection />
        <AboutSection />
      </main>
      <Footer />
    </div>
  );
}

export default App;
