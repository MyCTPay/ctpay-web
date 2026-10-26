const SS_CTX     = 'ctpay_checkout_ctx';
const SS_SESSION = 'ctpay_checkout_session';

/** Persist split/tip choices so a gateway redirect can resume capture. */
export function saveCheckoutContext(ctx) {
  sessionStorage.setItem(SS_CTX, JSON.stringify(ctx));
}

export function loadCheckoutContext() {
  try {
    const raw = sessionStorage.getItem(SS_CTX);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Persist the /sessions response (successIndicator, session id, etc.). */
export function saveCheckoutSession(data) {
  sessionStorage.setItem(SS_SESSION, JSON.stringify(data));
}

export function loadCheckoutSession() {
  try {
    const raw = sessionStorage.getItem(SS_SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearCheckoutStorage() {
  sessionStorage.removeItem(SS_CTX);
  sessionStorage.removeItem(SS_SESSION);
}

/** Extract session id and gateway order id saved during checkout. */
export function resolveCheckoutSessionMeta(sessionData) {
  if (!sessionData || typeof sessionData !== 'object') {
    return { sessionId: null, bobOrderId: null };
  }
  const sessionId =
    sessionData.session?.id ??
    sessionData.sessionId ??
    sessionData.session_id ??
    sessionData.checkoutSessionId ??
    sessionData.checkout_session_id ??
    (typeof sessionData.session === 'string' ? sessionData.session : null) ??
    sessionData.id ??
    null;
  const bobOrderId = sessionData.bobOrderId ?? sessionData.bob_order_id ?? null;
  return { sessionId, bobOrderId };
}

/**
 * MPGS may pass resultIndicator as a plain string or as
 * { resultIndicator, sessionVersion }.
 */
export function normalizeResultIndicator(value) {
  if (value == null) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return value.resultIndicator ?? value.result ?? null;
  }
  return String(value);
}

/**
 * Read MPGS redirect outcome from the current URL.
 * returnUrl is …?checkout=success — MPGS appends resultIndicator as a query param.
 */
export function parseCheckoutReturnUrl(searchParams) {
  const outcome = searchParams.get('checkout');
  if (!outcome) return { outcome: null, resultIndicator: null };

  let resultIndicator =
    searchParams.get('resultIndicator') ??
    searchParams.get('result') ??
    searchParams.get('paymentResult');

  if (!resultIndicator && window.location.hash) {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    resultIndicator =
      hash.get('resultIndicator') ??
      hash.get('result') ??
      hash.get('paymentResult');
  }

  return { outcome, resultIndicator };
}

/** Fallback when MPGS redirect omits resultIndicator (use session successIndicator). */
export function resolvePaymentReference(resultIndicator, sessionData) {
  const normalized = normalizeResultIndicator(resultIndicator);
  if (normalized) return normalized;
  return (
    sessionData?.successIndicator ??
    sessionData?.success_indicator ??
    null
  );
}
