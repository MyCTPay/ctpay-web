import { useEffect, useState } from 'react';
import { Switch } from '@/common/switch';
import { useAPI } from '@/app/hooks/useAPI';
import { invalidateRestaurantModules } from '@/app/hooks/useRestaurantModules';
import { RESTAURANT_ROOT } from '@/config/api';

const MODULES = [
  {
    key:   'POS',
    label: 'POS',
    blurb: 'Menu, tables, QR codes and orders.',
  },
  {
    key:   'PAYMENTS',
    label: 'Payments',
    blurb: 'Online payment through the BOB gateway. When off, customers see their bill and pay staff in person.',
  },
];

/**
 * Per-restaurant CTPay Lite switches. Each toggle saves immediately
 * (PUT /admin/restaurants/{id}/modules/{module}); payment-service picks it up within ~30s.
 * Payment currencies sit below the modules.
 */
export function LiteModulesPanel({ restaurantId }) {
  const [enabled, setEnabled] = useState(null);
  const [saving,  setSaving]  = useState(null);

  const { execute: fetchModules } = useAPI({ errorMessage: 'Failed to load modules.' });
  const { execute: putModule }    = useAPI({ errorMessage: 'Failed to update module.' });

  useEffect(() => {
    if (restaurantId == null) return;
    setEnabled(null);
    fetchModules(`${RESTAURANT_ROOT}/restaurants/${restaurantId}/modules`).then(({ data }) => {
      if (data?.modules) setEnabled(data.modules);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  const toggle = async (key, on) => {
    setSaving(key);
    const { data } = await putModule(`${RESTAURANT_ROOT}/admin/restaurants/${restaurantId}/modules/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled: on, reason: 'Changed in admin portal' }),
    });
    setSaving(null);
    if (data?.modules) {
      setEnabled(data.modules);
      invalidateRestaurantModules(restaurantId);
    }
  };

  if (enabled === null) {
    return <p style={{ color: 'var(--color-text-muted)' }}>Loading modules…</p>;
  }

  return (
    <div className="cp-stack cp-stack-4">
      {MODULES.map(m => (
        <div key={m.key} className="cp-rest-branch-row">
          <div className="cp-rest-branch-row__info">
            <div className="cp-rest-branch-row__name">{m.label}</div>
            <div className="cp-rest-branch-row__meta"><span>{m.blurb}</span></div>
          </div>
          <div className="cp-rest-branch-row__right">
            <Switch
              id={`module-${m.key}`}
              checked={enabled.includes(m.key)}
              onChange={on => { if (saving === null) toggle(m.key, on); }}
            />
          </div>
        </div>
      ))}
      {enabled.length === 0 && (
        <p style={{ color: 'var(--color-text-muted)' }}>No modules enabled: this restaurant cannot take orders or payments.</p>
      )}
      <PaymentCurrenciesPanel restaurantId={restaurantId} />
    </div>
  );
}

const CURRENCIES = [
  { key: 'USD', label: 'US dollar (USD)' },
  { key: 'LBP', label: 'Lebanese pound (LBP)' },
];

/**
 * Currencies diners may pay online in. Each toggle saves immediately
 * (PUT /admin/restaurants/{id}/currencies/{currency}); payment-service refuses a bank checkout in any other
 * currency within ~30s. At least one must stay on.
 */
function PaymentCurrenciesPanel({ restaurantId }) {
  const [enabled, setEnabled] = useState(null);
  const [saving,  setSaving]  = useState(null);

  const { execute: fetchCurrencies } = useAPI({ errorMessage: 'Failed to load currencies.' });
  const { execute: putCurrency }     = useAPI({ errorMessage: 'Failed to update currency.' });

  useEffect(() => {
    if (restaurantId == null) return;
    fetchCurrencies(`${RESTAURANT_ROOT}/restaurants/${restaurantId}/currencies`).then(({ data }) => {
      if (data?.currencies) setEnabled(data.currencies);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  const toggle = async (key, on) => {
    setSaving(key);
    const { data } = await putCurrency(`${RESTAURANT_ROOT}/admin/restaurants/${restaurantId}/currencies/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled: on, reason: 'Changed in admin portal' }),
    });
    setSaving(null);
    if (data?.currencies) setEnabled(data.currencies);
  };

  if (enabled === null) {
    return <p style={{ color: 'var(--color-text-muted)' }}>Loading currencies…</p>;
  }

  return (
    <div className="cp-stack cp-stack-4" style={{ marginTop: 'var(--space-6, 24px)' }}>
      <div className="cp-rest-branch-row__name">Payment currencies</div>
      <div className="cp-rest-branch-row__meta">
        <span>Currencies diners can pay online in. The bank must also have the currency set up on CTPay’s merchant account.</span>
      </div>
      {CURRENCIES.map(c => {
        const on = enabled.includes(c.key);
        const last = on && enabled.length === 1;
        return (
          <div key={c.key} className="cp-rest-branch-row">
            <div className="cp-rest-branch-row__info">
              <div className="cp-rest-branch-row__name">{c.label}</div>
              {last && <div className="cp-rest-branch-row__meta"><span>At least one currency must stay on.</span></div>}
            </div>
            <div className="cp-rest-branch-row__right">
              <Switch
                id={`currency-${c.key}`}
                checked={on}
                disabled={last}
                onChange={v => { if (saving === null && !last) toggle(c.key, v); }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
