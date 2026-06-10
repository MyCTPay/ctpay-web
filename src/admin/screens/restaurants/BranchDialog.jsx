import { useState, useEffect } from 'react';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Modal } from '@/common/modal';
import { RestaurantBtn as Btn } from './RestaurantBtn';
import { STATUSES, EMPTY_BRANCH_FORM } from './restaurantUtils';

export function BranchDialog({ open, mode, initial, subtitle, skipLabel, loading, onClose, onSkip, onSubmit }) {
  const [form, setForm]       = useState(EMPTY_BRANCH_FORM);
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        name:       initial.name,
        ownerName:  initial.ownerName  || '',
        phone:      initial.phone      || '',
        address:    initial.address    || '',
        ownerEmail: initial.ownerEmail || '',
        status:     initial.status,
        cuisine:    initial.cuisine    || '',
      });
    } else {
      setForm(EMPTY_BRANCH_FORM);
    }
    setTouched({});
  }, [open, initial]);

  const set   = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const touch = k => setTouched(t => ({ ...t, [k]: true }));

  const isEdit = mode === 'edit';

  const errs = {
    name:       touched.name       && !form.name.trim()       ? 'Name is required'         : '',
    ownerName:  !isEdit && touched.ownerName  && !form.ownerName.trim()  ? 'Owner name is required'   : '',
    ownerEmail: !isEdit && touched.ownerEmail
      ? !form.ownerEmail.trim()
        ? 'Owner email is required'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail.trim())
        ? 'Enter a valid email'
        : ''
      : '',
  };

  const submit = e => {
    e?.preventDefault();
    if (isEdit) {
      if (!form.name.trim()) { setTouched(t => ({ ...t, name: true })); return; }
    } else {
      setTouched({ name: true, ownerName: true, ownerEmail: true });
      const emailOk = !!form.ownerEmail.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail.trim());
      if (!form.name.trim() || !form.ownerName.trim() || !emailOk) return;
    }
    onSubmit(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={mode === 'edit' ? 'Edit branch' : 'Add branch'}
      subtitle={subtitle ?? (mode === 'edit' ? 'Update this branch location.' : 'Add a new branch location to this restaurant.')}
      footer={
        <>
          {skipLabel
            ? <Btn variant="ghost" onClick={onSkip ?? onClose} disabled={loading}>{skipLabel}</Btn>
            : <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          }
          <Btn variant="primary" onClick={submit} disabled={loading}>
            {loading ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Add branch'}
          </Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-4" onSubmit={submit} noValidate>
        <div className="cp-grid-2">
          <Field label="Branch name" htmlFor="branch-name" error={errs.name}>
            <Input
              id="branch-name"
              value={form.name}
              onChange={e => set('name', e.target.value)}
              onBlur={() => touch('name')}
              placeholder="e.g. Downtown Branch"
              autoFocus
              error={errs.name}
            />
          </Field>
          <Field label="Owner name" htmlFor="branch-owner-name" error={errs.ownerName}>
            <Input
              id="branch-owner-name"
              value={form.ownerName}
              onChange={e => !isEdit && set('ownerName', e.target.value)}
              onBlur={() => !isEdit && touch('ownerName')}
              placeholder="e.g. John Smith"
              error={errs.ownerName}
              disabled={isEdit}
            />
          </Field>
          <Field label="Phone" htmlFor="branch-phone" hint="Optional.">
            <Input id="branch-phone" type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+1 555 000 0000" />
          </Field>
          <Field label="Owner email" htmlFor="branch-owner-email" error={errs.ownerEmail}>
            <Input
              id="branch-owner-email"
              type="email"
              value={form.ownerEmail}
              onChange={e => !isEdit && set('ownerEmail', e.target.value)}
              onBlur={() => !isEdit && touch('ownerEmail')}
              placeholder="owner@restaurant.com"
              error={errs.ownerEmail}
              disabled={isEdit}
            />
          </Field>
          <Field label="Cuisine" htmlFor="branch-cuisine" hint="Optional.">
            <Input id="branch-cuisine" value={form.cuisine} onChange={e => set('cuisine', e.target.value)} placeholder="Italian, Seafood…" />
          </Field>
          <Field label="Status" htmlFor="branch-status">
            <select id="branch-status" className="cp-input cp-select" value={form.status} onChange={e => set('status', e.target.value)}>
              {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Address" htmlFor="branch-address" hint="Optional.">
          <Input id="branch-address" value={form.address} onChange={e => set('address', e.target.value)} placeholder="412 Smith St, Brooklyn, NY" />
        </Field>
      </form>
    </Modal>
  );
}
