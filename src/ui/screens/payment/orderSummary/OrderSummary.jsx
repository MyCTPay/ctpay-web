import { Button, Card, Container, Icon } from '../../../common';
import { order, session } from '../../../../data/content';
import './OrderSummary.css';

function subtotal(items) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

export function OrderSummary({ onNext, onBack }) {
  const total = subtotal(order.items);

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
          <p className="order-summary__sub">{session.restaurant} · Table {session.table}</p>
        </header>

        <Card className="order-summary__card" data-reveal="in">
          <ul className="order-summary__list">
            {order.items.map((item) => (
              <li key={item.id} className="order-summary__item">
                <div className="order-summary__item-info">
                  <span className="order-summary__item-qty">{item.qty}×</span>
                  <span className="order-summary__item-name">{item.name}</span>
                </div>
                <span className="order-summary__item-price">
                  {session.currency}{(item.price * item.qty).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>

          <div className="order-summary__subtotal">
            <span>Subtotal</span>
            <span>{session.currency}{total.toFixed(2)}</span>
          </div>
        </Card>

        <div className="order-summary__actions">
          <Button
            variant="primary"
            size="lg"
            icon={<Icon name="arrow" size={18} />}
            onClick={onNext}
          >
            Add a tip
          </Button>
        </div>
      </Container>
    </section>
  );
}
