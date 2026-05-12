import { useState, useMemo, useEffect } from 'react';
import { AdminIcon } from '../../common/icon';
import { Field } from '../../common/field';
import { Input } from '../../common/input';
import { Textarea } from '../../common/textarea';
import { Switch } from '../../common/switch';
import { Modal } from '../../common/modal';

const SEED_CATEGORIES = [
  { id: 'c_starters', name: 'Starters',  description: 'Small plates and shared bites to start.', order: 1 },
  { id: 'c_pasta',    name: 'Pasta',     description: 'House-made daily.',                        order: 2 },
  { id: 'c_mains',    name: 'Mains',     description: 'From the wood-fire grill.',                order: 3 },
  { id: 'c_dessert',  name: 'Dessert',   description: '',                                         order: 4 },
  { id: 'c_drinks',   name: 'Drinks',    description: 'Wines, beer and zero-proof.',              order: 5 },
];

const SEED_ITEMS = [
  { id: 'i_1',  categoryId: 'c_starters', name: 'Burrata, peach & basil',  description: 'Puglian burrata, white peach, basil oil, sourdough crisp.',  price: 16.0, order: 1, available: true },
  { id: 'i_2',  categoryId: 'c_starters', name: 'Tuna crudo',               description: 'Yellowfin, fennel pollen, citrus, olive oil.',               price: 18.0, order: 2, available: true },
  { id: 'i_3',  categoryId: 'c_starters', name: 'Focaccia & olives',        description: 'Castelvetrano olives, rosemary focaccia, salted butter.',     price: 9.0,  order: 3, available: false },
  { id: 'i_4',  categoryId: 'c_pasta',    name: 'Cacio e pepe',             description: 'Tonnarelli, pecorino romano, black pepper.',                  price: 22.0, order: 1, available: true },
  { id: 'i_5',  categoryId: 'c_pasta',    name: 'Tagliatelle al ragù',      description: 'Slow-cooked beef and pork ragù, parmigiano.',                 price: 24.0, order: 2, available: true },
  { id: 'i_6',  categoryId: 'c_pasta',    name: 'Lobster ravioli',          description: 'Maine lobster, mascarpone, brown butter, tarragon.',          price: 32.0, order: 3, available: true },
  { id: 'i_7',  categoryId: 'c_mains',    name: 'Bistecca fiorentina',      description: '32oz dry-aged porterhouse, rosemary, lemon. For two.',        price: 96.0, order: 1, available: true },
  { id: 'i_8',  categoryId: 'c_mains',    name: 'Branzino al sale',         description: 'Whole salt-baked branzino, salsa verde.',                     price: 42.0, order: 2, available: true },
  { id: 'i_9',  categoryId: 'c_mains',    name: 'Pollo al mattone',         description: 'Brick-pressed half chicken, charred lemon.',                  price: 28.0, order: 3, available: true },
  { id: 'i_10', categoryId: 'c_dessert',  name: 'Tiramisù',                 description: 'Mascarpone, savoiardi, espresso, cocoa.',                     price: 12.0, order: 1, available: true },
  { id: 'i_11', categoryId: 'c_dessert',  name: 'Olive oil cake',           description: 'Citrus olive oil cake, crème fraîche, candied orange.',       price: 11.0, order: 2, available: true },
  { id: 'i_12', categoryId: 'c_drinks',   name: 'Aperol Spritz',            description: 'Aperol, prosecco, soda, orange.',                             price: 14.0, order: 1, available: true },
  { id: 'i_13', categoryId: 'c_drinks',   name: 'Negroni',                  description: 'Gin, Campari, sweet vermouth.',                               price: 15.0, order: 2, available: true },
  { id: 'i_14', categoryId: 'c_drinks',   name: 'House red — Chianti',      description: 'Glass / bottle.',                                             price: 13.0, order: 3, available: true },
];

const newId = p => `${p}_${Math.random().toString(36).slice(2, 8)}`;
const byOrder = (a, b) => a.order - b.order || a.name.localeCompare(b.name);
const usd = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

function Btn({ variant = 'primary', size, block, disabled, onClick, children, type = 'button' }) {
  const cls = ['cp-btn', `cp-btn--${variant}`, size === 'lg' && 'cp-btn--lg', block && 'cp-btn--block']
    .filter(Boolean).join(' ');
  return <button type={type} className={cls} disabled={disabled} onClick={onClick}>{children}</button>;
}

function CategoryDialog({ open, mode, initial, nextOrder, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [order, setOrder] = useState(1);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setDescription(initial?.description || '');
    setOrder(initial?.order ?? nextOrder ?? 1);
    setTouched(false);
  }, [open, initial, nextOrder]);

  const nameError = touched && !name.trim() ? 'Name is required' : '';

  const submit = e => {
    e.preventDefault();
    setTouched(true);
    if (!name.trim()) return;
    onSubmit({ ...(initial || {}), name: name.trim(), description: description.trim(), order: Number(order) || 1 });
  };

  return (
    <Modal
      open={open} onClose={onClose}
      title={mode === 'edit' ? 'Edit category' : 'New category'}
      subtitle={mode === 'edit' ? 'Update how this section appears on the menu.' : 'Add a new section to your menu.'}
      footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={submit}>{mode === 'edit' ? 'Save changes' : 'Create category'}</Btn></>}
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Category name" htmlFor="cat-name" error={nameError}>
          <Input id="cat-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. Starters" autoFocus error={nameError} />
        </Field>
        <Field label="Description (optional)" htmlFor="cat-desc" hint="Shown under the section heading on your menu.">
          <Textarea id="cat-desc" value={description} onChange={e => setDescription(e.target.value)} placeholder="A short blurb for guests…" rows={3} />
        </Field>
        <Field label="Display order" htmlFor="cat-order" hint="Lower numbers appear first.">
          <Input id="cat-order" type="number" min={1} value={order} onChange={e => setOrder(e.target.value)} style={{ maxWidth: 120 }} />
        </Field>
      </form>
    </Modal>
  );
}

function ItemDialog({ open, mode, initial, categories, defaultCategoryId, nextOrder, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [order, setOrder] = useState(1);
  const [available, setAvailable] = useState(true);
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setCategoryId(initial?.categoryId || defaultCategoryId || categories[0]?.id || '');
    setDescription(initial?.description || '');
    setPrice(initial ? String(initial.price.toFixed(2)) : '');
    setOrder(initial?.order ?? nextOrder ?? 1);
    setAvailable(initial?.available ?? true);
    setTouched({});
  }, [open, initial, defaultCategoryId, nextOrder]);

  const nameError  = touched.name  && !name.trim() ? 'Name is required' : '';
  const priceError = touched.price && (price === '' || isNaN(Number(price)) || Number(price) < 0) ? 'Enter a valid price' : '';
  const catError   = touched.cat   && !categoryId ? 'Choose a category' : '';

  const submit = e => {
    e.preventDefault();
    setTouched({ name: true, price: true, cat: true });
    if (!name.trim() || !categoryId || price === '' || isNaN(Number(price))) return;
    onSubmit({ ...(initial || {}), name: name.trim(), categoryId, description: description.trim(), price: Number(price), order: Number(order) || 1, available });
  };

  return (
    <Modal
      open={open} onClose={onClose} size="lg"
      title={mode === 'edit' ? 'Edit menu item' : 'New menu item'}
      subtitle={mode === 'edit' ? 'Update details for this item.' : 'Add a dish, drink or anything you sell.'}
      footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={submit}>{mode === 'edit' ? 'Save changes' : 'Create item'}</Btn></>}
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <div className="cp-grid-2">
          <Field label="Item name" htmlFor="item-name" error={nameError}>
            <Input id="item-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => setTouched(t => ({ ...t, name: true }))} placeholder="e.g. Margherita pizza" autoFocus error={nameError} />
          </Field>
          <Field label="Category" htmlFor="item-cat" error={catError}>
            <select id="item-cat" className="cp-input cp-select" value={categoryId} onChange={e => setCategoryId(e.target.value)} onBlur={() => setTouched(t => ({ ...t, cat: true }))} aria-invalid={catError ? 'true' : undefined}>
              {categories.length === 0 && <option value="">No categories yet</option>}
              {[...categories].sort(byOrder).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Description" htmlFor="item-desc" hint="Optional. A line or two helps guests choose.">
          <Textarea id="item-desc" value={description} onChange={e => setDescription(e.target.value)} placeholder="Ingredients, preparation, allergens…" rows={3} />
        </Field>
        <div className="cp-grid-2">
          <Field label="Price (USD)" htmlFor="item-price" error={priceError}>
            <Input id="item-price" type="number" step="0.01" min="0" value={price} onChange={e => setPrice(e.target.value)} onBlur={() => setTouched(t => ({ ...t, price: true }))} placeholder="0.00" error={priceError} />
          </Field>
          <Field label="Display order in category" htmlFor="item-order" hint="Lower numbers appear first.">
            <Input id="item-order" type="number" min={1} value={order} onChange={e => setOrder(e.target.value)} />
          </Field>
        </div>
        <div className="cp-availability">
          <div>
            <div className="cp-availability__title">Available</div>
            <div className="cp-availability__sub">Turn off to 86 this item — it stays on the menu but guests can't order it.</div>
          </div>
          <Switch id="item-available" checked={available} onChange={setAvailable} />
        </div>
      </form>
    </Modal>
  );
}

function ConfirmDialog({ open, title, message, danger, confirmLabel = 'Delete', onClose, onConfirm }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" onClick={onConfirm}
            style={danger ? { background: 'linear-gradient(135deg,#ef4444,#dc2626)', boxShadow: '0 10px 30px rgba(239,68,68,0.3)' } : undefined}>
            {confirmLabel}
          </Btn>
        </>
      }
    >
      <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: 0 }}>{message}</p>
    </Modal>
  );
}

export function MenuManagement() {
  const [categories, setCategories] = useState(SEED_CATEGORIES);
  const [items, setItems] = useState(SEED_ITEMS);
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState({});
  const [catDialog, setCatDialog] = useState({ open: false, mode: 'create', initial: null });
  const [itemDialog, setItemDialog] = useState({ open: false, mode: 'create', initial: null, defaultCategoryId: null });
  const [confirm, setConfirm] = useState({ open: false });

  const sortedCategories = useMemo(() => [...categories].sort(byOrder), [categories]);

  const itemsByCat = useMemo(() => {
    const m = {};
    const q = search.trim().toLowerCase();
    for (const c of categories) m[c.id] = [];
    for (const i of items) {
      if (q && !i.name.toLowerCase().includes(q) && !i.description.toLowerCase().includes(q)) continue;
      (m[i.categoryId] = m[i.categoryId] || []).push(i);
    }
    for (const k of Object.keys(m)) m[k].sort(byOrder);
    return m;
  }, [items, categories, search]);

  const itemCountByCat = useMemo(() => {
    const m = {};
    for (const i of items) m[i.categoryId] = (m[i.categoryId] || 0) + 1;
    return m;
  }, [items]);

  const toggleCollapsed = id => setCollapsed(c => ({ ...c, [id]: !c[id] }));

  const openNewCategory  = () => setCatDialog({ open: true, mode: 'create', initial: null });
  const openEditCategory = cat => setCatDialog({ open: true, mode: 'edit', initial: cat });
  const closeCategory    = () => setCatDialog(d => ({ ...d, open: false }));
  const saveCategory = data => {
    if (catDialog.mode === 'edit') setCategories(cs => cs.map(c => c.id === data.id ? { ...c, ...data } : c));
    else setCategories(cs => [...cs, { ...data, id: newId('c') }]);
    closeCategory();
  };
  const requestDeleteCategory = cat => {
    const count = itemCountByCat[cat.id] || 0;
    setConfirm({
      open: true,
      title: `Delete "${cat.name}"?`,
      message: count > 0 ? `This category contains ${count} item${count === 1 ? '' : 's'}. Deleting it will also remove every item in it. This cannot be undone.` : 'This category will be removed from your menu. This cannot be undone.',
      danger: true, confirmLabel: 'Delete category',
      onConfirm: () => {
        setItems(is => is.filter(i => i.categoryId !== cat.id));
        setCategories(cs => cs.filter(c => c.id !== cat.id));
        setConfirm({ open: false });
      },
    });
  };

  const openNewItem  = categoryId => setItemDialog({ open: true, mode: 'create', initial: null, defaultCategoryId: categoryId });
  const openEditItem = item => setItemDialog({ open: true, mode: 'edit', initial: item });
  const closeItem    = () => setItemDialog(d => ({ ...d, open: false }));
  const saveItem = data => {
    if (itemDialog.mode === 'edit') setItems(is => is.map(i => i.id === data.id ? { ...i, ...data } : i));
    else setItems(is => [...is, { ...data, id: newId('i') }]);
    closeItem();
  };
  const requestDeleteItem = item => {
    setConfirm({
      open: true, title: `Delete "${item.name}"?`,
      message: 'This item will be removed from your menu. This cannot be undone.',
      danger: true, confirmLabel: 'Delete item',
      onConfirm: () => { setItems(is => is.filter(i => i.id !== item.id)); setConfirm({ open: false }); },
    });
  };
  const toggleAvailable = (item, value) => setItems(is => is.map(i => i.id === item.id ? { ...i, available: value } : i));

  const nextCatOrder = (sortedCategories[sortedCategories.length - 1]?.order || 0) + 1;
  const nextItemOrderFor = catId => { const list = itemsByCat[catId] || []; return (list[list.length - 1]?.order || 0) + 1; };

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Menu Management</h1>
          <div className="cp-dash__sub">{categories.length} categor{categories.length === 1 ? 'y' : 'ies'} · {items.length} items</div>
        </div>
        <div className="cp-menu__items-actions">
          <div className="cp-menu__search">
            <AdminIcon.Search />
            <input type="search" placeholder="Search all items…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search items" />
          </div>
          <Btn variant="primary" onClick={openNewCategory}><AdminIcon.Plus /> New category</Btn>
        </div>
      </header>

      {sortedCategories.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>No categories yet.</h3>
          <Btn variant="primary" onClick={openNewCategory}><AdminIcon.Plus /> Create your first category</Btn>
        </div>
      ) : (
        <div className="cp-menu-stack">
          {sortedCategories.map(c => {
            const list = itemsByCat[c.id] || [];
            const isCollapsed = !!collapsed[c.id];
            return (
              <section key={c.id} className="cp-catcard">
                <header className="cp-catcard__header">
                  <button type="button" className="cp-catcard__toggle" onClick={() => toggleCollapsed(c.id)} aria-expanded={!isCollapsed} aria-label={isCollapsed ? 'Expand' : 'Collapse'}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isCollapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 160ms' }}>
                      <path d="m6 9 6 6 6-6"/>
                    </svg>
                  </button>
                  <div className="cp-catcard__heading">
                    <div className="cp-catcard__eyebrow">Order {c.order} · {itemCountByCat[c.id] || 0} item{(itemCountByCat[c.id] || 0) === 1 ? '' : 's'}</div>
                    <h2 className="cp-catcard__title">{c.name}</h2>
                    {c.description && <p className="cp-catcard__desc">{c.description}</p>}
                  </div>
                  <div className="cp-catcard__actions">
                    <Btn variant="secondary" onClick={() => openNewItem(c.id)}><AdminIcon.Plus /> New item</Btn>
                    <button type="button" className="cp-iconbtn" onClick={() => openEditCategory(c)} aria-label={`Edit ${c.name}`}><AdminIcon.Edit /></button>
                    <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => requestDeleteCategory(c)} aria-label={`Delete ${c.name}`}><AdminIcon.Trash /></button>
                  </div>
                </header>

                {!isCollapsed && (
                  <div className="cp-catcard__body">
                    {list.length === 0 ? (
                      <div className="cp-menu__empty cp-menu__empty--lg">
                        <h3>{search ? 'No matching items in this category.' : `No items in ${c.name} yet.`}</h3>
                        {!search && <Btn variant="primary" onClick={() => openNewItem(c.id)}><AdminIcon.Plus /> Add the first item</Btn>}
                      </div>
                    ) : (
                      <table className="cp-menu__table">
                        <thead>
                          <tr>
                            <th style={{ width: 56 }}>#</th>
                            <th>Item</th>
                            <th style={{ width: 120, textAlign: 'right' }}>Price</th>
                            <th style={{ width: 130 }}>Available</th>
                            <th style={{ width: 100, textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {list.map(it => (
                            <tr key={it.id} className={!it.available ? 'cp-menu__row--off' : ''}>
                              <td className="cp-mono cp-menu__order-cell">{it.order}</td>
                              <td>
                                <div className="cp-menu__item-name">{it.name}</div>
                                {it.description && <div className="cp-menu__item-desc">{it.description}</div>}
                              </td>
                              <td className="num cp-menu__price">{usd(it.price)}</td>
                              <td><Switch checked={it.available} onChange={v => toggleAvailable(it, v)} id={`av-${it.id}`} /></td>
                              <td>
                                <div className="cp-menu__row-actions">
                                  <button type="button" className="cp-iconbtn" onClick={() => openEditItem(it)} aria-label={`Edit ${it.name}`}><AdminIcon.Edit /></button>
                                  <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => requestDeleteItem(it)} aria-label={`Delete ${it.name}`}><AdminIcon.Trash /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <CategoryDialog open={catDialog.open} mode={catDialog.mode} initial={catDialog.initial} nextOrder={nextCatOrder} onClose={closeCategory} onSubmit={saveCategory} />
      <ItemDialog open={itemDialog.open} mode={itemDialog.mode} initial={itemDialog.initial} categories={categories} defaultCategoryId={itemDialog.defaultCategoryId} nextOrder={nextItemOrderFor(itemDialog.defaultCategoryId || itemDialog.initial?.categoryId)} onClose={closeItem} onSubmit={saveItem} />
      <ConfirmDialog open={confirm.open} title={confirm.title} message={confirm.message} danger={confirm.danger} confirmLabel={confirm.confirmLabel} onClose={() => setConfirm({ open: false })} onConfirm={confirm.onConfirm} />
    </>
  );
}
