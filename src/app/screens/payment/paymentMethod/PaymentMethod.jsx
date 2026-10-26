import { useState } from 'react';
import { Button, Card, Container, Icon } from '@/common';
import './PaymentMethod.css';

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

export function PaymentMethod({ total, currency = 'USD', onNext, onBack }) {
  const [method, setMethod] = useState(null);

  return (
    <section className="payment-method">
      <div className="payment-method__bg-glow" aria-hidden="true" />

      <Container className="payment-method__inner">
        <button type="button" className="screen-back" onClick={onBack} aria-label="Go back">
          <Icon name="arrow" size={18} style={{ transform: 'scaleX(-1)' }} />
          Back
        </button>

        <header className="payment-method__header">
          <span className="payment-method__eyebrow">Final step</span>
          <h2 className="payment-method__title">Payment</h2>
          <p className="payment-method__sub">
            Total: <strong>{fmt(currency, total)}</strong>
          </p>
        </header>

        <div className="payment-method__options">
          <button
            type="button"
            className="payment-method__option-btn payment-method__option-btn--disabled"
            disabled
            aria-disabled="true"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
              <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.4c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.39-1.32 2.76-2.53 3.99zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
            </svg>
            <span>Apple Pay</span>
            <span className="payment-method__coming-soon" aria-label="Coming soon">Coming soon</span>
          </button>

          <button
            type="button"
            className="payment-method__option-btn payment-method__option-btn--disabled"
            disabled
            aria-disabled="true"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
              <path d="M21.35 11.1H12v2.8h5.35C16.85 16 14.7 17.5 12 17.5a5.5 5.5 0 1 1 0-11 5.4 5.4 0 0 1 3.5 1.3l2-2A9 9 0 1 0 12 21c5 0 9-3.6 9-9 0-.6-.1-1.2-.65-2.9Z" fill="currentColor"/>
              <path d="M12 17.5a5.5 5.5 0 1 1 0-11 5.4 5.4 0 0 1 3.5 1.3l2-2A9 9 0 1 0 12 21c5 0 9-3.6 9-9" fill="none"/>
            </svg>
            <span>Google Pay</span>
            <span className="payment-method__coming-soon" aria-label="Coming soon">Coming soon</span>
          </button>

          <button
            type="button"
            className={`payment-method__option-btn ${method === 'card' ? 'payment-method__option-btn--active' : ''}`}
            onClick={() => setMethod('card')}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="2" y="5" width="20" height="14" rx="2"/>
              <path d="M2 10h20"/>
            </svg>
            <span>Credit / Debit card</span>
          </button>
        </div>

        {method === 'card' && (
          <Card className="payment-method__secure-note">
            <div className="payment-method__secure-icon" aria-hidden="true">
              <Icon name="lock" size={18} />
            </div>
            <div>
              <p className="payment-method__secure-title">Secure card payment</p>
              <p className="payment-method__secure-text">
                You'll enter your card details on Bank of Beirut's secure checkout. We never see or
                store your card information.
              </p>
            </div>
          </Card>
        )}

        {method === 'card' && (
          <div className="payment-method__actions">
            <Button
              variant="primary"
              size="lg"
              icon={<Icon name="arrow" size={18} />}
              onClick={onNext}
            >
              Continue · {fmt(currency, total)}
            </Button>
          </div>
        )}
      </Container>
    </section>
  );
}
