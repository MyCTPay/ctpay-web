import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { Logo } from '../../common/logo';
import { AdminIcon } from '../../common/icon';
import { Alert } from '../../common/alert';
import { Field } from '../../common/field';
import { OTPInput } from '../../common/otpInput';

const VALID_CODE = '482913';

function AuthShell({ children }) {
  return (
    <div className="cp-auth">
      <aside className="cp-auth__panel">
        <div className="cp-auth__panel-content">
          <Logo variant="admin" />
        </div>
        <div className="cp-auth__panel-content" style={{ marginTop: 'auto', marginBottom: 'auto' }}>
          <h1 className="cp-auth__tagline">
            Contactless payments for <em>modern restaurants.</em>
          </h1>
          <p className="cp-auth__lead">
            One terminal, one dashboard. From the host stand to the back office —
            CTPay handles tabs, tips, splits and settlement.
          </p>
        </div>
        <div className="cp-auth__panel-footer">
          <div className="cp-auth__trust">
            <ul className="cp-auth__trust-list">
              <li><span className="cp-auth__trust-dot" aria-hidden="true" /><span>PCI-DSS Level 1 certified</span></li>
              <li><span className="cp-auth__trust-dot" aria-hidden="true" /><span>End-to-end encrypted card data</span></li>
              <li><span className="cp-auth__trust-dot" aria-hidden="true" /><span>99.99% uptime SLA</span></li>
            </ul>
          </div>
          <div className="cp-row-between cp-auth__legal">
            <span>&copy; 2026 CTPay</span>
          </div>
        </div>
      </aside>

      <main className="cp-auth__form">
        <div className="cp-auth__form-inner">
          {children}
        </div>
      </main>
    </div>
  );
}

export function Verify() {
  const { pendingUser, verifyComplete } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resentAt, setResentAt] = useState(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (code.length === 6 && !submitting) submit();
  }, [code]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async e => {
    e?.preventDefault();
    if (code.length !== 6) { setError('Enter the 6-digit code'); return; }
    setSubmitting(true);
    setError('');
    await new Promise(r => setTimeout(r, 600));
    if (code === VALID_CODE) {
      verifyComplete();
      navigate('/dashboard');
    } else {
      setError("That code didn't match. Check your email and try again.");
      setCode('');
      setSubmitting(false);
    }
  };

  const resend = () => {
    setCooldown(30);
    setResentAt(Date.now());
    setCode('');
    setError('');
  };

  const maskedEmail = (() => {
    if (!pendingUser?.email) return 'your inbox';
    const [name, domain] = pendingUser.email.split('@');
    if (!domain) return user.email;
    const masked = name.length <= 2
      ? name[0] + '•'
      : name[0] + '•'.repeat(Math.min(4, name.length - 2)) + name[name.length - 1];
    return `${masked}@${domain}`;
  })();

  return (
    <AuthShell>
      <button type="button" className="cp-auth__back" onClick={() => navigate('/sign-in')} style={{ alignSelf: 'flex-start' }}>
        <AdminIcon.ArrowLeft /> Back to sign in
      </button>

      <header className="cp-stack cp-stack-4">
        <div style={{
          width: 56, height: 56, borderRadius: 14,
          background: 'var(--color-accent-soft)', color: 'var(--color-accent)',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <AdminIcon.Mail />
        </div>
        <div>
          <h2 className="cp-auth__heading">Verify your email</h2>
          <p className="cp-auth__sub">
            We sent a 6-digit code to{' '}
            <strong style={{ color: 'var(--color-text-primary)' }}>{maskedEmail}</strong>.
            Enter it below to finish setting up your account.
          </p>
        </div>
      </header>

      {error && <Alert variant="danger">{error}</Alert>}
      {resentAt && !error && <Alert variant="success">A new code is on its way.</Alert>}

      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Verification code">
          <OTPInput value={code} onChange={setCode} error={!!error} />
        </Field>

        <button
          type="submit"
          className="cp-btn cp-btn--primary cp-btn--lg cp-btn--block"
          disabled={submitting || code.length !== 6}
        >
          {submitting ? 'Verifying…' : 'Verify and continue'}
          {!submitting && <AdminIcon.ArrowRight />}
        </button>
      </form>

      <div className="cp-row-between" style={{ flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--color-text-muted)' }}>
          Didn't get the code?
        </span>
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0}
          style={{
            background: 'transparent', border: 0, padding: 0,
            cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
            color: cooldown > 0 ? 'var(--color-text-muted)' : 'var(--color-text-primary)',
            fontSize: 'var(--fs-sm)', textDecoration: 'underline', textUnderlineOffset: 3,
          }}
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
        </button>
      </div>

      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-muted)',
        padding: 'var(--space-3) var(--space-4)',
        border: '1px dashed var(--color-border-strong)', borderRadius: 'var(--radius-md)',
        textTransform: 'uppercase', letterSpacing: '0.08em',
      }}>
        Demo · Use code <span style={{ color: 'var(--color-text-primary)' }}>482913</span> to verify.
      </div>
    </AuthShell>
  );
}
