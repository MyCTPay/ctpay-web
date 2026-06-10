import { useState, useMemo } from 'react';
import { Button, Card, Container, Icon } from '@/common';
import { order, session } from '@/app/data/content';
import './SplitChoice.css';

function subtotal(items) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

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

export function SplitChoice({ onNext, onBack }) {
  const [mode, setMode] = useState(null);
  const [headCount, setHeadCount] = useState(2);
  const [selected, setSelected] = useState(() => new Set(order.items.map(i => i.id)));
  const [customAmt, setCustomAmt] = useState('');

  const base = subtotal(order.items);

  const shareAmount = useMemo(() => {
    if (mode === 'full')   return base;
    if (mode === 'even')   return base / headCount;
    if (mode === 'items')  return order.items.filter(i => selected.has(i.id)).reduce((s, i) => s + i.price * i.qty, 0);
    if (mode === 'custom') return parseFloat(customAmt) || 0;
    return 0;
  }, [mode, base, headCount, selected, customAmt]);

  const canContinue =
    mode === 'full' ||
    (mode === 'even'   && headCount >= 2) ||
    (mode === 'items'  && selected.size > 0) ||
    (mode === 'custom' && shareAmount > 0);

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
            {session.restaurant} · Table {session.table} · {session.currency}{base.toFixed(2)} total
          </p>
        </header>

        <div className="split-choice__modes" role="radiogroup" aria-label="Payment split options">
          {MODES.map(m => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mode === m.id}
              className={`split-choice__mode${mode === m.id ? ' split-choice__mode--active' : ''}`}
              onClick={() => setMode(m.id)}
            >
              <div className="split-choice__mode-icon" aria-hidden="true">{m.icon}</div>
              <span className="split-choice__mode-title">{m.title}</span>
              <span className="split-choice__mode-sub">{m.sub}</span>
            </button>
          ))}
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
                <span>{session.currency}{base.toFixed(2)}</span>
              </div>
              <div className="split-choice__breakdown-row">
                <span>Divided by</span>
                <span>{headCount} people</span>
              </div>
              <div className="split-choice__breakdown-row split-choice__breakdown-row--total">
                <span>Your share</span>
                <span>{session.currency}{shareAmount.toFixed(2)}</span>
              </div>
            </div>
          </Card>
        )}

        {/* Pay by item */}
        {mode === 'items' && (
          <Card className="split-choice__detail">
            <ul className="split-choice__item-list" aria-label="Select items to pay for">
              {order.items.map(item => {
                const on = selected.has(item.id);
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
                      <span className="split-choice__item-price">{session.currency}{(item.price * item.qty).toFixed(2)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="split-choice__breakdown">
              <div className="split-choice__breakdown-row split-choice__breakdown-row--total">
                <span>Your total</span>
                <span>{session.currency}{shareAmount.toFixed(2)}</span>
              </div>
            </div>
          </Card>
        )}

        {/* Custom amount */}
        {mode === 'custom' && (
          <Card className="split-choice__detail">
            <div className="split-choice__custom">
              <span className="split-choice__custom-sym">{session.currency}</span>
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
                <span>Bill total</span>
                <span>{session.currency}{base.toFixed(2)}</span>
              </div>
            </div>
          </Card>
        )}

        {canContinue && (
          <div className="split-choice__actions">
            <Button
              variant="primary"
              size="lg"
              icon={<Icon name="arrow" size={18} />}
              onClick={() => onNext(shareAmount)}
            >
              Continue · {session.currency}{shareAmount.toFixed(2)}
            </Button>
          </div>
        )}
      </Container>
    </section>
  );
}
