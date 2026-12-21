import { Button, Card, Container, Icon } from '@/common';
import './OrderSummary.css';
import { lockedLabel } from '@/app/screens/payment/heldLabel';

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

// Items may carry their own line amount (partner bills); otherwise price × quantity.
const lineTotal = item => item.amount ?? item.price * item.qty;

// Partner bills mark lines already settled at the table.
const STATUS_LABEL = {
  PAID:        'Paid',
  PROCESSING:  'Paid',
  IN_CHECKOUT: 'Being paid',
  BEING_PAID:  'Being paid',
};

/**
 * @param {object}   [totals]          Partner bills: { total, paid, pending, due } from the server
 * @param {string}   [subtitle]        Replaces "Order #…" under the title
 * @param {string}   [blockedMessage]  Shown instead of the pay button (e.g. nothing left to pay)
 */
export function OrderSummary({ order, onNext, onBack, payOffline = false, totals, subtitle, blockedMessage }) {
  const total = order.items.reduce((sum, i) => sum + lineTotal(i), 0);

  return (
    <section className="order-summary">
      <div className="order-summary__bg-glow" aria-hidden="true" />

      <Container className="order-summary__inner">
        <button type="button" className="screen-back" onClick={onBack} aria-label="Go back">
          <Icon name="arrow" size={18} style={{ transform: 'scaleX(-1)' }} />
          Back
        </button>

        <header className="order-summary__header" data-reveal="in">
          <span className="order-summary__eyebrow">Your order</span>
          <h2 className="order-summary__title">Review your bill</h2>
          <p className="order-summary__sub">{subtitle ?? `Order #${order.number}`}</p>
        </header>

        <Card className="order-summary__card" data-reveal="in">
          <ul className="order-summary__list">
            {order.items.map((item) => (
              <li
                key={item.id}
                className={`order-summary__item${STATUS_LABEL[item.status] ? ' order-summary__item--settled' : ''}`}
              >
                <div className="order-summary__item-info">
                  <span className="order-summary__item-qty">{item.qty}×</span>
                  <div className="order-summary__item-body">
                    <span className="order-summary__item-name">{item.name}</span>
                    {item.modifiers?.length > 0 && (
                      <ul className="order-summary__mods">
                        {item.modifiers.map(m => (
                          <li key={m.id} className="order-summary__mod">
                            {m.name}
                            {m.price > 0 && (
                              <span className="order-summary__mod-price">+{fmt(order.currency, m.price)}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.notes && (
                      <p className="order-summary__notes">{item.notes}</p>
                    )}
                    {STATUS_LABEL[item.status] && (
                      <span className={`order-summary__status order-summary__status--${item.status.toLowerCase()}`}>
                        {lockedLabel(item, STATUS_LABEL)}
                      </span>
                    )}
                  </div>
                </div>
                <span className="order-summary__item-price">
                  {fmt(order.currency, lineTotal(item))}
                </span>
              </li>
            ))}
          </ul>

          {totals ? (
            <>
              <div className="order-summary__row">
                <span>Bill total</span>
                <span>{fmt(order.currency, totals.total)}</span>
              </div>
              {Number(totals.paid) > 0 && (
                <div className="order-summary__row">
                  <span>Already paid</span>
                  <span>{fmt(order.currency, totals.paid)}</span>
                </div>
              )}
              {Number(totals.pending) > 0 && (
                <div className="order-summary__row">
                  <span>Being paid</span>
                  <span>{fmt(order.currency, totals.pending)}</span>
                </div>
              )}
              <div className="order-summary__subtotal">
                <span>Left to pay</span>
                <span>{fmt(order.currency, totals.due)}</span>
              </div>
            </>
          ) : (
            <div className="order-summary__subtotal">
              <span>Subtotal</span>
              <span>{fmt(order.currency, total)}</span>
            </div>
          )}
        </Card>

        <div className="order-summary__actions">
          {payOffline ? (
            // Restaurant runs CTPay Lite as POS only: no online payment.
            <p className="order-summary__offline" role="status">
              Online payment isn&apos;t available here. Please pay your server.
            </p>
          ) : blockedMessage ? (
            <p className="order-summary__offline" role="status">{blockedMessage}</p>
          ) : (
            <Button
              variant="primary"
              size="lg"
              icon={<Icon name="arrow" size={18} />}
              onClick={onNext}
            >
              Choose how to pay
            </Button>
          )}
        </div>
      </Container>
    </section>
  );
}
