import { useState, useEffect } from 'react';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { RESTAURANT_ROOT } from '@/config/api';
import { RestaurantBtn as Btn } from './RestaurantBtn';
import { STATUSES, EMPTY_RESTAURANT_FORM, newId, slugify } from './restaurantUtils';

export function CreateRestaurantDialog({ open, existingSlugs, onClose, onCreated }) {
  const [form, setForm]             = useState(EMPTY_RESTAURANT_FORM);
  const [touched, setTouched]       = useState({});
  const [slugLocked, setSlugLocked] = useState(false);

  const { execute, loading } = useAPI({
    successMessage: 'Restaurant created successfully.',
  });

  useEffect(() => {
    if (!open) return;
    setForm(EMPTY_RESTAURANT_FORM);
    setTouched({});
    setSlugLocked(false);
  }, [open]);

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

  const slugTaken = existingSlugs.includes(form.slug.trim());

  const errs = {
    name: touched.name && !form.name.trim() ? 'Name is required' : '',
    slug: slugTaken    ? 'This slug is already in use'
        : touched.slug && !form.slug.trim() ? 'Slug is required' : '',
  };

  const submit = async e => {
    e?.preventDefault();
    setTouched({ name: true, slug: true });
    if (!form.name.trim() || !form.slug.trim() || slugTaken) return;

    const { data } = await execute(`${RESTAURANT_ROOT}/restaurants`, {
      method: 'POST',
      body: JSON.stringify({
        name:   form.name.trim(),
        slug:   form.slug.trim(),
        status: form.status.toUpperCase(),
      }),
    });

    if (data) {
      onCreated({
        id:          data.id ?? newId(),
        name:        form.name.trim(),
        slug:        form.slug.trim(),
        status:      form.status,
        createdAt:   data.createdAt ?? new Date().toISOString().slice(0, 10),
        branches:    [],
        branchCount: 0,
      });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="New restaurant"
      subtitle="Provision a new restaurant account."
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" onClick={submit} disabled={loading}>
            {loading ? 'Creating…' : 'Create restaurant'}
          </Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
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
          <Field label="Status" htmlFor="rest-status">
            <select
              id="rest-status"
              className="cp-input cp-select"
              value={form.status}
              onChange={e => set('status', e.target.value)}
            >
              {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}
