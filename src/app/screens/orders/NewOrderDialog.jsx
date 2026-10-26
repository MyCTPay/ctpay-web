import { useState, useMemo, useEffect, useCallback } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { useAuth } from '@/app/context/AuthContext';
import { useAPI } from '@/app/hooks/useAPI';
import { MENU_ROOT, ORDER_ROOT } from '@/config/api';

const Icon = AdminIcon;

/* ---- Helpers ---- */
const newId  = (p) => `${p}_${Math.random().toString(36).slice(2, 8)}`;
const usd    = (n) => (Number(n) || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const money4 = (n) => (Number(n) || 0).toFixed(4); // API wants strings like "12.9900"
const byOrder = (a, b) => (a.order - b.order) || (a.name || '').localeCompare(b.name || '');

function asList(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const k of keys) if (Array.isArray(data?.[k])) return data[k];
  return data?.content ?? [];
}

const mapItem  = (i, categoryId) => ({
  id:        i.id,
  name:      i.name,
  unitPrice: Number(i.basePrice ?? 0),
  available: i.available !== false,
  currency:  i.currency ?? 'USD',
  categoryId,
});
const mapGroup = (g) => ({
  id:            g.id,
  name:          g.name,
  minSelections: Number(g.minSelections ?? 0),
  maxSelections: Number(g.maxSelections ?? 1),
  modifiers:     (g.modifiers ?? []).map(m => ({ id: m.id, name: m.name, priceDelta: Number(m.priceDelta ?? 0) })),
});

function Btn({ variant = 'primary', children, style, ...rest }) {
  return (
    <button type="button" className={`cp-btn cp-btn--${variant}`} style={style} {...rest}>
      {children}
    </button>
  );
}

const lineUnitWithMods = (l) =>
  l.unitPrice + l.modifiers.reduce((s, m) => s + m.priceDelta * (m.quantity ?? 1), 0);
const lineTotal = (l) => lineUnitWithMods(l) * l.quantity;

// Convert an existing (normalised) order item into an editable line.
const orderItemToLine = (i) => ({
  lineId:     newId('li'),
  menuItemId: i.menuItemId,
  name:       i.name,
  unitPrice:  Number(i.unitPrice ?? 0),
  currency:   i.currency ?? 'USD',
  quantity:   Number(i.quantity ?? 1),
  notes:      i.notes ?? '',
  modifiers:  (i.modifiers ?? []).map(m => ({
    modifierId: m.modifierId ?? m.id,
    name:       m.name,
    priceDelta: Number(m.priceDelta ?? 0),
    quantity:   Number(m.quantity ?? 1),
  })),
});

function selectionSummary(g) {
  const req = g.minSelections >= 1 ? `Required · min ${g.minSelections}` : 'Optional';
  const sel = g.maxSelections > 1  ? `Choose up to ${g.maxSelections}` : 'Choose one';
  return `${req} · ${sel}`;
}

/* ---- Item customisation (modifiers, qty, notes) ---- */
function ItemConfigDialog({ open, item, groups, onClose, onAdd }) {
  const [selected, setSelected] = useState({}); // groupId -> [modifierId]
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes]       = useState('');
  const [touched, setTouched]   = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelected({});
    setQuantity(1);
    setNotes('');
    setTouched(false);
  }, [open, item]);

  const toggle = (group, modifierId) => {
    setSelected(prev => {
      const current = prev[group.id] ?? [];
      const has = current.includes(modifierId);
      if (group.maxSelections <= 1) {
        // single-select: toggle off if re-clicked (only when optional), else replace
        if (has) return { ...prev, [group.id]: group.minSelections >= 1 ? current : [] };
        return { ...prev, [group.id]: [modifierId] };
      }
      // multi-select: toggle, capped at maxSelections
      if (has) return { ...prev, [group.id]: current.filter(id => id !== modifierId) };
      if (current.length >= group.maxSelections) return prev;
      return { ...prev, [group.id]: [...current, modifierId] };
    });
  };

  const groupError = (g) => ((selected[g.id]?.length ?? 0) < g.minSelections);
  const isValid = groups.every(g => !groupError(g));

  const selectedModifiers = useMemo(() => {
    const out = [];
    for (const g of groups) {
      for (const id of selected[g.id] ?? []) {
        const m = g.modifiers.find(x => x.id === id);
        if (m) out.push({ modifierId: m.id, name: m.name, priceDelta: m.priceDelta, quantity: 1 });
      }
    }
    return out;
  }, [groups, selected]);

  const previewLine = { unitPrice: item?.unitPrice ?? 0, quantity, modifiers: selectedModifiers };

  const submit = () => {
    setTouched(true);
    if (!isValid || quantity < 1) return;
    onAdd({
      lineId:     newId('li'),
      menuItemId: item.id,
      name:       item.name,
      unitPrice:  item.unitPrice,
      currency:   item.currency,
      quantity,
      notes:      notes.trim(),
      modifiers:  selectedModifiers,
    });
  };

  if (!item) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={`Customise — ${item.name}`}
      subtitle={`${usd(item.unitPrice)} base${groups.length ? ` · ${groups.length} option group${groups.length === 1 ? '' : 's'}` : ''}`}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" onClick={submit} disabled={!isValid || quantity < 1}>
            Add — {usd(lineTotal(previewLine))}
          </Btn>
        </>
      }
    >
      <div className="cp-stack cp-stack-5">
        {groups.map(g => {
          const err = touched && groupError(g);
          return (
            <div key={g.id} className="cp-omodgroup">
              <div className="cp-omodgroup__head">
                <div className="cp-omodgroup__name">{g.name}</div>
                <div className={`cp-omodgroup__rule${err ? ' cp-omodgroup__rule--error' : ''}`}>
                  {err ? `Select at least ${g.minSelections}` : selectionSummary(g)}
                </div>
              </div>
              <div className="cp-omodgroup__opts">
                {g.modifiers.length === 0 ? (
                  <div className="cp-omod cp-omod--empty">No options in this group.</div>
                ) : g.modifiers.map(m => {
                  const checked = (selected[g.id] ?? []).includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`cp-omod${checked ? ' cp-omod--on' : ''}`}
                      onClick={() => toggle(g, m.id)}
                      aria-pressed={checked}
                    >
                      <span className={`cp-omod__mark cp-omod__mark--${g.maxSelections > 1 ? 'box' : 'radio'}`}>
                        {checked && <Icon.Check />}
                      </span>
                      <span className="cp-omod__name">{m.name}</span>
                      <span className="cp-omod__price">
                        {m.priceDelta === 0 ? 'Free' : `+${usd(m.priceDelta)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="cp-omodgroup">
          <div className="cp-omodgroup__head">
            <div className="cp-omodgroup__name">Quantity</div>
          </div>
          <div className="cp-lineitem__qty" style={{ width: 'fit-content' }}>
            <button type="button" className="cp-lineitem__qtybtn" onClick={() => setQuantity(q => Math.max(1, q - 1))} aria-label="Decrease quantity">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14"/></svg>
            </button>
            <span className="cp-lineitem__qtyval">{quantity}</span>
            <button type="button" className="cp-lineitem__qtybtn" onClick={() => setQuantity(q => q + 1)} aria-label="Increase quantity">
              <Icon.Plus />
            </button>
          </div>
        </div>

        <div className="cp-omodgroup">
          <div className="cp-omodgroup__head">
            <div className="cp-omodgroup__name">Notes</div>
          </div>
          <textarea
            className="cp-lineitem__notes"
            rows={2}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Allergies, prep, special requests…"
          />
        </div>
      </div>
    </Modal>
  );
}

/* ---- New / edit order ---- */
export function NewOrderDialog({ open, order = null, tables = [], sections = [], onClose, onSaved }) {
  const { user } = useAuth();
  const restaurantId = user?.restaurantId ?? null;
  const branchId     = user?.branchId ?? null;
  const isEdit = !!order;

  const { execute: fetchMenus }      = useAPI({ errorMessage: 'Failed to load menus.' });
  const { execute: fetchCategories } = useAPI({ errorMessage: 'Failed to load menu items.' });
  const { execute: fetchGroups }     = useAPI({ errorMessage: 'Failed to load modifier groups.' });
  const { execute: fetchItemGroups } = useAPI({ errorMessage: 'Failed to load item options.' });
  const { execute: createOrder, loading: creating } =
    useAPI({ successMessage: 'Order created.', errorMessage: 'Failed to create order.' });
  const { execute: updateOrder, loading: updating } =
    useAPI({ successMessage: 'Order updated.', errorMessage: 'Failed to update order.' });
  const saving = creating || updating;

  const [loading, setLoading]     = useState(false);
  const [tableId, setTableId]     = useState('');
  const [categories, setCategories] = useState([]);
  const [items, setItems]         = useState([]);
  const [groupsById, setGroupsById] = useState({});
  const [search, setSearch]       = useState('');
  const [lines, setLines]         = useState([]);
  const [loadingItemId, setLoadingItemId] = useState(null);
  const [config, setConfig]       = useState({ open: false, item: null, groups: [] });

  const pickDefaultMenu = useCallback((menus) => {
    const active = menus.filter(m => m.active !== false);
    return (
      active.find(m => (m.branchId ?? m.branch_id) === branchId) ??
      active.find(m => (m.branchId ?? m.branch_id) == null) ??
      active[0] ?? menus[0] ?? null
    );
  }, [branchId]);

  // Load menu items + modifier groups whenever the dialog opens.
  useEffect(() => {
    if (!open) {
      setCategories([]); setItems([]); setGroupsById({});
      setSearch(''); setLines([]); setTableId('');
      setConfig({ open: false, item: null, groups: [] });
      return;
    }
    // Prefill fields when editing an existing order.
    setLines(order ? (order.items ?? []).map(orderItemToLine) : []);
    setTableId(order?.tableId ? String(order.tableId) : '');
    if (!restaurantId) return;
    let cancelled = false;
    setLoading(true);

    (async () => {
      const [{ data: menusData }, { data: groupsData }] = await Promise.all([
        fetchMenus(`${MENU_ROOT}/restaurants/${restaurantId}/menus`),
        fetchGroups(`${MENU_ROOT}/restaurants/${restaurantId}/modifier-groups`),
      ]);
      if (cancelled) return;

      const groupMap = {};
      for (const g of asList(groupsData, ['modifierGroups']).map(mapGroup)) groupMap[g.id] = g;
      setGroupsById(groupMap);

      const menu = pickDefaultMenu(asList(menusData, ['menus']));
      if (!menu) { setLoading(false); return; }

      const { data: catsData } = await fetchCategories(`${MENU_ROOT}/menus/${menu.id}/categories`);
      if (cancelled) return;

      const rawCats = asList(catsData, ['categories']);
      setCategories(rawCats.map(c => ({ id: c.id, name: c.name, order: c.sortOrder ?? c.order ?? 0 })));
      setItems(rawCats.flatMap(c => asList(c.items, []).map(i => mapItem(i, c.id))));
      setLoading(false);
    })();

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, restaurantId, order?.id]);

  const groupedMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...categories].sort(byOrder).map(c => ({
      ...c,
      items: items
        .filter(i => i.categoryId === c.id)
        .filter(i => !q || i.name.toLowerCase().includes(q))
        .sort((a, b) => a.name.localeCompare(b.name)),
    })).filter(c => c.items.length > 0);
  }, [categories, items, search]);

  const addLine = (line) => {
    setLines(ls => [...ls, line]);
    setConfig({ open: false, item: null, groups: [] });
  };

  const onPickItem = async (item) => {
    if (!item.available) return;
    setLoadingItemId(item.id);
    const { data } = await fetchItemGroups(`${MENU_ROOT}/items/${item.id}/modifier-groups`);
    setLoadingItemId(null);

    const linked = asList(data, ['modifierGroups'])
      .map(g => groupsById[g.id] ?? mapGroup(g))
      .filter(Boolean);

    if (linked.length > 0) {
      setConfig({ open: true, item, groups: linked });
    } else {
      addLine({
        lineId: newId('li'), menuItemId: item.id, name: item.name,
        unitPrice: item.unitPrice, currency: item.currency, quantity: 1, notes: '', modifiers: [],
      });
    }
  };

  const incLine = (lineId, delta) =>
    setLines(ls => ls.map(l => l.lineId === lineId ? { ...l, quantity: Math.max(0, l.quantity + delta) } : l).filter(l => l.quantity > 0));
  const setLineNotes = (lineId, notes) =>
    setLines(ls => ls.map(l => l.lineId === lineId ? { ...l, notes } : l));
  const removeLine = (lineId) =>
    setLines(ls => ls.filter(l => l.lineId !== lineId));

  const subtotal = lines.reduce((s, l) => s + lineTotal(l), 0);
  const count    = lines.reduce((s, l) => s + l.quantity, 0);

  const buildItems = () => lines.map(l => ({
    menuItemId:        l.menuItemId,
    itemNameSnapshot:  l.name,
    unitPriceSnapshot: money4(l.unitPrice),
    quantity:          l.quantity,
    notes:             l.notes || '',
    modifiers:         l.modifiers.map(m => ({
      modifierId:           m.modifierId,
      modifierNameSnapshot: m.name,
      priceDeltaSnapshot:   money4(m.priceDelta),
      quantity:             m.quantity ?? 1,
    })),
  }));

  const submit = async () => {
    if (lines.length === 0 || !restaurantId || !tableId) return;
    const tid = tableId;

    if (isEdit) {
      const { data, error } = await updateOrder(`${ORDER_ROOT}/orders/${order.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ tableId: tid, items: buildItems() }),
      });
      if (!error) { onSaved?.(data); onClose?.(); }
      return;
    }

    const { data, error } = await createOrder(`${ORDER_ROOT}/orders`, {
      method: 'POST',
      body: JSON.stringify({ restaurantId, branchId, tableId: tid, items: buildItems() }),
    });
    if (!error) { onSaved?.(data); onClose?.(); }
  };

  // Build grouped table options for the select (sorted sections, then unsectioned).
  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name)),
    [sections],
  );
  const tablesBySection = useMemo(() => {
    const m = { __none: [] };
    for (const s of sections) m[s.id] = [];
    for (const t of tables) {
      const k = t.sectionId || '__none';
      (m[k] = m[k] || []).push(t);
    }
    const byNum = (a, b) => {
      const an = parseInt(a.number, 10), bn = parseInt(b.number, 10);
      return (!isNaN(an) && !isNaN(bn)) ? (an - bn) : String(a.number).localeCompare(String(b.number));
    };
    for (const k of Object.keys(m)) m[k].sort(byNum);
    return m;
  }, [tables, sections]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={isEdit ? `Edit order #${order.number}` : 'New order'}
      subtitle={isEdit ? 'Add or remove items and modifiers, then save.' : 'Add items from the menu, customise modifiers, then send.'}
    >
      <div className="cp-oedit">
        {/* Table selector */}
        {tables.length > 0 && (
          <div className="cp-oedit__topbar">
            <div>
              <label className="cp-oedit__field-label" htmlFor="no-table">Table</label>
              <select
                id="no-table"
                className="cp-input cp-select"
                value={tableId}
                onChange={e => setTableId(e.target.value)}
              >
                <option value="" disabled>Select a table</option>
                {sortedSections.map(s => (
                  <optgroup key={s.id} label={s.name}>
                    {(tablesBySection[s.id] ?? []).map(t => (
                      <option key={t.id} value={String(t.id)}>
                        {t.number}{t.name ? ` — ${t.name}` : ''}
                        {t.capacity ? ` (${t.capacity})` : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
                {(tablesBySection.__none ?? []).length > 0 && (
                  <optgroup label="Unsectioned">
                    {tablesBySection.__none.map(t => (
                      <option key={t.id} value={String(t.id)}>
                        {t.number}{t.name ? ` — ${t.name}` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          </div>
        )}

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
                  {lines.map(l => (
                    <div key={l.lineId} className="cp-lineitem">
                      <div className="cp-lineitem__qty">
                        <button type="button" className="cp-lineitem__qtybtn" onClick={() => incLine(l.lineId, -1)} aria-label="Decrease quantity">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14"/></svg>
                        </button>
                        <span className="cp-lineitem__qtyval">{l.quantity}</span>
                        <button type="button" className="cp-lineitem__qtybtn" onClick={() => incLine(l.lineId, +1)} aria-label="Increase quantity">
                          <Icon.Plus />
                        </button>
                      </div>
                      <div className="cp-lineitem__main">
                        <div className="cp-lineitem__name">{l.name}</div>
                        <div className="cp-lineitem__unit">{usd(l.unitPrice)} each</div>
                        {l.modifiers.length > 0 && (
                          <ul className="cp-lineitem__mods">
                            {l.modifiers.map(m => (
                              <li key={m.modifierId} className="cp-lineitem__mod">
                                <span>{m.name}</span>
                                {m.priceDelta !== 0 && <span className="cp-lineitem__mod-price">+{usd(m.priceDelta)}</span>}
                              </li>
                            ))}
                          </ul>
                        )}
                        <textarea className="cp-lineitem__notes" rows={1} value={l.notes} onChange={e => setLineNotes(l.lineId, e.target.value)} placeholder="Add a note — allergies, prep…" />
                      </div>
                      <div className="cp-lineitem__right">
                        <span className="cp-lineitem__lineprice">{usd(lineTotal(l))}</span>
                        <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => removeLine(l.lineId)} aria-label={`Remove ${l.name}`}>
                          <Icon.Trash />
                        </button>
                      </div>
                    </div>
                  ))}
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
              {loading ? (
                <div className="cp-oedit__pane-empty"><h4>Loading menu…</h4></div>
              ) : groupedMenu.length === 0 ? (
                <div className="cp-oedit__pane-empty">
                  <h4>{search ? 'No matching items' : 'No menu items found'}</h4>
                  <p>{search ? 'Try a different search term.' : 'Add items in Menu Management first.'}</p>
                </div>
              ) : groupedMenu.map(c => (
                <div key={c.id} className="cp-mpick__group">
                  <div className="cp-mpick__group-head">{c.name}</div>
                  <div className="cp-mpick__items">
                    {c.items.map(it => (
                      <button
                        key={it.id}
                        type="button"
                        className="cp-mpick__item"
                        onClick={() => onPickItem(it)}
                        disabled={!it.available || loadingItemId === it.id}
                        title={it.available ? `Add ${it.name}` : `${it.name} — unavailable`}
                      >
                        <span className="cp-mpick__item-name">{it.name}</span>
                        {it.available
                          ? <span className="cp-mpick__item-price">{usd(it.unitPrice)}</span>
                          : <span className="cp-mpick__item-unavail">86'd</span>}
                        <span className="cp-mpick__item-add" aria-hidden="true">
                          {loadingItemId === it.id
                            ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="cp-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                            : <Icon.Plus />}
                        </span>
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
            <div className="cp-oedit__totals-item"><span className="cp-oedit__totals-label">Items</span><span className="cp-oedit__totals-value">{count}</span></div>
            <div className="cp-oedit__totals-item"><span className="cp-oedit__totals-label">Total</span><span className="cp-oedit__totals-value cp-oedit__totals-value--big">{usd(subtotal)}</span></div>
          </div>
          <div className="cp-oedit__actions">
            <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
            <Btn variant="primary" onClick={submit} disabled={lines.length === 0 || !tableId || saving}>
              {isEdit ? (saving ? 'Saving…' : 'Save changes') : (saving ? 'Creating…' : 'Create order')}
            </Btn>
          </div>
        </footer>
      </div>

      <ItemConfigDialog
        open={config.open}
        item={config.item}
        groups={config.groups}
        onClose={() => setConfig({ open: false, item: null, groups: [] })}
        onAdd={addLine}
      />
    </Modal>
  );
}
