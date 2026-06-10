import { useState, useEffect } from 'react';
import { Modal } from '@/common/modal';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Btn } from './shared';

export function ModifierDialog({ open, mode = 'create', initial, groupName, onClose, onSubmit, loading }) {
  const [name, setName] = useState('');
  const [priceDelta, setPriceDelta] = useState('0.00');
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setPriceDelta(initial != null ? String(Number(initial.priceDelta).toFixed(2)) : '0.00');
    setTouched({});
  }, [open, initial]);

  const nameError  = touched.name  && !name.trim() ? 'Name is required' : '';
  const priceError = touched.price && (priceDelta === '' || isNaN(Number(priceDelta))) ? 'Enter a valid amount' : '';

  const submit = e => {
    e.preventDefault();
    setTouched({ name: true, price: true });
    if (!name.trim() || priceDelta === '' || isNaN(Number(priceDelta))) return;
    onSubmit({ ...(initial || {}), name: name.trim(), priceDelta: Number(priceDelta) });
  };

  const isEdit = mode === 'edit';

  return (
    <Modal
      open={open} onClose={onClose}
      title={isEdit ? 'Edit modifier' : 'New modifier'}
      subtitle={
        isEdit
          ? 'Update this modifier name or price delta.'
          : groupName
            ? `Add an option to "${groupName}".`
            : 'Add an option to this group.'
      }
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" onClick={submit} disabled={loading}>
            {isEdit ? (loading ? 'Saving…' : 'Save changes') : (loading ? 'Adding…' : 'Add modifier')}
          </Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Modifier name" htmlFor="mod-name" error={nameError}>
          <Input id="mod-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => setTouched(t => ({ ...t, name: true }))} placeholder="e.g. Large" autoFocus error={nameError} />
        </Field>
        <Field label="Price delta (USD)" htmlFor="mod-price" hint="Added to the item price. Use a negative value for a discount, 0 for free." error={priceError}>
          <Input id="mod-price" type="number" step="0.01" value={priceDelta} onChange={e => setPriceDelta(e.target.value)} onBlur={() => setTouched(t => ({ ...t, price: true }))} placeholder="0.00" error={priceError} style={{ maxWidth: 200 }} />
        </Field>
      </form>
    </Modal>
  );
}
