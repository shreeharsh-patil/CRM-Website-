import { useEffect, useRef, useState } from 'react';
import { HALDEN_ASSETS } from '../data/haldenData';
import { TornPaperWebGL } from '../shader/tornPaperWebGL';

interface HeroSectionProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onOpenSignIn: () => void;
  onOpenContactSales: () => void;
  signedInEmail: string | null;
  onSignOut: () => void;
}

export function HeroSection({
  menuOpen,
  onToggleMenu,
  onOpenSignIn,
  onOpenContactSales,
  signedInEmail,
  onSignOut,
}: HeroSectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hintVisible, setHintVisible] = useState(true);
  const [shaderReady, setShaderReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new TornPaperWebGL({
      canvas,
      mode: 'hero',
      topTextureUrl: HALDEN_ASSETS.skyFull,
      underTextureUrl: HALDEN_ASSETS.painting,
      onReady: () => setShaderReady(true),
      onFallback: () => setFallbackActive(true),
      onFirstTear: () => setHintVisible(false),
    });

    const ok = renderer.init();
    if (!ok) {
      setFallbackActive(true);
    }

    return () => {
      renderer.dispose();
    };
  }, []);

  return (
    <header
      id="top"
      className="halden-hero"
      style={{
        backgroundImage: `url("${HALDEN_ASSETS.skyPlaceholder}")`,
      }}
      data-testid="hero-section"
      data-shader-ready={shaderReady ? 'true' : 'false'}
      data-hint-visible={hintVisible ? 'true' : 'false'}
    >
      {!fallbackActive && (
        <canvas
          ref={canvasRef}
          className="halden-hero-canvas"
          data-testid="hero-canvas"
          aria-label="Interactive torn twilight sky canvas revealing a crimson Sharingan gaze"
        />
      )}

      <nav className="halden-nav" aria-label="Primary navigation">
        <div className="halden-brand-box">
          <a href="#top" className="halden-brand-link" aria-label="Halden home">
            <svg
              className="halden-brand-glyph"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 16A12 12 0 0 1 16 4"
                stroke="#141216"
                strokeWidth="2.4"
                strokeLinecap="square"
              />
              <path
                d="M9.5 16A6.5 6.5 0 0 1 16 9.5"
                stroke="#c81d25"
                strokeWidth="2.2"
                strokeLinecap="square"
              />
            </svg>
            <span className="halden-brand-wordmark">Halden</span>
          </a>

          <button
            type="button"
            className="halden-menu-btn"
            onClick={onToggleMenu}
            aria-label={menuOpen ? 'Toggle navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="halden-nav-drawer"
          >
            <span className={`halden-menu-lines ${menuOpen ? 'is-open' : ''}`} aria-hidden="true">
              <span className="halden-menu-line halden-menu-line-top" />
              <span className="halden-menu-line halden-menu-line-bottom" />
            </span>
          </button>
        </div>

        <div className="halden-nav-actions">
          {signedInEmail ? (
            <button
              type="button"
              className="halden-signin-link"
              onClick={onSignOut}
              title={`Signed in as ${signedInEmail} — click to sign out`}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              className="halden-signin-link"
              onClick={onOpenSignIn}
            >
              Sign In
            </button>
          )}
          <button
            type="button"
            className="halden-primary-btn"
            onClick={onOpenContactSales}
          >
            Contact Sales
          </button>
        </div>
      </nav>

      <div
        className={`halden-hero-hint ${hintVisible ? '' : 'is-hidden'}`}
        aria-hidden={!hintVisible}
      >
        Move to tear the illusion
      </div>
    </header>
  );
}
