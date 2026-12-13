import { PASSWORD_MAX, PASSWORD_MIN } from './integrationUtils';

export const EMPTY_LOGIN = { username: '', password: '' };

const USERNAME_RE = /^[A-Za-z0-9._-]+$/;

/** Errors for a partner portal login form; `touched` limits "required" errors to after the first submit. */
export function loginErrors(values, touched, { passwordOnly = false } = {}) {
  const u = (values.username ?? '').trim();
  const pw = values.password ?? '';
  return {
    username: passwordOnly ? ''
      : touched && !u ? 'Username is required'
      : u && !USERNAME_RE.test(u) ? 'Letters, digits, dots, dashes and underscores only'
      : u && (u.length < 3 || u.length > 64) ? 'Between 3 and 64 characters' : '',
    password: touched && !pw ? 'Password is required'
      : pw && pw.length < PASSWORD_MIN ? `At least ${PASSWORD_MIN} characters`
      : pw.length > PASSWORD_MAX ? `At most ${PASSWORD_MAX} characters` : '',
  };
}

export const loginValid = (values, opts) => Object.values(loginErrors(values, true, opts)).every(e => !e);

/** What auth-service expects for a new login. Usernames are stored lower case and aren't case-sensitive at sign-in. */
export const loginBody = (clientId, values) => ({
  partnerClientId: clientId,
  username: values.username.trim().toLowerCase(),
  password: values.password,
});
