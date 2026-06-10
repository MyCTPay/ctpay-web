import { useState, useMemo, useEffect } from 'react';
import { AdminIcon } from '@/common/icon';
import { useAPI } from '@/app/hooks/useAPI';
import { RESTAURANT_ROOT } from '@/config/api';
import { BranchDialog } from './BranchDialog';
import { CreateRestaurantDialog } from './CreateRestaurantDialog';
import { EditRestaurantDialog } from './EditRestaurantDialog';
import { RestaurantList } from './RestaurantList';
import { RestaurantBtn as Btn } from './RestaurantBtn';
import { normalizeRestaurant, newBranchId } from './restaurantUtils';

const Icon = AdminIcon;

function RestaurantStats({ stats }) {
  return (
    <section className="cp-orders-quick">
      <div className="cp-orders-quick__item">
        <div className="cp-orders-quick__label">Total</div>
        <div className="cp-orders-quick__value">{stats.total}</div>
        <div className="cp-orders-quick__sub">restaurants</div>
      </div>
      <div className="cp-orders-quick__item">
        <div className="cp-orders-quick__label">Active</div>
        <div className="cp-orders-quick__value" style={{ color: '#4ade80' }}>{stats.active}</div>
        <div className="cp-orders-quick__sub">live &amp; operational</div>
      </div>
      <div className="cp-orders-quick__item">
        <div className="cp-orders-quick__label">Inactive</div>
        <div className="cp-orders-quick__value" style={{ color: '#94a3b8' }}>{stats.inactive}</div>
        <div className="cp-orders-quick__sub">not operational</div>
      </div>
      <div className="cp-orders-quick__item">
        <div className="cp-orders-quick__label">Suspended</div>
        <div className="cp-orders-quick__value" style={{ color: '#ff8585' }}>{stats.suspended}</div>
        <div className="cp-orders-quick__sub">access restricted</div>
      </div>
    </section>
  );
}

function RestaurantSearchToolbar({ search, onSearchChange }) {
  return (
    <div className="cp-txn-toolbar">
      <div className="cp-txn-toolbar__left" />
      <div className="cp-txn-toolbar__right">
        <div className="cp-menu__search">
          <Icon.Search />
          <input
            type="search"
            placeholder="Search name, slug, status…"
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            aria-label="Search restaurants"
          />
        </div>
      </div>
    </div>
  );
}

export function RestaurantManagement() {
  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch]           = useState('');
  const [createOpen, setCreateOpen]   = useState(false);
  const [editDialog, setEditDialog]   = useState({ open: false, initial: null });
  const [postCreate, setPostCreate]   = useState({ open: false, restaurant: null });

  const { execute: fetchRestaurants, loading: loadingRestaurants } = useAPI({
    errorMessage: 'Failed to load restaurants.',
  });

  const { execute: createPostBranch, loading: postBranchLoading } = useAPI({
    successMessage: 'Branch added successfully.',
    errorMessage:   'Failed to add branch.',
  });

  useEffect(() => {
    fetchRestaurants(`${RESTAURANT_ROOT}/restaurants`).then(({ data }) => {
      if (!data) return;
      const list = Array.isArray(data) ? data : (data.content ?? data.data ?? []);
      setRestaurants(list.map(normalizeRestaurant));
    });
  }, []);

  const existingSlugs = useMemo(() => restaurants.map(r => r.slug), [restaurants]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter(r =>
      [r.name, r.slug, r.status].join(' ').toLowerCase().includes(q)
    );
  }, [restaurants, search]);

  const stats = useMemo(() => ({
    total:     restaurants.length,
    active:    restaurants.filter(r => r.status === 'active').length,
    inactive:  restaurants.filter(r => r.status === 'inactive').length,
    suspended: restaurants.filter(r => r.status === 'suspended').length,
  }), [restaurants]);

  const handleCreated = restaurant => {
    setRestaurants(rs => [restaurant, ...rs]);
    setCreateOpen(false);
    setPostCreate({ open: true, restaurant });
  };

  const handleEdited = (form) => {
    setRestaurants(rs => rs.map(r => r.id === editDialog.initial.id ? { ...r, ...form } : r));
    setEditDialog({ open: false, initial: null });
  };

  const handlePostCreateBranch = async branchForm => {
    const { data } = await createPostBranch(`${RESTAURANT_ROOT}/restaurants/${postCreate.restaurant.id}/branches`, {
      method: 'POST',
      body: JSON.stringify({
        name:       branchForm.name,
        address:    branchForm.address,
        phone:      branchForm.phone,
        status:     branchForm.status.toUpperCase(),
        cuisine:    branchForm.cuisine,
        ownerEmail: branchForm.ownerEmail,
        ownerName:  branchForm.ownerName,
      }),
    });

    if (data) {
      const branch = { ...branchForm, id: data.id ?? newBranchId() };
      setRestaurants(rs => rs.map(r =>
        r.id === postCreate.restaurant.id
          ? {
              ...r,
              branches:    [...r.branches, branch],
              branchCount: (r.branchCount ?? r.branches?.length ?? 0) + 1,
            }
          : r
      ));
      setPostCreate({ open: false, restaurant: null });
    }
  };

  const openEdit = r => setEditDialog({ open: true, initial: r });

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Restaurants</h1>
          <div className="cp-dash__sub">{stats.total} total · {stats.active} active · {stats.suspended} suspended</div>
        </div>
        <Btn variant="primary" onClick={() => setCreateOpen(true)}><Icon.Plus /> New restaurant</Btn>
      </header>

      <RestaurantStats stats={stats} />

      <RestaurantSearchToolbar search={search} onSearchChange={setSearch} />

      <RestaurantList
        loading={loadingRestaurants}
        filtered={filtered}
        search={search}
        onOpenCreate={() => setCreateOpen(true)}
        onEdit={openEdit}
      />

      <CreateRestaurantDialog
        open={createOpen}
        existingSlugs={existingSlugs}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <EditRestaurantDialog
        open={editDialog.open}
        initial={editDialog.initial}
        existingSlugs={existingSlugs}
        onClose={() => setEditDialog({ open: false, initial: null })}
        onSaved={handleEdited}
      />

      <BranchDialog
        open={postCreate.open}
        mode="create"
        initial={null}
        subtitle={postCreate.restaurant ? `Add the first branch for ${postCreate.restaurant.name}.` : undefined}
        skipLabel="Skip for now"
        loading={postBranchLoading}
        onClose={() => setPostCreate({ open: false, restaurant: null })}
        onSkip={() => setPostCreate({ open: false, restaurant: null })}
        onSubmit={handlePostCreateBranch}
      />
    </>
  );
}
