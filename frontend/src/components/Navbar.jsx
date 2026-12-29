import React, { useEffect, useState } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { NAV_LINKS } from "../data/affectVisionData";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);

      const offset = window.scrollY + 140;
      let current = "home";
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.id);
        if (el && el.offsetTop <= offset) {
          current = link.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLinkClick = () => {
    setMenuOpen(false);
  };

  return (
    <>
      <header className={`navbar ${scrolled ? "is-scrolled" : ""}`}>
        <div className="container navbar-inner">
          <a href="#home" className="brand-link" aria-label="AffectVision Home">
            <BrandLogo size={34} />
            <span>
              Affect<span className="brand-accent">Vision</span>
            </span>
          </a>

          <nav aria-label="Primary navigation">
            <ul className="nav-links">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    className={`nav-link ${activeId === link.id ? "is-active" : ""}`}
                    aria-current={activeId === link.id ? "true" : undefined}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="nav-actions">
            <a href="#emotion-detection" className="btn btn-primary btn-sm">
              Get Started
              <ArrowRight size={15} />
            </a>
            <button
              type="button"
              className="mobile-toggle"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-drawer ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
        <nav className="mobile-drawer-links" aria-label="Mobile navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.href}
              className={activeId === link.id ? "is-active" : ""}
              onClick={handleLinkClick}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <a
          href="#emotion-detection"
          className="btn btn-primary"
          style={{ width: "100%" }}
          onClick={handleLinkClick}
        >
          Get Started
          <ArrowRight size={16} />
        </a>
      </div>
    </>
  );
}
