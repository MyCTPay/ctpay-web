import { useState, useMemo, useEffect, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { useAuth } from '@/app/context/AuthContext';
import { useAPI } from '@/app/hooks/useAPI';
import { ORDER_ROOT, RESTAURANT_ROOT } from '@/config/api';
import { NewOrderDialog } from './NewOrderDialog';

const Icon = AdminIcon;

function Btn({ variant = 'primary', children, style, ...rest }) {
  return (
    <button type="button" className={`cp-btn cp-btn--${variant}`} style={style} {...rest}>
      {children}
    </button>
  );
}

/* ---- Helpers ---- */
const usd = (n) => (Number(n) || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

function asList(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const k of keys) if (Array.isArray(data?.[k])) return data[k];
  return data?.content ?? [];
}

/* Build GET /orders URL. restaurantId is required; branchId and status are
   optional filters (status used later for filtering the list). */
function buildOrdersUrl({ restaurantId, branchId, status } = {}) {
  const params = new URLSearchParams();
  if (restaurantId != null) params.set('restaurantId', restaurantId);
  if (branchId != null)     params.set('branchId', branchId);
  if (status)               params.set('status', status);
  return `${ORDER_ROOT}/orders?${params.toString()}`;
}

const fmtTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d) ? '—' : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};
const fmtElapsed = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const mins = Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

/* ---- Normalisation (tolerant of varying backend field names) ---- */
const mapModifier = (m) => ({
  id:         m.id ?? m.modifierId,
  modifierId: m.modifierId ?? m.id,
  name:       m.modifierNameSnapshot ?? m.modifierName ?? m.name ?? 'Modifier',
  priceDelta: Number(m.priceDeltaSnapshot ?? m.priceDelta ?? 0),
  quantity:   Number(m.quantity ?? 1),
});
const mapItem = (i) => ({
  id:         i.id ?? i.orderItemId ?? `${i.menuItemId}_${Math.random().toString(36).slice(2, 6)}`,
  menuItemId: i.menuItemId ?? i.menu_item_id ?? null,
  name:       i.itemNameSnapshot ?? i.itemName ?? i.name ?? 'Item',
  unitPrice:  Number(i.unitPriceSnapshot ?? i.unitPrice ?? 0),
  quantity:   Number(i.quantity ?? 1),
  notes:      i.notes ?? '',
  modifiers:  asList(i.modifiers, ['modifiers']).map(mapModifier),
});
const itemTotal = (i) =>
  i.quantity * (i.unitPrice + i.modifiers.reduce((s, m) => s + m.priceDelta * (m.quantity ?? 1), 0));

const mapOrder = (o) => {
  const items = asList(o.items, ['items', 'orderItems', 'lineItems']).map(mapItem);
  const computed = items.reduce((s, i) => s + itemTotal(i), 0);
  return {
    id:            o.id ?? o.orderId,
    number:        String(o.orderNumber ?? o.orderNum ?? o.number ?? o.id ?? ''),
    status:        o.status ?? o.orderStatus ?? 'PENDING',
    paymentStatus: o.paymentStatus ?? o.payment_status ?? null,
    orderType:     o.orderType ?? null,
    tableId:       o.tableId ?? o.table_id ?? null,
    createdAt:     o.createdAt ?? o.created_at ?? o.openedAt ?? o.placedAt ?? null,
    updatedAt:     o.updatedAt ?? o.updated_at ?? null,
    items,
    total:         Number(o.totalAmount ?? o.total ?? o.grandTotal ?? computed) || computed,
  };
};

const orderItemCount = (o) => o.items.reduce((s, i) => s + i.quantity, 0);

/* Map a raw status string onto a pill style + readable label.
   Only the ok/pending/refund pill variants exist in the stylesheet. */
const STATUS_PILLS = {
  pending:    { pill: 'pending', label: 'Pending' },
  accepted:   { pill: 'ok',      label: 'Accepted' },
  preparing:  { pill: 'ok',      label: 'Preparing' },
  ready:      { pill: 'ok',      label: 'Ready' },
  completed:  { pill: 'ok',      label: 'Completed' },
  cancelled:  { pill: 'refund',  label: 'Cancelled' },
  canceled:   { pill: 'refund',  label: 'Cancelled' },
};
const statusMeta = (status) => {
  const key = String(status).toLowerCase();
  if (STATUS_PILLS[key]) return STATUS_PILLS[key];
  const label = String(status).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  return { pill: 'ok', label };
};

const paymentMeta = (paymentStatus) => {
  const key = String(paymentStatus).toLowerCase();
  if (key === 'paid')     return { pill: 'ok',      label: 'Paid' };
  if (key === 'refunded') return { pill: 'refund',  label: 'Refunded' };
  if (key === 'unpaid' || key === 'pending') return { pill: 'pending', label: 'Unpaid' };
  return { pill: 'pending', label: String(paymentStatus).replace(/_/g, ' ') };
};

// Statuses available for the listing filter (matches the order service enum).
const ORDER_STATUSES = ['PENDING', 'ACCEPTED', 'COMPLETED', 'CANCELLED'];
// Statuses a user can transition an order into, keyed by where it can go.
const STATUS_ACTIONS = [
  { value: 'COMPLETED', label: 'Mark completed', variant: 'primary' },
  { value: 'CANCELLED', label: 'Cancel order',   variant: 'ghost', danger: true },
];
const isTerminal = (status) => /cancel|complete/i.test(String(status));
const isPending  = (status) => String(status).toLowerCase() === 'pending';

/* ---- QR code modal ---- */
function QrModal({ order, open, onClose }) {
  const url = order?.tableId ? `${window.location.origin}/pay/table/${order.tableId}` : '';
  const [copied, setCopied] = useState(false);

  const copyUrl = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!order) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Payment QR — Order #${order.number}`}
      subtitle={`${orderItemCount(order)} item${orderItemCount(order) === 1 ? '' : 's'} · ${usd(order.total)}`}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Close</Btn>
          <Btn variant="secondary" onClick={copyUrl}>
            {copied ? <><Icon.Check /> Copied!</> : <><Icon.QrCode /> Copy link</>}
          </Btn>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-5)', padding: 'var(--space-3) 0' }}>
        <div style={{ background: '#fff', padding: 16, borderRadius: 'var(--radius-md)' }}>
          <QRCodeSVG value={url} size={220} />
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--color-text-muted)', marginBottom: 6 }}>
            Customer scans this to pay
          </div>
          <code style={{ fontSize: 'var(--fs-xs)', color: 'var(--color-text-secondary)', wordBreak: 'break-all', fontFamily: 'var(--font-mono)' }}>
            {url}
          </code>
        </div>
      </div>
    </Modal>
  );
}

/* ---- Order details + actions ---- */
function OrderDetails({ order, open, busy, table, onClose, onQr, onEdit, onStatusChange }) {
  if (!order) return null;
  const meta = statusMeta(order.status);
  const terminal = isTerminal(order.status);
  const tableLabel = table ? `Table ${table.number}${table.name ? ` — ${table.name}` : ''}` : null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Order #${order.number}${tableLabel ? ` · ${tableLabel}` : ''}`}
      subtitle={`${order.createdAt ? `Opened ${fmtTime(order.createdAt)} · ` : ''}${orderItemCount(order)} item${orderItemCount(order) === 1 ? '' : 's'}`}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Close</Btn>
          {!terminal && <Btn variant="secondary" onClick={() => onEdit(order)} disabled={busy}><Icon.Edit /> Edit</Btn>}
          {order.tableId && <Btn variant="secondary" onClick={onQr}><Icon.QrCode /> Payment QR</Btn>}
        </>
      }
    >
      <div className="cp-row-between" style={{ marginBottom: 'var(--space-4)', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`}>{meta.label}</span>
          {order.paymentStatus && (() => { const p = paymentMeta(order.paymentStatus); return <span className={`cp-tx__pill cp-tx__pill--${p.pill}`}>{p.label}</span>; })()}
        </div>
        {order.orderType && <span className="cp-dash__sub">{order.orderType.replace(/_/g, ' ')}</span>}
      </div>

      {/* Status transitions */}
      {!terminal && (
        <div className="cp-row-between" style={{ marginBottom: 'var(--space-5)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', background: 'var(--color-bg-elevated)', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <span className="cp-oedit__totals-label">Change status</span>
          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            {STATUS_ACTIONS.map(a => (
              <Btn
                key={a.value}
                variant={a.variant}
                onClick={() => onStatusChange(order, a.value)}
                disabled={busy}
                style={a.danger ? { color: '#ff8585' } : undefined}
              >
                {a.label}
              </Btn>
            ))}
          </div>
        </div>
      )}

      {order.items.length === 0 ? (
        <div className="cp-menu__empty" style={{ padding: 'var(--space-6) 0' }}><h3>No items on this order.</h3></div>
      ) : (
        <div className="cp-lineitems">
          {order.items.map(i => (
            <div key={i.id} className="cp-lineitem" style={{ gridTemplateColumns: 'auto 1fr auto' }}>
              <span className="cp-lineitem__qtyval" style={{ paddingTop: 2 }}>{i.quantity}×</span>
              <div className="cp-lineitem__main">
                <div className="cp-lineitem__name">{i.name}</div>
                <div className="cp-lineitem__unit">{usd(i.unitPrice)} each</div>
                {i.modifiers.length > 0 && (
                  <ul className="cp-lineitem__mods">
                    {i.modifiers.map(m => (
                      <li key={m.id} className="cp-lineitem__mod">
                        <span>{m.name}</span>
                        {m.priceDelta !== 0 && <span className="cp-lineitem__mod-price">+{usd(m.priceDelta)}</span>}
                      </li>
                    ))}
                  </ul>
                )}
                {i.notes && <div className="cp-lineitem__unit" style={{ fontStyle: 'italic', marginTop: 4 }}>“{i.notes}”</div>}
              </div>
              <span className="cp-lineitem__lineprice">{usd(itemTotal(i))}</span>
            </div>
          ))}
        </div>
      )}

      <div className="cp-row-between" style={{ marginTop: 'var(--space-5)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--color-border)' }}>
        <span className="cp-oedit__totals-label">Total</span>
        <span className="cp-oedit__totals-value cp-oedit__totals-value--big">{usd(order.total)}</span>
      </div>
    </Modal>
  );
}

/* ---- Order card ---- */
function OrderCard({ order, table, onClick, onQr }) {
  const meta = statusMeta(order.status);
  const visible = order.items.slice(0, 3);
  const moreCount = order.items.length - visible.length;
  const count = orderItemCount(order);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      className="cp-ordercard"
      aria-label={`Order ${order.number}`}
    >
      <div className="cp-ordercard__top">
        <div className="cp-ordercard__table">
          {table ? (
            <>
              <span className="cp-ordercard__tablenum">{table.number}</span>
              {table.name && <span className="cp-ordercard__tablename">{table.name}</span>}
            </>
          ) : (
            <span className="cp-ordercard__tablenum">#{order.number}</span>
          )}
        </div>
        <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`}>{meta.label}</span>
      </div>
      <div className="cp-ordercard__meta">
        <span>#{order.number}</span>
        {order.createdAt && <><span className="cp-ordercard__meta-sep">·</span><span>{fmtTime(order.createdAt)}</span>{!isTerminal(order.status) && !['paid', 'refunded'].includes(String(order.paymentStatus).toLowerCase()) && <><span className="cp-ordercard__meta-sep">·</span><span>{fmtElapsed(order.createdAt)} open</span></>}</>}
      </div>
      {order.items.length === 0 ? (
        <div className="cp-ordercard__empty">No items on this order.</div>
      ) : (
        <ul className="cp-ordercard__lines">
          {visible.map(i => (
            <li key={i.id} className="cp-ordercard__line">
              <span className="cp-ordercard__line-qty">{i.quantity}×</span>
              <span className="cp-ordercard__line-name">{i.name}</span>
              <span className="cp-ordercard__line-price">{usd(itemTotal(i))}</span>
            </li>
          ))}
          {moreCount > 0 && <li className="cp-ordercard__more">+ {moreCount} more item{moreCount === 1 ? '' : 's'}</li>}
        </ul>
      )}
      <div className="cp-ordercard__foot">
        <span className="cp-ordercard__count">{count} item{count === 1 ? '' : 's'}</span>
        <span className="cp-ordercard__total">{usd(order.total)}</span>
        {order.tableId && (
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onQr(); }}
            aria-label="Show payment QR code"
            title="Payment QR code"
            style={{ display: 'flex', alignItems: 'center', gap: 3, padding: '3px 8px', borderRadius: 'var(--radius-md)', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)', cursor: 'pointer', fontSize: 'var(--fs-xs)', transition: 'var(--transition-fast)' }}
          >
            <Icon.QrCode /> QR
          </button>
        )}
      </div>
    </div>
  );
}

/* ---- Confirm dialog ---- */
function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, loading, onClose, onConfirm }) {
  return (
    <Modal open={open} onClose={onClose} title={title} footer={
      <>
        <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
        <Btn variant="primary" onClick={onConfirm} disabled={loading}
          style={danger ? { background: 'linear-gradient(135deg,#ef4444,#dc2626)', boxShadow: '0 10px 30px rgba(239,68,68,0.3)' } : undefined}>
          {loading ? 'Working…' : confirmLabel}
        </Btn>
      </>
    }>
      <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: 0 }}>{message}</p>
    </Modal>
  );
}

/* ---- Page ---- */
export function OrderManagement() {
  const { user } = useAuth();
  const restaurantId = user?.restaurantId ?? null;
  const branchId     = user?.branchId ?? null;

  const { execute: fetchOrders, loading } = useAPI({ errorMessage: 'Failed to load orders.' });
  const { execute: fetchSections }        = useAPI({ showErrorToast: false });
  const { execute: patchOrder, loading: patching } = useAPI({ successMessage: 'Order updated.', errorMessage: 'Failed to update order.' });

  const [orders,   setOrders]   = useState([]);
  const [sections, setSections] = useState([]);
  const [tables,   setTables]   = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [statusFilter, setStatusFilter] = useState(''); // '' = all
  const [editor, setEditor] = useState({ open: false, order: null });
  const [details, setDetails] = useState(null);
  const [qrOrder, setQrOrder] = useState(null);
  const [confirm, setConfirm] = useState({ open: false });

  const loadOrders = useCallback(async () => {
    if (!restaurantId) return;
    // Listing lives under the order service; scope by restaurant + branch.
    const { data } = await fetchOrders(buildOrdersUrl({ restaurantId, branchId, status: statusFilter }));
    if (data) setOrders(asList(data, ['orders']).map(mapOrder));
    setLoaded(true);
  }, [restaurantId, branchId, statusFilter, fetchOrders]);

  // Fetch sections → extract flat tables list once on mount.
  useEffect(() => {
    if (!branchId) return;
    fetchSections(`${RESTAURANT_ROOT}/branches/${branchId}/sections`).then(({ data }) => {
      if (!data) return;
      const rawSections = Array.isArray(data) ? data : (data.sections ?? data.content ?? []);
      const mappedSections = [];
      const mappedTables   = [];
      for (const s of rawSections) {
        mappedSections.push({ id: s.id, name: s.name, order: s.displayOrder ?? s.order ?? 0 });
        for (const t of s.tables ?? []) {
          mappedTables.push({
            id: t.id, sectionId: s.id,
            number: String(t.number ?? t.tableNumber ?? ''),
            name:   t.name ?? '',
            capacity: Number(t.capacity ?? t.seatingCapacity ?? 0),
          });
        }
      }
      setSections(mappedSections);
      setTables(mappedTables);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const tablesById = useMemo(() => Object.fromEntries(tables.map(t => [t.id, t])), [tables]);

  const sortedOrders = useMemo(() => {
    // Active orders first (pending/accepted/…), terminal ones (completed/cancelled) last.
    // Within each group, most recently updated first.
    const rank = (s) => (isTerminal(s) ? 1 : 0);
    return [...orders].sort((a, b) =>
      (rank(a.status) - rank(b.status)) ||
      String(b.updatedAt ?? b.createdAt ?? '').localeCompare(String(a.updatedAt ?? a.createdAt ?? '')));
  }, [orders]);

  const totalOpen     = orders.length;
  const totalValue    = orders.reduce((s, o) => s + o.total, 0);
  const pendingCount  = orders.filter(o => isPending(o.status)).length;
  const avgTicket     = totalOpen ? totalValue / totalOpen : 0;

  const openNew  = () => setEditor({ open: true, order: null });
  const openEdit = (order) => { setDetails(null); setEditor({ open: true, order }); };
  const closeEditor = () => setEditor({ open: false, order: null });

  // PATCH one order, then update it in-place in the list (no full refetch needed).
  const patchAndSync = useCallback(async (order, body) => {
    const { data, error } = await patchOrder(`${ORDER_ROOT}/orders/${order.id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    if (error) return;
    // Use the response to update the order; fall back to merging the body we sent
    // in case the API returns 204 / no content.
    const updated = mapOrder(data ?? { ...order, ...body });
    setOrders(os => os.map(o => o.id === order.id ? updated : o));
    setDetails(d => (d?.id === order.id ? updated : d));
  }, [patchOrder]);

  const changeStatus = (order, status) => {
    if (status === 'CANCELLED') {
      setConfirm({
        open: true,
        title: `Cancel order #${order.number}?`,
        message: 'This will mark the order as cancelled. Any items already sent to the kitchen must be handled separately. This cannot be undone.',
        confirmLabel: 'Cancel order',
        danger: true,
        onConfirm: async () => { await patchAndSync(order, { status }); setConfirm({ open: false }); setDetails(null); },
      });
      return;
    }
    patchAndSync(order, status === 'COMPLETED' ? { status, paymentStatus: 'PAID' } : { status });
  };

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Order Management</h1>
          <div className="cp-dash__sub">{totalOpen} order{totalOpen === 1 ? '' : 's'} · {usd(totalValue)} total</div>
        </div>
        <div className="cp-menu__items-actions">
          <select
            className="cp-input cp-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            aria-label="Filter orders by status"
            style={{ width: 'auto', minWidth: 150 }}
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map(s => <option key={s} value={s}>{statusMeta(s).label}</option>)}
          </select>
          <Btn variant="secondary" onClick={loadOrders} disabled={loading}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={loading ? 'cp-spin' : undefined}><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>
            Refresh
          </Btn>
          <Btn variant="primary" onClick={openNew}><Icon.Plus /> New order</Btn>
        </div>
      </header>

      <section className="cp-orders-quick">
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Orders</div>
          <div className="cp-orders-quick__value">{totalOpen}</div>
          <div className="cp-orders-quick__sub">currently listed</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Pending</div>
          <div className="cp-orders-quick__value">{pendingCount}</div>
          <div className="cp-orders-quick__sub">awaiting action</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Total value</div>
          <div className="cp-orders-quick__value">{usd(totalValue)}</div>
          <div className="cp-orders-quick__sub">across all orders</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Avg ticket</div>
          <div className="cp-orders-quick__value">{usd(avgTicket)}</div>
          <div className="cp-orders-quick__sub">per order</div>
        </div>
      </section>

      <div className="cp-banner" role="note">
        <span className="cp-banner__icon"><Icon.Info /></span>
        <div>
          <div className="cp-banner__title">Live orders</div>
          <p className="cp-banner__body">
            Start a new order to add items and modifiers, then share the table's payment QR.
            Once the customer pays, the order moves to <code>Transactions</code>.
          </p>
        </div>
      </div>

      {loading && !loaded ? (
        <div className="cp-menu__empty cp-menu__empty--lg"><h3>Loading orders…</h3></div>
      ) : orders.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>No orders yet.</h3>
          <Btn variant="primary" onClick={openNew}><Icon.Plus /> Start a new order</Btn>
        </div>
      ) : (
        <div className="cp-orders-grid">
          {sortedOrders.map(o => (
            <OrderCard key={o.id} order={o} table={tablesById[o.tableId] ?? null} onClick={() => setDetails(o)} onQr={() => setQrOrder(o)} />
          ))}
        </div>
      )}

      <NewOrderDialog
        open={editor.open}
        order={editor.order}
        tables={tables}
        sections={sections}
        onClose={closeEditor}
        onSaved={(data) => {
          if (editor.order) {
            // Edit: sync just this order in-place from the PATCH response.
            const updated = mapOrder(data ?? { ...editor.order });
            setOrders(os => os.map(o => o.id === updated.id ? updated : o));
            setDetails(d => (d?.id === updated.id ? updated : d));
          } else {
            // Create: the order is new — full reload to get the server-assigned id/number.
            loadOrders();
          }
        }}
      />
      <OrderDetails
        order={details}
        open={!!details}
        busy={patching}
        table={details ? (tablesById[details.tableId] ?? null) : null}
        onClose={() => setDetails(null)}
        onEdit={openEdit}
        onStatusChange={changeStatus}
        onQr={() => { setQrOrder(details); setDetails(null); }}
      />
      <QrModal order={qrOrder} open={!!qrOrder} onClose={() => setQrOrder(null)} />
      <ConfirmDialog
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        confirmLabel={confirm.confirmLabel}
        danger={confirm.danger}
        loading={patching}
        onClose={() => setConfirm({ open: false })}
        onConfirm={confirm.onConfirm}
      />
    </>
  );
}
