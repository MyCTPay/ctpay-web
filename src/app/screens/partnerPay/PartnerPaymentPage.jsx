import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Navbar } from '@/app/layout/navbar/Navbar';
import { Landing } from '@/app/screens/landing';
import { OrderSummary, TipSelect, PaymentMethod, BobCheckout, CheckoutResult } from '@/app/screens/payment';
import { SplitChoice } from '@/app/screens/payment/splitChoice';
import { clearCheckoutStorage } from '@/app/screens/payment/checkoutPersistence';
import { clockTime } from '@/app/screens/payment/heldLabel';
import { Button, useToast } from '@/common';
import {
  readLink,
  isLinkComplete,
  linkSearchParams,
  openSession,
  getBill,
  holdLines,
  openPaymentCheckout,
  completePayment,
  getPayment,
  cancelPayment,
  rememberPayment,
  rememberedPayment,
  forgetPayment,
} from './partnerApi';

/*
 * Pay a bill that lives on a partner POS (BIMPOS…). Diners arrive with ?code=… from a QR
 * code CTPay printed for the table (flow 2), or with the partner's own
 * ?clientId=…&restaurantId=…&tableId=… from its QR ordering (flow 1). The server reads the
 * bill from the partner, holds the items the diner picked when they press Continue (so
 * nobody else at the table can pay them), opens the bank checkout and reports the payment
 * back to the partner. The bill refreshes every few seconds while the diner chooses.
 */

const STEP = {
  LOADING: 0,
  UNAVAILABLE: 1,
  LANDING: 2,
  SUMMARY: 3,
  SPLIT: 4,
  TIP: 5,
  METHOD: 6,
  CHECKOUT: 7,
  CONFIRMING: 8,
  SUCCESS: 9,
  PENDING: 10,
  CANCELLED: 11,
  TIMEOUT: 12,
  ERROR: 13,
};

// The bill changed under the diner (someone else paid, a line was added…): show it again.
const BILL_CHANGED = new Set([
  'LINES_TAKEN', 'ITEM_NOT_PAYABLE', 'NOTHING_TO_PAY', 'BEING_PAID', 'MULTI_QUANTITY_LINES', 'AMBIGUOUS_LINES', 'MODE_NOT_SUPPORTED',
  'BILL_CHANGED', 'HOLD_NOT_ACTIVE', 'NO_ITEMS_SELECTED',
]);
const BILL_REFRESH_MS = 10_000;
const WAITING_FOR_BANK = new Set(['CHECKOUT_PENDING', 'CAPTURING']);
const POLL_ATTEMPTS = 5;
const POLL_DELAY_MS = 4000;
const CHECKOUT_WATCH_MS = 15000;

const round2 = n => Math.round(Number(n) * 100) / 100;
// The navbar says "Table …", so "Table 5" shows as 5 rather than "Table Table 5".
const tableLabel = name => (name ? name.replace(/^table\s+/i, '') : null);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// After a fully paid bill, how long the receipt shows before the diner goes back to the partner's menu.
const REDIRECT_AFTER_MS = 4000;

/*
 * Partner bill lines in the shape the shared payment screens use. second: the figures in the bill's
 * second currency (the link's showcurrency asked for it); a figure the partner didn't send falls back
 * to the primary one so nothing shows as 0.
 */
function toItems(lines, second = false) {
  const pick = (primary, other) => (second && other != null ? other : primary);
  return lines.map(l => ({
    id:     l.key,
    name:   l.name,
    qty:    Number(l.quantity),
    price:  Number(pick(l.unitPrice, l.unitPrice2)),
    amount: Number(pick(l.amount, l.amount2)),
    notes:  l.note ?? '',
    status: l.status,
    heldUntil: l.heldUntil ?? null,
    modifiers: (l.modifiers ?? [])
      .map((m, i) => ({
        id: `${l.key}~${i}`,
        name: m.name,
        price: second && m.amount2 != null
          ? Number(m.amount2)
          : Number(pick(m.unitPrice, m.unitPrice2) ?? 0) * Number(m.quantity ?? 1),
      }))
      .filter(m => m.name),
  }));
}

/**
 * Which figures the bill pages show. The server says (display, from the link's showcurrency); the
 * second currency is only used when the bill really has it. Paying is always in bill.currency.
 */
function shownCurrency(bill) {
  const second = bill?.display === 'SECONDARY' && bill.secondCurrency?.code && bill.secondTotals;
  return second
    ? { second: true, code: bill.secondCurrency.code, totals: bill.secondTotals }
    : { second: false, code: bill?.currency, totals: bill?.totals };
}

function CentredMessage({ tableId, children, onReturnToMenu }) {
  return (
    <>
      <Navbar order={tableId != null ? { tableId } : undefined} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 'var(--space-4)', padding: 'var(--space-8)' }}>
        <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-sans)', textAlign: 'center', maxWidth: 420 }}>
          {children}
        </p>
        {onReturnToMenu && (
          <Button variant="secondary" size="lg" onClick={onReturnToMenu}>Return to menu</Button>
        )}
      </div>
    </>
  );
}

export function PartnerPaymentPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  // Read once: the bank's return adds ?payment=…&checkout=…, which is removed below.
  const [link] = useState(() => readLink(searchParams));
  const [returned] = useState(() => ({
    outcome: searchParams.get('checkout'),
    paymentId: searchParams.get('payment'),
  }));

  const linkComplete = isLinkComplete(link);

  const [step, setStep] = useState(linkComplete ? STEP.LOADING : STEP.UNAVAILABLE);
  const [bill, setBill] = useState(null);
  const [problem, setProblem] = useState(linkComplete
    ? null
    : 'This payment link is incomplete. Please scan the QR code again or ask your server.');
  const [selection, setSelection] = useState(null); // { mode: 'full' | 'items', amount, itemIds? }
  const [tip, setTip] = useState(0);
  const [payment, setPayment] = useState(null);     // the server's view of the diner's payment
  const [checkoutKey, setCheckoutKey] = useState(0);
  const [tableName, setTableName] = useState(null); // known for tables CTPay synced from the partner
  // The partner's menu, from a link with encrypted data (the server checked it): "Return to menu" and
  // where a diner goes once the table's bill is fully paid.
  const [redirectUrl, setRedirectUrl] = useState(null);

  const tokenRef = useRef(null);
  const paymentIdRef = useRef(null);
  const startedRef = useRef(false);
  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);

  // Runs a call with the diner session, opening a new one once if it expired.
  const withSession = useCallback(async (call) => {
    if (!tokenRef.current) {
      const { data, error } = await openSession(link);
      if (error) return { data: null, error };
      tokenRef.current = data.token;
      setTableName(data.tableName ?? null);
      setRedirectUrl(data.redirectUrl ?? null);
    }
    let res = await call(tokenRef.current);
    if (res.error?.status === 401) {
      const { data, error } = await openSession(link, { fresh: true });
      if (error) return { data: null, error };
      tokenRef.current = data.token;
      setTableName(data.tableName ?? null);
      setRedirectUrl(data.redirectUrl ?? null);
      res = await call(tokenRef.current);
    }
    return res;
  }, [link]);

  const loadBill = useCallback(async (nextStep) => {
    const { data, error } = await withSession(getBill);
    if (!mountedRef.current) return null;
    if (error) {
      setProblem(error.message);
      setStep(STEP.UNAVAILABLE);
      return null;
    }
    setBill(data);
    if (nextStep != null) setStep(nextStep);
    return data;
  }, [withSession]);

  const forget = useCallback(() => {
    forgetPayment();
    clearCheckoutStorage();
    paymentIdRef.current = null;
  }, []);

  // After a successful payment: what is still due on the table, read again from the partner (null until known).
  // Errors are ignored here: a fully paid bill may come back as "no open bill", which must not hide the receipt.
  const [remainingDue, setRemainingDue] = useState(null);
  const refreshRemaining = useCallback(() => withSession(getBill).then(({ data }) => {
    if (mountedRef.current) setRemainingDue(data ? Number(data.totals?.due ?? 0) : 0);
  }), [withSession]);

  const showOutcome = useCallback((p) => {
    setPayment(p);
    if (p.paid) {
      forget();
      setStep(STEP.SUCCESS);
      refreshRemaining();
    } else if (WAITING_FOR_BANK.has(p.status)) {
      setStep(STEP.PENDING);
    } else if (p.status === 'CANCELLED') {
      forget();
      setStep(STEP.CANCELLED);
    } else if (p.status === 'EXPIRED') {
      forget();
      setStep(STEP.TIMEOUT);
    } else {
      forget();
      setProblem(p.message);
      setStep(STEP.ERROR);
    }
  }, [forget, refreshRemaining]);

  // Asks the server to check with the bank, a few times while the bank is still working on it.
  const confirm = useCallback(async (paymentId) => {
    setStep(STEP.CONFIRMING);
    let last = null;
    for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt++) {
      if (attempt > 0) await sleep(POLL_DELAY_MS);
      if (!mountedRef.current) return;
      const { data, error } = await withSession(t => completePayment(t, paymentId));
      if (!mountedRef.current) return;
      if (error) {
        if (error.status === 404) {
          forget();
          setProblem(error.message);
          setStep(STEP.ERROR);
          return;
        }
        // Unknown outcome: never suggest paying again, just checking again.
        last = null;
        setProblem("We couldn't confirm your payment yet. Please don't pay again; check again in a moment.");
        continue;
      }
      last = data;
      if (!WAITING_FOR_BANK.has(data.status)) {
        showOutcome(data);
        return;
      }
    }
    if (last) setPayment(last);
    setStep(STEP.PENDING);
  }, [withSession, showOutcome, forget]);

  /*
   * A checkout the diner left without an answer from the bank (Back, reload, card error):
   * if the bank took the money show that; if the bank has nothing, free the items.
   * When the bank can't be asked, the items stay held until their hold runs out.
   */
  const settle = useCallback(async (paymentId) => {
    // Look first, without asking the bank: only a checkout that reached the bank is worth checking there.
    const seen = await withSession(t => getPayment(t, paymentId));
    if (!seen.data) {
      if (seen.error?.status === 404) forget();
      return false;
    }
    const { data, error } = WAITING_FOR_BANK.has(seen.data.status)
      ? await withSession(t => completePayment(t, paymentId))
      : seen;
    if (!data) {
      // A payment the server doesn't know for this link (another table, an old tab): stop asking about it on every load.
      if (error?.status === 404) forget();
      return false;
    }
    if (data.status === 'HELD') {
      // Held at Continue but never taken to the bank: give the items back.
      await withSession(t => cancelPayment(t, paymentId));
      forget();
      return false;
    }
    if (!WAITING_FOR_BANK.has(data.status)) {
      if (data.paid) {
        showOutcome(data);
        return true;
      }
      forget();
      return false;
    }
    await withSession(t => cancelPayment(t, paymentId));
    forget();
    return false;
  }, [withSession, showOutcome, forget]);

  useEffect(() => {
    if (startedRef.current || !linkComplete) return;
    startedRef.current = true;

    (async () => {
      if (returned.outcome) {
        // Back from the bank: keep the link in the URL (for a reload) but not the outcome.
        setSearchParams(linkSearchParams(link), { replace: true });
        const paymentId = returned.paymentId ?? rememberedPayment();
        if (!paymentId) {
          setProblem('We could not find your payment. If you were charged, please show this screen to your server.');
          setStep(STEP.ERROR);
          return;
        }
        paymentIdRef.current = paymentId;
        if (returned.outcome === 'success') {
          await confirm(paymentId);
          return;
        }
        const { data } = await withSession(t => cancelPayment(t, paymentId));
        if (data?.paid) {
          showOutcome(data);
          return;
        }
        forget();
        setStep(returned.outcome === 'timeout' ? STEP.TIMEOUT : STEP.CANCELLED);
        return;
      }

      const leftOver = rememberedPayment();
      if (leftOver && await settle(leftOver)) return;

      const loaded = await loadBill();
      if (loaded) setStep(Number(loaded.totals.due) > 0 ? STEP.LANDING : STEP.SUMMARY);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const restartFlow = useCallback(() => {
    setRemainingDue(null);
    forget();
    setSelection(null);
    setTip(0);
    setPayment(null);
    setProblem(null);
    setCheckoutKey(k => k + 1);
    setStep(STEP.LOADING);
    loadBill(STEP.SUMMARY);
  }, [forget, loadBill]);

  // The bill moved under the diner (someone was faster, the POS changed): show it again on the split screen.
  const billChanged = useCallback(async (message) => {
    showToast({ message, variant: 'info', duration: 6000 });
    forget();
    setSelection(null);
    await loadBill(STEP.SPLIT);
  }, [forget, loadBill, showToast]);

  // Continue on the split screen: the server holds the picked items (or all unpaid ones) for this diner.
  const holdSelection = useCallback(async (sel) => {
    const body = sel.mode === 'items'
      ? { mode: 'BY_ITEM', lineKeys: sel.itemIds, replacePaymentId: paymentIdRef.current }
      : { mode: 'FULL', lineKeys: null, replacePaymentId: paymentIdRef.current };
    const { data, error } = await withSession(t => holdLines(t, body));
    if (!mountedRef.current) return;
    if (error) {
      if (BILL_CHANGED.has(error.code)) await billChanged(error.message);
      else showToast({ message: error.message ?? 'We could not hold your items. Please try again.', variant: 'error', duration: 6000 });
      return;
    }
    paymentIdRef.current = data.paymentId;
    rememberPayment(data.paymentId);
    setSelection({ ...sel, amount: Number(data.linesAmount), paymentId: data.paymentId });
    if (bill?.tipsAllowed) {
      setStep(STEP.TIP);
    } else {
      setTip(0);
      setStep(STEP.METHOD);
    }
  }, [withSession, billChanged, showToast, bill]);

  // Back to the split screen: give the held items back so others can pay them.
  const releaseSelection = useCallback(() => {
    const paymentId = paymentIdRef.current;
    if (paymentId) withSession(t => cancelPayment(t, paymentId));
    forget();
    setSelection(null);
    setStep(STEP.SPLIT);
    loadBill();
  }, [withSession, forget, loadBill]);

  // BobCheckout asks for the bank session through this: the server opens it for the held items plus tip.
  const openCheckout = useCallback(async () => {
    const paymentId = paymentIdRef.current;
    if (!paymentId) {
      await billChanged('Your items are no longer held for you. Please choose again.');
      return { data: null, error: { message: 'Not held' } };
    }
    const { data, error } = await withSession(t => openPaymentCheckout(t, paymentId, tip || null));
    if (error) {
      if (BILL_CHANGED.has(error.code)) await billChanged(error.message);
      return { data: null, error };
    }
    return { data, error: null };
  }, [tip, withSession, billChanged]);

  // Embedded checkout finished: the server checks with the bank (never trusts the browser).
  const submitPayment = useCallback(async () => {
    const res = await withSession(t => completePayment(t, paymentIdRef.current));
    // The bank finished the checkout and only our check failed: keep checking (onSuccess
    // without data) rather than telling the diner the payment failed.
    if (res.error && res.error.status !== 404) return { data: null, error: null };
    return res;
  }, [withSession]);

  // Leaving the bank checkout gives the items back, so the diner chooses again.
  const handleCheckoutBack = useCallback(async () => {
    const paymentId = paymentIdRef.current;
    if (paymentId && await settle(paymentId)) return;
    setSelection(null);
    await loadBill(STEP.SPLIT);
  }, [settle, loadBill]);

  const handleCheckoutError = useCallback(async (message) => {
    const paymentId = paymentIdRef.current;
    if (paymentId && await settle(paymentId)) return;
    setProblem(message);
    setStep(STEP.ERROR);
  }, [settle]);

  /*
   * While the bank page is open, watch the payment as the server has it (the server asks the bank about once a
   * minute). A declined card ends the checkout here too: the items are already free, and paying again holds them again.
   */
  useEffect(() => {
    if (step !== STEP.CHECKOUT) return undefined;
    let stopped = false;
    const id = setInterval(async () => {
      const paymentId = paymentIdRef.current;
      if (!paymentId || stopped) return;
      const { data } = await withSession(t => getPayment(t, paymentId));
      if (stopped || !mountedRef.current || !data) return;
      if (data.status === 'HELD' || WAITING_FOR_BANK.has(data.status)) return;
      stopped = true;
      clearInterval(id);
      showOutcome(data);
    }, CHECKOUT_WATCH_MS);
    return () => { stopped = true; clearInterval(id); };
  }, [step, withSession, showOutcome]);

  const handleCheckoutCancelled = useCallback(async () => {
    const paymentId = paymentIdRef.current;
    if (paymentId && await settle(paymentId)) return;
    setStep(STEP.CANCELLED);
  }, [settle]);

  // Keep the bill fresh while the diner chooses, so items others hold show as "Being paid".
  useEffect(() => {
    if (![STEP.LANDING, STEP.SUMMARY, STEP.SPLIT].includes(step)) return undefined;
    const id = setInterval(async () => {
      if (document.hidden) return;
      const { data } = await withSession(getBill);
      if (data && mountedRef.current) setBill(data);
    }, BILL_REFRESH_MS);
    return () => clearInterval(id);
  }, [step, withSession]);

  // The bill pages show the link's currency; tip, method and checkout are in the bill's own (primary) currency.
  const shown = useMemo(() => shownCurrency(bill), [bill]);
  const allItems = useMemo(() => (bill ? toItems(bill.lines, shown.second) : []), [bill, shown.second]);
  const payableItems = useMemo(() => allItems.filter(i => i.status === 'UNPAID'), [allItems]);
  const lockedItems = useMemo(() => allItems.filter(i => i.status !== 'UNPAID'), [allItems]);
  const tableId = tableLabel(tableName) ?? bill?.tableRef ?? link.tableId;
  const currency = bill?.currency ?? payment?.currency ?? 'USD';
  const shownCode = shown.code ?? currency;
  const shownTotals = shown.totals;
  const subtitle = `Table ${tableId}`;
  const total = round2((selection?.amount ?? 0) + tip);

  // What the diner sees on the bill pages (landing, summary, split).
  const fullOrder = useMemo(
    () => ({ number: '', tableId, currency: shownCode, items: allItems }),
    [tableId, shownCode, allItems],
  );
  const payableOrder = useMemo(
    () => ({ number: '', tableId, currency: shownCode, items: payableItems, total: Number(shownTotals?.due ?? 0) }),
    [tableId, shownCode, payableItems, shownTotals],
  );
  // The bank checkout is always in the bill's own currency, with its own figures.
  const checkoutOrder = useMemo(
    () => ({ number: '', tableId, currency, items: toItems(bill?.lines ?? []).filter(i => i.status === 'UNPAID'), total: Number(bill?.totals?.due ?? 0) }),
    [tableId, currency, bill],
  );

  const returnToMenu = useCallback(() => {
    if (redirectUrl) window.location.assign(redirectUrl);
  }, [redirectUrl]);

  // A fully paid table goes back to the partner's menu by itself, after a moment on the receipt.
  const fullyPaid = step === STEP.SUCCESS && remainingDue != null && Number(remainingDue) <= 0;
  useEffect(() => {
    if (!fullyPaid || !redirectUrl) return undefined;
    const id = setTimeout(() => window.location.assign(redirectUrl), REDIRECT_AFTER_MS);
    return () => clearTimeout(id);
  }, [fullyPaid, redirectUrl]);

  if (step === STEP.LOADING) {
    return <CentredMessage tableId={tableId}>Loading your bill…</CentredMessage>;
  }
  if (step === STEP.UNAVAILABLE) {
    return (
      <CentredMessage tableId={tableId} onReturnToMenu={redirectUrl ? returnToMenu : undefined}>
        {problem ?? 'Online payment is not available right now. Please pay your server.'}
      </CentredMessage>
    );
  }
  if (step === STEP.CONFIRMING) {
    return <CentredMessage tableId={tableId}>Confirming your payment with your bank…</CentredMessage>;
  }

  const options = bill?.payOptions;
  // Items in someone else's checkout are not paid: say until when they're held, never that the bill is settled.
  const heldUntil = (bill?.lines ?? []).map(l => l.heldUntil).filter(Boolean).sort().at(-1);
  const heldNote = options?.full?.code === 'BEING_PAID' && clockTime(heldUntil)
    ? ` They're held until ${clockTime(heldUntil)} at the latest.`
    : '';
  const blockedMessage = options && !options.full.available && !options.byItem.available
    ? `${options.full.message ?? options.byItem.message}${heldNote}`
    : null;
  const disabledModes = {
    ...(options && !options.full.available ? { full: options.full.message } : {}),
    ...(options && !options.byItem.available ? { items: options.byItem.message } : {}),
  };

  return (
    <>
      <Navbar order={{ tableId }} />
      {step === STEP.LANDING && bill && (
        // Every item, paid ones marked, with the bill total and what is left (the server's own figures).
        <Landing
          order={fullOrder}
          totals={shownTotals}
          onNext={() => setStep(STEP.SUMMARY)}
          onReturnToMenu={redirectUrl ? returnToMenu : undefined}
        />
      )}
      {step === STEP.SUMMARY && bill && (
        <OrderSummary
          order={fullOrder}
          totals={shownTotals}
          subtitle={subtitle}
          blockedMessage={blockedMessage}
          onNext={() => setStep(STEP.SPLIT)}
          onBack={() => setStep(STEP.LANDING)}
        />
      )}
      {step === STEP.SPLIT && bill && (
        <SplitChoice
          order={payableOrder}
          modes={['full', 'items']}
          disabledModes={disabledModes}
          subtitle={subtitle}
          lockedItems={lockedItems}
          onNext={holdSelection}
          onBack={() => setStep(STEP.SUMMARY)}
        />
      )}
      {step === STEP.TIP && (
        <TipSelect
          baseAmount={selection?.amount ?? 0}
          currency={currency}
          onNext={t => { setTip(round2(t)); setStep(STEP.METHOD); }}
          onBack={releaseSelection}
        />
      )}
      {step === STEP.METHOD && (
        <PaymentMethod
          total={total}
          currency={currency}
          onNext={() => setStep(STEP.CHECKOUT)}
          onBack={() => (bill?.tipsAllowed ? setStep(STEP.TIP) : releaseSelection())}
        />
      )}
      {step === STEP.CHECKOUT && (
        <BobCheckout
          key={checkoutKey}
          order={checkoutOrder}
          amount={total}
          currency={currency}
          openSession={openCheckout}
          submitPayment={submitPayment}
          onSuccess={data => (data && !WAITING_FOR_BANK.has(data.status) ? showOutcome(data) : confirm(paymentIdRef.current))}
          onCancelled={handleCheckoutCancelled}
          onTimeout={() => setStep(STEP.TIMEOUT)}
          onError={handleCheckoutError}
          onLoadError={handleCheckoutError}
          onBack={handleCheckoutBack}
        />
      )}
      {step === STEP.SUCCESS && (
        <CheckoutResult
          variant="success"
          order={{ tableId: tableLabel(tableName) ?? payment?.tableRef ?? tableId, currency: payment?.currency ?? currency }}
          total={payment?.amount ?? total}
          reference={{ reference: payment?.reference ?? payment?.paymentId }}
          message={payment?.message ?? undefined}
          remainingDue={remainingDue}
          onBackToBill={restartFlow}
          onReturnToMenu={redirectUrl ? returnToMenu : undefined}
        />
      )}
      {step === STEP.PENDING && (
        <CheckoutResult
          variant="pending"
          message={payment?.message ?? problem ?? undefined}
          onRetry={() => paymentIdRef.current && confirm(paymentIdRef.current)}
        />
      )}
      {step === STEP.CANCELLED && <CheckoutResult variant="cancelled" onRestart={restartFlow} />}
      {step === STEP.TIMEOUT && <CheckoutResult variant="timeout" onRestart={restartFlow} />}
      {step === STEP.ERROR && (
        <CheckoutResult variant="error" message={problem ?? undefined} onBackToBill={restartFlow} />
      )}
    </>
  );
}
