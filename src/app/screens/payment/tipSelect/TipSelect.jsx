import { useState } from 'react';
import { Button, Card, Container, Icon } from '@/common';
import './TipSelect.css';

const tipOptions = [
  { label: 'No tip', value: 0 },
  { label: '10%',    value: 10 },
  { label: '15%',    value: 15 },
  { label: '18%',    value: 18 },
  { label: '20%',    value: 20 },
];

const fmt = (currency, n) =>
  Number(n).toLocaleString('en-US', { style: 'currency', currency: currency ?? 'USD' });

const currencySym = (code) =>
  Intl.NumberFormat('en-US', { style: 'currency', currency: code ?? 'USD', minimumFractionDigits: 0 })
    .formatToParts(0)
    .find(p => p.type === 'currency')?.value ?? code ?? '$';

export function TipSelect({ onNext, onBack, baseAmount, currency = 'USD' }) {
  const base = baseAmount ?? 0;
  const [selectedTip, setSelectedTip] = useState(15);
  const [customTip, setCustomTip] = useState('');

  const isCustom = selectedTip === 'custom';
  const tipAmount = isCustom
    ? parseFloat(customTip) || 0
    : (base * selectedTip) / 100;
  const grandTotal = base + tipAmount;

  const handleNext = () => onNext(tipAmount);

  return (
    <section className="tip-select">
      <div className="tip-select__bg-glow" aria-hidden="true" />

      <Container className="tip-select__inner">
        <button type="button" className="screen-back" onClick={onBack} aria-label="Go back">
          <Icon name="arrow" size={18} style={{ transform: 'scaleX(-1)' }} />
          Back
        </button>

        <header className="tip-select__header">
          <span className="tip-select__eyebrow">Optional</span>
          <h2 className="tip-select__title">Add a tip</h2>
          <p className="tip-select__sub">Your generosity means a lot to the team.</p>
        </header>

        <Card className="tip-select__card">
          <div className="tip-select__options">
            {tipOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`tip-select__option ${selectedTip === opt.value ? 'tip-select__option--active' : ''}`}
                onClick={() => { setSelectedTip(opt.value); setCustomTip(''); }}
              >
                <span className="tip-select__option-label">{opt.label}</span>
                {opt.value > 0 && (
                  <span className="tip-select__option-amount">
                    {fmt(currency, (base * opt.value) / 100)}
                  </span>
                )}
              </button>
            ))}

            <button
              type="button"
              className={`tip-select__option tip-select__option--custom ${selectedTip === 'custom' ? 'tip-select__option--active' : ''}`}
              onClick={() => setSelectedTip('custom')}
            >
              <span className="tip-select__option-label">Custom</span>
            </button>
          </div>

          {isCustom && (
            <div className="tip-select__custom-input">
              <span className="tip-select__custom-symbol">{currencySym(currency)}</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                className="tip-select__input"
                value={customTip}
                onChange={(e) => setCustomTip(e.target.value)}
                autoFocus
              />
            </div>
          )}

          <div className="tip-select__breakdown">
            <div className="tip-select__breakdown-row">
              <span>Subtotal</span>
              <span>{fmt(currency, base)}</span>
            </div>
            <div className="tip-select__breakdown-row">
              <span>Tip{selectedTip !== 'custom' && selectedTip > 0 ? ` (${selectedTip}%)` : ''}</span>
              <span className="tip-select__tip-value">+ {fmt(currency, tipAmount)}</span>
            </div>
            <div className="tip-select__breakdown-row tip-select__breakdown-row--total">
              <span>Total</span>
              <span>{fmt(currency, grandTotal)}</span>
            </div>
          </div>
        </Card>

        <div className="tip-select__actions">
          <Button
            variant="primary"
            size="lg"
            icon={<Icon name="arrow" size={18} />}
            onClick={handleNext}
          >
            Continue to payment
          </Button>
        </div>
      </Container>
    </section>
  );
}
