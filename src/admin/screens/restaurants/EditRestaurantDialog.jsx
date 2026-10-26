import { useState, useEffect } from 'react';
import { AdminIcon } from '@/common/icon';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { RESTAURANT_ROOT } from '@/config/api';
import { BranchDialog } from './BranchDialog';
import { LiteModulesPanel } from './LiteModulesPanel';
import { RestaurantBtn as Btn } from './RestaurantBtn';
import {
  STATUSES,
  EMPTY_RESTAURANT_FORM,
  STATUS_META,
  slugify,
  newBranchId,
} from './restaurantUtils';

const Icon = AdminIcon;

export function EditRestaurantDialog({ open, initial, existingSlugs, onClose, onSaved }) {
  const [form, setForm]             = useState(EMPTY_RESTAURANT_FORM);
  const [touched, setTouched]       = useState({});
  const [activeTab, setActiveTab]   = useState('details');
  const [branches, setBranches]     = useState([]);
  const [branchDialog, setBranchDialog] = useState({ open: false, mode: 'create', initial: null });

  const { execute: patchRestaurant, loading: saveLoading    } = useAPI({
    successMessage: 'Restaurant updated successfully.',
    errorMessage:   'Failed to update restaurant.',
  });

  const { execute: createBranch, loading: branchLoading      } = useAPI({
    successMessage: 'Branch added successfully.',
    errorMessage:   'Failed to add branch.',
  });

  const { execute: patchBranch,  loading: patchBranchLoading } = useAPI({
    successMessage: 'Branch updated successfully.',
    errorMessage:   'Failed to update branch.',
  });

  const { execute: fetchBranches, loading: branchesLoading } = useAPI({
    errorMessage: 'Failed to load branches.',
  });

  useEffect(() => {
    if (!open || !initial) return;
    setForm({ name: initial.name, slug: initial.slug, status: initial.status });
    setBranches([]);
    setTouched({});
    setActiveTab('details');

    fetchBranches(`${RESTAURANT_ROOT}/restaurants/${initial.id}/branches`).then(({ data }) => {
      if (!data) return;
      const list = Array.isArray(data) ? data : (data.content ?? data.data ?? []);
      setBranches(list.map(b => ({ ...b, status: (b.status ?? 'inactive').toLowerCase() })));
    });
  }, [open, initial]);

  const set   = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const touch = k => setTouched(t => ({ ...t, [k]: true }));

  const slugTaken = existingSlugs.filter(s => s !== initial?.slug).includes(form.slug.trim());

  const errs = {
    name: touched.name && !form.name.trim() ? 'Name is required' : '',
    slug: slugTaken    ? 'This slug is already in use'
        : touched.slug && !form.slug.trim() ? 'Slug is required' : '',
  };

  const submit = async e => {
    e?.preventDefault();
    setTouched({ name: true, slug: true });
    if (!form.name.trim() || !form.slug.trim() || slugTaken) {
      setActiveTab('details');
      return;
    }

    const patch = {};
    if (form.name.trim() !== initial.name)   patch.name   = form.name.trim();
    if (form.slug.trim() !== initial.slug)   patch.slug   = form.slug.trim();
    if (form.status      !== initial.status) patch.status = form.status.toUpperCase();

    if (Object.keys(patch).length === 0) {
      onSaved({ ...form, branches, branchCount: branches.length });
      return;
    }

    const { data } = await patchRestaurant(`${RESTAURANT_ROOT}/restaurants/${initial.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });

    if (data) {
      onSaved({ ...form, branches, branchCount: branches.length });
    }
  };

  const openAddBranch     = () => setBranchDialog({ open: true, mode: 'create', initial: null });
  const openEditBranch    = b  => setBranchDialog({ open: true, mode: 'edit',   initial: b });
  const closeBranchDialog = () => setBranchDialog(d => ({ ...d, open: false }));

  const saveBranch = async branchForm => {
    if (branchDialog.mode === 'edit') {
      const orig  = branchDialog.initial;
      const patch = {};
      if (branchForm.name.trim()       !== orig.name)              patch.name       = branchForm.name.trim();
      if (branchForm.ownerName.trim()  !== (orig.ownerName  || '')) patch.ownerName  = branchForm.ownerName.trim();
      if (branchForm.ownerEmail.trim() !== (orig.ownerEmail || '')) patch.ownerEmail = branchForm.ownerEmail.trim();
      if (branchForm.phone.trim()      !== (orig.phone      || '')) patch.phone      = branchForm.phone.trim();
      if (branchForm.address.trim()    !== (orig.address    || '')) patch.address    = branchForm.address.trim();
      if (branchForm.cuisine.trim()    !== (orig.cuisine    || '')) patch.cuisine    = branchForm.cuisine.trim();
      if (branchForm.status            !== orig.status)             patch.status     = branchForm.status.toUpperCase();

      if (Object.keys(patch).length === 0) {
        closeBranchDialog();
        return;
      }

      const { data } = await patchBranch(`${RESTAURANT_ROOT}/branches/${orig.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });

      if (data) {
        setBranches(bs => bs.map(b => b.id === orig.id ? { ...b, ...branchForm } : b));
        closeBranchDialog();
      }
      return;
    }

    const { data } = await createBranch(`${RESTAURANT_ROOT}/restaurants/${initial.id}/branches`, {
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
      setBranches(bs => [...bs, { ...branchForm, id: data.id ?? newBranchId() }]);
      closeBranchDialog();
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        size="lg"
        title="Edit restaurant"
        subtitle="Update this restaurant's profile and manage its branches."
        footer={
          <>
            <Btn variant="ghost" onClick={onClose} disabled={saveLoading}>Cancel</Btn>
            <Btn variant="primary" onClick={submit} disabled={saveLoading}>
              {saveLoading ? 'Saving…' : 'Save changes'}
            </Btn>
          </>
        }
      >
        <div className="cp-tabs" role="tablist" style={{ marginBottom: 'var(--space-5)' }}>
          <button type="button" role="tab" className="cp-tabs__btn" aria-selected={activeTab === 'details'} onClick={() => setActiveTab('details')}>
            Details
          </button>
          <button type="button" role="tab" className="cp-tabs__btn" aria-selected={activeTab === 'branches'} onClick={() => setActiveTab('branches')}>
            Branches
            {branches.length > 0 && <span className="cp-rest-count">{branches.length}</span>}
          </button>
          <button type="button" role="tab" className="cp-tabs__btn" aria-selected={activeTab === 'modules'} onClick={() => setActiveTab('modules')}>
            Lite modules
          </button>
        </div>

        {activeTab === 'details' && (
          <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
            <Field label="Restaurant name" htmlFor="edit-rest-name" error={errs.name}>
              <Input
                id="edit-rest-name"
                value={form.name}
                onChange={e => { set('name', e.target.value); }}
                onBlur={() => touch('name')}
                placeholder="e.g. Trattoria Roma"
                autoFocus
                error={errs.name}
              />
            </Field>
            <div className="cp-grid-2">
              <Field label="Slug" htmlFor="edit-rest-slug" hint="URL-safe ID." error={errs.slug}>
                <Input
                  id="edit-rest-slug"
                  value={form.slug}
                  onChange={e => { touch('slug'); set('slug', slugify(e.target.value)); }}
                  onBlur={() => touch('slug')}
                  placeholder="trattoria-roma"
                  error={errs.slug}
                />
              </Field>
              <Field label="Status" htmlFor="edit-rest-status">
                <select id="edit-rest-status" className="cp-input cp-select" value={form.status} onChange={e => set('status', e.target.value)}>
                  {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </Field>
            </div>
          </form>
        )}

        {activeTab === 'modules' && <LiteModulesPanel restaurantId={initial?.id} />}

        {activeTab === 'branches' && (
          <div className="cp-stack cp-stack-4">
            {branchesLoading ? (
              <div className="cp-rest-branches-empty">
                <p style={{ color: 'var(--color-text-muted)' }}>Loading branches…</p>
              </div>
            ) : branches.length === 0 ? (
              <div className="cp-rest-branches-empty">
                <p>No branches yet.</p>
                <Btn variant="primary" onClick={openAddBranch}><Icon.Plus /> Add branch</Btn>
              </div>
            ) : (
              <>
                <div className="cp-rest-branch-list">
                  {branches.map(b => {
                    const sm = STATUS_META[b.status] || STATUS_META.inactive;
                    return (
                      <div key={b.id} className="cp-rest-branch-row">
                        <div className="cp-rest-branch-row__info">
                          <div className="cp-rest-branch-row__name">{b.name}</div>
                          <div className="cp-rest-branch-row__meta">
                            {b.ownerName  && <span>{b.ownerName}</span>}
                            {b.cuisine    && <span>{b.cuisine}</span>}
                            {b.address    && <span>{b.address}</span>}
                          </div>
                        </div>
                        <div className="cp-rest-branch-row__right">
                          <span className={`cp-rest-pill cp-rest-pill--${sm.cls}`}>{sm.label}</span>
                          <button type="button" className="cp-iconbtn" onClick={() => openEditBranch(b)} aria-label={`Edit ${b.name}`}><Icon.Edit /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div>
                  <Btn variant="secondary" onClick={openAddBranch}><Icon.Plus /> Add branch</Btn>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      <BranchDialog
        open={branchDialog.open}
        mode={branchDialog.mode}
        initial={branchDialog.initial}
        loading={branchDialog.mode === 'edit' ? patchBranchLoading : branchLoading}
        onClose={closeBranchDialog}
        onSubmit={saveBranch}
      />
    </>
  );
}
