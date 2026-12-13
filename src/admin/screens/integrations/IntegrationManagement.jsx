import { useEffect, useMemo, useState } from 'react';
import { AdminIcon } from '@/common/icon';
import { useAPI } from '@/app/hooks/useAPI';
import { RESTAURANT_ROOT } from '@/config/api';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { CreateClientDialog } from './CreateClientDialog';
import { ClientDialog } from './ClientDialog';
import { api, asList, CLIENT_STATUS_META, flowShort, fmtDate } from './integrationUtils';

const Icon = AdminIcon;

/**
 * Partners that use CTPay as their payment gateway (integration clients, e.g. BIMPOS): create them, link
 * restaurants, save each restaurant's partner login, sync flow 2 tables and handle payments that need attention.
 * Backed by integration-service's /api/v1/admin endpoints (PLATFORM_ADMIN).
 */
export function IntegrationManagement() {
  const [clients, setClients]         = useState([]);
  const [connectors, setConnectors]   = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch]           = useState('');
  const [createOpen, setCreateOpen]   = useState(false);
  const [selected, setSelected]       = useState({ clientId: null, tab: 'details' });

  const { execute: fetchClients, loading } = useAPI({ errorMessage: 'Failed to load partners. Is integration-service running?' });
  const { execute: fetchConnectors }       = useAPI({ showErrorToast: false });
  const { execute: fetchRestaurants }      = useAPI({ showErrorToast: false });

  const loadClients = () => fetchClients(api.clients()).then(({ data }) => { if (data) setClients(asList(data)); });

  useEffect(() => {
    loadClients();
    fetchConnectors(api.connectors()).then(({ data }) => { if (data) setConnectors(asList(data)); });
    fetchRestaurants(`${RESTAURANT_ROOT}/restaurants`).then(({ data }) => { if (data) setRestaurants(asList(data)); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const upsert = client => setClients(cs => (cs.some(c => c.clientId === client.clientId)
    ? cs.map(c => (c.clientId === client.clientId ? client : c))
    : [client, ...cs]));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(c => [c.name, c.clientId, c.connector, c.status].join(' ').toLowerCase().includes(q));
  }, [clients, search]);

  const selectedClient = clients.find(c => c.clientId === selected.clientId) ?? null;
  const owners = useMemo(() => {
    const m = new Map();
    clients.forEach(c => (c.restaurants ?? []).forEach(r => m.set(r.restaurantId, c)));
    return m;
  }, [clients]);
  const active = clients.filter(c => c.status === 'ACTIVE').length;
  const linked = clients.reduce((n, c) => n + (c.restaurants?.length ?? 0), 0);
  const missingLogins = clients.reduce((n, c) => n + (c.restaurants ?? []).filter(r => !r.loginSavedAt).length, 0);
  const unconfigured = connectors.filter(c => !c.implemented || c.missingCredentials?.length);

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Integrations</h1>
          <div className="cp-dash__sub">Partner POS systems that take payments through CTPay</div>
        </div>
        <Btn variant="primary" onClick={() => setCreateOpen(true)}><Icon.Plus /> New partner</Btn>
      </header>

      <section className="cp-orders-quick">
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Partners</div>
          <div className="cp-orders-quick__value">{clients.length}</div>
          <div className="cp-orders-quick__sub">{active} active</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Restaurants</div>
          <div className="cp-orders-quick__value">{linked}</div>
          <div className="cp-orders-quick__sub">linked to a partner</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Missing POS logins</div>
          <div className="cp-orders-quick__value" style={{ color: missingLogins ? '#fbbf24' : undefined }}>{missingLogins}</div>
          <div className="cp-orders-quick__sub">can’t read bills yet</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Connectors</div>
          <div className="cp-orders-quick__value">{connectors.length}</div>
          <div className="cp-orders-quick__sub">{connectors.map(c => c.key).join(', ') || 'none configured'}</div>
        </div>
      </section>

      {unconfigured.length > 0 && (
        <div className="cp-int-box cp-int-box--error" style={{ marginBottom: 'var(--space-5)' }}>
          {unconfigured.map(c => `${c.key}: ${!c.implemented ? 'not implemented' : `missing ${c.missingCredentials.join(', ')}`}`).join(' · ')}
        </div>
      )}

      <div className="cp-txn-toolbar">
        <div className="cp-txn-toolbar__left" />
        <div className="cp-txn-toolbar__right">
          <div className="cp-menu__search">
            <Icon.Search />
            <input type="search" placeholder="Search name, client id…" value={search}
                   onChange={e => setSearch(e.target.value)} aria-label="Search partners" />
          </div>
        </div>
      </div>

      {loading && clients.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg"><h3 style={{ color: 'var(--color-text-muted)' }}>Loading partners…</h3></div>
      ) : filtered.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>{search ? 'No partners match your search.' : 'No partners yet.'}</h3>
          {!search && <Btn variant="primary" onClick={() => setCreateOpen(true)}><Icon.Plus /> Add your first partner</Btn>}
        </div>
      ) : (
        <table className="cp-txn-table">
          <thead>
            <tr>
              <th>Partner</th>
              <th style={{ width: 110 }}>Status</th>
              <th style={{ width: 170 }}>Flows</th>
              <th style={{ width: 120 }}>Restaurants</th>
              <th style={{ width: 120 }}>Created</th>
              <th style={{ width: 60 }} aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => {
              const sm = CLIENT_STATUS_META[c.status] ?? CLIENT_STATUS_META.SUSPENDED;
              const n = c.restaurants?.length ?? 0;
              const openClient = (tab = 'details') => setSelected({ clientId: c.clientId, tab });
              return (
                <tr key={c.clientId} tabIndex={0} onClick={() => openClient()}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openClient(); } }}>
                  <td>
                    <div className="cp-txn-table__id">{c.name}</div>
                    <div className="cp-txn-table__id-sub">{c.clientId}{c.connector ? ` · ${c.connector}` : ' · no connector'}</div>
                  </td>
                  <td><span className={`cp-rest-pill cp-rest-pill--${sm.cls}`}>{sm.label}</span></td>
                  <td className="cp-int-nowrap">{(c.flows ?? []).map(flowShort).join(', ')}</td>
                  <td>
                    {n > 0
                      ? <span className="cp-rest-count">{n} {n === 1 ? 'restaurant' : 'restaurants'}</span>
                      : <span style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>—</span>}
                  </td>
                  <td><div className="cp-txn-table__date">{fmtDate(c.createdAt)}</div></td>
                  <td className="cp-txn-table__chev" onClick={e => e.stopPropagation()}>
                    <button type="button" className="cp-iconbtn" onClick={() => openClient()} aria-label={`Open ${c.name}`}>
                      <Icon.Edit />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <CreateClientDialog
        open={createOpen}
        connectors={connectors}
        onClose={() => setCreateOpen(false)}
        onCreated={(client, { loginCreated }) => {
          upsert(client);
          setCreateOpen(false);
          // Without a login the partner can't use the partner portal yet: open the tab to add one.
          setSelected({ clientId: client.clientId, tab: loginCreated ? 'details' : 'logins' });
        }}
      />

      <ClientDialog
        key={`${selected.clientId}:${selected.tab}`}
        open={!!selectedClient}
        client={selectedClient}
        initialTab={selected.tab}
        connectors={connectors}
        restaurants={restaurants}
        owners={owners}
        onClose={() => setSelected({ clientId: null, tab: 'details' })}
        onChanged={upsert}
        onDeleted={clientId => {
          setClients(cs => cs.filter(c => c.clientId !== clientId));
          setSelected({ clientId: null, tab: 'details' });
        }}
        onReload={loadClients}
      />
    </>
  );
}
