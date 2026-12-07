import { useEffect, useRef, useState } from 'react';
import { HALDEN_ASSETS } from '../data/haldenData';
import { TornPaperWebGL } from '../shader/tornPaperWebGL';

export type FooterSheetType = 'privacy' | 'terms' | 'status';

interface NightBandAndFooterProps {
  onOpenContactSales: () => void;
  onOpenFooterSheet: (sheet: FooterSheetType) => void;
}

export function NightBandAndFooter({
  onOpenContactSales,
  onOpenFooterSheet,
}: NightBandAndFooterProps) {
  const bandRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [shaderReady, setShaderReady] = useState(false);

  useEffect(() => {
    const el = bandRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new TornPaperWebGL({
      canvas,
      mode: 'night',
      topTextureUrl: HALDEN_ASSETS.skyFull,
      underTextureUrl: HALDEN_ASSETS.nightSky,
      onReady: () => setShaderReady(true),
      onFallback: () => setFallbackActive(true),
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
    <div id="intelligence" className="halden-night-wrap">
      <section
        ref={bandRef}
        className={`halden-night-band ${revealed ? 'is-revealed' : ''}`}
        style={{
          backgroundImage: `url("${HALDEN_ASSETS.nightSky}")`,
        }}
        aria-labelledby="night-headline"
        data-testid="night-band"
        data-shader-ready={shaderReady ? 'true' : 'false'}
      >
        {!fallbackActive && (
          <canvas
            ref={canvasRef}
            className="halden-night-canvas"
            data-testid="night-canvas"
            aria-label="Interactive split daytime sky and starry night canvas"
          />
        )}

        <div className="halden-night-overlay">
          <h2 id="night-headline" className="halden-night-headline">
            <span className="halden-line-mask">
              <span className="halden-line-inner" style={{ transitionDelay: '40ms' }}>
                Turn Data Into
              </span>
            </span>
            <span className="halden-line-mask">
              <span className="halden-line-inner" style={{ transitionDelay: '130ms' }}>
                Decisions
              </span>
            </span>
          </h2>

          <div className="halden-night-bottom">
            <p className="halden-night-copy">
              Every call, email and deal in one place, so the next move is always obvious.
            </p>
            <button
              type="button"
              className="halden-night-cta"
              onClick={onOpenContactSales}
            >
              Contact Sales
            </button>
          </div>
        </div>
      </section>

      <footer className="halden-footer">
        <p className="halden-footer-copy">© 2026 Halden Labs</p>
        <div className="halden-footer-links" aria-label="Legal and status links">
          <button
            type="button"
            className="halden-footer-link"
            onClick={() => onOpenFooterSheet('privacy')}
          >
            Privacy
          </button>
          <span className="halden-footer-sep" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            className="halden-footer-link"
            onClick={() => onOpenFooterSheet('terms')}
          >
            Terms
          </button>
          <span className="halden-footer-sep" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            className="halden-footer-link"
            onClick={() => onOpenFooterSheet('status')}
          >
            Status
          </button>
        </div>
      </footer>
    </div>
  );
}
