import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Navbar } from '@/app/layout/navbar/Navbar';
import { Landing } from '@/app/screens/landing';
import { OrderSummary, TipSelect, PaymentMethod, BobCheckout, CheckoutResult } from '@/app/screens/payment';
import { SplitChoice } from '@/app/screens/payment/splitChoice';
import { useAPI } from '@/app/hooks/useAPI';
import { useToast } from '@/common';
import { useRestaurantModules } from '@/app/hooks/useRestaurantModules';
import { ORDER_ROOT, PAYMENT_ROOT } from '@/config/api';
import {
  saveCheckoutContext,
  loadCheckoutContext,
  loadCheckoutSession,
  clearCheckoutStorage,
  parseCheckoutReturnUrl,
  resolvePaymentReference,
  normalizeResultIndicator,
  resolveCheckoutSessionMeta,
} from '@/app/screens/payment/checkoutPersistence';

/** Payment flow step indices */
const STEP = {
  LANDING: 0,
  SUMMARY: 1,
  SPLIT: 2,
  TIP: 3,
  METHOD: 4,
  CHECKOUT: 5,
  SUCCESS: 6,
  CANCELLED: 7,
  TIMEOUT: 8,
  ERROR: 9,
  CAPTURING: 10,
};

const PAYMENT_PROVIDER = 'BOB_GATEWAY';
const BALANCE_REFRESH_MS = 10_000;

// Split-screen modes → payment-service hold modes.
const HOLD_MODE = { full: 'FULL', even: 'SPLIT_EQUAL', custom: 'CUSTOM_AMOUNT', items: 'BY_ITEM' };
const PAYMENT_METHOD   = 'CARD';

/*
 * Build the right payment-service request from the split selection + tip. selection.holdId is the
 * hold taken at Continue; tipAmount lets payment-service count only the bill part against the order.
 */
function buildPaymentRequest(order, selection, total, tip, paymentReference, { sessionId, bobOrderId } = {}) {
  const base = {
    holdId:           selection?.holdId ?? undefined,
    tipAmount:        tip || undefined,
    orderId:          order.id,
    branchId:         order.branchId ?? null,
    customerId:       order.customerId ?? null,
    currency:         order.currency ?? 'USD',
    provider:         PAYMENT_PROVIDER,
    method:           PAYMENT_METHOD,
    paymentReference: paymentReference ? String(paymentReference).slice(0, 64) : undefined,
    sessionId:        sessionId ?? undefined,
    bobOrderId:       bobOrderId ?? undefined,
  };

  switch (selection?.mode) {
    case 'even':
      return { path: '/payments/split', body: { ...base, splitAmount: total, totalPeople: selection.totalPeople } };
    case 'items':
      return { path: '/payments/by-item', body: { ...base, items: selection.items ?? [] } };
    case 'custom':
      return { path: '/payments/custom', body: { ...base, amount: total } };
    case 'full':
    default:
      return { path: '/payments/full', body: { ...base, amount: total } };
  }
}

/* ---- Normalise API order into the shape the payment flow expects ---- */
function normaliseItem(i) {
  const rawMods = i.modifiers ?? [];
  const modPrice = rawMods.reduce(
    (s, m) => s + Number(m.priceDeltaSnapshot ?? m.priceDelta ?? 0) * Number(m.quantity ?? 1),
    0,
  );
  const orderItemId = i.id ?? i.orderItemId ?? null;
  return {
    id:          orderItemId ?? String(i.menuItemId),
    orderItemId,
    name:        i.itemNameSnapshot ?? i.itemName ?? i.name ?? 'Item',
    price:       Number(i.unitPriceSnapshot ?? i.unitPrice ?? 0) + modPrice,
    qty:         Number(i.quantity ?? 1),
    notes:       i.notes ?? '',
    modifiers: rawMods
      .map(m => ({
        id:    m.id ?? m.modifierId,
        name:  m.modifierNameSnapshot ?? m.modifierName ?? m.name ?? '',
        price: Number(m.priceDeltaSnapshot ?? m.priceDelta ?? 0),
      }))
      .filter(m => m.name),
  };
}

function normaliseOrder(raw) {
  const rawItems = Array.isArray(raw.items)
    ? raw.items
    : (raw.orderItems ?? raw.lineItems ?? []);
  const items    = rawItems.map(normaliseItem);
  const computed = items.reduce((s, i) => s + i.price * i.qty, 0);
  return {
    id:           raw.id ?? raw.orderId,
    number:       String(raw.orderNumber ?? raw.orderNum ?? raw.number ?? raw.id ?? ''),
    restaurantId: raw.restaurantId ?? raw.restaurant_id ?? null,
    branchId:     raw.branchId ?? raw.branch_id ?? null,
    customerId:   raw.customerId ?? raw.customer_id ?? null,
    tableId:      raw.tableId ?? raw.table_id ?? null,
    currency:     raw.currency ?? 'USD',
    total:        Number(raw.totalAmount ?? raw.total ?? raw.grandTotal ?? computed) || computed,
    items,
  };
}

/* ---- Simple states ---- */
function CentredMessage({ children }) {
  return (
    <>
      <Navbar />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 'var(--space-4)', padding: 'var(--space-8)' }}>
        {children}
      </div>
    </>
  );
}

export function PaymentPage() {
  const { tableId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  // useAPI attaches the Bearer token from localStorage automatically — the same
  // mechanism used everywhere else in the app. A plain fetch() was the bug.
  const { execute: fetchPendingOrder, loading } = useAPI({
    showErrorToast: false, // we handle the error state ourselves below
  });

  // A second useAPI instance for capturing the payment (token attached too).
  const { execute: capturePayment } = useAPI({ showErrorToast: false });
  // What others at the table paid or are paying, and the holds taken at Continue.
  const { execute: callHolds } = useAPI({ showErrorToast: false });
  const { showToast } = useToast();
  const [balance, setBalance] = useState(null);
  const [holding, setHolding] = useState(false);

  const [order,   setOrder]   = useState(null);
  const [error,   setError]   = useState(null);

  const [step,        setStep]        = useState(0);
  const [selection,   setSelection]   = useState(null); // { mode, amount, totalPeople?, items? }
  const [shareAmount, setShareAmount] = useState(0);
  const [tip,         setTip]         = useState(0);
  const [paymentResult, setPaymentResult] = useState(null);
  const [checkoutError, setCheckoutError] = useState(null);
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [pendingCapture, setPendingCapture] = useState(null);
  const redirectHandledRef = useRef(false);
  const { hasPayments } = useRestaurantModules(order?.restaurantId);

  const loadBalance = useCallback(async (orderId) => {
    if (!orderId) return null;
    const { data } = await callHolds(`${PAYMENT_ROOT}/payments/orders/${orderId}/balance`);
    if (data) setBalance(data);
    return data;
  }, [callHolds]);

  // Gives the diner's held items or amount back to the table (went back, cancelled, timed out).
  const releaseHold = useCallback((holdId) => {
    if (!holdId) return;
    callHolds(`${PAYMENT_ROOT}/payments/holds/${encodeURIComponent(holdId)}/release`, { method: 'POST' });
  }, [callHolds]);

  const restartFlow = useCallback(() => {
    releaseHold(selection?.holdId ?? loadCheckoutContext()?.selection?.holdId);
    clearCheckoutStorage();
    setStep(STEP.LANDING);
    setSelection(null);
    setShareAmount(0);
    setTip(0);
    setCheckoutError(null);
    setPendingCapture(null);
    setCheckoutKey(k => k + 1);
    loadBalance(order?.id);
  }, [releaseHold, selection, loadBalance, order]);

  // Persist payment choices before checkout — needed when MPGS redirects the page.
  useEffect(() => {
    if (step !== STEP.CHECKOUT || !selection) return;
    saveCheckoutContext({ selection, shareAmount, tip });
  }, [step, selection, shareAmount, tip]);

  // MPGS redirect flow: ?checkout=success&resultIndicator=… (callback often skipped).
  useEffect(() => {
    const parsed = parseCheckoutReturnUrl(searchParams);

    if (redirectHandledRef.current) return;

    const { outcome, resultIndicator } = parsed;
    if (!outcome) return;

    redirectHandledRef.current = true;
    setSearchParams({}, { replace: true });

    if (outcome === 'cancelled') {
      releaseHold(loadCheckoutContext()?.selection?.holdId);
      clearCheckoutStorage();
      setStep(STEP.CANCELLED);
      return;
    }
    if (outcome === 'timeout') {
      releaseHold(loadCheckoutContext()?.selection?.holdId);
      clearCheckoutStorage();
      setStep(STEP.TIMEOUT);
      return;
    }
    if (outcome === 'success') {
      const ctx = loadCheckoutContext();
      if (ctx) {
        setSelection(ctx.selection ?? null);
        setShareAmount(ctx.shareAmount ?? 0);
        setTip(ctx.tip ?? 0);
      }

      const session = loadCheckoutSession();
      const reference = resolvePaymentReference(resultIndicator, session);

      if (!reference) {
        clearCheckoutStorage();
        setCheckoutError('Payment completed but no confirmation token was received from the gateway.');
        setStep(STEP.ERROR);
        return;
      }

      setPendingCapture(reference);
      setStep(STEP.CAPTURING);
    }
  }, [searchParams, setSearchParams, releaseHold]);

  useEffect(() => {
    if (!tableId) {
      setError('No table specified.');
      return;
    }
    setError(null);

    fetchPendingOrder(`${ORDER_ROOT}/orders/table/${tableId}/pending`).then(({ data, error: err }) => {
      if (err) {
        setError(
          err.status === 404
            ? 'No pending order found for this table.'
            : (err.message ?? 'Could not load order.'),
        );
        return;
      }
      if (data) {
        // The endpoint may return a single object or a one-element array
        const raw = Array.isArray(data) ? data[0] : data;
        if (raw) {
          const loaded = normaliseOrder(raw);
          setOrder(loaded);
          loadBalance(loaded.id);
        }
        else setError('No pending order found for this table.');
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableId]);

  // Called by BobCheckout once BOB approves the charge. Captures the payment
  // against the payment service using the endpoint matching the split mode.
  const submitPayment = useCallback(async (input) => {
    const session = loadCheckoutSession();
    const { sessionId: storedSessionId, bobOrderId: storedBobOrderId } = resolveCheckoutSessionMeta(session);

    const resultIndicator =
      input != null && typeof input === 'object' ? input.resultIndicator : input;
    const sessionId =
      (input != null && typeof input === 'object' ? input.sessionId : null) ?? storedSessionId;
    const bobOrderId =
      (input != null && typeof input === 'object' ? input.bobOrderId : null) ?? storedBobOrderId;

    const reference = normalizeResultIndicator(resultIndicator);

    const { path, body } = buildPaymentRequest(
      order,
      selection,
      shareAmount + tip,
      tip,
      reference,
      { sessionId, bobOrderId },
    );

    const { data, error: err } = await capturePayment(`${PAYMENT_ROOT}${path}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });

    if (!err && data) setPaymentResult(data);
    return { data, error: err };
  }, [order, selection, shareAmount, tip, capturePayment]);

  // Bill state from payment-service, and every few seconds while the diner chooses.
  useEffect(() => {
    if (!order?.id || ![STEP.LANDING, STEP.SUMMARY, STEP.SPLIT].includes(step)) return undefined;
    const id = setInterval(() => { if (!document.hidden) loadBalance(order.id); }, BALANCE_REFRESH_MS);
    return () => clearInterval(id);
  }, [step, order?.id, loadBalance]);

  // The order with each item's state at the table (paid, being paid by someone else, unpaid).
  const tableOrder = useMemo(() => {
    if (!order || !balance) return order;
    const byId = new Map(balance.items.map(i => [String(i.orderItemId), i]));
    return {
      ...order,
      items: order.items.map(i => {
        const b = byId.get(String(i.orderItemId ?? i.id));
        return b ? { ...i, amount: Number(b.amount), status: b.status === 'UNPAID' ? undefined : b.status } : i;
      }),
    };
  }, [order, balance]);
  const payableOrder = useMemo(
    () => (tableOrder ? { ...tableOrder, items: tableOrder.items.filter(i => !i.status) } : tableOrder),
    [tableOrder],
  );
  const lockedItems = useMemo(() => (tableOrder ? tableOrder.items.filter(i => i.status) : []), [tableOrder]);
  const totals = balance
    ? { total: balance.total, paid: balance.paid, pending: balance.beingPaid, due: balance.due }
    : undefined;

  // Continue on the split screen: payment-service holds the choice so nobody else at the table pays it too.
  const holdSelection = useCallback(async (sel) => {
    if (holding) return;
    setHolding(true);
    const body = {
      orderId:       order.id,
      mode:          HOLD_MODE[sel.mode] ?? 'FULL',
      amount:        sel.mode === 'custom' ? Number(Number(sel.amount).toFixed(2)) : undefined,
      totalPeople:   sel.mode === 'even' ? sel.totalPeople : undefined,
      orderItemIds:  sel.mode === 'items' ? (sel.items ?? []).map(i => i.orderItemId) : undefined,
      replaceHoldId: selection?.holdId ?? undefined,
    };
    const { data, error: err } = await callHolds(`${PAYMENT_ROOT}/payments/holds`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    setHolding(false);
    if (err) {
      showToast({ message: err.message ?? 'We could not hold your selection. Please try again.', variant: 'info', duration: 6000 });
      loadBalance(order.id);
      return;
    }
    const amount = Number(data.amount);
    setSelection({
      ...sel,
      amount,
      holdId: data.holdId,
      items: sel.mode === 'items'
        ? data.items.map(i => ({ orderItemId: i.orderItemId, quantity: i.quantity, amount: Number(i.amount) }))
        : sel.items,
    });
    setShareAmount(amount);
    setStep(STEP.TIP);
  }, [holding, order, selection, callHolds, showToast, loadBalance]);

  const releaseSelection = useCallback(() => {
    releaseHold(selection?.holdId);
    setSelection(null);
    setStep(STEP.SPLIT);
    loadBalance(order?.id);
  }, [releaseHold, selection, loadBalance, order]);

  // After MPGS redirect, order + restored selection must be ready before capture.
  useEffect(() => {
    if (!pendingCapture || !order || !selection) return;

    let cancelled = false;
    (async () => {
      const { data, error: err } = await submitPayment(pendingCapture);
      if (cancelled) return;

      clearCheckoutStorage();
      setPendingCapture(null);

      if (err) {
        setCheckoutError(err.message ?? 'Payment could not be recorded.');
        setStep(STEP.ERROR);
        return;
      }
      if (data) setPaymentResult(data);
      setStep(STEP.SUCCESS);
    })();

    return () => { cancelled = true; };
  }, [pendingCapture, order, selection, submitPayment]);

  const total = shareAmount + tip;
  const isPostRedirectStep =
    step === STEP.CAPTURING ||
    step === STEP.CANCELLED ||
    step === STEP.TIMEOUT;

  // loading: wait for order unless we're handling a gateway redirect outcome
  if ((loading || (!order && !error)) && !isPostRedirectStep) {
    return (
      <CentredMessage>
        <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-sans)' }}>Loading your order…</p>
      </CentredMessage>
    );
  }

  if ((error || !order) && !isPostRedirectStep && step !== STEP.SUCCESS && step !== STEP.ERROR) {
    return (
      <CentredMessage>
        <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-sans)', textAlign: 'center' }}>
          {error ?? 'No order found for this table.'}
        </p>
      </CentredMessage>
    );
  }

  return (
    <>
      <Navbar order={order} />
      {step === STEP.LANDING && <Landing order={tableOrder} onNext={() => setStep(STEP.SUMMARY)} />}
      {step === STEP.SUMMARY && (
        <OrderSummary
          order={tableOrder}
          totals={totals}
          blockedMessage={balance && Number(balance.due) <= 0
            ? (Number(balance.beingPaid) > 0
              ? 'The rest of this bill is being paid by someone else at the table right now.'
              : 'This bill is fully paid.')
            : null}
          payOffline={!hasPayments}
          onNext={() => setStep(STEP.SPLIT)}
          onBack={() => setStep(STEP.LANDING)}
        />
      )}
      {step === STEP.SPLIT && (
        <SplitChoice
          order={payableOrder}
          lockedItems={lockedItems}
          due={balance ? Number(balance.due) : undefined}
          splitTotal={balance ? Number(balance.total) : undefined}
          onNext={holdSelection}
          onBack={() => setStep(STEP.SUMMARY)}
        />
      )}
      {step === STEP.TIP && (
        <TipSelect
          baseAmount={shareAmount}
          currency={order.currency}
          onNext={t => { setTip(t); setStep(STEP.METHOD); }}
          onBack={releaseSelection}
        />
      )}
      {step === STEP.METHOD && (
        <PaymentMethod
          total={total}
          currency={order.currency}
          onNext={() => setStep(STEP.CHECKOUT)}
          onBack={() => setStep(STEP.TIP)}
        />
      )}
      {step === STEP.CHECKOUT && (
        <BobCheckout
          key={checkoutKey}
          order={order}
          amount={total}
          currency={order.currency}
          submitPayment={submitPayment}
          onSuccess={(data) => {
            if (data) setPaymentResult(data);
            setStep(STEP.SUCCESS);
          }}
          onCancelled={() => { releaseHold(selection?.holdId); setStep(STEP.CANCELLED); }}
          onTimeout={() => { releaseHold(selection?.holdId); setStep(STEP.TIMEOUT); }}
          onError={(msg) => {
            setCheckoutError(msg);
            setStep(STEP.ERROR);
          }}
          onBack={() => setStep(STEP.METHOD)}
        />
      )}
      {step === STEP.CAPTURING && (
        <CentredMessage>
          <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-sans)' }}>
            Confirming your payment…
          </p>
        </CentredMessage>
      )}
      {step === STEP.SUCCESS && (
        <CheckoutResult
          variant="success"
          order={order}
          total={total}
          reference={paymentResult}
        />
      )}
      {step === STEP.CANCELLED && (
        <CheckoutResult variant="cancelled" onRestart={restartFlow} />
      )}
      {step === STEP.TIMEOUT && (
        <CheckoutResult variant="timeout" onRestart={restartFlow} />
      )}
      {step === STEP.ERROR && (
        <CheckoutResult
          variant="error"
          message={checkoutError}
          onRetry={() => {
            setCheckoutError(null);
            setCheckoutKey(k => k + 1);
            setStep(STEP.CHECKOUT);
          }}
          onRestart={restartFlow}
        />
      )}
    </>
  );
}
