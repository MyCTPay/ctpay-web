import { useEffect, useState } from 'react';
import { Switch } from '@/common/switch';
import { useAPI } from '@/app/hooks/useAPI';
import { api, asList, copyText, fmtDate } from './integrationUtils';
import { useToast } from '@/common/toast';

/**
 * The restaurants this partner registered itself in the partner portal, with the switch only CTPay controls: whether
 * diners can pay their bills online. Off by default; off means diners see the bill and pay their server.
 */
export function PortalRestaurantsTab({ client }) {
  const { showToast } = useToast();
  const [restaurants, setRestaurants] = useState(null);
  const [saving, setSaving] = useState(null);

  const { execute: fetchList, loading } = useAPI({ errorMessage: 'Failed to load the partner’s restaurants.' });
  const { execute: setPayments } = useAPI({ errorMessage: 'Failed to change online payments.' });

  useEffect(() => {
    fetchList(api.portalRestaurants(client.clientId)).then(({ data }) => setRestaurants(data ? asList(data) : []));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.clientId]);

  const toggle = async (r, on) => {
    setSaving(r.id);
    const { data } = await setPayments(api.onlinePayments(client.clientId, r.id), {
      method: 'PUT',
      body: JSON.stringify({ enabled: on }),
    });
    setSaving(null);
    if (data) {
      setRestaurants(rs => rs.map(x => (x.id === data.id ? data : x)));
      showToast({ message: `Online payments ${on ? 'on' : 'off'} for ${data.name}.`, variant: 'success' });
    }
  };

  const copyLinkFormat = async r => {
    const link = `${window.location.origin}/pay/partner?clientId=${client.clientId}&restaurantId=${encodeURIComponent(r.restaurantId)}&tableId={tableId}`;
    const ok = await copyText(link);
    showToast({ message: ok ? 'Payment link format copied.' : 'Could not copy.', variant: ok ? 'success' : 'error' });
  };

  return (
    <div className="cp-stack cp-stack-4">
      <span className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)' }}>
        Restaurants {client.name} added in the partner portal. Online payments are off until you switch them on; when off,
        diners still see their bill and are asked to pay their server.
      </span>

      {restaurants === null || (loading && restaurants.length === 0) ? (
        <p className="cp-int-muted">Loading restaurants…</p>
      ) : restaurants.length === 0 ? (
        <div className="cp-rest-branches-empty"><p>{client.name} hasn’t added any restaurant in the partner portal yet.</p></div>
      ) : (
        <div className="cp-rest-branch-list">
          {restaurants.map(r => (
            <div key={r.id} className="cp-rest-branch-row cp-int-link-row" data-portal-restaurant={r.restaurantId}>
              <div className="cp-rest-branch-row__info">
                <div className="cp-rest-branch-row__name">
                  {r.name}{' '}
                  {r.status === 'ACTIVE'
                    ? <span className="cp-rest-pill cp-rest-pill--active">Active</span>
                    : <span className="cp-rest-pill cp-rest-pill--inactive">Inactive</span>}
                </div>
                <div className="cp-rest-branch-row__meta">
                  <span>ID <code className="cp-int-code">{r.restaurantId}</code></span>
                  {r.branch && <span>Branch {r.branch}</span>}
                  <span>POS user <code className="cp-int-code">{r.username}</code></span>
                  {!r.passwordSet && <span className="cp-rest-pill cp-rest-pill--pending">No POS password</span>}
                  <span>added {fmtDate(r.createdAt)}</span>
                </div>
              </div>
              <div className="cp-rest-branch-row__right cp-int-link-row__actions">
                <button type="button" className="cp-int-link-btn" onClick={() => copyLinkFormat(r)}>Copy link format</button>
                <Switch
                  id={`online-payments-${r.id}`}
                  label={r.onlinePayments ? 'Online payments on' : 'Online payments off'}
                  checked={r.onlinePayments}
                  onChange={on => { if (saving === null) toggle(r, on); }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
