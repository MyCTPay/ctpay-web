import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { Logo } from '../../common/logo';
import { AdminIcon } from '../../common/icon';
import { Alert } from '../../common/alert';
import { Tabs } from '../../common/tabs';
import { Field } from '../../common/field';
import { Input } from '../../common/input';
import { PasswordInput } from '../../common/passwordInput';
import { Checkbox } from '../../common/checkbox';

const DEMO = {
  restaurant: {
    trattoria: { password: 'olive123', verified: true,  email: 'owner@trattoriaroma.com', displayName: 'Trattoria Roma' },
    kaiseki:   { password: 'kaiseki1', verified: false, email: 'hello@kaiseki-omakase.jp', displayName: 'Kaiseki Omakase' },
  },
  staff: {
    marco: { password: 'marco123', verified: true,  email: 'marco@trattoriaroma.com', displayName: 'Marco Bianchi', restaurant: 'Trattoria Roma' },
    elena: { password: 'elena123', verified: false, email: 'elena@trattoriaroma.com', displayName: 'Elena Rossi',   restaurant: 'Trattoria Roma' },
  },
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
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('restaurant');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState({ username: false, password: false });

  useEffect(() => { setError(''); }, [role]);

  const usernameError = touched.username && !username.trim() ? 'Username is required' : '';
  const passwordError = touched.password && !password ? 'Password is required' : '';

  const submit = async e => {
    e.preventDefault();
    setTouched({ username: true, password: true });
    if (!username.trim() || !password) return;

    setSubmitting(true);
    setError('');
    await new Promise(r => setTimeout(r, 700));

    const account = DEMO[role]?.[username.trim().toLowerCase()];
    if (!account || account.password !== password) {
      setError("Those credentials don't match an account. Try again or contact support.");
      setSubmitting(false);
      return;
    }

    const userData = {
      role,
      username: username.trim().toLowerCase(),
      verified: account.verified,
      email: account.email,
      displayName: account.displayName,
      restaurant: account.restaurant,
    };
    signIn(userData);
    setSubmitting(false);
    navigate(account.verified ? '/dashboard' : '/verify');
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
        <Field label="Username" htmlFor="login-username" error={usernameError}>
          <Input
            id="login-username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            onBlur={() => setTouched(t => ({ ...t, username: true }))}
            placeholder={role === 'restaurant' ? 'trattoria' : 'marco'}
            autoComplete="username"
            error={usernameError}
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

        <div className="cp-row-between" style={{ marginTop: 'calc(-1 * var(--space-2))' }}>
          <Checkbox id="remember" checked={remember} onChange={setRemember}>
            Keep me signed in
          </Checkbox>
        </div>

        <button
          type="submit"
          className={`cp-btn cp-btn--primary cp-btn--lg cp-btn--block`}
          disabled={submitting}
        >
          {submitting ? 'Signing in…' : 'Sign in'}
          {!submitting && <AdminIcon.ArrowRight />}
        </button>
      </form>

      <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--color-text-muted)', textAlign: 'center' }}>
        New to CTPay?{' '}
        <a href="#" className="cp-link" onClick={e => e.preventDefault()}>Set up your restaurant</a>
      </div>

      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-muted)',
        padding: 'var(--space-3) var(--space-4)',
        border: '1px dashed var(--color-border-strong)', borderRadius: 'var(--radius-md)',
        textTransform: 'uppercase', letterSpacing: '0.08em',
      }}>
        Demo · restaurant: <span style={{ color: 'var(--color-text-primary)' }}>trattoria / olive123</span>
        &nbsp;·&nbsp;staff: <span style={{ color: 'var(--color-text-primary)' }}>marco / marco123</span>
      </div>
    </AuthShell>
  );
}
