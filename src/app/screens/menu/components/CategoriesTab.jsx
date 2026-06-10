import { useState, useMemo, useEffect } from 'react';
import { AdminIcon } from '@/common/icon';
import { Switch } from '@/common/switch';
import { useAPI } from '@/app/hooks/useAPI';
import { MENU_ROOT } from '@/config/api';
import { Btn, byOrder, formatMoney } from './shared';
import { CategoryDialog } from './CategoryDialog';
import { ItemDialog } from './ItemDialog';
import { ItemModifiersDialog } from './ItemModifiersDialog';

function asList(data) {
  if (Array.isArray(data)) return data;
  return data?.content ?? data?.categories ?? data?.items ?? [];
}

export function CategoriesTab({ menuId, restaurantId }) {
  const { execute: fetchCategories, loading: loadingCategories } = useAPI({ errorMessage: 'Failed to load categories.' });
  const { execute: createCategory, loading: creatingCategory }   = useAPI({ successMessage: 'Category created.', errorMessage: 'Failed to create category.' });
  const { execute: createItem, loading: creatingItem }           = useAPI({ successMessage: 'Item created.', errorMessage: 'Failed to create item.' });
  const { execute: updateItem, loading: updatingItem }           = useAPI({ errorMessage: 'Failed to update item.' });

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState({});
  const [catDialog, setCatDialog] = useState({ open: false });
  const [itemDialog, setItemDialog] = useState({ open: false, mode: 'create', initial: null, defaultCategoryId: null });
  const [modGroupDialog, setModGroupDialog] = useState({ open: false, item: null });

  const mapCategory = c => ({ id: c.id, name: c.name, description: c.description ?? '', order: c.sortOrder ?? c.order ?? 0 });
  const mapItem = (i, categoryId) => ({
    id:          i.id,
    name:        i.name,
    description: i.description ?? '',
    basePrice:   Number(i.basePrice ?? 0),
    available:   i.available !== false,
    currency:    i.currency ?? 'USD',
    categoryId,
  });

  // Single fetch: categories now include their items nested inside.
  useEffect(() => {
    if (!menuId) { setCategories([]); setItems([]); return; }
    fetchCategories(`${MENU_ROOT}/menus/${menuId}/categories`)
      .then(({ data }) => {
        if (!data) return;
        const rawCats = asList(data);
        setCategories(rawCats.map(mapCategory));
        setItems(rawCats.flatMap(c => (c.items ?? []).map(i => mapItem(i, c.id))));
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuId]);

  const sortedCategories = useMemo(() => [...categories].sort(byOrder), [categories]);

  const itemsByCat = useMemo(() => {
    const m = {};
    for (const c of categories) m[c.id] = [];
    const q = search.trim().toLowerCase();
    for (const i of items) {
      if (q && !i.name.toLowerCase().includes(q) && !i.description.toLowerCase().includes(q)) continue;
      if (m[i.categoryId]) m[i.categoryId].push(i);
    }
    return m;
  }, [items, categories, search]);

  const countByCat = useMemo(() => {
    const m = {};
    for (const i of items) m[i.categoryId] = (m[i.categoryId] || 0) + 1;
    return m;
  }, [items]);

  const toggleCollapsed = id => setCollapsed(c => ({ ...c, [id]: !c[id] }));
  const nextCatOrder = (sortedCategories[sortedCategories.length - 1]?.order || 0) + 1;

  const saveCategory = async data => {
    const { data: created } = await createCategory(`${MENU_ROOT}/menus/${menuId}/categories`, {
      method: 'POST',
      body: JSON.stringify({ name: data.name, description: data.description, sortOrder: data.sortOrder }),
    });
    if (created) {
      setCategories(cs => [...cs, mapCategory(created)]);
      setCatDialog({ open: false });
    }
  };

  const saveItem = async data => {
    if (itemDialog.mode === 'edit') {
      const { error } = await updateItem(`${MENU_ROOT}/items/${data.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: data.name, description: data.description, basePrice: data.basePrice, available: data.available }),
      });
      if (!error) {
        setItems(is => is.map(i => i.id === data.id
          ? { ...i, name: data.name, description: data.description, basePrice: data.basePrice, available: data.available, categoryId: data.categoryId }
          : i));
        setItemDialog(d => ({ ...d, open: false }));
      }
      return;
    }

    const { data: created } = await createItem(`${MENU_ROOT}/items`, {
      method: 'POST',
      body: JSON.stringify({
        restaurantId,
        name: data.name,
        description: data.description,
        basePrice: data.basePrice,
        currency: 'USD',
        categoryId: data.categoryId,
      }),
    });
    if (created) {
      setItems(is => [...is, mapItem(created, data.categoryId)]);
      setItemDialog(d => ({ ...d, open: false }));
    }
  };

  const toggleAvailable = async (item, value) => {
    setItems(is => is.map(i => i.id === item.id ? { ...i, available: value } : i)); // optimistic
    const { error } = await updateItem(`${MENU_ROOT}/items/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ available: value }),
    });
    if (error) setItems(is => is.map(i => i.id === item.id ? { ...i, available: !value } : i)); // revert
  };

  if (!menuId) {
    return <div className="cp-menu__empty cp-menu__empty--lg"><h3>Select or create a menu to manage its categories.</h3></div>;
  }

  const renderCard = ({ id, name, description, order, list }) => {
    const isCollapsed = !!collapsed[id];
    return (
      <section key={id} className="cp-catcard">
        <header className="cp-catcard__header">
          <button type="button" className="cp-catcard__toggle" onClick={() => toggleCollapsed(id)} aria-expanded={!isCollapsed} aria-label={isCollapsed ? 'Expand' : 'Collapse'}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isCollapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 160ms' }}>
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </button>
          <div className="cp-catcard__heading">
            <div className="cp-catcard__eyebrow">
              {order != null ? `Order ${order} \u00b7 ` : ''}{countByCat[id] || 0} item{(countByCat[id] || 0) === 1 ? '' : 's'}
            </div>
            <h2 className="cp-catcard__title">{name}</h2>
            {description && <p className="cp-catcard__desc">{description}</p>}
          </div>
          <div className="cp-catcard__actions">
            <Btn variant="secondary" onClick={() => setItemDialog({ open: true, mode: 'create', initial: null, defaultCategoryId: id })}>
              <AdminIcon.Plus /> New item
            </Btn>
          </div>
        </header>

        {!isCollapsed && (
          <div className="cp-catcard__body">
            {list.length === 0 ? (
              <div className="cp-menu__empty cp-menu__empty--lg">
                <h3>{search ? 'No matching items here.' : `No items in ${name} yet.`}</h3>
              </div>
            ) : (
              <table className="cp-menu__table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th style={{ width: 140, textAlign: 'right' }}>Base price</th>
                    <th style={{ width: 130 }}>Available</th>
                    <th style={{ width: 110, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map(it => (
                    <tr key={it.id} className={!it.available ? 'cp-menu__row--off' : ''}>
                      <td>
                        <div className="cp-menu__item-name">{it.name}</div>
                        {it.description && <div className="cp-menu__item-desc">{it.description}</div>}
                      </td>
                      <td className="num cp-menu__price">{formatMoney(it.basePrice, it.currency)}</td>
                      <td><Switch checked={it.available} onChange={v => toggleAvailable(it, v)} id={`av-${it.id}`} /></td>
                      <td>
                          <div className="cp-menu__row-actions">
                              <button type="button" className="cp-iconbtn" title="Modifier groups" onClick={() => setModGroupDialog({ open: true, item: it })} aria-label={`Modifier groups for ${it.name}`}><AdminIcon.Layers /></button>
                              <button type="button" className="cp-iconbtn" onClick={() => setItemDialog({ open: true, mode: 'edit', initial: it, defaultCategoryId: null })} aria-label={`Edit ${it.name}`}><AdminIcon.Edit /></button>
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
  };

  return (
    <>
      <div className="cp-row-between" style={{ flexWrap: 'wrap', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
        <div className="cp-dash__sub">{categories.length} categor{categories.length === 1 ? 'y' : 'ies'} · {items.length} items</div>
        <div className="cp-menu__items-actions">
          <div className="cp-menu__search">
            <AdminIcon.Search />
            <input type="search" placeholder="Search items…" value={search} onChange={e => setSearch(e.target.value)} aria-label="Search items" />
          </div>
          <Btn variant="primary" onClick={() => setCatDialog({ open: true })}><AdminIcon.Plus /> New category</Btn>
        </div>
      </div>

      {loadingCategories ? (
        <div className="cp-menu__empty cp-menu__empty--lg"><h3>Loading categories…</h3></div>
      ) : sortedCategories.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>No categories yet.</h3>
          <Btn variant="primary" onClick={() => setCatDialog({ open: true })}><AdminIcon.Plus /> Create your first category</Btn>
        </div>
      ) : (
        <div className="cp-menu-stack">
          {sortedCategories.map(c => renderCard({ ...c, list: itemsByCat[c.id] || [] }))}
        </div>
      )}

      <CategoryDialog open={catDialog.open} nextOrder={nextCatOrder} onClose={() => setCatDialog({ open: false })} onSubmit={saveCategory} loading={creatingCategory} />
      <ItemDialog
        open={itemDialog.open}
        mode={itemDialog.mode}
        initial={itemDialog.initial}
        categories={categories}
        defaultCategoryId={itemDialog.defaultCategoryId}
        onClose={() => setItemDialog(d => ({ ...d, open: false }))}
        onSubmit={saveItem}
        loading={creatingItem || updatingItem}
      />
      <ItemModifiersDialog
        open={modGroupDialog.open}
        item={modGroupDialog.item}
        restaurantId={restaurantId}
        onClose={() => setModGroupDialog({ open: false, item: null })}
      />
    </>
  );
}
