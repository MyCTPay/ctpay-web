import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '@/admin/context/AdminAuthContext';
import { AUTH_LOGIN_URL } from '@/config/api';
import { Logo } from '@/common/logo';
import { AdminIcon } from '@/common/icon';
import { Alert } from '@/common/alert';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { PasswordInput } from '@/common/passwordInput';

const DEMO = {
  email: 'admin@ctpay.com',
  password: 'demo',
  admin: { email: 'admin@ctpay.com', name: 'Admin', roles: ['SUPER_ADMIN'] },
};

function hasRole(accessToken, role) {
  try {
    const payload = JSON.parse(atob(accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Array.isArray(payload.roles) && payload.roles.includes(role);
  } catch {
    return false;
  }
}

export function AdminSignIn() {
  const { signIn, signInDirect } = useAdminAuth();
  const navigate                 = useNavigate();

  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState('');
  const [touched,    setTouched]    = useState({ email: false, password: false });

  const emailError    = touched.email    && !email.trim() ? 'Email is required'    : '';
  const passwordError = touched.password && !password     ? 'Password is required' : '';

  const submit = async e => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!email.trim() || !password) return;

    setSubmitting(true);
    setError('');

    if (email.trim().toLowerCase() === DEMO.email && password === DEMO.password) {
      signInDirect(DEMO.admin);
      navigate('/admin/dashboard');
      return;
    }

    try {
      const res = await fetch(AUTH_LOGIN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });

      if (!res.ok) {
        let message = 'Invalid credentials. Check your email and password.';
        try {
          const body = await res.json();
          message = body.message ?? body.error ?? message;
        } catch { /* use default message */ }
        setError(message);
        return;
      }

      const data = await res.json();
      // Partner portal and restaurant logins use the same sign-in endpoint: only platform admins get in here.
      if (!hasRole(data.accessToken, 'ROLE_PLATFORM_ADMIN')) {
        setError('This account can’t use the admin portal.');
        return;
      }
      signIn(data);
      navigate('/admin/dashboard');
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-admin-login">
      <div className="cp-admin-login__card">
        <div className="cp-admin-login__head">
          <Logo variant="admin" />
          <div className="cp-admin-login__badge">Admin portal</div>
        </div>

        <div className="cp-admin-login__body">
          <h1 className="cp-admin-login__title">Sign in</h1>
          <p className="cp-admin-login__sub">
            Access is restricted to CTPay platform administrators.
          </p>

          {error && <Alert variant="danger">{error}</Alert>}

          <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
            <Field label="Email address" htmlFor="admin-email" error={emailError}>
              <Input
                id="admin-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onBlur={() => setTouched(t => ({ ...t, email: true }))}
                placeholder="you@ctpay.com"
                autoComplete="email"
                autoFocus
                error={emailError}
              />
            </Field>

            <Field label="Password" htmlFor="admin-password" error={passwordError}>
              <PasswordInput
                id="admin-password"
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
              className="cp-btn cp-btn--primary cp-btn--lg cp-btn--block"
              disabled={submitting}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
              {!submitting && <AdminIcon.ArrowRight />}
            </button>
          </form>
        </div>

        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-muted)',
          padding: 'var(--space-3) var(--space-4)',
          border: '1px dashed var(--color-border-strong)', borderRadius: 'var(--radius-md)',
          textTransform: 'uppercase', letterSpacing: '0.08em',
        }}>
          Demo · {DEMO.email} / <span style={{ color: 'var(--color-text-primary)' }}>demo</span>
        </div>

        <div className="cp-admin-login__foot">
          &copy; 2026 CTPay &nbsp;·&nbsp;
          <a href="#" onClick={e => e.preventDefault()} style={{ color: 'var(--color-text-muted)' }}>Privacy</a>
          &nbsp;·&nbsp;
          <a href="#" onClick={e => e.preventDefault()} style={{ color: 'var(--color-text-muted)' }}>Terms</a>
        </div>
      </div>
    </div>
  );
}
