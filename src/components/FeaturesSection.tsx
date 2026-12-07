import { useEffect, useRef, useState } from 'react';
import {
  FEATURE_TABS,
  FeatureIconKey,
  HALDEN_ASSETS,
  WEEKDAYS,
} from '../data/haldenData';
import {
  TAB_AUTO_ADVANCE_MS,
  createTabController,
  selectTabManually,
  setTabBarHovered,
  tickTabController,
} from '../lib/formsAndTabs';

interface FeaturesSectionProps {
  externalTabIndex: number | null;
  onExternalTabHandled: () => void;
}

function FeatureLineIcon({ icon }: { icon: FeatureIconKey }) {
  const common = {
    width: 19,
    height: 19,
    viewBox: '0 0 20 20',
    fill: 'none',
    stroke: '#c81d25',
    strokeWidth: 1.5,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    'aria-hidden': true as const,
  };

  switch (icon) {
    case 'insights':
      return (
        <svg {...common}>
          <path d="M3 15.5L8 10.5L11.5 13.5L17 6" />
          <path d="M13 6H17V10" />
        </svg>
      );
    case 'engagement':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="14" height="10" />
          <path d="M7 14V17L10.5 14" />
          <path d="M6.5 8.5H13.5" />
        </svg>
      );
    case 'performance':
      return (
        <svg {...common}>
          <path d="M4 16V10M10 16V5M16 16V8" />
        </svg>
      );
    case 'satisfaction':
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="7" />
          <path d="M7.2 11.4C7.9 12.6 8.9 13.2 10 13.2C11.1 13.2 12.1 12.6 12.8 11.4" />
          <circle cx="7.7" cy="8.2" r="0.7" fill="#c81d25" />
          <circle cx="12.3" cy="8.2" r="0.7" fill="#c81d25" />
        </svg>
      );
    case 'sequences':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="5" height="5" />
          <rect x="12" y="11" width="5" height="5" />
          <path d="M8 6.5H14.5V11" />
        </svg>
      );
    case 'reminders':
      return (
        <svg {...common}>
          <circle cx="10" cy="10.5" r="6.5" />
          <path d="M10 7V10.5L12.5 12" />
          <path d="M7.5 2.5H12.5" />
        </svg>
      );
    case 'routing':
      return (
        <svg {...common}>
          <path d="M3 10H10L15 5" />
          <path d="M10 10L15 15" />
          <path d="M12.5 5H15V7.5M12.5 15H15V12.5" />
        </svg>
      );
    case 'handoffs':
      return (
        <svg {...common}>
          <path d="M3 7H15M12 4L15 7L12 10" />
          <path d="M17 13H5M8 10L5 13L8 16" />
        </svg>
      );
    case 'forecasts':
      return (
        <svg {...common}>
          <path d="M3 16H17" />
          <path d="M4 13L8 9L11.5 11L16 5" />
          <path d="M13 5H16V8" />
        </svg>
      );
    case 'dashboards':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="6" height="6" />
          <rect x="11" y="3" width="6" height="6" />
          <rect x="3" y="11" width="6" height="6" />
          <rect x="11" y="11" width="6" height="6" />
        </svg>
      );
    case 'winrates':
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="7" />
          <path d="M10 3V10H17" />
        </svg>
      );
    case 'cohorts':
      return (
        <svg {...common}>
          <path d="M3 5H17M3 10H13M3 15H9" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3" y="4.5" width="14" height="12.5" />
          <path d="M3 8.5H17M7 2.5V5.5M13 2.5V5.5" />
        </svg>
      );
    case 'inbox':
      return (
        <svg {...common}>
          <rect x="3" y="4.5" width="14" height="11" />
          <path d="M3 5.5L10 11L17 5.5" />
        </svg>
      );
    case 'telephony':
      return (
        <svg {...common}>
          <path d="M5.5 3.5H8.5L9.8 7L7.8 8.4C8.7 10.3 10.2 11.8 12.1 12.7L13.5 10.7L17 12V15C17 15.8 16.3 16.5 15.5 16.5C8.6 16.5 3.5 11.4 3.5 4.5C3.5 3.9 4.4 3.5 5.5 3.5Z" />
        </svg>
      );
    case 'billing':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="14" height="10" />
          <path d="M3 8.5H17M6.5 12H9.5" />
        </svg>
      );
  }
}

export function FeaturesSection({
  externalTabIndex,
  onExternalTabHandled,
}: FeaturesSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);

  const [revealed, setRevealed] = useState(false);
  const [controller, setController] = useState(() => createTabController(FEATURE_TABS.length, 0));
  const [displayedIndex, setDisplayedIndex] = useState(0);
  const [isSwapping, setIsSwapping] = useState(false);
  const [mediaOffset, setMediaOffset] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const controllerRef = useRef(controller);
  controllerRef.current = controller;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  }, []);

  // Scroll-into-view reveal
  useEffect(() => {
    const el = sectionRef.current;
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
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Handle external tab selection (e.g. from navigation menu)
  useEffect(() => {
    if (externalTabIndex !== null && externalTabIndex >= 0 && externalTabIndex < FEATURE_TABS.length) {
      setController((prev) => selectTabManually(prev, externalTabIndex));
      onExternalTabHandled();
    }
  }, [externalTabIndex, onExternalTabHandled]);

  // Auto-advance timer (4.2s) paused on hover and stopped permanently on click
  useEffect(() => {
    if (reducedMotion || !revealed) return;
    let lastTime = performance.now();
    let rafId = 0;

    const loop = (now: number) => {
      const dt = Math.min(100, now - lastTime);
      lastTime = now;
      const current = controllerRef.current;
      if (!current.autoAdvanceStopped && !current.isHovered) {
        const res = tickTabController(current, dt);
        setController(res.state);
      }
      if (!controllerRef.current.autoAdvanceStopped) {
        rafId = requestAnimationFrame(loop);
      }
    };

    if (!controllerRef.current.autoAdvanceStopped) {
      rafId = requestAnimationFrame(loop);
    }
    return () => cancelAnimationFrame(rafId);
  }, [revealed, reducedMotion, controller.autoAdvanceStopped]);

  // Blur-drop-fade swap transition when activeIndex changes
  useEffect(() => {
    if (controller.activeIndex === displayedIndex) return;
    if (reducedMotion) {
      setDisplayedIndex(controller.activeIndex);
      return;
    }
    setIsSwapping(true);
    const swapTimer = window.setTimeout(() => {
      setDisplayedIndex(controller.activeIndex);
      setIsSwapping(false);
    }, 210);
    return () => window.clearTimeout(swapTimer);
  }, [controller.activeIndex, displayedIndex, reducedMotion]);

  const handleSelectTab = (idx: number) => {
    setController((prev) => selectTabManually(prev, idx));
  };

  const handleMediaMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !mediaRef.current) return;
    const rect = mediaRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setMediaOffset({ x: nx, y: ny });
  };

  const handleMediaLeave = () => {
    setMediaOffset({ x: 0, y: 0 });
  };

  const activeTab = FEATURE_TABS[displayedIndex];
  const progressRatio = controller.autoAdvanceStopped
    ? 0
    : Math.min(1, controller.elapsedMs / TAB_AUTO_ADVANCE_MS);

  return (
    <section
      id="platform"
      ref={sectionRef}
      className={`halden-features ${revealed ? 'is-revealed' : ''}`}
      aria-labelledby="features-heading"
      data-testid="features-section"
      data-active-tab={FEATURE_TABS[controller.activeIndex].id}
    >
      <div className="halden-features-left">
        <div className="halden-features-top">
          <div
            className="halden-tabbar halden-reveal-item"
            style={{ transitionDelay: '0ms' }}
            role="tablist"
            aria-label="Halden platform capabilities"
            onMouseEnter={() => setController((prev) => setTabBarHovered(prev, true))}
            onMouseLeave={() => setController((prev) => setTabBarHovered(prev, false))}
          >
            <div
              className="halden-tab-slab"
              aria-hidden="true"
              style={{
                transform: `translateX(${controller.activeIndex * 100}%)`,
              }}
            />
            {FEATURE_TABS.map((tab, idx) => {
              const isActive = controller.activeIndex === idx;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.id}`}
                  className={`halden-tab-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleSelectTab(idx)}
                >
                  <span className="halden-tab-label">{tab.label}</span>
                  {isActive && !controller.autoAdvanceStopped && !reducedMotion && (
                    <span className="halden-tab-progress" aria-hidden="true">
                      <span
                        className="halden-tab-progress-fill"
                        style={{ transform: `scaleX(${progressRatio})` }}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            id={`panel-${activeTab.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab.id}`}
            className={`halden-feature-copy halden-reveal-item ${isSwapping ? 'is-swapping' : ''}`}
            style={{ transitionDelay: '70ms' }}
          >
            <h2 id="features-heading" className="halden-feature-heading">
              {activeTab.heading}
            </h2>
            <p className="halden-feature-paragraph">{activeTab.paragraph}</p>
          </div>
        </div>

        <div
          className={`halden-feature-grid halden-reveal-item ${isSwapping ? 'is-swapping' : ''}`}
          style={{ transitionDelay: '140ms' }}
        >
          {activeTab.items.map((item) => (
            <div key={item.label} className="halden-feature-item">
              <div className="halden-feature-icon-wrap">
                <FeatureLineIcon icon={item.icon} />
              </div>
              <h3 className="halden-feature-item-title">{item.label}</h3>
              <p className="halden-feature-item-desc">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div
        ref={mediaRef}
        className="halden-features-media halden-reveal-item"
        style={{ transitionDelay: '100ms' }}
        onPointerMove={handleMediaMove}
        onPointerLeave={handleMediaLeave}
      >
        <img
          src={HALDEN_ASSETS.statues}
          alt="Ancient stone shrine guardians and weathered cedar torii beneath a crimson moon and circling ravens"
          className="halden-statues-img"
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          style={{
            transform: `scale(1.14) translate3d(${(-mediaOffset.x * 10).toFixed(2)}px, ${(-mediaOffset.y * 10).toFixed(2)}px, 0)`,
          }}
        />

        <div
          className="halden-glass-chart-wrap"
          data-testid="glass-chart-card"
          style={{
            transform: `perspective(900px) translate3d(${(mediaOffset.x * 14).toFixed(2)}px, ${(mediaOffset.y * 14).toFixed(2)}px, 0) rotateX(${(-mediaOffset.y * 4.5).toFixed(2)}deg) rotateY(${(mediaOffset.x * 4.5).toFixed(2)}deg)`,
          }}
        >
          <div className="halden-glass-chart-panel">
            <div className="halden-chart-plot" aria-label={`${activeTab.chartTag} weekly activity chart`}>
              <div className="halden-chart-stage">
                <div
                  className="halden-chart-guide"
                  style={{ bottom: `${activeTab.dashedLinePercent}%` }}
                >
                  <span className="halden-chart-tag">{activeTab.chartTag}</span>
                  <span className="halden-chart-dashed" aria-hidden="true" />
                </div>

                <div className="halden-chart-bars">
                  {WEEKDAYS.map((day, idx) => {
                    const pct = activeTab.bars[idx];
                    const isHighlighted = day === activeTab.highlightedDay;
                    return (
                      <div key={day} className="halden-chart-bar-track">
                        <div
                          className={`halden-chart-bar ${isHighlighted ? 'is-highlighted' : ''}`}
                          style={{
                            height: `${pct}%`,
                            transitionDelay: `${idx * 45}ms`,
                          }}
                          data-day={day}
                          data-value={pct}
                        >
                          {isHighlighted && (
                            <span className="halden-chart-bar-marker" aria-hidden="true">
                              <span className="halden-chart-bar-dot" />
                              <span className="halden-chart-bar-dash" />
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="halden-chart-days">
                {WEEKDAYS.map((day) => {
                  const isHighlighted = day === activeTab.highlightedDay;
                  return (
                    <span
                      key={day}
                      className={`halden-chart-day ${isHighlighted ? 'is-highlighted' : ''}`}
                    >
                      {day}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
