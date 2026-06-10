import { useState, useEffect } from 'react';
import { Modal } from '@/common/modal';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Switch } from '@/common/switch';
import { Btn } from './shared';

export function MenuDialog({ open, mode, initial, onClose, onSubmit, loading }) {
  const [name, setName] = useState('');
  const [active, setActive] = useState(true);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setActive(initial?.active ?? true);
    setTouched(false);
  }, [open, initial]);

  const nameError = touched && !name.trim() ? 'Name is required' : '';

  const submit = e => {
    e.preventDefault();
    setTouched(true);
    if (!name.trim()) return;
    onSubmit({ ...(initial || {}), name: name.trim(), active });
  };

  const primaryLabel = mode === 'edit'
    ? (loading ? 'Saving…' : 'Save changes')
    : (loading ? 'Creating…' : 'Create menu');

  return (
    <Modal
      open={open} onClose={onClose}
      title={mode === 'edit' ? 'Edit menu' : 'New menu'}
      subtitle={mode === 'edit' ? 'Update this menu’s details.' : 'Create a new menu, e.g. Dinner or Brunch.'}
      footer={<><Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn><Btn variant="primary" onClick={submit} disabled={loading}>{primaryLabel}</Btn></>}
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Menu name" htmlFor="menu-name" error={nameError}>
          <Input id="menu-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. Dinner Menu" autoFocus error={nameError} />
        </Field>
        <div className="cp-availability">
          <div>
            <div className="cp-availability__title">Active</div>
            <div className="cp-availability__sub">Only active menus are shown to guests.</div>
          </div>
          <Switch id="menu-active" checked={active} onChange={setActive} />
        </div>
      </form>
    </Modal>
  );
}
