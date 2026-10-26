import { Button, Card, Container, Icon } from '@/common';
import './OrderSummary.css';

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

export function OrderSummary({ order, onNext, onBack, payOffline = false }) {
  const total = order.items.reduce((sum, i) => sum + i.price * i.qty, 0);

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
          <p className="order-summary__sub">Order #{order.number}</p>
        </header>

        <Card className="order-summary__card" data-reveal="in">
          <ul className="order-summary__list">
            {order.items.map((item) => (
              <li key={item.id} className="order-summary__item">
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
                  </div>
                </div>
                <span className="order-summary__item-price">
                  {fmt(order.currency, item.price * item.qty)}
                </span>
              </li>
            ))}
          </ul>

          <div className="order-summary__subtotal">
            <span>Subtotal</span>
            <span>{fmt(order.currency, total)}</span>
          </div>
        </Card>

        <div className="order-summary__actions">
          {payOffline ? (
            // Restaurant runs CTPay Lite as POS only: no online payment.
            <p className="order-summary__offline" role="status">
              Online payment isn&apos;t available here. Please pay your server.
            </p>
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
