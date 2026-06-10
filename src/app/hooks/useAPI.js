import { useCallback, useRef, useState } from 'react';
import { useToast } from '@/common/toast';
import { AUTH_REFRESH_URL } from '@/config/api';

const STORAGE_TOKEN   = 'ctpay_token';
const STORAGE_REFRESH = 'ctpay_refresh_token';

// Module-level promise: if multiple requests hit 401 simultaneously,
// they all wait on the same refresh attempt instead of firing N exchanges.
let pendingRefresh = null;

async function tryRefreshToken() {
  if (pendingRefresh) return pendingRefresh;

  pendingRefresh = (async () => {
    try {
      const refreshToken = localStorage.getItem(STORAGE_REFRESH);
      if (!refreshToken) return false;

      const res = await fetch(AUTH_REFRESH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) return false;

      const data = await res.json();
      localStorage.setItem(STORAGE_TOKEN, data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem(STORAGE_REFRESH, data.refreshToken);
      }
      return true;
    } catch {
      return false;
    } finally {
      pendingRefresh = null;
    }
  })();

  return pendingRefresh;
}

/**
 * Universal API hook for all REST calls in CTPay.
 *
 * Automatically attaches the Bearer token from localStorage and handles
 * transparent token refresh on 401 responses (one attempt per request).
 *
 * @param {object}   [options]
 * @param {boolean}  [options.showErrorToast=true]
 * @param {boolean}  [options.showSuccessToast=false]
 * @param {string}   [options.successMessage]
 * @param {string}   [options.errorMessage]
 * @param {Function} [options.onSuccess]
 * @param {Function} [options.onError]
 *
 * @returns {{ execute, loading, data, error, reset }}
 */
export function useAPI(options = {}) {
  const {
    showErrorToast   = true,
    showSuccessToast = false,
    successMessage,
    errorMessage,
  } = options;

  const { showToast } = useToast();

  const onSuccessRef = useRef(options.onSuccess);
  const onErrorRef   = useRef(options.onError);
  onSuccessRef.current = options.onSuccess;
  onErrorRef.current   = options.onError;

  const [loading, setLoading] = useState(false);
  const [data,    setData]    = useState(null);
  const [error,   setError]   = useState(null);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
  }, []);

  const execute = useCallback(
    async (endpoint, fetchOptions = {}) => {
      setLoading(true);
      setError(null);

      // didRefresh prevents a second refresh attempt if the retried request
      // also returns 401 (e.g. the server invalidated the token server-side).
      let didRefresh = false;

      const makeRequest = () => {
        const token = localStorage.getItem(STORAGE_TOKEN);
        const headers = {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...fetchOptions.headers,
        };
        return fetch(endpoint, { ...fetchOptions, headers });
      };

      try {
        let res = await makeRequest();

        // ── 401: attempt a single silent token refresh then retry ─────────
        if (res.status === 401 && !didRefresh) {
          didRefresh = true;
          const refreshed = await tryRefreshToken();

          if (refreshed) {
            res = await makeRequest();
          } else {
            localStorage.removeItem(STORAGE_TOKEN);
            localStorage.removeItem(STORAGE_REFRESH);
            window.dispatchEvent(new CustomEvent('ctpay:session-expired'));
            const err = Object.assign(
              new Error('Session expired. Please sign in again.'),
              { status: 401 },
            );
            setError(err);
            if (showErrorToast) showToast({ message: err.message, variant: 'error' });
            onErrorRef.current?.(err);
            return { data: null, error: err };
          }
        }

        // ── Non-2xx response ──────────────────────────────────────────────
        if (!res.ok) {
          let message = errorMessage;
          if (!message) {
            try {
              const body = await res.json();
              message = body.message ?? body.error ?? body.detail ?? `Request failed (${res.status})`;
            } catch {
              message = `Request failed (${res.status})`;
            }
          }
          const err = Object.assign(new Error(message), { status: res.status });
          setError(err);
          if (showErrorToast) showToast({ message, variant: 'error' });
          onErrorRef.current?.(err);
          return { data: null, error: err };
        }

        // ── Successful response ───────────────────────────────────────────
        let responseData = null;
        const contentType = res.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          responseData = await res.json();
        }

        setData(responseData);

        if (showSuccessToast || successMessage) {
          showToast({ message: successMessage ?? 'Operation successful.', variant: 'success' });
        }

        onSuccessRef.current?.(responseData);
        return { data: responseData, error: null };

      } catch (netErr) {
        const message = errorMessage ?? 'Network error. Please check your connection.';
        const err = new Error(message);
        setError(err);
        if (showErrorToast) showToast({ message, variant: 'error' });
        onErrorRef.current?.(err);
        return { data: null, error: err };

      } finally {
        setLoading(false);
      }
    },
    [showToast, showErrorToast, showSuccessToast, successMessage, errorMessage],
  );

  return { execute, loading, data, error, reset };
}
