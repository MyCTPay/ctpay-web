import { Button, Container } from '../../../common';
import { session } from '../../../../data/content';
import './Confirmation.css';

export function Confirmation({ total, onReset }) {
  const ref = `CT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <section className="confirmation">
      <div className="confirmation__bg-glow" aria-hidden="true" />

      <Container className="confirmation__inner">
        <div className="confirmation__card">
          <div className="confirmation__icon-wrap" aria-hidden="true">
            <div className="confirmation__icon-ring" />
            <div className="confirmation__icon-ring confirmation__icon-ring--outer" />
            <svg
              className="confirmation__check"
              viewBox="0 0 24 24"
              fill="none"
              width="40"
              height="40"
            >
              <path
                d="M5 12.5l4.5 4.5L19 7"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h1 className="confirmation__title">Payment successful!</h1>
          <p className="confirmation__sub">Thank you for dining with us.</p>

          <div className="confirmation__receipt">
            <div className="confirmation__receipt-row">
              <span>Restaurant</span>
              <span>{session.restaurant}</span>
            </div>
            <div className="confirmation__receipt-row">
              <span>Table</span>
              <span>{session.table}</span>
            </div>
            <div className="confirmation__receipt-row">
              <span>Time</span>
              <span>{now}</span>
            </div>
            <div className="confirmation__receipt-row">
              <span>Reference</span>
              <span className="confirmation__ref">{ref}</span>
            </div>
            <div className="confirmation__receipt-row confirmation__receipt-row--total">
              <span>Paid</span>
              <span>{session.currency}{total.toFixed(2)}</span>
            </div>
          </div>

          <Button variant="secondary" size="lg" onClick={onReset}>
            Done
          </Button>
        </div>
      </Container>
    </section>
  );
}
