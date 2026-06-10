import { createContext, useContext, useState, useEffect } from 'react';
import { AUTH_REFRESH_URL } from '@/config/api';

const AdminAuthContext = createContext(null);

const STORAGE_TOKEN   = 'ctpay_token';
const STORAGE_REFRESH = 'ctpay_refresh_token';

function decodeJwt(token) {
  try {
    // JWT uses base64url — replace url-safe chars before atob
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

function buildAdmin(accessToken) {
  const payload = decodeJwt(accessToken);
  if (!payload) return null;
  const prefix = payload.email?.split('@')[0] ?? 'Admin';
  const name   = prefix.charAt(0).toUpperCase() + prefix.slice(1);
  return { email: payload.email ?? '', name, roles: payload.roles ?? [] };
}

export function AdminAuthProvider({ children }) {
  const [admin,   setAdmin]   = useState(null);
  // loading stays true until we know whether there is a restorable session
  const [loading, setLoading] = useState(true);

  // ── Session restoration on mount ─────────────────────────────────────────
  useEffect(() => {
    const restore = async () => {
      const token   = localStorage.getItem(STORAGE_TOKEN);
      const refresh = localStorage.getItem(STORAGE_REFRESH);

      if (!token && !refresh) {
        setLoading(false);
        return;
      }

      // Access token still valid — restore immediately
      if (token && !isExpired(token)) {
        setAdmin(buildAdmin(token));
        setLoading(false);
        return;
      }

      // Access token expired — try a silent refresh if refresh token is valid
      if (refresh && !isExpired(refresh)) {
        try {
          const res = await fetch(AUTH_REFRESH_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken: refresh }),
          });
          if (res.ok) {
            const data = await res.json();
            localStorage.setItem(STORAGE_TOKEN, data.accessToken);
            if (data.refreshToken) localStorage.setItem(STORAGE_REFRESH, data.refreshToken);
            setAdmin(buildAdmin(data.accessToken));
            setLoading(false);
            return;
          }
        } catch { /* network error — fall through to clearTokens */ }
      }

      // Both tokens expired or refresh failed — clear and stay logged out
      clearTokens();
      setLoading(false);
    };

    restore();
  }, []);

  // ── Forced sign-out triggered by useAPI's 401 handler ────────────────────
  useEffect(() => {
    const handle = () => {
      clearTokens();
      setAdmin(null);
    };
    window.addEventListener('ctpay:session-expired', handle);
    return () => window.removeEventListener('ctpay:session-expired', handle);
  }, []);

  const signIn = tokenResponse => {
    localStorage.setItem(STORAGE_TOKEN,   tokenResponse.accessToken);
    localStorage.setItem(STORAGE_REFRESH, tokenResponse.refreshToken);
    setAdmin(buildAdmin(tokenResponse.accessToken));
  };

  const signInDirect = adminUser => {
    setAdmin(adminUser);
    return adminUser;
  };

  const signOut = () => {
    clearTokens();
    setAdmin(null);
  };

  return (
    <AdminAuthContext.Provider value={{ admin, loading, signIn, signInDirect, signOut }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  return ctx;
}
