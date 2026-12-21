import { useState, useMemo, useEffect, useRef } from 'react';
import { Button, Card, Container, Icon } from '@/common';
import './SplitChoice.css';
import { lockedLabel } from '@/app/screens/payment/heldLabel';

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

const currencySym = (code) =>
  Intl.NumberFormat('en-US', { style: 'currency', currency: code ?? 'USD', minimumFractionDigits: 0 })
    .formatToParts(0)
    .find(p => p.type === 'currency')?.value ?? code ?? '$';

const MODES = [
  {
    id: 'full',
    title: 'Pay in full',
    sub: 'Cover the entire bill yourself.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>
      </svg>
    ),
  },
  {
    id: 'even',
    title: 'Split evenly',
    sub: 'Divide the bill equally between people.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/>
        <path d="M8 11v2a4 4 0 0 0 4 4h1"/><path d="M16 13v-2a4 4 0 0 0-4-4h-1"/>
      </svg>
    ),
  },
  {
    id: 'items',
    title: 'Pay by item',
    sub: 'Select the items you want to cover.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
      </svg>
    ),
  },
  {
    id: 'custom',
    title: 'Custom amount',
    sub: "Enter any amount you'd like to pay.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
      </svg>
    ),
  },
];

// Items may carry their own line amount (partner bills); otherwise price × quantity.
const lineTotal = item => item.amount ?? item.price * item.qty;

// Items someone else at the table paid or is paying right now.
const LOCKED_LABEL = {
  PAID:        'Paid',
  PROCESSING:  'Paid',
  IN_CHECKOUT: 'Being paid',
  BEING_PAID:  'Being paid',
};
const cents = n => Math.round(Number(n) * 100);

/**
 * @param {string[]} [modes]          Mode ids to offer (default: all)
 * @param {object}   [disabledModes]  { [modeId]: reason } — shown but not selectable
 * @param {string}   [subtitle]       Replaces "Order #…" in the header
 * @param {object[]} [lockedItems]    Items others paid or are paying (status PAID / BEING_PAID…): shown, not selectable
 * @param {number}   [due]            What is left to pay (others' payments and holds taken off); default: the items' sum
 * @param {number}   [splitTotal]     What "Split evenly" divides; default: due
 *
 * onNext(selection) may return a promise (the server holds the selection): Continue waits for it.
 */
export function SplitChoice({
  order, onNext, onBack, modes, disabledModes = {}, subtitle, lockedItems = [], due, splitTotal,
}) {
  const [mode, setMode] = useState(null);
  const [headCount, setHeadCount] = useState(2);
  const [selected, setSelected] = useState(() => new Set(order.items.map(i => i.id)));
  const [customAmt, setCustomAmt] = useState('');
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  // The bill refreshes while the diner chooses: picks someone else took meanwhile no longer count.
  const picked = useMemo(
    () => new Set(order.items.filter(i => selected.has(i.id)).map(i => i.id)),
    [order.items, selected],
  );

  const base = due ?? order.items.reduce((sum, i) => sum + lineTotal(i), 0);
  const evenBase = splitTotal ?? base;
  const offered = modes ? MODES.filter(m => modes.includes(m.id)) : MODES;

  const shareAmount = useMemo(() => {
    if (mode === 'full')   return base;
    if (mode === 'even')   return Math.min(evenBase / headCount, base);
    if (mode === 'items')  return order.items.filter(i => picked.has(i.id)).reduce((s, i) => s + lineTotal(i), 0);
    if (mode === 'custom') return parseFloat(customAmt) || 0;
    return 0;
  }, [mode, base, evenBase, headCount, picked, order.items, customAmt]);

  const tooMuch = (mode === 'custom' || mode === 'items') && cents(shareAmount) > cents(base);

  const canContinue = !tooMuch && base > 0 && (
    mode === 'full' ||
    (mode === 'even'   && headCount >= 2) ||
    (mode === 'items'  && picked.size > 0) ||
    (mode === 'custom' && shareAmount > 0));

  const handleContinue = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onNext(buildSelection());
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  const buildSelection = () => {
    const base = { mode, amount: shareAmount };
    if (mode === 'even') return { ...base, totalPeople: headCount };
    if (mode === 'items') {
      const chosen = order.items.filter(i => picked.has(i.id));
      return {
        ...base,
        itemIds: chosen.map(i => i.id),
        items: chosen.map(i => ({
          orderItemId: i.orderItemId ?? i.id,
          quantity:    i.qty,
          amount:      Number(lineTotal(i).toFixed(2)),
        })),
      };
    }
    return base;
  };

  const toggleItem = id => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  return (
    <section className="split-choice">
      <div className="split-choice__bg-glow" aria-hidden="true" />

      <Container className="split-choice__inner">
        <button type="button" className="screen-back" onClick={onBack} aria-label="Go back">
          <Icon name="arrow" size={18} style={{ transform: 'scaleX(-1)' }} />
          Back
        </button>

        <header className="split-choice__header">
          <span className="split-choice__eyebrow">How would you like to pay?</span>
          <h2 className="split-choice__title">Payment options</h2>
          <p className="split-choice__sub">
            {subtitle ?? `Order #${order.number}`} · {fmt(order.currency, base)} {due != null ? 'left to pay' : 'total'}
          </p>
        </header>

        {due != null && base <= 0 && (
          <p className="split-choice__hint" role="status">
            Nothing is left to pay right now: the rest is paid or being paid by others at the table.
            If someone stops paying, this page updates by itself.
          </p>
        )}

        <div className="split-choice__modes" role="radiogroup" aria-label="Payment split options">
          {offered.map(m => {
            const reason = disabledModes[m.id];
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mode === m.id}
                disabled={Boolean(reason)}
                className={`split-choice__mode${mode === m.id ? ' split-choice__mode--active' : ''}${reason ? ' split-choice__mode--disabled' : ''}`}
                onClick={() => setMode(m.id)}
              >
                <div className="split-choice__mode-icon" aria-hidden="true">{m.icon}</div>
                <span className="split-choice__mode-title">{m.title}</span>
                <span className="split-choice__mode-sub">{reason ?? m.sub}</span>
              </button>
            );
          })}
        </div>

        {/* Split evenly */}
        {mode === 'even' && (
          <Card className="split-choice__detail">
            <div className="split-choice__stepper">
              <button
                type="button"
                className="split-choice__stepper-btn"
                onClick={() => setHeadCount(n => Math.max(2, n - 1))}
                disabled={headCount <= 2}
                aria-label="Fewer people"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14"/></svg>
              </button>
              <div>
                <div className="split-choice__stepper-val">{headCount}</div>
                <div className="split-choice__stepper-label">people</div>
              </div>
              <button
                type="button"
                className="split-choice__stepper-btn"
                onClick={() => setHeadCount(n => Math.min(20, n + 1))}
                disabled={headCount >= 20}
                aria-label="More people"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>
              </button>
            </div>
            <div className="split-choice__breakdown">
              <div className="split-choice__breakdown-row">
                <span>Bill total</span>
                <span>{fmt(order.currency, evenBase)}</span>
              </div>
              <div className="split-choice__breakdown-row">
                <span>Divided by</span>
                <span>{headCount} people</span>
              </div>
              <div className="split-choice__breakdown-row split-choice__breakdown-row--total">
                <span>Your share</span>
                <span>{fmt(order.currency, shareAmount)}</span>
              </div>
            </div>
          </Card>
        )}

        {/* Pay by item */}
        {mode === 'items' && (
          <Card className="split-choice__detail">
            <ul className="split-choice__item-list" aria-label="Select items to pay for">
              {order.items.map(item => { // eslint-disable-line
                const on = picked.has(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      className={`split-choice__item-row${on ? ' split-choice__item-row--selected' : ''}`}
                      onClick={() => toggleItem(item.id)}
                    >
                      <div className="split-choice__item-check" aria-hidden="true">
                        {on && (
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 6 9 17l-5-5"/>
                          </svg>
                        )}
                      </div>
                      <span className="split-choice__item-qty">{item.qty}×</span>
                      <span className="split-choice__item-name">{item.name}</span>
                      <span className="split-choice__item-price">{fmt(order.currency, lineTotal(item))}</span>
                    </button>
                  </li>
                );
              })}
              {lockedItems.map(item => (
                <li key={`locked-${item.id}`}>
                  <div className="split-choice__item-row split-choice__item-row--locked" aria-disabled="true">
                    <div className="split-choice__item-check" aria-hidden="true" />
                    <span className="split-choice__item-qty">{item.qty}×</span>
                    <span className="split-choice__item-name">{item.name}</span>
                    <span className="split-choice__item-lock">{lockedLabel(item, LOCKED_LABEL) ?? 'Unavailable'}</span>
                    <span className="split-choice__item-price">{fmt(order.currency, lineTotal(item))}</span>
                  </div>
                </li>
              ))}
            </ul>
            {tooMuch && (
              <p className="split-choice__hint" role="status">
                Part of the bill is already paid or being paid, so these items come to more than the
                {' '}{fmt(order.currency, base)} left. Choose a custom amount instead.
              </p>
            )}
            <div className="split-choice__breakdown">
              <div className="split-choice__breakdown-row split-choice__breakdown-row--total">
                <span>Your total</span>
                <span>{fmt(order.currency, shareAmount)}</span>
              </div>
            </div>
          </Card>
        )}

        {/* Custom amount */}
        {mode === 'custom' && (
          <Card className="split-choice__detail">
            <div className="split-choice__custom">
              <span className="split-choice__custom-sym">{currencySym(order.currency)}</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                className="split-choice__custom-input"
                value={customAmt}
                onChange={e => setCustomAmt(e.target.value)}
                autoFocus
                aria-label="Custom payment amount"
              />
            </div>
          <div className="split-choice__breakdown">
            <div className="split-choice__breakdown-row">
              <span>{due != null ? 'Left to pay' : 'Bill total'}</span>
              <span>{fmt(order.currency, base)}</span>
            </div>
          </div>
          {tooMuch && (
            <p className="split-choice__hint" role="status">
              Only {fmt(order.currency, base)} is left to pay on this bill.
            </p>
          )}
          </Card>
        )}

        {canContinue && (
          <div className="split-choice__actions">
            <Button
              variant="primary"
              size="lg"
              icon={<Icon name="arrow" size={18} />}
              onClick={handleContinue}
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? 'Holding your selection…' : `Continue · ${fmt(order.currency, shareAmount)}`}
            </Button>
          </div>
        )}
      </Container>
    </section>
  );
}
