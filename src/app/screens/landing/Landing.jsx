import { Button, Card, Container, Icon } from '@/common';
import './Landing.css';

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

// Items may carry their own line amount (partner bills); otherwise price × quantity.
const lineTotal = item => item.amount ?? item.price * item.qty;

export function Landing({ order, onNext }) {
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
            Ready to pay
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
                {items.length} item{items.length !== 1 ? 's' : ''}
              </span>
              <span className="landing__summary-total">
                {fmt(currency, total)}
              </span>
            </div>

            <ul className="landing__items-preview">
              {items.map((item) => (
                <li key={item.id} className="landing__item-preview">
                  <span>{item.qty}× {item.name}</span>
                  <span>{fmt(currency, lineTotal(item))}</span>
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
