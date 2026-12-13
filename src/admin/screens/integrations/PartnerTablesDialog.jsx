import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { api, fmtDateTime } from './integrationUtils';

const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Flow 2: the tables CTPay synced from the partner, each with a stable payment QR code. "Sync now" re-reads the
 * partner's floor plan; "Print QR sheet" opens a printable page with one QR code per active table.
 */
export function PartnerTablesDialog({ open, link, ...rest }) {
  return open && link ? <PartnerTables link={link} {...rest} /> : null;
}

function PartnerTables({ client, link, restaurantName, onClose, onSynced }) {
  const [view, setView]     = useState(null);
  const [result, setResult] = useState(null);
  const sheetRef = useRef(null);

  const { execute: fetchTables, loading } = useAPI({ errorMessage: 'Failed to load tables.' });
  const { execute: sync, loading: syncing } = useAPI();

  const load = () =>
    fetchTables(api.tables(client.clientId, link.restaurantId)).then(({ data }) => { if (data) setView(data); });

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.clientId, link.restaurantId]);

  const syncNow = async () => {
    setResult(null);
    const { data } = await sync(api.syncTables(client.clientId, link.restaurantId), { method: 'POST' });
    if (data) setResult(data);
    await load();
    onSynced();
  };

  const tables = view?.tables ?? [];
  const printable = tables.filter(t => t.active && !t.missingSince && t.payUrl);

  const printSheet = () => {
    const node = sheetRef.current;
    if (!node) return;
    const cards = [...node.querySelectorAll('[data-qr-card]')].map(card => `
      <div class="card">
        ${card.querySelector('svg').outerHTML}
        <div class="name">${escapeHtml(card.dataset.name)}</div>
        <div class="sub">${escapeHtml(card.dataset.floor)}</div>
        <div class="hint">Scan to pay your bill</div>
      </div>`).join('');
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(restaurantName)} · table QR codes</title>
      <style>
        body { font-family: system-ui, sans-serif; margin: 24px; color: #111; }
        h1 { font-size: 18px; margin: 0 0 16px; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
        .card { border: 1px dashed #999; border-radius: 8px; padding: 16px; text-align: center; break-inside: avoid; }
        .card svg { width: 160px; height: 160px; }
        .name { font-size: 18px; font-weight: 700; margin-top: 8px; }
        .sub { font-size: 12px; color: #555; }
        .hint { font-size: 12px; margin-top: 6px; }
        @media print { body { margin: 0; } }
      </style></head><body>
      <h1>${escapeHtml(restaurantName)}</h1><div class="grid">${cards}</div>
      <script>window.onload = () => window.print();</script></body></html>`);
    win.document.close();
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Tables and QR codes"
      subtitle={`${restaurantName} · synced from ${client.name} restaurant ${link.externalRestaurantRef}`}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Close</Btn>
          <Btn variant="secondary" onClick={printSheet} disabled={printable.length === 0}>Print QR sheet</Btn>
          <Btn variant="primary" onClick={syncNow} disabled={syncing || !view?.loginSaved}>
            {syncing ? 'Syncing…' : 'Sync now'}
          </Btn>
        </>
      }
    >
      <div className="cp-stack cp-stack-5">
        {view && (
          <div className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)' }}>
            {view.syncedAt ? `Last synced ${fmtDateTime(view.syncedAt)}` : 'Never synced'}
            {!view.loginSaved && ' · save this restaurant’s login first'}
          </div>
        )}
        {view?.syncError && <div className="cp-int-box cp-int-box--error">Last sync failed: {view.syncError}</div>}
        {result && (
          <div className="cp-int-box">
            {result.tables} tables on {result.floors} floors · {result.added} new · {result.updated} changed ·
            {' '}{result.gone} gone · {result.unchanged} unchanged
            {result.warnings?.length > 0 && <div className="cp-int-muted">{result.warnings.join(' · ')}</div>}
          </div>
        )}

        {loading && !view ? (
          <p className="cp-int-muted">Loading tables…</p>
        ) : tables.length === 0 ? (
          <div className="cp-rest-branches-empty"><p>No tables yet. Save the login, then sync.</p></div>
        ) : (
          <div className="cp-int-qr-grid" ref={sheetRef}>
            {tables.map(t => {
              const off = !t.active || t.missingSince;
              return (
                <div key={t.code} className={`cp-int-qr${off ? ' cp-int-qr--off' : ''}`}
                     {...(!off && t.payUrl ? { 'data-qr-card': '', 'data-name': t.name, 'data-floor': t.floorName ?? '' } : {})}>
                  {t.payUrl ? <QRCodeSVG value={t.payUrl} size={120} /> : <div className="cp-int-qr__none">No link</div>}
                  <div className="cp-int-qr__name">{t.name}</div>
                  <div className="cp-int-qr__meta">
                    {t.floorName && <span>{t.floorName}</span>}
                    <span>id {t.tableRef}</span>
                  </div>
                  <code className="cp-int-code">{t.code}</code>
                  {off && <span className="cp-rest-pill cp-rest-pill--inactive">{t.missingSince ? 'Gone' : 'Inactive'}</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
