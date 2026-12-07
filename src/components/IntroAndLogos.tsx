import { useEffect, useRef, useState } from 'react';
import { CUSTOMER_LOGOS, CustomerLogo, HALDEN_ASSETS } from '../data/haldenData';

interface IntroAndLogosProps {
  onSelectCustomer: (customer: CustomerLogo) => void;
}

const AVATAR_POSITIONS = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'] as const;

function LogoWordmark({ id, name }: { id: string; name: string }) {
  switch (id) {
    case 'orbita':
      return (
        <span className="logo-lockup logo-orbita">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="10" cy="10" r="2.2" fill="currentColor" />
          </svg>
          <span>{name}</span>
        </span>
      );
    case 'quillhub':
      return (
        <span className="logo-lockup logo-quillhub">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
            <polygon points="10,4.5 11.9,10 10,15.5 8.1,10" fill="currentColor" />
          </svg>
          <span>{name}</span>
        </span>
      );
    case 'bascule':
      return (
        <span className="logo-lockup logo-bascule">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M5.5 13L13.5 6.8" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <span>{name}</span>
        </span>
      );
    case 'tessera':
      return <span className="logo-lockup logo-tessera">{name}</span>;
    case 'monorow':
      return <span className="logo-lockup logo-monorow">{name}</span>;
    case 'interlock':
      return (
        <span className="logo-lockup logo-interlock">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="1.5" y="1.5" width="13" height="13" stroke="currentColor" strokeWidth="1.3" />
            <path d="M4.5 4.2v7.6M7.2 4.2v7.6M9.5 4.2v7.6M11.6 4.2v7.6" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          <span>{name}</span>
        </span>
      );
    case 'clove':
      return (
        <span className="logo-lockup logo-clove">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <rect x="3" y="6.8" width="8.5" height="6.4" rx="3.2" stroke="currentColor" strokeWidth="1.5" />
            <rect x="8.5" y="6.8" width="8.5" height="6.4" rx="3.2" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span>{name}</span>
        </span>
      );
    default:
      return <span className="logo-lockup">{name}</span>;
  }
}

export function IntroAndLogos({ onSelectCustomer }: IntroAndLogosProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(false);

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
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="customers"
      ref={sectionRef}
      className={`halden-intro ${revealed ? 'is-revealed' : ''}`}
      aria-labelledby="intro-headline"
    >
      <div className="halden-proof-row">
        <span className="halden-fade-hairline halden-fade-hairline-left" aria-hidden="true" />
        <div className="halden-proof-inner">
          <div className="halden-avatar-stack" aria-hidden="true">
            {AVATAR_POSITIONS.map((pos, idx) => (
              <span
                key={pos}
                className="halden-avatar"
                style={{
                  backgroundImage: `url("${HALDEN_ASSETS.avatars}")`,
                  backgroundPosition: pos,
                  transitionDelay: `${idx * 80}ms`,
                }}
              />
            ))}
          </div>
          <span className="halden-proof-divider" aria-hidden="true" />
          <p className="halden-proof-text">Used by 1,000+ sales teams</p>
        </div>
        <span className="halden-fade-hairline halden-fade-hairline-right" aria-hidden="true" />
      </div>

      <h1 id="intro-headline" className="halden-intro-headline">
        <span className="halden-line-mask">
          <span className="halden-line-inner" style={{ transitionDelay: '40ms' }}>
            All-in-One CRM
          </span>
        </span>
        <span className="halden-line-mask">
          <span className="halden-line-inner" style={{ transitionDelay: '130ms' }}>
            for Sales Teams
          </span>
        </span>
      </h1>

      <div className="halden-logo-strip" role="region" aria-label="Customer wordmarks">
        <div className="halden-logo-track">
          {[0, 1, 2].map((copyIdx) => (
            <div
              key={copyIdx}
              className="halden-logo-set"
              aria-hidden={copyIdx > 0 ? true : undefined}
            >
              {CUSTOMER_LOGOS.map((customer) => (
                <button
                  key={`${copyIdx}-${customer.id}`}
                  type="button"
                  className="halden-logo-cell"
                  tabIndex={copyIdx === 0 ? 0 : -1}
                  onClick={() => onSelectCustomer(customer)}
                  aria-label={`Read ${customer.name} customer case study`}
                >
                  <LogoWordmark id={customer.id} name={customer.name} />
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
