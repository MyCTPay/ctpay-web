import { useState } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { api, flowShort, fmtDateTime } from './integrationUtils';
import { LinkRestaurantDialog } from './LinkRestaurantDialog';
import { PartnerLoginDialog } from './PartnerLoginDialog';
import { BillPreviewDialog } from './BillPreviewDialog';
import { PartnerTablesDialog } from './PartnerTablesDialog';

const Icon = AdminIcon;

/** The CTPay restaurants linked to a partner, with each one's login, bill check and (flow 2) tables. */
export function RestaurantLinksTab({ client, restaurants, owners, onClientChanged, onReload }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [dialog, setDialog]     = useState({ kind: null, link: null });
  const [unlinking, setUnlinking] = useState(null);

  const { execute: unlink, loading: unlinkLoading } = useAPI({
    successMessage: 'Restaurant unlinked.',
    errorMessage:   'Failed to unlink restaurant.',
  });

  const nameOf = id => restaurants.find(r => r.id === id)?.name ?? `Restaurant #${id}`;
  const links = client.restaurants ?? [];
  const open  = (kind, link) => setDialog({ kind, link });
  const close = () => setDialog({ kind: null, link: null });

  const confirmUnlink = async () => {
    const { data } = await unlink(api.link(client.clientId, unlinking.restaurantId), { method: 'DELETE' });
    setUnlinking(null);
    if (data) onClientChanged(data);
  };

  const common = { client, link: dialog.link, restaurantName: dialog.link ? nameOf(dialog.link.restaurantId) : '', onClose: close };

  return (
    <div className="cp-stack cp-stack-4">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)' }}>
          Each restaurant uses its own {client.name} login. Amounts always come from {client.name}’s bill.
        </span>
        <Btn variant="primary" onClick={() => setLinkOpen(true)}><Icon.Plus /> Link restaurant</Btn>
      </div>

      {links.length === 0 ? (
        <div className="cp-rest-branches-empty">
          <p>No restaurants linked yet.</p>
        </div>
      ) : (
        <div className="cp-rest-branch-list">
          {links.map(l => (
            <div key={l.restaurantId} className="cp-rest-branch-row cp-int-link-row">
              <div className="cp-rest-branch-row__info">
                <div className="cp-rest-branch-row__name">
                  {nameOf(l.restaurantId)} <span className="cp-rest-count">{flowShort(l.flow)}</span>
                </div>
                <div className="cp-rest-branch-row__meta">
                  <span>{client.name} id <code className="cp-int-code">{l.externalRestaurantRef}</code></span>
                  {l.branchId && <span>branch #{l.branchId}</span>}
                  <span>
                    {l.loginSavedAt
                      ? <span className="cp-rest-pill cp-rest-pill--active">POS login saved</span>
                      : <span className="cp-rest-pill cp-rest-pill--pending">No POS login</span>}
                  </span>
                  {l.flow === 'TABLE_MIGRATION' && (
                    <span>
                      {l.tablesSyncError
                        ? <span className="cp-rest-pill cp-rest-pill--suspended" title={l.tablesSyncError}>Sync failed</span>
                        : l.tablesSyncedAt ? `tables synced ${fmtDateTime(l.tablesSyncedAt)}` : 'tables not synced'}
                    </span>
                  )}
                </div>
              </div>
              <div className="cp-rest-branch-row__right cp-int-link-row__actions">
                <Btn variant="secondary" onClick={() => open('login', l)}>POS login</Btn>
                <Btn variant="secondary" onClick={() => open('bill', l)} disabled={!l.loginSavedAt}>Test bill</Btn>
                {l.flow === 'TABLE_MIGRATION' && (
                  <Btn variant="secondary" onClick={() => open('tables', l)}><Icon.QrCode /> Tables</Btn>
                )}
                <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => setUnlinking(l)}
                        aria-label={`Unlink ${nameOf(l.restaurantId)}`}>
                  <Icon.Trash />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <LinkRestaurantDialog
        open={linkOpen}
        client={client}
        restaurants={restaurants}
        owners={owners}
        onClose={() => setLinkOpen(false)}
        onLinked={data => { setLinkOpen(false); onClientChanged(data); }}
      />
      <PartnerLoginDialog open={dialog.kind === 'login'} {...common} onChanged={onReload} />
      <BillPreviewDialog open={dialog.kind === 'bill'} {...common} />
      <PartnerTablesDialog open={dialog.kind === 'tables'} {...common} onSynced={onReload} />

      <Modal
        open={!!unlinking}
        onClose={() => setUnlinking(null)}
        title="Unlink restaurant?"
        subtitle={unlinking ? nameOf(unlinking.restaurantId) : ''}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setUnlinking(null)} disabled={unlinkLoading}>Cancel</Btn>
            <Btn variant="primary" onClick={confirmUnlink} disabled={unlinkLoading}>
              {unlinkLoading ? 'Unlinking…' : 'Unlink'}
            </Btn>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          {client.name}’s payment links for this restaurant stop working, and its saved login
          {unlinking?.flow === 'TABLE_MIGRATION' ? ' and synced tables (printed QR codes stop working)' : ''} are removed.
        </p>
      </Modal>
    </div>
  );
}
