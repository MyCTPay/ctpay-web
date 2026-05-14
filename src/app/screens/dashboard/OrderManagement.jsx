import { useState, useMemo, useEffect } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';

const Icon = AdminIcon;

function Btn({ variant = 'primary', children, style, ...rest }) {
  return (
    <button type="button" className={`cp-btn cp-btn--${variant}`} style={style} {...rest}>
      {children}
    </button>
  );
}

/* ---- Seed data ---- */
const O_SECTIONS = [
  { id: 's_main',  name: 'Main dining', order: 1 },
  { id: 's_patio', name: 'Patio',       order: 2 },
  { id: 's_bar',   name: 'Bar',         order: 3 },
];

const O_TABLES = [
  { id: 't_1',  sectionId: 's_main',  number: '1',  name: '',            capacity: 4 },
  { id: 't_2',  sectionId: 's_main',  number: '2',  name: '',            capacity: 4 },
  { id: 't_3',  sectionId: 's_main',  number: '3',  name: '',            capacity: 2 },
  { id: 't_4',  sectionId: 's_main',  number: '4',  name: 'Window',      capacity: 6 },
  { id: 't_5',  sectionId: 's_main',  number: '5',  name: '',            capacity: 2 },
  { id: 't_6',  sectionId: 's_main',  number: '6',  name: 'Booth',       capacity: 4 },
  { id: 't_p1', sectionId: 's_patio', number: 'P1', name: '',            capacity: 4 },
  { id: 't_p2', sectionId: 's_patio', number: 'P2', name: '',            capacity: 4 },
  { id: 't_p3', sectionId: 's_patio', number: 'P3', name: 'Corner',      capacity: 6 },
  { id: 't_b1', sectionId: 's_bar',   number: 'B1', name: 'Stool 1',     capacity: 1 },
  { id: 't_b2', sectionId: 's_bar',   number: 'B2', name: 'Stool 2',     capacity: 1 },
  { id: 't_b3', sectionId: 's_bar',   number: 'B3', name: 'Stool 3',     capacity: 1 },
  { id: 't_b4', sectionId: 's_bar',   number: 'B4', name: 'Stool 4',     capacity: 1 },
  { id: 't_pr', sectionId: null,      number: 'PR', name: 'Private room', capacity: 12 },
];

const O_CATEGORIES = [
  { id: 'c_starters', name: 'Starters', order: 1 },
  { id: 'c_pasta',    name: 'Pasta',    order: 2 },
  { id: 'c_mains',    name: 'Mains',    order: 3 },
  { id: 'c_dessert',  name: 'Dessert',  order: 4 },
  { id: 'c_drinks',   name: 'Drinks',   order: 5 },
];

const O_ITEMS = [
  { id: 'i_1',  categoryId: 'c_starters', name: 'Burrata, peach & basil', price: 16.0, available: true,  order: 1 },
  { id: 'i_2',  categoryId: 'c_starters', name: 'Tuna crudo',             price: 18.0, available: true,  order: 2 },
  { id: 'i_3',  categoryId: 'c_starters', name: 'Focaccia & olives',      price: 9.0,  available: false, order: 3 },
  { id: 'i_4',  categoryId: 'c_pasta',    name: 'Cacio e pepe',           price: 22.0, available: true,  order: 1 },
  { id: 'i_5',  categoryId: 'c_pasta',    name: 'Tagliatelle al ragù',    price: 24.0, available: true,  order: 2 },
  { id: 'i_6',  categoryId: 'c_pasta',    name: 'Lobster ravioli',        price: 32.0, available: true,  order: 3 },
  { id: 'i_7',  categoryId: 'c_mains',    name: 'Bistecca fiorentina',    price: 96.0, available: true,  order: 1 },
  { id: 'i_8',  categoryId: 'c_mains',    name: 'Branzino al sale',       price: 42.0, available: true,  order: 2 },
  { id: 'i_9',  categoryId: 'c_mains',    name: 'Pollo al mattone',       price: 28.0, available: true,  order: 3 },
  { id: 'i_10', categoryId: 'c_dessert',  name: 'Tiramisù',               price: 12.0, available: true,  order: 1 },
  { id: 'i_11', categoryId: 'c_dessert',  name: 'Olive oil cake',         price: 11.0, available: true,  order: 2 },
  { id: 'i_12', categoryId: 'c_drinks',   name: 'Aperol Spritz',          price: 14.0, available: true,  order: 1 },
  { id: 'i_13', categoryId: 'c_drinks',   name: 'Negroni',                price: 15.0, available: true,  order: 2 },
  { id: 'i_14', categoryId: 'c_drinks',   name: 'House red — Chianti',    price: 13.0, available: true,  order: 3 },
];

const O_SERVERS = ['Marco B.', 'Elena R.', 'Sara T.', 'Luca M.'];

const SEED_ORDERS = [
  { id: 'o_1024', num: '1024', tableId: 't_4',  serverName: 'Marco B.', openedAt: '2026-05-03T19:04:00', status: 'awaiting_payment',
    lines: [{ id: 'li_a1', itemId: 'i_1', qty: 2, notes: 'Extra basil' }, { id: 'li_a2', itemId: 'i_4', qty: 1, notes: '' }, { id: 'li_a3', itemId: 'i_5', qty: 1, notes: '' }, { id: 'li_a4', itemId: 'i_14', qty: 1, notes: '' }, { id: 'li_a5', itemId: 'i_10', qty: 1, notes: '' }] },
  { id: 'o_1025', num: '1025', tableId: 't_2',  serverName: 'Elena R.', openedAt: '2026-05-03T19:18:00', status: 'sent',
    lines: [{ id: 'li_b1', itemId: 'i_2', qty: 1, notes: '' }, { id: 'li_b2', itemId: 'i_8', qty: 1, notes: 'No capers' }, { id: 'li_b3', itemId: 'i_13', qty: 2, notes: '' }] },
  { id: 'o_1026', num: '1026', tableId: 't_p3', serverName: 'Elena R.', openedAt: '2026-05-03T19:25:00', status: 'open',
    lines: [{ id: 'li_c1', itemId: 'i_7', qty: 1, notes: 'Medium rare. For two.' }, { id: 'li_c2', itemId: 'i_4', qty: 1, notes: '' }, { id: 'li_c3', itemId: 'i_12', qty: 4, notes: '' }] },
  { id: 'o_1027', num: '1027', tableId: 't_b2', serverName: 'Marco B.', openedAt: '2026-05-03T19:31:00', status: 'awaiting_payment',
    lines: [{ id: 'li_d1', itemId: 'i_13', qty: 1, notes: '' }, { id: 'li_d2', itemId: 'i_3', qty: 1, notes: '' }] },
  { id: 'o_1028', num: '1028', tableId: 't_6',  serverName: 'Sara T.',  openedAt: '2026-05-03T19:42:00', status: 'open',
    lines: [{ id: 'li_e1', itemId: 'i_6', qty: 2, notes: '' }, { id: 'li_e2', itemId: 'i_11', qty: 1, notes: '' }] },
  { id: 'o_1029', num: '1029', tableId: 't_p1', serverName: 'Luca M.',  openedAt: '2026-05-03T19:47:00', status: 'open',
    lines: [{ id: 'li_f1', itemId: 'i_9', qty: 1, notes: '' }, { id: 'li_f2', itemId: 'i_12', qty: 2, notes: '' }] },
  { id: 'o_1030', num: '1030', tableId: 't_3',  serverName: 'Marco B.', openedAt: '2026-05-03T19:55:00', status: 'open', lines: [] },
];

/* ---- Helpers ---- */
const newId = (p) => `${p}_${Math.random().toString(36).slice(2, 8)}`;
const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const byOrder = (a, b) => a.order - b.order || a.name.localeCompare(b.name);
const byTableNum = (a, b) => {
  const an = parseInt(a.number, 10), bn = parseInt(b.number, 10);
  if (!isNaN(an) && !isNaN(bn) && an !== bn) return an - bn;
  return String(a.number).localeCompare(String(b.number), undefined, { numeric: true });
};
const itemsMap  = Object.fromEntries(O_ITEMS.map(i => [i.id, i]));
const tablesMap = Object.fromEntries(O_TABLES.map(t => [t.id, t]));
const orderTotal     = o => o.lines.reduce((s, l) => s + (itemsMap[l.itemId]?.price ?? 0) * l.qty, 0);
const orderItemCount = o => o.lines.reduce((s, l) => s + l.qty, 0);
const fmtTime = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const fmtElapsed = iso => {
  const now = new Date(2026, 4, 3, 20, 5);
  const mins = Math.max(0, Math.round((now - new Date(iso)) / 60000));
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

const STATUS_META = {
  open:             { label: 'Taking order',    pill: 'ok',      cls: '' },
  sent:             { label: 'Sent to kitchen', pill: 'info',    cls: 'cp-ordercard--sent' },
  awaiting_payment: { label: 'Awaiting payment',pill: 'pending', cls: 'cp-ordercard--awaiting_payment' },
};

/* ---- Order card ---- */
function OrderCard({ order, onClick }) {
  const table = tablesMap[order.tableId];
  const meta = STATUS_META[order.status] || STATUS_META.open;
  const visible = order.lines.slice(0, 3);
  const moreCount = order.lines.length - visible.length;
  const total = orderTotal(order);
  const count = orderItemCount(order);

  return (
    <button type="button" onClick={onClick} className={`cp-ordercard ${meta.cls}`} aria-label={`Order ${order.num} for table ${table?.number}`}>
      <div className="cp-ordercard__top">
        <div className="cp-ordercard__table">
          <span className="cp-ordercard__tablenum">{table?.number || '—'}</span>
          {table?.name && <span className="cp-ordercard__tablename">{table.name}</span>}
        </div>
        <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`}>{meta.label}</span>
      </div>
      <div className="cp-ordercard__meta">
        <span>#{order.num}</span><span className="cp-ordercard__meta-sep">·</span>
        <span>{order.serverName}</span><span className="cp-ordercard__meta-sep">·</span>
        <span>{fmtTime(order.openedAt)}</span><span className="cp-ordercard__meta-sep">·</span>
        <span>{fmtElapsed(order.openedAt)} open</span>
      </div>
      {order.lines.length === 0 ? (
        <div className="cp-ordercard__empty">No items yet — tap to start adding.</div>
      ) : (
        <ul className="cp-ordercard__lines">
          {visible.map(l => {
            const it = itemsMap[l.itemId];
            if (!it) return null;
            return (
              <li key={l.id} className="cp-ordercard__line">
                <span className="cp-ordercard__line-qty">{l.qty}×</span>
                <span className="cp-ordercard__line-name">{it.name}</span>
                <span className="cp-ordercard__line-price">{usd(it.price * l.qty)}</span>
              </li>
            );
          })}
          {moreCount > 0 && <li className="cp-ordercard__more">+ {moreCount} more item{moreCount === 1 ? '' : 's'}</li>}
        </ul>
      )}
      <div className="cp-ordercard__foot">
        <span className="cp-ordercard__count">{count} item{count === 1 ? '' : 's'}</span>
        <span className="cp-ordercard__total">{usd(total)}</span>
      </div>
    </button>
  );
}

/* ---- Order editor ---- */
function OrderEditor({ open, mode, initial, onClose, onSubmit, onDelete }) {
  const [tableId, setTableId] = useState('');
  const [serverName, setServerName] = useState(O_SERVERS[0]);
  const [status, setStatus] = useState('open');
  const [lines, setLines] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setTableId(initial.tableId || '');
      setServerName(initial.serverName || O_SERVERS[0]);
      setStatus(initial.status || 'open');
      setLines(initial.lines.map(l => ({ ...l })));
    } else {
      setTableId(''); setServerName(O_SERVERS[0]); setStatus('open'); setLines([]);
    }
    setSearch('');
  }, [open, initial]);

  const addLine = itemId => {
    setLines(ls => {
      const idx = ls.findIndex(l => l.itemId === itemId && !l.notes);
      if (idx >= 0) { const c = ls.slice(); c[idx] = { ...c[idx], qty: c[idx].qty + 1 }; return c; }
      return [...ls, { id: newId('li'), itemId, qty: 1, notes: '' }];
    });
  };
  const incLine = (lineId, delta) =>
    setLines(ls => ls.map(l => l.id === lineId ? { ...l, qty: Math.max(0, l.qty + delta) } : l).filter(l => l.qty > 0));
  const setLineNotes = (lineId, notes) => setLines(ls => ls.map(l => l.id === lineId ? { ...l, notes } : l));
  const removeLine = lineId => setLines(ls => ls.filter(l => l.id !== lineId));

  const subtotal = orderTotal({ lines });
  const tax = subtotal * 0.0875;
  const total = subtotal + tax;
  const count = orderItemCount({ lines });

  const sortedTables = [...O_TABLES].sort(byTableNum);
  const tablesBySection = useMemo(() => {
    const m = { __none: [] };
    for (const s of O_SECTIONS) m[s.id] = [];
    for (const t of sortedTables) { const k = t.sectionId || '__none'; (m[k] = m[k] || []).push(t); }
    return m;
  }, []);

  const groupedMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...O_CATEGORIES].sort(byOrder).map(c => ({
      ...c,
      items: O_ITEMS.filter(i => i.categoryId === c.id).filter(i => !q || i.name.toLowerCase().includes(q)).sort(byOrder),
    })).filter(c => c.items.length > 0);
  }, [search]);

  const submit = () => {
    if (!tableId) return;
    onSubmit({
      ...(initial || {}),
      id: initial?.id || newId('o'),
      num: initial?.num || String(1031 + Math.floor(Math.random() * 50)),
      openedAt: initial?.openedAt || new Date().toISOString(),
      tableId, serverName, status, lines,
    });
  };

  const headerTable = tablesMap[tableId];
  const titleStr = mode === 'edit' ? `Order #${initial?.num}` : 'New order';
  const subStr = mode === 'edit'
    ? `${headerTable ? `Table ${headerTable.number}${headerTable.name ? ` · ${headerTable.name}` : ''} · ` : ''}${initial?.serverName} · Opened ${fmtTime(initial?.openedAt)}`
    : 'Pick a table, then add items from the menu.';

  return (
    <Modal open={open} onClose={onClose} size="xl" title={titleStr} subtitle={subStr}>
      <div className="cp-oedit">
        <div className="cp-oedit__topbar">
          <div>
            <label className="cp-oedit__field-label" htmlFor="oe-table">Table</label>
            <select id="oe-table" className="cp-input cp-select" value={tableId} onChange={e => setTableId(e.target.value)} aria-invalid={!tableId ? 'true' : undefined}>
              <option value="">— Pick a table —</option>
              {O_SECTIONS.map(s => (
                <optgroup key={s.id} label={s.name}>
                  {(tablesBySection[s.id] || []).map(t => <option key={t.id} value={t.id}>{t.number}{t.name ? ` — ${t.name}` : ''}</option>)}
                </optgroup>
              ))}
              {(tablesBySection.__none || []).length > 0 && (
                <optgroup label="Unsectioned">
                  {tablesBySection.__none.map(t => <option key={t.id} value={t.id}>{t.number}{t.name ? ` — ${t.name}` : ''}</option>)}
                </optgroup>
              )}
            </select>
          </div>
          <div>
            <label className="cp-oedit__field-label" htmlFor="oe-server">Server</label>
            <select id="oe-server" className="cp-input cp-select" value={serverName} onChange={e => setServerName(e.target.value)}>
              {O_SERVERS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="cp-oedit__field-label" htmlFor="oe-status">Status</label>
            <select id="oe-status" className="cp-input cp-select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="open">Taking order</option>
              <option value="sent">Sent to kitchen</option>
              <option value="awaiting_payment">Awaiting payment</option>
            </select>
          </div>
        </div>

        <div className="cp-oedit__panes">
          {/* LEFT: order items */}
          <section className="cp-oedit__pane">
            <header className="cp-oedit__pane-head">
              <h4 className="cp-oedit__pane-title">Order items</h4>
              <span className="cp-mono" style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.16em' }}>
                {count} item{count === 1 ? '' : 's'}
              </span>
            </header>
            <div className="cp-oedit__pane-body">
              {lines.length === 0 ? (
                <div className="cp-oedit__pane-empty">
                  <h4>Nothing on this order yet</h4>
                  <p>Tap an item from the menu on the right to add it.</p>
                </div>
              ) : (
                <div className="cp-lineitems">
                  {lines.map(l => {
                    const it = itemsMap[l.itemId];
                    if (!it) return null;
                    return (
                      <div key={l.id} className="cp-lineitem">
                        <div className="cp-lineitem__qty">
                          <button type="button" className="cp-lineitem__qtybtn" onClick={() => incLine(l.id, -1)} aria-label="Decrease quantity">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14"/></svg>
                          </button>
                          <span className="cp-lineitem__qtyval">{l.qty}</span>
                          <button type="button" className="cp-lineitem__qtybtn" onClick={() => incLine(l.id, +1)} aria-label="Increase quantity">
                            <Icon.Plus />
                          </button>
                        </div>
                        <div className="cp-lineitem__main">
                          <div className="cp-lineitem__name">{it.name}</div>
                          <div className="cp-lineitem__unit">{usd(it.price)} each</div>
                          <textarea className="cp-lineitem__notes" rows={1} value={l.notes} onChange={e => setLineNotes(l.id, e.target.value)} placeholder="Add a note — allergies, prep, modifiers…" />
                        </div>
                        <div className="cp-lineitem__right">
                          <span className="cp-lineitem__lineprice">{usd(it.price * l.qty)}</span>
                          <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => removeLine(l.id)} aria-label={`Remove ${it.name}`}>
                            <Icon.Trash />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* RIGHT: menu picker */}
          <section className="cp-oedit__pane">
            <header className="cp-oedit__pane-head">
              <h4 className="cp-oedit__pane-title">Add from menu</h4>
              <div className="cp-mpick__search">
                <Icon.Search />
                <input type="search" placeholder="Search items…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search menu items" />
              </div>
            </header>
            <div className="cp-oedit__pane-body">
              {groupedMenu.length === 0 ? (
                <div className="cp-oedit__pane-empty"><h4>No matching items</h4><p>Try a different search term.</p></div>
              ) : groupedMenu.map(c => (
                <div key={c.id} className="cp-mpick__group">
                  <div className="cp-mpick__group-head">{c.name}</div>
                  <div className="cp-mpick__items">
                    {c.items.map(it => (
                      <button key={it.id} type="button" className="cp-mpick__item" onClick={() => addLine(it.id)} disabled={!it.available} title={it.available ? `Add ${it.name}` : `${it.name} — unavailable`}>
                        <span className="cp-mpick__item-name">{it.name}</span>
                        {it.available ? <span className="cp-mpick__item-price">{usd(it.price)}</span> : <span className="cp-mpick__item-unavail">86'd</span>}
                        <span className="cp-mpick__item-add" aria-hidden="true"><Icon.Plus /></span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <footer className="cp-oedit__pane-foot">
          <div className="cp-oedit__totals">
            <div className="cp-oedit__totals-item"><span className="cp-oedit__totals-label">Subtotal</span><span className="cp-oedit__totals-value">{usd(subtotal)}</span></div>
            <div className="cp-oedit__totals-item"><span className="cp-oedit__totals-label">Tax</span><span className="cp-oedit__totals-value">{usd(tax)}</span></div>
            <div className="cp-oedit__totals-item"><span className="cp-oedit__totals-label">Total</span><span className="cp-oedit__totals-value cp-oedit__totals-value--big">{usd(total)}</span></div>
          </div>
          <div className="cp-oedit__actions">
            {mode === 'edit' && onDelete && (
              <Btn variant="ghost" onClick={onDelete} style={{ color: '#ff8585' }}><Icon.Trash /> Void order</Btn>
            )}
            <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
            <Btn variant="primary" onClick={submit} disabled={!tableId}>
              {mode === 'edit' ? 'Save changes' : 'Create order'}
            </Btn>
          </div>
        </footer>
      </div>
    </Modal>
  );
}

/* ---- Confirm dialog ---- */
function ConfirmDialog({ open, title, message, danger, confirmLabel = 'Delete', onClose, onConfirm }) {
  return (
    <Modal open={open} onClose={onClose} title={title} footer={
      <>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" onClick={onConfirm} style={danger ? { background: 'linear-gradient(135deg,#ef4444,#dc2626)', boxShadow: '0 10px 30px rgba(239,68,68,0.3)' } : undefined}>
          {confirmLabel}
        </Btn>
      </>
    }>
      <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: 0 }}>{message}</p>
    </Modal>
  );
}

/* ---- Page ---- */
export function OrderManagement() {
  const [orders, setOrders] = useState(SEED_ORDERS);
  const [collapsed, setCollapsed] = useState({});
  const [editor, setEditor] = useState({ open: false, mode: 'create', initial: null });
  const [confirm, setConfirm] = useState({ open: false });

  const ordersBySection = useMemo(() => {
    const m = { __none: [] };
    for (const s of O_SECTIONS) m[s.id] = [];
    for (const o of orders) {
      const t = tablesMap[o.tableId];
      const k = (t && t.sectionId) || '__none';
      (m[k] = m[k] || []).push(o);
    }
    const rank = { awaiting_payment: 0, sent: 1, open: 2 };
    for (const k of Object.keys(m)) {
      m[k].sort((a, b) => (rank[a.status] - rank[b.status]) || a.openedAt.localeCompare(b.openedAt));
    }
    return m;
  }, [orders]);

  const totalOpen  = orders.length;
  const totalValue = orders.reduce((s, o) => s + orderTotal(o), 0);
  const awaitingCount = orders.filter(o => o.status === 'awaiting_payment').length;
  const avgTicket = totalOpen ? totalValue / totalOpen : 0;

  const toggleCollapsed = id => setCollapsed(c => ({ ...c, [id]: !c[id] }));
  const openNew  = () => setEditor({ open: true, mode: 'create', initial: null });
  const openEdit = order => setEditor({ open: true, mode: 'edit', initial: order });
  const closeEditor = () => setEditor(e => ({ ...e, open: false }));

  const saveOrder = data => {
    setOrders(os => {
      const idx = os.findIndex(o => o.id === data.id);
      if (idx >= 0) { const c = os.slice(); c[idx] = { ...c[idx], ...data }; return c; }
      return [...os, data];
    });
    closeEditor();
  };

  const requestDelete = () => {
    const order = editor.initial;
    if (!order) return;
    setConfirm({
      open: true,
      title: `Void order #${order.num}?`,
      message: 'This order will be removed and the table marked as available again. Any items already sent to the kitchen will need to be cancelled there separately. This cannot be undone.',
      danger: true,
      confirmLabel: 'Void order',
      onConfirm: () => {
        setOrders(os => os.filter(o => o.id !== order.id));
        setConfirm({ open: false });
        closeEditor();
      },
    });
  };

  const sortedSections = [...O_SECTIONS].sort(byOrder);
  const unsectioned = ordersBySection.__none || [];

  const ChevronIcon = ({ collapsed: c }) => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: c ? 'rotate(-90deg)' : 'none', transition: 'transform 160ms' }}>
      <path d="m6 9 6 6 6-6"/>
    </svg>
  );

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Order Management</h1>
          <div className="cp-dash__sub">{totalOpen} open order{totalOpen === 1 ? '' : 's'} · {usd(totalValue)} unsettled</div>
        </div>
        <div className="cp-menu__items-actions">
          <Btn variant="primary" onClick={openNew}><Icon.Plus /> New order</Btn>
        </div>
      </header>

      <section className="cp-orders-quick">
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Open orders</div>
          <div className="cp-orders-quick__value">{totalOpen}</div>
          <div className="cp-orders-quick__sub">across {sortedSections.length + (unsectioned.length ? 1 : 0)} sections</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Awaiting payment</div>
          <div className="cp-orders-quick__value">{awaitingCount}</div>
          <div className="cp-orders-quick__sub">customers ready to pay</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Unsettled value</div>
          <div className="cp-orders-quick__value">{usd(totalValue)}</div>
          <div className="cp-orders-quick__sub">subtotal, pre-tax</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Avg ticket</div>
          <div className="cp-orders-quick__value">{usd(avgTicket)}</div>
          <div className="cp-orders-quick__sub">across open tabs</div>
        </div>
      </section>

      <div className="cp-banner" role="note">
        <span className="cp-banner__icon"><Icon.Info /></span>
        <div>
          <div className="cp-banner__title">Editable tabs</div>
          <p className="cp-banner__body">
            Every order is editable while open — change the table, add or remove items, edit notes for the kitchen.
            Once the customer pays via their table's QR, the order moves to <code>Transactions</code> and is locked.
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>No open orders right now.</h3>
          <Btn variant="primary" onClick={openNew}><Icon.Plus /> Start a new order</Btn>
        </div>
      ) : (
        <div className="cp-menu-stack">
          {sortedSections.map(s => {
            const list = ordersBySection[s.id] || [];
            const isCollapsed = !!collapsed[s.id];
            const sectionTotal = list.reduce((sum, o) => sum + orderTotal(o), 0);
            return (
              <section key={s.id} className="cp-catcard">
                <header className="cp-catcard__header">
                  <button type="button" className="cp-catcard__toggle" onClick={() => toggleCollapsed(s.id)} aria-expanded={!isCollapsed}>
                    <ChevronIcon collapsed={isCollapsed} />
                  </button>
                  <div className="cp-catcard__heading">
                    <div className="cp-catcard__eyebrow">{list.length} open · {usd(sectionTotal)}</div>
                    <h2 className="cp-catcard__title">{s.name}</h2>
                  </div>
                  <div className="cp-catcard__actions">
                    <Btn variant="secondary" onClick={openNew}><Icon.Plus /> New order</Btn>
                  </div>
                </header>
                {!isCollapsed && (
                  <div className="cp-catcard__body">
                    {list.length === 0 ? (
                      <div className="cp-menu__empty cp-menu__empty--lg">
                        <h3>No open orders in {s.name}.</h3>
                        <Btn variant="primary" onClick={openNew}><Icon.Plus /> Start an order here</Btn>
                      </div>
                    ) : (
                      <div className="cp-orders-grid">
                        {list.map(o => <OrderCard key={o.id} order={o} onClick={() => openEdit(o)} />)}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}

          {unsectioned.length > 0 && (
            <section className="cp-catcard">
              <header className="cp-catcard__header">
                <button type="button" className="cp-catcard__toggle" onClick={() => toggleCollapsed('__none')} aria-expanded={!collapsed.__none}>
                  <ChevronIcon collapsed={!!collapsed.__none} />
                </button>
                <div className="cp-catcard__heading">
                  <div className="cp-catcard__eyebrow">{unsectioned.length} open · {usd(unsectioned.reduce((s, o) => s + orderTotal(o), 0))}</div>
                  <h2 className="cp-catcard__title">Unsectioned</h2>
                  <p className="cp-catcard__desc">Orders at tables not assigned to a section.</p>
                </div>
                <div className="cp-catcard__actions">
                  <Btn variant="secondary" onClick={openNew}><Icon.Plus /> New order</Btn>
                </div>
              </header>
              {!collapsed.__none && (
                <div className="cp-catcard__body">
                  <div className="cp-orders-grid">
                    {unsectioned.map(o => <OrderCard key={o.id} order={o} onClick={() => openEdit(o)} />)}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <OrderEditor open={editor.open} mode={editor.mode} initial={editor.initial} onClose={closeEditor} onSubmit={saveOrder} onDelete={requestDelete} />
      <ConfirmDialog open={confirm.open} title={confirm.title} message={confirm.message} danger={confirm.danger} confirmLabel={confirm.confirmLabel} onClose={() => setConfirm({ open: false })} onConfirm={confirm.onConfirm} />
    </>
  );
}
