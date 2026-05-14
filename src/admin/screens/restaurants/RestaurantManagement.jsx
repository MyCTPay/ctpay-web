import { useState, useMemo, useEffect } from 'react';
import { AdminIcon } from '@/common/icon';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Modal } from '@/common/modal';

const Icon = AdminIcon;

function Btn({ variant = 'primary', children, style, ...rest }) {
  return (
    <button type="button" className={`cp-btn cp-btn--${variant}`} style={style} {...rest}>
      {children}
    </button>
  );
}

const PLANS = [
  { value: 'starter',    label: 'Starter' },
  { value: 'growth',     label: 'Growth' },
  { value: 'enterprise', label: 'Enterprise' },
];

const SEED = [
  { id: 'r_001', name: 'Bella Cucina',    slug: 'bella-cucina',   ownerName: 'Marco Ricci',    ownerEmail: 'marco@bellacucina.com',   phone: '+1 212 555 0181', address: '412 Smith St, Brooklyn, NY',          cuisine: 'Italian',  plan: 'growth',     status: 'active',    createdAt: '2025-03-12' },
  { id: 'r_002', name: 'The Golden Fork', slug: 'golden-fork',    ownerName: 'Sarah Thompson', ownerEmail: 'sarah@goldenfork.co',     phone: '+1 310 555 0242', address: '18 Sunset Blvd, Los Angeles, CA',     cuisine: 'American', plan: 'starter',    status: 'active',    createdAt: '2025-06-04' },
  { id: 'r_003', name: 'Sakura Garden',   slug: 'sakura-garden',  ownerName: 'Yuki Tanaka',    ownerEmail: 'yuki@sakuragarden.jp',    phone: '+1 415 555 0088', address: '220 Post St, San Francisco, CA',      cuisine: 'Japanese', plan: 'enterprise', status: 'active',    createdAt: '2025-08-19' },
  { id: 'r_004', name: 'El Rancho',       slug: 'el-rancho',      ownerName: 'Carlos Mendez',  ownerEmail: 'carlos@elrancho.mx',      phone: '+1 305 555 0133', address: '900 Collins Ave, Miami, FL',          cuisine: 'Mexican',  plan: 'growth',     status: 'suspended', createdAt: '2025-10-07' },
  { id: 'r_005', name: 'Harbor Bites',    slug: 'harbor-bites',   ownerName: 'Lisa Chen',      ownerEmail: 'lisa@harborbites.io',     phone: '+1 617 555 0377', address: '1 Atlantic Ave, Boston, MA',          cuisine: 'Seafood',  plan: 'starter',    status: 'pending',   createdAt: '2026-01-14' },
  { id: 'r_006', name: 'Maison Lumière',  slug: 'maison-lumiere', ownerName: 'Pierre Dubois',  ownerEmail: 'pierre@maisonlumiere.fr', phone: '+1 646 555 0220', address: '75 W Broadway, New York, NY',         cuisine: 'French',   plan: 'enterprise', status: 'active',    createdAt: '2026-02-28' },
  { id: 'r_007', name: 'Spice Route',     slug: 'spice-route',    ownerName: 'Arjun Patel',    ownerEmail: 'arjun@spiceroute.in',    phone: '+1 718 555 0465', address: '74-09 37th Ave, Jackson Heights, NY', cuisine: 'Indian',   plan: 'growth',     status: 'pending',   createdAt: '2026-04-22' },
];

const newId  = () => `r_${Math.random().toString(36).slice(2, 8)}`;
const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmtDate = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const STATUS_META = {
  active:    { label: 'Active',    cls: 'active'    },
  pending:   { label: 'Pending',   cls: 'pending'   },
  suspended: { label: 'Suspended', cls: 'suspended' },
};

const PLAN_LABEL = { starter: 'Starter', growth: 'Growth', enterprise: 'Enterprise' };

const EMPTY_FORM = { name: '', slug: '', ownerName: '', ownerEmail: '', phone: '', address: '', cuisine: '', plan: 'starter' };

/* ---- Restaurant dialog ---- */
function RestaurantDialog({ open, mode, initial, existingSlugs, onClose, onSubmit }) {
  const [form, setForm]         = useState(EMPTY_FORM);
  const [touched, setTouched]   = useState({});
  const [slugLocked, setSlugLocked] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({ name: initial.name, slug: initial.slug, ownerName: initial.ownerName, ownerEmail: initial.ownerEmail, phone: initial.phone || '', address: initial.address || '', cuisine: initial.cuisine || '', plan: initial.plan });
      setSlugLocked(true);
    } else {
      setForm(EMPTY_FORM);
      setSlugLocked(false);
    }
    setTouched({});
  }, [open, initial]);

  const set   = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const touch = k => setTouched(t => ({ ...t, [k]: true }));

  const onNameChange = v => {
    set('name', v);
    if (!slugLocked) set('slug', slugify(v));
  };

  const onSlugChange = v => {
    setSlugLocked(true);
    set('slug', slugify(v));
  };

  const slugTaken = existingSlugs.filter(s => s !== initial?.slug).includes(form.slug.trim());

  const errs = {
    name:       touched.name       && !form.name.trim()       ? 'Name is required' : '',
    slug:       slugTaken          ? 'This slug is already in use' : touched.slug && !form.slug.trim() ? 'Slug is required' : '',
    ownerName:  touched.ownerName  && !form.ownerName.trim()  ? 'Owner name is required' : '',
    ownerEmail: touched.ownerEmail && !form.ownerEmail.trim() ? 'Email is required'
              : touched.ownerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail.trim()) ? 'Enter a valid email' : '',
  };

  const submit = e => {
    e?.preventDefault();
    setTouched({ name: true, slug: true, ownerName: true, ownerEmail: true });
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail.trim());
    if (!form.name.trim() || !form.slug.trim() || slugTaken || !form.ownerName.trim() || !emailOk) return;
    onSubmit(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={mode === 'edit' ? 'Edit restaurant' : 'New restaurant'}
      subtitle={
        mode === 'edit'
          ? "Update this restaurant's profile."
          : 'Provision a new restaurant account. An invite email will be sent to the owner.'
      }
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" onClick={submit}>
            {mode === 'edit' ? 'Save changes' : 'Create restaurant'}
          </Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <span className="cp-rest-form-sep">Restaurant details</span>

        <Field label="Restaurant name" htmlFor="rest-name" error={errs.name}>
          <Input
            id="rest-name"
            value={form.name}
            onChange={e => onNameChange(e.target.value)}
            onBlur={() => touch('name')}
            placeholder="e.g. Trattoria Roma"
            autoFocus
            error={errs.name}
          />
        </Field>

        <div className="cp-grid-2">
          <Field label="Slug" htmlFor="rest-slug" hint="URL-safe ID — auto-generated from name." error={errs.slug}>
            <Input
              id="rest-slug"
              value={form.slug}
              onChange={e => onSlugChange(e.target.value)}
              onBlur={() => touch('slug')}
              placeholder="trattoria-roma"
              error={errs.slug}
            />
          </Field>
          <Field label="Cuisine" htmlFor="rest-cuisine" hint="Optional.">
            <Input id="rest-cuisine" value={form.cuisine} onChange={e => set('cuisine', e.target.value)} placeholder="Italian, Seafood, Fusion…" />
          </Field>
          <Field label="Phone" htmlFor="rest-phone" hint="Optional.">
            <Input id="rest-phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+1 555 000 0000" />
          </Field>
          <Field label="Address" htmlFor="rest-address" hint="Optional.">
            <Input id="rest-address" value={form.address} onChange={e => set('address', e.target.value)} placeholder="412 Smith St, Brooklyn, NY" />
          </Field>
        </div>

        <span className="cp-rest-form-sep">Owner account</span>

        <div className="cp-grid-2">
          <Field label="Full name" htmlFor="rest-owner" error={errs.ownerName}>
            <Input
              id="rest-owner"
              value={form.ownerName}
              onChange={e => set('ownerName', e.target.value)}
              onBlur={() => touch('ownerName')}
              placeholder="Marco Ricci"
              error={errs.ownerName}
            />
          </Field>
          <Field label="Email" htmlFor="rest-email" error={errs.ownerEmail}>
            <Input
              id="rest-email"
              type="email"
              value={form.ownerEmail}
              onChange={e => set('ownerEmail', e.target.value)}
              onBlur={() => touch('ownerEmail')}
              placeholder="owner@restaurant.com"
              error={errs.ownerEmail}
            />
          </Field>
        </div>

        <span className="cp-rest-form-sep">Subscription</span>

        <Field label="Plan" htmlFor="rest-plan">
          <select id="rest-plan" className="cp-input cp-select" value={form.plan} onChange={e => set('plan', e.target.value)}>
            {PLANS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </Field>
      </form>
    </Modal>
  );
}

/* ---- Confirm dialog ---- */
function ConfirmDialog({ open, title, message, onClose, onConfirm }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn
            variant="primary"
            onClick={onConfirm}
            style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)', boxShadow: '0 10px 30px rgba(239,68,68,0.3)' }}
          >
            Delete
          </Btn>
        </>
      }
    >
      <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: 0 }}>{message}</p>
    </Modal>
  );
}

/* ---- Page ---- */
export function RestaurantManagement() {
  const [restaurants, setRestaurants] = useState(SEED);
  const [search, setSearch]           = useState('');
  const [dialog, setDialog]           = useState({ open: false, mode: 'create', initial: null });
  const [confirm, setConfirm]         = useState({ open: false });

  const existingSlugs = useMemo(() => restaurants.map(r => r.slug), [restaurants]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter(r =>
      [r.name, r.slug, r.ownerName, r.ownerEmail, r.cuisine, r.address].join(' ').toLowerCase().includes(q)
    );
  }, [restaurants, search]);

  const stats = useMemo(() => ({
    total:     restaurants.length,
    active:    restaurants.filter(r => r.status === 'active').length,
    pending:   restaurants.filter(r => r.status === 'pending').length,
    suspended: restaurants.filter(r => r.status === 'suspended').length,
  }), [restaurants]);

  const openCreate  = () => setDialog({ open: true, mode: 'create', initial: null });
  const openEdit    = r  => setDialog({ open: true, mode: 'edit',   initial: r });
  const closeDialog = () => setDialog(d => ({ ...d, open: false }));

  const saveRestaurant = form => {
    if (dialog.mode === 'edit') {
      setRestaurants(rs => rs.map(r => r.id === dialog.initial.id ? { ...r, ...form } : r));
    } else {
      const newEntry = { ...form, id: newId(), status: 'pending', createdAt: new Date().toISOString().slice(0, 10) };
      setRestaurants(rs => [newEntry, ...rs]);
    }
    closeDialog();
  };

  const requestDelete = r => setConfirm({
    open: true,
    title: `Delete "${r.name}"?`,
    message: `This will permanently remove ${r.name} and all associated data. This cannot be undone.`,
    onConfirm: () => { setRestaurants(rs => rs.filter(x => x.id !== r.id)); setConfirm({ open: false }); },
  });

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Restaurants</h1>
          <div className="cp-dash__sub">{stats.total} total · {stats.active} active · {stats.pending} pending</div>
        </div>
        <Btn variant="primary" onClick={openCreate}><Icon.Plus /> New restaurant</Btn>
      </header>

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
          <div className="cp-orders-quick__label">Pending</div>
          <div className="cp-orders-quick__value" style={{ color: '#fbbf24' }}>{stats.pending}</div>
          <div className="cp-orders-quick__sub">awaiting setup</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Suspended</div>
          <div className="cp-orders-quick__value" style={{ color: '#ff8585' }}>{stats.suspended}</div>
          <div className="cp-orders-quick__sub">access restricted</div>
        </div>
      </section>

      <div className="cp-txn-toolbar">
        <div className="cp-txn-toolbar__left" />
        <div className="cp-txn-toolbar__right">
          <div className="cp-menu__search">
            <Icon.Search />
            <input
              type="search"
              placeholder="Search name, owner, email, cuisine…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search restaurants"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>{search ? 'No restaurants match your search.' : 'No restaurants yet.'}</h3>
          {!search && <Btn variant="primary" onClick={openCreate}><Icon.Plus /> Add your first restaurant</Btn>}
        </div>
      ) : (
        <table className="cp-txn-table">
          <thead>
            <tr>
              <th>Restaurant</th>
              <th>Owner</th>
              <th>Cuisine</th>
              <th style={{ width: 120 }}>Plan</th>
              <th style={{ width: 120 }}>Status</th>
              <th style={{ width: 130 }}>Created</th>
              <th style={{ width: 88 }} aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {filtered.map(r => {
              const sm = STATUS_META[r.status] || STATUS_META.pending;
              return (
                <tr
                  key={r.id}
                  tabIndex={0}
                  onClick={() => openEdit(r)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEdit(r); } }}
                >
                  <td>
                    <div className="cp-txn-table__id">{r.name}</div>
                    <div className="cp-txn-table__id-sub">/{r.slug}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__date">{r.ownerName}</div>
                    <div className="cp-txn-table__date-sub">{r.ownerEmail}</div>
                  </td>
                  <td style={{ color: 'var(--color-text-secondary)' }}>
                    {r.cuisine || <span style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>—</span>}
                  </td>
                  <td>
                    <span className={`cp-rest-plan cp-rest-plan--${r.plan}`}>{PLAN_LABEL[r.plan]}</span>
                  </td>
                  <td>
                    <span className={`cp-rest-pill cp-rest-pill--${sm.cls}`}>{sm.label}</span>
                  </td>
                  <td>
                    <div className="cp-txn-table__date">{fmtDate(r.createdAt)}</div>
                  </td>
                  <td className="cp-txn-table__chev" onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button type="button" className="cp-iconbtn" onClick={() => openEdit(r)} aria-label={`Edit ${r.name}`}>
                        <Icon.Edit />
                      </button>
                      <button type="button" className="cp-iconbtn cp-iconbtn--danger" onClick={() => requestDelete(r)} aria-label={`Delete ${r.name}`}>
                        <Icon.Trash />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <RestaurantDialog
        open={dialog.open}
        mode={dialog.mode}
        initial={dialog.initial}
        existingSlugs={existingSlugs}
        onClose={closeDialog}
        onSubmit={saveRestaurant}
      />
      <ConfirmDialog
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        onClose={() => setConfirm({ open: false })}
        onConfirm={confirm.onConfirm}
      />
    </>
  );
}
