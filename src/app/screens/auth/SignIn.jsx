import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/context/AuthContext';
import { AUTH_LOGIN_URL } from '@/config/api';
import { Logo } from '@/common/logo';
import { AdminIcon } from '@/common/icon';
import { Alert } from '@/common/alert';
import { Tabs } from '@/common/tabs';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { PasswordInput } from '@/common/passwordInput';

const DEMO = {
  restaurant: { email: 'demo@restaurant.com', password: 'demo', user: { role: 'restaurant', username: 'demo', email: 'demo@restaurant.com', displayName: 'Demo Restaurant', verified: true, restaurant: null } },
  staff:      { email: 'demo@staff.com',      password: 'demo', user: { role: 'staff',      username: 'demo', email: 'demo@staff.com',      displayName: 'Demo Staff',       verified: true, restaurant: 'Demo Restaurant' } },
};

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
            <span style={{ display: 'inline-flex', gap: 'var(--space-4)' }}>
              <a href="#" onClick={e => e.preventDefault()}>Privacy</a>
              <a href="#" onClick={e => e.preventDefault()}>Terms</a>
              <a href="#" onClick={e => e.preventDefault()}>Status</a>
            </span>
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

export function SignIn() {
  const { signIn, signInDirect } = useAuth();
  const navigate = useNavigate();
  const [role,       setRole]       = useState('restaurant');
  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState('');
  const [touched,    setTouched]    = useState({ email: false, password: false });

  useEffect(() => { setError(''); }, [role]);

  const emailError    = touched.email    && !email.trim() ? 'Email is required'    : '';
  const passwordError = touched.password && !password     ? 'Password is required' : '';

  const submit = async e => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!email.trim() || !password) return;

    setSubmitting(true);
    setError('');

    const demo = DEMO[role];
    if (demo && email.trim().toLowerCase() === demo.email && password === demo.password) {
      const userData = signInDirect(demo.user);
      setSubmitting(false);
      navigate(userData?.verified !== false ? '/dashboard' : '/verify');
      return;
    }

    try {
      const res = await fetch(AUTH_LOGIN_URL, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: email.trim().toLowerCase(), password, role }),
      });

      if (!res.ok) {
        let message = "Those credentials don't match an account. Try again or contact support.";
        try {
          const body = await res.json();
          message = body.message ?? body.error ?? message;
        } catch { /* use default */ }
        setError(message);
        return;
      }

      const data     = await res.json();
      const userData = signIn(data);
      navigate(userData?.verified !== false ? '/dashboard' : '/verify');
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <header>
        <h2 className="cp-auth__heading">Sign in</h2>
        <p className="cp-auth__sub">Welcome back. Choose your account type to continue.</p>
      </header>

      <Tabs
        value={role}
        onChange={setRole}
        items={[
          { value: 'restaurant', label: 'Restaurant', icon: <AdminIcon.Storefront /> },
          { value: 'staff',      label: 'Staff',      icon: <AdminIcon.User /> },
        ]}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Email" htmlFor="login-email" error={emailError}>
          <Input
            id="login-email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onBlur={() => setTouched(t => ({ ...t, email: true }))}
            placeholder="you@restaurant.com"
            autoComplete="email"
            error={emailError}
            autoFocus
          />
        </Field>

        <Field
          label="Password"
          htmlFor="login-password"
          error={passwordError}
          action={<a href="#" className="cp-link" onClick={e => e.preventDefault()}>Forgot?</a>}
        >
          <PasswordInput
            id="login-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onBlur={() => setTouched(t => ({ ...t, password: true }))}
            placeholder="Enter your password"
            autoComplete="current-password"
            error={passwordError}
          />
        </Field>

        <button
          type="submit"
          className={`cp-btn cp-btn--primary cp-btn--lg cp-btn--block`}
          disabled={submitting}
        >
          {submitting ? 'Signing in…' : 'Sign in'}
          {!submitting && <AdminIcon.ArrowRight />}
        </button>
      </form>

      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-muted)',
        padding: 'var(--space-3) var(--space-4)',
        border: '1px dashed var(--color-border-strong)', borderRadius: 'var(--radius-md)',
        textTransform: 'uppercase', letterSpacing: '0.08em',
      }}>
        Demo · {DEMO[role].email} / <span style={{ color: 'var(--color-text-primary)' }}>demo</span>
      </div>

      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--color-text-muted)', textAlign: 'center' }}>
        New to CTPay?{' '}
        <a href="#" className="cp-link" onClick={e => e.preventDefault()}>Set up your restaurant</a>
      </div>

    </AuthShell>
  );
}
