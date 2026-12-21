import { INTEGRATION_ROOT } from '@/config/api';

/*
 * Diner calls for partner POS bills (BIMPOS…). These pages are opened from a partner's
 * link, not by signed-in staff, so they use a plain fetch with the partner session
 * header instead of useAPI (which sends the staff token and handles staff sign-out).
 */

const ROOT = `${INTEGRATION_ROOT}/partner-pay`;
const SS_SESSION = 'ctpay_partner_session';
const SS_PAYMENT = 'ctpay_partner_payment';

async function call(path, { method = 'GET', body, token } = {}) {
  let res;
  try {
    res = await fetch(`${ROOT}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'X-Partner-Session': token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return { data: null, error: { status: 0, code: 'NETWORK', message: 'Network error. Please check your connection.' } };
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      data: null,
      error: {
        status: res.status,
        code: json?.code ?? null,
        message: json?.message ?? `Request failed (${res.status})`,
      },
    };
  }
  return { data: json, error: null };
}

/**
 * The link parameters in the URL: the code on a table QR code CTPay printed (flow 2), or the
 * partner's own clientId, restaurantId, and tableId or data (+ ts, sig when signed; flow 1).
 * data is encrypted by the partner (table, redirect URL, currency to show); only the server reads it.
 */
export function readLink(searchParams) {
  const ts = searchParams.get('ts');
  return {
    code:         searchParams.get('code'),
    clientId:     searchParams.get('clientId'),
    // BIMPOS's links call it restid.
    restaurantId: searchParams.get('restaurantId') ?? searchParams.get('restid') ?? searchParams.get('restId'),
    tableId:      searchParams.get('tableId'),
    data:         searchParams.get('data'),
    ts:           ts ? Number(ts) : null,
    sig:          searchParams.get('sig'),
  };
}

export const isLinkComplete = link =>
  Boolean(link.code || (link.clientId && link.restaurantId && (link.tableId || link.data)));

/** The link's own query string, without the checkout outcome the bank adds on return. */
export function linkSearchParams(link) {
  if (link.code) return { code: link.code };
  const params = { clientId: link.clientId, restaurantId: link.restaurantId };
  if (link.tableId) params.tableId = link.tableId;
  if (link.data) params.data = link.data;
  if (link.ts != null) params.ts = String(link.ts);
  if (link.sig) params.sig = link.sig;
  return params;
}

const linkKey = link => (link.code
  ? `code:${link.code}`
  : [link.clientId, link.restaurantId, link.tableId ?? '', link.data ?? ''].join('|'));

function storedSession(link) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SS_SESSION) ?? 'null');
    if (!saved || saved.linkKey !== linkKey(link)) return null;
    // Keep a minute of margin so a request doesn't start with a token about to expire.
    if (new Date(saved.expiresAt).getTime() - Date.now() < 60_000) return null;
    return saved;
  } catch {
    return null;
  }
}

/** Opens a diner session for the link, or reuses this tab's (needed after the bank redirects back). */
export async function openSession(link, { fresh = false } = {}) {
  if (!fresh) {
    const saved = storedSession(link);
    if (saved) return { data: saved, error: null };
  }
  const { data, error } = await call('/sessions', {
    method: 'POST',
    body: link.code
      ? { code: link.code }
      : {
        clientId: link.clientId,
        restaurantId: link.restaurantId,
        tableId: link.tableId,
        data: link.data,
        ts: link.ts,
        sig: link.sig,
      },
  });
  if (error) return { data: null, error };
  const saved = { ...data, linkKey: linkKey(link) };
  try {
    sessionStorage.setItem(SS_SESSION, JSON.stringify(saved));
  } catch { /* private mode: the session just isn't reused */ }
  return { data: saved, error: null };
}

export const getBill = token => call('/bill', { token });

/**
 * Continue on the split screen: holds the lines so nobody else at the table can pay them.
 * mode: 'FULL' | 'BY_ITEM'; lineKeys only for BY_ITEM; replacePaymentId frees the diner's earlier hold.
 */
export const holdLines = (token, { mode, lineKeys, replacePaymentId }) =>
  call('/holds', { method: 'POST', token, body: { mode, lineKeys, replacePaymentId } });

/** Opens the bank checkout for held lines plus tip. */
export const openPaymentCheckout = (token, paymentId, tipAmount) =>
  call(`/payments/${encodeURIComponent(paymentId)}/checkout`, { method: 'POST', token, body: { tipAmount } });

/** One step (hold and checkout together); older flow. mode: 'FULL' | 'BY_ITEM'. */
export const startPayment = (token, { mode, lineKeys, tipAmount }) =>
  call('/payments', { method: 'POST', token, body: { mode, lineKeys, tipAmount } });

/** Reads the payment as the server has it. Asks nobody: not the bank, not the POS. */
export const getPayment = (token, paymentId) =>
  call(`/payments/${encodeURIComponent(paymentId)}`, { token });

/**
 * Asks the server to check with the bank (the partner POS is told only if the bank captured it). Safe to repeat.
 * Only for a payment whose bank checkout was opened: after the bank, or to settle a checkout the diner left.
 */
export const completePayment = (token, paymentId) =>
  call(`/payments/${encodeURIComponent(paymentId)}/complete`, { method: 'POST', token });

export const cancelPayment = (token, paymentId) =>
  call(`/payments/${encodeURIComponent(paymentId)}/cancel`, { method: 'POST', token });

export function rememberPayment(paymentId) {
  try {
    sessionStorage.setItem(SS_PAYMENT, paymentId);
  } catch { /* noop */ }
}

export function rememberedPayment() {
  try {
    return sessionStorage.getItem(SS_PAYMENT);
  } catch {
    return null;
  }
}

export function forgetPayment() {
  try {
    sessionStorage.removeItem(SS_PAYMENT);
  } catch { /* noop */ }
}
