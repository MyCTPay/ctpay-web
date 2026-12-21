import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button, Card, Container, Icon } from '@/common';
import { useAPI } from '@/app/hooks/useAPI';
import { PAYMENT_ROOT } from '@/config/api';
import { saveCheckoutSession, normalizeResultIndicator } from '@/app/screens/payment/checkoutPersistence';
import './BobCheckout.css';

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

const SCRIPT_ID = 'ctpay-checkout-script';

// MPGS checkout JS version — must match the gateway API version. When this script
// loads, the SDK internally calls /api/page/version/{N}/pay (e.g. …/73/pay).
// PayTestBob does NOT call that URL explicitly; checkout.min.js does.
const DEFAULT_CHECKOUT_VERSION =
  import.meta.env.VITE_BOB_CHECKOUT_VERSION ?? '73';

const DEFAULT_SCRIPT_URL =
  import.meta.env.VITE_BOB_CHECKOUT_SCRIPT_URL ??
  `https://test-bobsal.gateway.mastercard.com/static/checkout/${DEFAULT_CHECKOUT_VERSION}/checkout.min.js`;

function resolveSessionId(data) {
  if (!data || typeof data !== 'object') return null;
  // Common shapes returned by our payment service / MPGS wrappers
  return (
    data.session?.id ??
    data.sessionId ??
    data.session_id ??
    data.checkoutSessionId ??
    data.checkout_session_id ??
    (typeof data.session === 'string' ? data.session : null) ??
    data.id ??
    null
  );
}

function resolveScriptUrl(data) {
  if (data?.gatewayJs ?? data?.gateway_js) {
    return data.gatewayJs ?? data.gateway_js;
  }
  if (data?.checkoutScriptUrl ?? data?.checkout_script_url) {
    return data.checkoutScriptUrl ?? data.checkout_script_url;
  }
  // checkoutVersion is the JS bundle version (e.g. 73) — NOT session.version,
  // which is an MPGS session update token and must not be used in this URL.
  const checkoutVersion = data?.checkoutVersion ?? data?.checkout_version;
  if (checkoutVersion) {
    return `https://test-bobsal.gateway.mastercard.com/static/checkout/${checkoutVersion}/checkout.min.js`;
  }
  return DEFAULT_SCRIPT_URL;
}

function resolveSessionVersion(data) {
  return data?.session?.version ?? data?.sessionVersion ?? data?.session_version ?? null;
}

/** Per-outcome return URLs for MPGS redirect flow (also sent to backend INITIATE_CHECKOUT). */
function buildCheckoutUrls() {
  const base = `${window.location.origin}${window.location.pathname}`;
  return {
    returnUrl:  `${base}?checkout=success`,
    cancelUrl:  `${base}?checkout=cancelled`,
    timeoutUrl: `${base}?checkout=timeout`,
  };
}

function waitForPaint() {
  return new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

function removeCheckoutScript() {
  try { delete window.Checkout; } catch { /* noop */ }
  document.getElementById(SCRIPT_ID)?.remove();
}

// MPGS checkout.js keeps the last session in this tab's sessionStorage and, while these keys are there,
// Checkout.configure() *replaces the session id we pass* with the saved one ("resume"). After a paid checkout that
// is an order that is already paid, so the next payment in the same tab fails with "Payment for this order has
// already been received". CTPay never resumes MPGS sessions (bank returns are confirmed by our server), so every
// new checkout starts from a clean slate.
const MPGS_SAVED_KEYS = [
  'HostedCheckout_sessionId',
  'HostedCheckout_embedContainer',
  'HostedCheckout_merchantState',
  'HostedCheckout_showLightboxFunc',
];

function clearSavedCheckoutSession() {
  try {
    MPGS_SAVED_KEYS.forEach(k => sessionStorage.removeItem(k));
  } catch { /* storage unavailable: nothing saved either */ }
}

// checkout.js only says when the bank's form has been drawn through its own window messages: the form posts
// { eventName: 'app:resize' } once its content is laid out. Until then the iframe is an empty white box.
const FORM_SHOWN_EVENTS = new Set(['app:resize']);
// If that message never comes (the bank changed checkout.js), show the iframe anyway after this long.
const FORM_SHOWN_FALLBACK_MS = 25_000;

function gatewayOrigin(scriptUrl) {
  try { return new URL(scriptUrl, window.location.href).origin; } catch { return null; }
}

function isFormShownMessage(event, origin) {
  if (!origin || event.origin !== origin) return false;
  let data = event.data;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { return false; } // iframe-resizer and other non-JSON messages
  }
  return FORM_SHOWN_EVENTS.has(data?.eventName);
}

function loadCheckoutScript(src) {
  removeCheckoutScript();
  clearSavedCheckoutSession();
  const script = document.createElement('script');
  script.id = SCRIPT_ID;
  script.src = `${src}${src.includes('?') ? '&' : '?'}_=${Date.now()}`;
  script.async = true;
  script.dataset.complete = 'ctpayCheckoutComplete';
  script.dataset.error = 'ctpayCheckoutError';
  script.dataset.cancel = 'ctpayCheckoutCancel';
  document.body.appendChild(script);
  return new Promise((resolve, reject) => {
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load the secure checkout.'));
    setTimeout(() => reject(new Error('Secure checkout timed out. Please try again.')), 30_000);
  });
}

/**
 * Drives the Bank of Beirut (MPGS) hosted-checkout gateway, then hands the
 * resulting `resultIndicator` to `submitPayment` so the parent can capture the
 * payment against our payment service.
 *
 * @param {object}   props
 * @param {object}   props.order          Normalised order (id, restaurantId, number…)
 * @param {number}   props.amount         Total to charge (share + tip)
 * @param {string}   props.currency       ISO currency code
 * @param {Function} props.submitPayment  async ({ resultIndicator, sessionId, bobOrderId }) => { error?, data? }
 * @param {Function} props.onSuccess      (paymentData) => void
 * @param {Function} props.onCancelled  () => void
 * @param {Function} props.onTimeout    () => void
 * @param {Function} props.onError      (message) => void
 * @param {Function} props.onBack         () => void
 * @param {Function} [props.onLoadError]  (message) => void — when set, a checkout that can't be opened or loaded is
 *                                        handed to the caller (which frees what it reserved) instead of offering a
 *                                        retry here; paying again then starts from the caller's page.
 * @param {Function} [props.openSession]  async () => { data, error } — when set, the caller's server opens
 *                                        the checkout (and its return URLs) instead of POST /sessions here.
 *                                        data needs the session id, orderId and gatewayJs.
 */
export function BobCheckout({
  order, amount, currency = 'USD',
  submitPayment, onSuccess, onCancelled, onTimeout, onError, onBack, openSession, onLoadError,
}) {
  const { execute: createSession } = useAPI({ showErrorToast: false });

  const [phase, setPhase] = useState('loading'); // loading | ready | processing | error
  const [errorMsg, setErrorMsg] = useState('');
  // The bank's form inside the iframe has been drawn; until then a spinner stays up.
  const [formShown, setFormShown] = useState(false);
  const gatewayOriginRef = useRef(null);

  const containerRef = useRef(null);
  const mountedRef = useRef(true);
  const onLoadErrorRef = useRef(onLoadError);
  onLoadErrorRef.current = onLoadError;

  // The checkout could not be opened or shown: the caller frees what it reserved, or the diner retries here.
  const failToLoad = (message) => {
    if (!mountedRef.current) return;
    if (onLoadErrorRef.current) {
      removeCheckoutScript();
      onLoadErrorRef.current(message);
      return;
    }
    setPhase('error');
    setErrorMsg(message);
  };
  const containerIdRef = useRef(`ctpay-embed-${Date.now().toString(36)}`);
  const startedRef = useRef(false);

  // Refs keep callbacks fresh — MPGS may invoke them after a long iframe session.
  const submitPaymentRef = useRef(submitPayment);
  const onSuccessRef       = useRef(onSuccess);
  const onCancelledRef     = useRef(onCancelled);
  const onErrorRef         = useRef(onError);
  submitPaymentRef.current = submitPayment;
  onSuccessRef.current     = onSuccess;
  onCancelledRef.current   = onCancelled;
  onErrorRef.current       = onError;

  const start = async () => {
    setPhase('loading');
    setErrorMsg('');
    setFormShown(false);

    let data, error, gatewayOrderId;
    if (openSession) {
      ({ data, error } = await openSession());
      gatewayOrderId = data?.orderId ?? null;
    } else {
      const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
      // MPGS treats gateway orderIds as permanent — never reuse one, or it rejects
      // with "payment for that order is already processed". Always make it unique.
      gatewayOrderId = `R${order.id ?? 'X'}-${Date.now()}-${rand}`;
      const checkoutUrls = buildCheckoutUrls();

      const payload = {
        amount,
        currency,
        restaurant_id: order.restaurantId ?? null,
        restaurantId: order.restaurantId ?? null,
        branchId: order.branchId ?? null,
        merchantName: `Order #${order.number || order.id}`,
        description: `Order #${order.number || order.id}`,
        ...checkoutUrls,
        orderId: gatewayOrderId,
        metadata: {
          ctpayOrderId: order.id ?? null,
          tableId: order.tableId ?? null,
        },
      };

      ({ data, error } = await createSession(`${PAYMENT_ROOT}/sessions`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }));
    }

    if (error || !data) {
      failToLoad(error?.message ?? 'Could not start the secure checkout.');
      return;
    }

    saveCheckoutSession({ ...data, bobOrderId: gatewayOrderId });

    const sessionId = resolveSessionId(data);

    if (!sessionId) {
      failToLoad('The payment gateway did not return a valid session.');
      return;
    }

    // Embedded callback path — MPGS calls this when data-complete is honoured.
    // Redirect path (?checkout=success) is handled in PaymentPage instead.
    window.ctpayCheckoutComplete = async (resultIndicator) => {
      const reference = normalizeResultIndicator(resultIndicator);
      setPhase('processing');
      removeCheckoutScript();
      clearSavedCheckoutSession();
      const { data: payData, error: payErr } = await submitPaymentRef.current({
        resultIndicator: reference,
        sessionId,
        bobOrderId: gatewayOrderId,
      });
      if (payErr) {
        onErrorRef.current?.(payErr.message ?? 'Payment could not be recorded. Please try again.');
        return;
      }
      onSuccessRef.current?.(payData);
    };

    window.ctpayCheckoutError = (err) => {
      removeCheckoutScript();
      const msg = err instanceof Error ? err.message : 'The payment could not be completed.';
      onErrorRef.current?.(msg);
    };

    window.ctpayCheckoutCancel = () => {
      removeCheckoutScript();
      onCancelledRef.current?.();
    };

    try {
      const scriptUrl = resolveScriptUrl(data);
      gatewayOriginRef.current = gatewayOrigin(scriptUrl);
      await loadCheckoutScript(scriptUrl);
      if (!window.Checkout) throw new Error('Secure checkout is unavailable. Please try again.');

      const sessionVersion = resolveSessionVersion(data);

      // Again right before configure: nothing saved from an earlier checkout may replace this session.
      clearSavedCheckoutSession();
      // MPGS checkout v67+: only `session` is allowed here. returnUrl, merchant,
      // operation, etc. must be set server-side via INITIATE_CHECKOUT when
      // POST /sessions creates the session (see payload above).
      window.Checkout.configure({
        session: {
          id: sessionId,
          ...(sessionVersion ? { version: sessionVersion } : {}),
        },
      });

      // PayTestBob reveals the container BEFORE showEmbeddedPage. MPGS measures
      // the target element — if our overlay covers it, the iframe spins forever.
      flushSync(() => setPhase('ready'));
      await waitForPaint();

      if (containerRef.current) containerRef.current.innerHTML = '';
      window.Checkout.showEmbeddedPage(`#${containerIdRef.current}`);
    } catch (err) {
      failToLoad(err instanceof Error ? err.message : 'Could not load the secure checkout.');
    }
  };

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    mountedRef.current = true;
    start();
    return () => {
      mountedRef.current = false;
      removeCheckoutScript();
      delete window.ctpayCheckoutComplete;
      delete window.ctpayCheckoutError;
      delete window.ctpayCheckoutCancel;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the spinner up until the bank's form inside the iframe has been drawn.
  useEffect(() => {
    if (phase !== 'ready' || formShown) return undefined;
    const onMessage = (event) => {
      if (isFormShownMessage(event, gatewayOriginRef.current)) setFormShown(true);
    };
    window.addEventListener('message', onMessage);
    const fallback = setTimeout(() => setFormShown(true), FORM_SHOWN_FALLBACK_MS);
    return () => {
      window.removeEventListener('message', onMessage);
      clearTimeout(fallback);
    };
  }, [phase, formShown]);

  const handleRetry = () => {
    removeCheckoutScript();
    start();
  };

  return (
    <section className="bob-checkout">
      <div className="bob-checkout__bg-glow" aria-hidden="true" />

      <Container className="bob-checkout__inner">
        <button type="button" className="screen-back" onClick={onBack} aria-label="Go back">
          <Icon name="arrow" size={18} style={{ transform: 'scaleX(-1)' }} />
          Back
        </button>

        <header className="bob-checkout__header">
          <span className="bob-checkout__eyebrow">Secure payment</span>
          <h2 className="bob-checkout__title">Bank of Beirut checkout</h2>
          <p className="bob-checkout__sub">Paying {fmt(currency, amount)}</p>
        </header>

        {/* Status messages sit above the embed — never cover the MPGS container. */}
        {(phase === 'loading' || (phase === 'ready' && !formShown)) && (
          <Card className="bob-checkout__status">
            <span className="bob-checkout__spinner" aria-hidden="true" />
            <p>Opening secure checkout…</p>
          </Card>
        )}

        {phase === 'processing' && (
          <Card className="bob-checkout__status">
            <span className="bob-checkout__spinner" aria-hidden="true" />
            <p>Confirming your payment…</p>
          </Card>
        )}

        {phase === 'error' && (
          <Card className="bob-checkout__status bob-checkout__status--error">
            <div className="bob-checkout__error-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
            </div>
            <p>{errorMsg}</p>
            <Button variant="primary" size="lg" onClick={handleRetry}>Try again</Button>
          </Card>
        )}

        <div className="bob-checkout__frame">
          <div
            id={containerIdRef.current}
            ref={containerRef}
            className={`bob-checkout__embed${phase === 'ready' && !formShown ? ' bob-checkout__embed--waiting' : ''}`}
          />
        </div>
      </Container>
    </section>
  );
}
