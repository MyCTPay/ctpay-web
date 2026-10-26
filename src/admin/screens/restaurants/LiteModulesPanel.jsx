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
    </div>
  );
}
