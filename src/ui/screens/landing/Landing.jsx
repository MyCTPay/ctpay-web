import { Button, Card, Container, Icon } from '../../common';
import { order, session } from '../../../data/content';
import './Landing.css';

function subtotal(items) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

export function Landing({ onNext }) {
  const total = subtotal(order.items);

  return (
    <section className="landing">
      <div className="landing__bg-glow" aria-hidden="true" />
      <div className="landing__bg-orb landing__bg-orb--a" aria-hidden="true" />
      <div className="landing__bg-orb landing__bg-orb--b" aria-hidden="true" />

      <Container className="landing__inner">
        <div className="landing__content" data-reveal="in">
          <span className="landing__eyebrow">
            <span className="landing__eyebrow-dot" aria-hidden="true" />
            Ready to pay
          </span>

          <div className="landing__restaurant">
            <h1 className="landing__name">{session.restaurant}</h1>
            <p className="landing__table">Table {session.table}</p>
          </div>

          <Card className="landing__summary">
            <div className="landing__summary-row">
              <span className="landing__summary-label">
                {order.items.length} items
              </span>
              <span className="landing__summary-total">
                {session.currency}{total.toFixed(2)}
              </span>
            </div>

            <ul className="landing__items-preview">
              {order.items.map((item) => (
                <li key={item.id} className="landing__item-preview">
                  <span>{item.qty}× {item.name}</span>
                  <span>{session.currency}{(item.price * item.qty).toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="landing__actions">
            <Button
              variant="primary"
              size="lg"
              icon={<Icon name="arrow" size={18} />}
              onClick={onNext}
            >
              View order &amp; pay
            </Button>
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
