import { Button, Card, Container, Icon } from '@/common';
import './Landing.css';
import { lockedLabel } from '@/app/screens/payment/heldLabel';

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

// Items may carry their own line amount (partner bills); otherwise price × quantity.
const lineTotal = item => item.amount ?? item.price * item.qty;

// Partner bills mark lines already settled at the table.
const SETTLED = { PAID: 'Paid', PROCESSING: 'Paid', IN_CHECKOUT: 'Being paid' };

/**
 * @param {object} [totals]  Partner bills: { total, paid, pending, due } from the server. With it the card lists every
 *                           item (settled ones marked) and shows the bill total, what is paid and what is left.
 * @param {Function} [onReturnToMenu]  Partner links with a redirect URL: a "Return to menu" button under the main one.
 * @param {string}   [nextLabel]       Text of the main button.
 * @param {string}   [blockedMessage]  Shown instead of the main button (e.g. nothing left to pay).
 */
export function Landing({ order, onNext, totals, onReturnToMenu, nextLabel = 'View order & pay', blockedMessage }) {
  const total = order?.total ?? order?.items?.reduce((s, i) => s + lineTotal(i), 0) ?? 0;
  const currency = order?.currency ?? 'USD';
  const items = order?.items ?? [];

  return (
    <section className="landing">
      <div className="landing__bg-glow" aria-hidden="true" />
      <div className="landing__bg-orb landing__bg-orb--a" aria-hidden="true" />
      <div className="landing__bg-orb landing__bg-orb--b" aria-hidden="true" />

      <Container className="landing__inner">
        <div className="landing__content" data-reveal="in">
          <span className="landing__eyebrow">
            <span className="landing__eyebrow-dot" aria-hidden="true" />
            {blockedMessage ? 'Your bill' : 'Ready to pay'}
          </span>

          <div className="landing__restaurant">
            <h1 className="landing__name">Your Order</h1>
            {order?.tableId != null && (
              <p className="landing__table">Table {order.tableId}</p>
            )}
          </div>

          <Card className="landing__summary">
            <div className="landing__summary-row">
              <span className="landing__summary-label">
                {totals ? 'Left to pay' : `${items.length} item${items.length !== 1 ? 's' : ''}`}
              </span>
              <span className="landing__summary-total">
                {fmt(currency, totals ? totals.due : total)}
              </span>
            </div>

            <ul className="landing__items-preview">
              {items.map((item) => (
                <li key={item.id} className={`landing__item-preview${SETTLED[item.status] ? ' landing__item-preview--settled' : ''}`}>
                  <div className="landing__item-body">
                    <span>
                      {item.qty}× {item.name}
                      {SETTLED[item.status] && <span className="landing__item-tag">{lockedLabel(item, SETTLED)}</span>}
                    </span>
                    {item.modifiers?.length > 0 && (
                      <ul className="landing__item-mods">
                        {item.modifiers.map(m => (
                          <li key={m.id} className="landing__item-mod">
                            {m.name}
                            {m.price > 0 && <span className="landing__item-mod-price">+{fmt(currency, m.price)}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.notes && <p className="landing__item-notes">{item.notes}</p>}
                  </div>
                  <span className="landing__item-amount">{fmt(currency, lineTotal(item))}</span>
                </li>
              ))}
            </ul>

            {totals && (
              <dl className="landing__totals">
                <div><dt>Bill total</dt><dd>{fmt(currency, totals.total)}</dd></div>
                {Number(totals.paid) > 0 && <div><dt>Already paid</dt><dd>− {fmt(currency, totals.paid)}</dd></div>}
                {Number(totals.pending) > 0 && <div><dt>Being paid</dt><dd>− {fmt(currency, totals.pending)}</dd></div>}
              </dl>
            )}
          </Card>

          <div className="landing__actions">
            {blockedMessage ? (
              <p className="landing__blocked" role="status">{blockedMessage}</p>
            ) : (
              <Button
                variant="primary"
                size="lg"
                icon={<Icon name="arrow" size={18} />}
                onClick={onNext}
              >
                {nextLabel}
              </Button>
            )}
            {onReturnToMenu && (
              <Button variant="secondary" size="lg" onClick={onReturnToMenu}>
                Return to menu
              </Button>
            )}
          </div>

          <p className="landing__security">
            <Icon name="lock" size={14} />
            Bank-level encryption · PCI-DSS compliant · No app required
          </p>
        </div>
      </Container>
    </section>
  );
}
