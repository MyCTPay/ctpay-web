import { createContext, useContext, useState, useEffect } from 'react';
import { AUTH_REFRESH_URL } from '@/config/api';

const AuthContext = createContext(null);

const STORAGE_TOKEN   = 'ctpay_token';
const STORAGE_REFRESH = 'ctpay_refresh_token';

function decodeJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

function isExpired(token) {
  const payload = decodeJwt(token);
  if (!payload?.exp) return true;
  return Date.now() >= payload.exp * 1000;
}

function clearTokens() {
  localStorage.removeItem(STORAGE_TOKEN);
  localStorage.removeItem(STORAGE_REFRESH);
}

function buildUser(accessToken) {
  const payload = decodeJwt(accessToken);
  if (!payload) return null;
  return {
    role:         payload.role          ?? 'staff',
    username:     payload.username       ?? payload.sub ?? '',
    email:        payload.email          ?? '',
    displayName:  payload.displayName    ?? payload.name ?? '',
    verified:     payload.verified       !== false,
    restaurant:   payload.restaurant     ?? null,
    restaurantId: payload.restaurant_id  ?? payload.restaurantId ?? null,
    branchId:     payload.branch_id      ?? payload.branchId ?? null,
  };
}

export function AuthProvider({ children }) {
  const [user,        setUser]        = useState(null);
  const [pendingUser, setPendingUser] = useState(null);
  const [loading,     setLoading]     = useState(true);

  // ── Session restoration on mount ─────────────────────────────────────────
  useEffect(() => {
    const restore = async () => {
      const token   = localStorage.getItem(STORAGE_TOKEN);
      const refresh = localStorage.getItem(STORAGE_REFRESH);

      if (!token && !refresh) { setLoading(false); return; }

      if (token && !isExpired(token)) {
        const userData = buildUser(token);
        userData?.verified ? setUser(userData) : setPendingUser(userData);
        setLoading(false);
        return;
      }

      if (refresh && !isExpired(refresh)) {
        try {
          const res = await fetch(AUTH_REFRESH_URL, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ refreshToken: refresh }),
          });
          if (res.ok) {
            const data = await res.json();
            localStorage.setItem(STORAGE_TOKEN, data.accessToken);
            if (data.refreshToken) localStorage.setItem(STORAGE_REFRESH, data.refreshToken);
            const userData = buildUser(data.accessToken);
            userData?.verified ? setUser(userData) : setPendingUser(userData);
            setLoading(false);
            return;
          }
        } catch { /* fall through */ }
      }

      clearTokens();
      setLoading(false);
    };

    restore();
  }, []);

  // ── Forced sign-out triggered by useAPI's 401 handler ────────────────────
  useEffect(() => {
    const handle = () => { clearTokens(); setUser(null); setPendingUser(null); };
    window.addEventListener('ctpay:session-expired', handle);
    return () => window.removeEventListener('ctpay:session-expired', handle);
  }, []);

  const signIn = tokenResponse => {
    localStorage.setItem(STORAGE_TOKEN,   tokenResponse.accessToken);
    localStorage.setItem(STORAGE_REFRESH, tokenResponse.refreshToken);
    const userData = buildUser(tokenResponse.accessToken);
    if (userData?.verified) {
      setUser(userData);
      setPendingUser(null);
    } else if (userData) {
      setPendingUser(userData);
      setUser(null);
    }
    return userData;
  };

  // For test/demo logins that bypass the real API — no tokens stored.
  const signInDirect = userData => {
    if (userData?.verified) {
      setUser(userData);
      setPendingUser(null);
    } else if (userData) {
      setPendingUser(userData);
      setUser(null);
    }
    return userData;
  };

  const verifyComplete = () => {
    if (pendingUser) {
      setUser({ ...pendingUser, verified: true });
      setPendingUser(null);
    }
  };

  const signOut = () => {
    clearTokens();
    setUser(null);
    setPendingUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, pendingUser, loading, signIn, signInDirect, verifyComplete, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
