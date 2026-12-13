import { useState } from 'react';
import { Modal } from '@/common/modal';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { ClientDetailsTab } from './ClientDetailsTab';
import { RestaurantLinksTab } from './RestaurantLinksTab';
import { PartnerPaymentsTab } from './PartnerPaymentsTab';
import { PartnerLoginsTab } from './PartnerLoginsTab';
import { PortalRestaurantsTab } from './PortalRestaurantsTab';
import { CLIENT_STATUS_META } from './integrationUtils';

/** One partner: its settings and client id, its linked restaurants, and its diner payments. */
export function ClientDialog({ open, client, initialTab = 'details', connectors, restaurants, owners, onClose, onChanged, onDeleted, onReload }) {
  const [tab, setTab] = useState(initialTab);

  if (!open || !client) return null;
  const sm = CLIENT_STATUS_META[client.status] ?? CLIENT_STATUS_META.SUSPENDED;
  const linkCount = client.restaurants?.length ?? 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={client.name}
      subtitle={<><span className={`cp-rest-pill cp-rest-pill--${sm.cls}`}>{sm.label}</span> · {client.clientId}</>}
      footer={<Btn variant="ghost" onClick={onClose}>Close</Btn>}
    >
      <div className="cp-tabs" role="tablist" style={{ marginBottom: 'var(--space-5)' }}>
        <button type="button" role="tab" className="cp-tabs__btn" aria-selected={tab === 'details'} onClick={() => setTab('details')}>
          Details
        </button>
        <button type="button" role="tab" className="cp-tabs__btn" aria-selected={tab === 'logins'} onClick={() => setTab('logins')}>
          Portal logins
        </button>
        <button type="button" role="tab" className="cp-tabs__btn" aria-selected={tab === 'portalRestaurants'} onClick={() => setTab('portalRestaurants')}>
          Portal restaurants
        </button>
        <button type="button" role="tab" className="cp-tabs__btn" aria-selected={tab === 'restaurants'} onClick={() => setTab('restaurants')}>
          Linked restaurants
          {linkCount > 0 && <span className="cp-rest-count">{linkCount}</span>}
        </button>
        <button type="button" role="tab" className="cp-tabs__btn" aria-selected={tab === 'payments'} onClick={() => setTab('payments')}>
          Payments
        </button>
      </div>

      {tab === 'details' && (
        <ClientDetailsTab key={client.updatedAt} client={client} connectors={connectors} onSaved={onChanged}
                          onDeleted={onDeleted} />
      )}
      {tab === 'restaurants' && (
        <RestaurantLinksTab client={client} restaurants={restaurants} owners={owners} onClientChanged={onChanged} onReload={onReload} />
      )}
      {tab === 'logins' && <PartnerLoginsTab client={client} />}
      {tab === 'portalRestaurants' && <PortalRestaurantsTab client={client} />}
      {tab === 'payments' && <PartnerPaymentsTab client={client} restaurants={restaurants} />}
    </Modal>
  );
}
