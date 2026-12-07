import { useEffect, useState } from 'react';
import {
  CustomerLogo,
  FEATURE_TABS,
  SYSTEM_STATUS_SERVICES,
} from '../data/haldenData';
import {
  ContactSalesInput,
  ValidationErrors,
  validateContactSalesForm,
  validateSignInForm,
} from '../lib/formsAndTabs';
import { FooterSheetType } from './NightBandAndFooter';

export interface SalesInquiryRecord {
  id: string;
  fullName: string;
  workEmail: string;
  company: string;
  teamSize: string;
  focusArea: string;
  submittedAt: string;
}

interface NavigationDrawerProps {
  open: boolean;
  onClose: () => void;
  onJumpToFeatureTab: (index: number) => void;
  onOpenSignIn: () => void;
  onOpenContactSales: () => void;
  signedInEmail: string | null;
  onSignOut: () => void;
  inquiryCount: number;
}

export function NavigationDrawer({
  open,
  onClose,
  onJumpToFeatureTab,
  onOpenSignIn,
  onOpenContactSales,
  signedInEmail,
  onSignOut,
  inquiryCount,
}: NavigationDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const scrollTo = (id: string) => {
    onClose();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="halden-modal-backdrop" onClick={onClose}>
      <aside
        id="halden-nav-drawer"
        className="halden-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Halden site navigation"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="halden-drawer-header">
          <span className="halden-drawer-brand">Halden</span>
          <button
            type="button"
            className="halden-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            Close
          </button>
        </div>

        <div className="halden-drawer-body">
          <div className="halden-drawer-group">
            <p className="halden-drawer-kicker">Navigation</p>
            <button type="button" className="halden-drawer-link" onClick={() => scrollTo('top')}>
              Overview
            </button>
            <button
              type="button"
              className="halden-drawer-link"
              onClick={() => scrollTo('customers')}
            >
              Customer Stories
            </button>
            <button
              type="button"
              className="halden-drawer-link"
              onClick={() => scrollTo('platform')}
            >
              Platform Capabilities
            </button>
            <button
              type="button"
              className="halden-drawer-link"
              onClick={() => scrollTo('intelligence')}
            >
              Revenue Intelligence
            </button>
          </div>

          <div className="halden-drawer-group">
            <p className="halden-drawer-kicker">Jump to Capability</p>
            <div className="halden-drawer-grid">
              {FEATURE_TABS.map((tab, idx) => (
                <button
                  key={tab.id}
                  type="button"
                  className="halden-drawer-sublink"
                  onClick={() => {
                    onJumpToFeatureTab(idx);
                    scrollTo('platform');
                  }}
                >
                  <span>{tab.label}</span>
                  <span className="halden-drawer-submeta">{tab.chartTag}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="halden-drawer-footer">
            {signedInEmail ? (
              <div className="halden-drawer-account">
                <p className="halden-drawer-account-email">Signed in: {signedInEmail}</p>
                <button
                  type="button"
                  className="halden-secondary-btn"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="halden-secondary-btn"
                onClick={() => {
                  onClose();
                  onOpenSignIn();
                }}
              >
                Sign In to Workspace
              </button>
            )}

            <button
              type="button"
              className="halden-primary-btn halden-btn-full"
              onClick={() => {
                onClose();
                onOpenContactSales();
              }}
            >
              {inquiryCount > 0
                ? `Contact Sales (${inquiryCount} booked)`
                : 'Contact Sales'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

interface ContactSalesModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitInquiry: (record: SalesInquiryRecord) => void;
  recentInquiries: SalesInquiryRecord[];
}

const INITIAL_CONTACT: ContactSalesInput = {
  fullName: '',
  workEmail: '',
  company: '',
  teamSize: '',
  focusArea: 'Outreach',
  notes: '',
};

export function ContactSalesModal({
  open,
  onClose,
  onSubmitInquiry,
  recentInquiries,
}: ContactSalesModalProps) {
  const [form, setForm] = useState<ContactSalesInput>(INITIAL_CONTACT);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [confirmed, setConfirmed] = useState<SalesInquiryRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateContactSalesForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const record: SalesInquiryRecord = {
      id: `HAL-${String(recentInquiries.length + 101)}`,
      fullName: form.fullName.trim(),
      workEmail: form.workEmail.trim(),
      company: form.company.trim(),
      teamSize: form.teamSize,
      focusArea: form.focusArea,
      submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onSubmitInquiry(record);
    setConfirmed(record);
    setForm(INITIAL_CONTACT);
  };

  return (
    <div className="halden-modal-backdrop" onClick={onClose}>
      <div
        className="halden-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-sales-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="halden-modal-header">
          <div>
            <h2 id="contact-sales-title" className="halden-modal-title">
              Contact Sales
            </h2>
            <p className="halden-modal-subtitle">
              Book a live pipeline walkthrough tailored to your revenue team.
            </p>
          </div>
          <button
            type="button"
            className="halden-close-btn"
            onClick={() => {
              setConfirmed(null);
              onClose();
            }}
            aria-label="Close Contact Sales dialog"
          >
            Close
          </button>
        </div>

        {confirmed ? (
          <div className="halden-modal-confirm" data-testid="contact-confirmation">
            <p className="halden-confirm-kicker">Request confirmed · Reference {confirmed.id}</p>
            <h3 className="halden-confirm-title">
              We have scheduled your Halden briefing, {confirmed.fullName}.
            </h3>
            <p className="halden-confirm-text">
              A solutions architect will reach out to <strong>{confirmed.workEmail}</strong> within
              one business hour with a tailored <strong>{confirmed.focusArea}</strong> environment
              for {confirmed.company} ({confirmed.teamSize} seats).
            </p>
            <div className="halden-confirm-actions">
              <button
                type="button"
                className="halden-secondary-btn"
                onClick={() => setConfirmed(null)}
              >
                Submit another request
              </button>
              <button
                type="button"
                className="halden-primary-btn"
                onClick={() => {
                  setConfirmed(null);
                  onClose();
                }}
              >
                Return to Halden
              </button>
            </div>
          </div>
        ) : (
          <form className="halden-form" onSubmit={handleSubmit} noValidate>
            <div className="halden-form-row">
              <div className="halden-field">
                <label htmlFor="sales-name" className="halden-label">
                  Full name
                </label>
                <input
                  id="sales-name"
                  type="text"
                  className={`halden-input ${errors.fullName ? 'has-error' : ''}`}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Elena Vance"
                  required
                />
                {errors.fullName && <span className="halden-field-error">{errors.fullName}</span>}
              </div>

              <div className="halden-field">
                <label htmlFor="sales-email" className="halden-label">
                  Work email
                </label>
                <input
                  id="sales-email"
                  type="email"
                  className={`halden-input ${errors.workEmail ? 'has-error' : ''}`}
                  value={form.workEmail}
                  onChange={(e) => setForm({ ...form, workEmail: e.target.value })}
                  placeholder="elena@company.com"
                  required
                />
                {errors.workEmail && <span className="halden-field-error">{errors.workEmail}</span>}
              </div>
            </div>

            <div className="halden-form-row">
              <div className="halden-field">
                <label htmlFor="sales-company" className="halden-label">
                  Company
                </label>
                <input
                  id="sales-company"
                  type="text"
                  className={`halden-input ${errors.company ? 'has-error' : ''}`}
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="Orbita Logistics"
                  required
                />
                {errors.company && <span className="halden-field-error">{errors.company}</span>}
              </div>

              <div className="halden-field">
                <label htmlFor="sales-team-size" className="halden-label">
                  Sales team size
                </label>
                <select
                  id="sales-team-size"
                  className={`halden-input ${errors.teamSize ? 'has-error' : ''}`}
                  value={form.teamSize}
                  onChange={(e) => setForm({ ...form, teamSize: e.target.value })}
                  required
                >
                  <option value="">Select team size</option>
                  <option value="1-10">1 – 10 reps</option>
                  <option value="11-50">11 – 50 reps</option>
                  <option value="51-200">51 – 200 reps</option>
                  <option value="200+">200+ reps</option>
                </select>
                {errors.teamSize && <span className="halden-field-error">{errors.teamSize}</span>}
              </div>
            </div>

            <div className="halden-field">
              <label htmlFor="sales-focus" className="halden-label">
                Primary workflow focus
              </label>
              <select
                id="sales-focus"
                className="halden-input"
                value={form.focusArea}
                onChange={(e) => setForm({ ...form, focusArea: e.target.value })}
              >
                {FEATURE_TABS.map((tab) => (
                  <option key={tab.id} value={tab.label}>
                    {tab.label} — {tab.chartTag}
                  </option>
                ))}
              </select>
            </div>

            <div className="halden-field">
              <label htmlFor="sales-notes" className="halden-label">
                Current stack or migration goals (optional)
              </label>
              <textarea
                id="sales-notes"
                rows={3}
                className="halden-input halden-textarea"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Tell us about your current CRM, dialer, or billing setup."
              />
            </div>

            <div className="halden-form-actions">
              <button type="submit" className="halden-primary-btn halden-btn-full">
                Request Sales Walkthrough
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

interface SignInModalProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (email: string) => void;
}

export function SignInModal({ open, onClose, onSignedIn }: SignInModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateSignInForm({ email, password });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    onSignedIn(email.trim());
    setEmail('');
    setPassword('');
    setErrors({});
    onClose();
  };

  return (
    <div className="halden-modal-backdrop" onClick={onClose}>
      <div
        className="halden-modal halden-modal-narrow"
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="halden-modal-header">
          <div>
            <h2 id="signin-title" className="halden-modal-title">
              Sign In to Halden
            </h2>
            <p className="halden-modal-subtitle">
              Access your live deals, sequences, and team forecasts.
            </p>
          </div>
          <button
            type="button"
            className="halden-close-btn"
            onClick={onClose}
            aria-label="Close Sign In dialog"
          >
            Close
          </button>
        </div>

        <form className="halden-form" onSubmit={handleSubmit} noValidate>
          <div className="halden-field">
            <label htmlFor="signin-email" className="halden-label">
              Work email
            </label>
            <input
              id="signin-email"
              type="email"
              className={`halden-input ${errors.email ? 'has-error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              required
            />
            {errors.email && <span className="halden-field-error">{errors.email}</span>}
          </div>

          <div className="halden-field">
            <label htmlFor="signin-password" className="halden-label">
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              className={`halden-input ${errors.password ? 'has-error' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
            {errors.password && <span className="halden-field-error">{errors.password}</span>}
          </div>

          <button type="submit" className="halden-primary-btn halden-btn-full">
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}

interface CustomerModalProps {
  customer: CustomerLogo | null;
  onClose: () => void;
  onContactSales: () => void;
}

export function CustomerStoryModal({ customer, onClose, onContactSales }: CustomerModalProps) {
  useEffect(() => {
    if (!customer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [customer, onClose]);

  if (!customer) return null;

  return (
    <div className="halden-modal-backdrop" onClick={onClose}>
      <div
        className="halden-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-story-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="halden-modal-header">
          <div>
            <p className="halden-confirm-kicker">
              {customer.name} · {customer.industry}
            </p>
            <h2 id="customer-story-title" className="halden-modal-title">
              {customer.headlineMetric}
            </h2>
          </div>
          <button
            type="button"
            className="halden-close-btn"
            onClick={onClose}
            aria-label={`Close ${customer.name} case study`}
          >
            Close
          </button>
        </div>

        <div className="halden-story-body">
          <p className="halden-story-summary">{customer.summary}</p>
          <blockquote className="halden-story-quote">“{customer.quote}”</blockquote>
          <p className="halden-story-attribution">
            <strong>{customer.spokesperson}</strong> · {customer.role}
          </p>
          <div className="halden-confirm-actions">
            <button
              type="button"
              className="halden-primary-btn"
              onClick={() => {
                onClose();
                onContactSales();
              }}
            >
              Contact Sales
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FooterSheetModalProps {
  sheet: FooterSheetType | null;
  onClose: () => void;
}

export function FooterSheetModal({ sheet, onClose }: FooterSheetModalProps) {
  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet, onClose]);

  if (!sheet) return null;

  const titles: Record<FooterSheetType, string> = {
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    status: 'Halden System Status',
  };

  return (
    <div className="halden-modal-backdrop" onClick={onClose}>
      <div
        className="halden-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="footer-sheet-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="halden-modal-header">
          <h2 id="footer-sheet-title" className="halden-modal-title">
            {titles[sheet]}
          </h2>
          <button
            type="button"
            className="halden-close-btn"
            onClick={onClose}
            aria-label={`Close ${titles[sheet]}`}
          >
            Close
          </button>
        </div>

        {sheet === 'status' && (
          <div className="halden-status-list">
            <p className="halden-modal-subtitle">
              All Halden Labs services are operating normally across North America and Europe.
            </p>
            <div className="halden-status-table">
              {SYSTEM_STATUS_SERVICES.map((svc) => (
                <div key={svc.name} className="halden-status-row">
                  <div>
                    <div className="halden-status-name">{svc.name}</div>
                    <div className="halden-status-region">{svc.region}</div>
                  </div>
                  <div className="halden-status-right">
                    <span className="halden-status-uptime">{svc.uptime}</span>
                    <span className="halden-status-state">{svc.state}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {sheet === 'privacy' && (
          <div className="halden-legal-copy">
            <p>
              Halden Labs processes customer CRM records strictly as a data processor on behalf of
              your organization. Workspace emails, calendar events, and deal records are encrypted
              in transit (TLS 1.3) and at rest (AES-256).
            </p>
            <p>
              We never sell workspace data or train shared models on proprietary customer pipelines.
              Administrators retain full export and deletion controls at any time.
            </p>
          </div>
        )}

        {sheet === 'terms' && (
          <div className="halden-legal-copy">
            <p>
              Use of Halden CRM is governed by our Master Subscription Agreement, SOC 2 Type II
              controls, and regional data processing addenda. Uptime commitments are backed by a
              99.95% enterprise SLA.
            </p>
            <p>
              Customer workspaces remain the sole property of the subscribing entity, with full API
              portability and zero lock-in fees upon termination.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
