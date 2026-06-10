import { useState, useEffect, useRef } from 'react';
import { Tabs } from '@/common/tabs';
import { useAuth } from '@/app/context/AuthContext';
import { useAPI } from '@/app/hooks/useAPI';
import { MENU_ROOT } from '@/config/api';
import { MenuBar } from './components/MenuBar';
import { MenuDialog } from './components/MenuDialog';
import { CategoriesTab } from './components/CategoriesTab';
import { ModifiersTab } from './components/ModifiersTab';

function asList(data) {
  if (Array.isArray(data)) return data;
  return data?.content ?? data?.menus ?? [];
}

const mapMenu = m => ({
  id: m.id,
  name: m.name,
  active: m.active !== false,
  branchId: m.branchId ?? m.branch_id ?? null,
  restaurantId: m.restaurantId ?? m.restaurant_id ?? null,
});

// Pick the menu a guest would see: active, preferring a branch match, else branch-less.
function pickDefaultMenu(menus, branchId) {
  const active = menus.filter(m => m.active);
  return (
    active.find(m => m.branchId && m.branchId === branchId) ??
    active.find(m => m.branchId == null) ??
    active[0] ??
    menus[0] ??
    null
  );
}

const TABS = [
  { value: 'categories', label: 'Categories' },
  { value: 'modifiers',  label: 'Modifiers' },
];

export function MenuManagement() {
  const { user } = useAuth();
  const userRef = useRef(user);
  userRef.current = user;

  const { execute: fetchMenus, loading: loadingMenus } = useAPI({ errorMessage: 'Failed to load menus.' });
  const { execute: createMenu, loading: creatingMenu } = useAPI({ successMessage: 'Menu created.', errorMessage: 'Failed to create menu.' });
  const { execute: updateMenu, loading: updatingMenu } = useAPI({ successMessage: 'Menu updated.', errorMessage: 'Failed to update menu.' });

  const [menus, setMenus] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('categories');
  const [menuDialog, setMenuDialog] = useState({ open: false, mode: 'create', initial: null });

  const restaurantId = user?.restaurantId ?? null;

  useEffect(() => {
    const rid = userRef.current?.restaurantId;
    if (!rid) return;
    fetchMenus(`${MENU_ROOT}/restaurants/${rid}/menus`).then(({ data }) => {
      if (!data) return;
      const list = asList(data).map(mapMenu);
      setMenus(list);
      setSelectedId(prev => prev ?? pickDefaultMenu(list, userRef.current?.branchId)?.id ?? null);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveMenu = async data => {
    if (menuDialog.mode === 'edit') {
      const { data: updated, error } = await updateMenu(`${MENU_ROOT}/menus/${data.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: data.name, active: data.active }),
      });
      if (!error) {
        setMenus(ms => ms.map(m => m.id === data.id ? { ...m, ...(updated ? mapMenu(updated) : { name: data.name, active: data.active }) } : m));
        setMenuDialog(d => ({ ...d, open: false }));
      }
      return;
    }

    const rid = userRef.current?.restaurantId;
    const branchId = userRef.current?.branchId ?? null;
    const { data: created } = await createMenu(`${MENU_ROOT}/menus`, {
      method: 'POST',
      body: JSON.stringify({ restaurantId: rid, branchId, name: data.name, active: data.active }),
    });
    if (created) {
      const menu = mapMenu(created);
      setMenus(ms => [...ms, menu]);
      setSelectedId(menu.id);
      setMenuDialog(d => ({ ...d, open: false }));
    }
  };

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Menu Management</h1>
          <div className="cp-dash__sub">Manage menus, categories, items and modifiers.</div>
        </div>
      </header>

      <MenuBar
        menus={menus}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onNew={() => setMenuDialog({ open: true, mode: 'create', initial: null })}
        onEdit={menu => setMenuDialog({ open: true, mode: 'edit', initial: menu })}
        loading={loadingMenus}
      />

      <Tabs value={tab} onChange={setTab} items={TABS} />

      <div style={{ marginTop: 'var(--space-6)' }}>
        {tab === 'categories'
          ? <CategoriesTab menuId={selectedId} restaurantId={restaurantId} />
          : <ModifiersTab restaurantId={restaurantId} />}
      </div>

      <MenuDialog
        open={menuDialog.open}
        mode={menuDialog.mode}
        initial={menuDialog.initial}
        onClose={() => setMenuDialog(d => ({ ...d, open: false }))}
        onSubmit={saveMenu}
        loading={creatingMenu || updatingMenu}
      />
    </>
  );
}
