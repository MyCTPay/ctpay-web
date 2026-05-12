import { useState } from 'react';
import { Button, Card, Container, Icon } from '../../../common';
import { session } from '../../../../data/content';
import './PaymentMethod.css';

export function PaymentMethod({ total, onNext, onBack }) {
  const [method, setMethod] = useState(null);
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '', name: '' });
  const [processing, setProcessing] = useState(false);

  const handleCardChange = (e) => {
    const { name, value } = e.target;
    let formatted = value;
    if (name === 'number') {
      formatted = value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    }
    if (name === 'expiry') {
      formatted = value
        .replace(/\D/g, '')
        .slice(0, 4)
        .replace(/^(.{2})(.+)/, '$1/$2');
    }
    if (name === 'cvv') {
      formatted = value.replace(/\D/g, '').slice(0, 4);
    }
    setCard((c) => ({ ...c, [name]: formatted }));
  };

  const handlePay = async () => {
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 1800));
    onNext();
  };

  const canPay =
    method === 'apple' ||
    method === 'google' ||
    (method === 'card' && card.number.replace(/\s/g, '').length === 16 && card.expiry.length === 5 && card.cvv.length >= 3 && card.name.trim().length > 1);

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
            Total: <strong>{session.currency}{total.toFixed(2)}</strong>
          </p>
        </header>

        <div className="payment-method__options">
          <button
            type="button"
            className={`payment-method__option-btn ${method === 'apple' ? 'payment-method__option-btn--active' : ''}`}
            onClick={() => setMethod('apple')}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
              <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.4c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.39-1.32 2.76-2.53 3.99zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
            </svg>
            <span>Apple Pay</span>
          </button>

          <button
            type="button"
            className={`payment-method__option-btn ${method === 'google' ? 'payment-method__option-btn--active' : ''}`}
            onClick={() => setMethod('google')}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
              <path d="M21.35 11.1H12v2.8h5.35C16.85 16 14.7 17.5 12 17.5a5.5 5.5 0 1 1 0-11 5.4 5.4 0 0 1 3.5 1.3l2-2A9 9 0 1 0 12 21c5 0 9-3.6 9-9 0-.6-.1-1.2-.65-2.9Z" fill="currentColor"/>
              <path d="M12 17.5a5.5 5.5 0 1 1 0-11 5.4 5.4 0 0 1 3.5 1.3l2-2A9 9 0 1 0 12 21c5 0 9-3.6 9-9" fill="none"/>
            </svg>
            <span>Google Pay</span>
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
          <Card className="payment-method__card-form">
            <div className="payment-method__field">
              <label className="payment-method__label" htmlFor="card-name">Name on card</label>
              <input
                id="card-name"
                className="payment-method__input"
                name="name"
                type="text"
                autoComplete="cc-name"
                placeholder="Jane Smith"
                value={card.name}
                onChange={handleCardChange}
              />
            </div>
            <div className="payment-method__field">
              <label className="payment-method__label" htmlFor="card-number">Card number</label>
              <input
                id="card-number"
                className="payment-method__input payment-method__input--mono"
                name="number"
                type="text"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="0000 0000 0000 0000"
                value={card.number}
                onChange={handleCardChange}
              />
            </div>
            <div className="payment-method__row">
              <div className="payment-method__field">
                <label className="payment-method__label" htmlFor="card-expiry">Expiry</label>
                <input
                  id="card-expiry"
                  className="payment-method__input payment-method__input--mono"
                  name="expiry"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  placeholder="MM/YY"
                  value={card.expiry}
                  onChange={handleCardChange}
                />
              </div>
              <div className="payment-method__field">
                <label className="payment-method__label" htmlFor="card-cvv">CVV</label>
                <input
                  id="card-cvv"
                  className="payment-method__input payment-method__input--mono"
                  name="cvv"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  placeholder="•••"
                  value={card.cvv}
                  onChange={handleCardChange}
                />
              </div>
            </div>
          </Card>
        )}

        {method && (
          <div className="payment-method__actions">
            <Button
              variant="primary"
              size="lg"
              onClick={handlePay}
              disabled={!canPay || processing}
            >
              {processing ? (
                <span className="payment-method__spinner" aria-label="Processing" />
              ) : (
                <>
                  <Icon name="lock" size={16} />
                  Pay {session.currency}{total.toFixed(2)}
                </>
              )}
            </Button>
          </div>
        )}
      </Container>
    </section>
  );
}
