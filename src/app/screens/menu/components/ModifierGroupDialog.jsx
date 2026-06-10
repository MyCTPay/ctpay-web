import { useState, useEffect } from 'react';
import { Modal } from '@/common/modal';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Btn } from './shared';

export function ModifierGroupDialog({ open, mode = 'create', initial, onClose, onSubmit, loading }) {
  const [name, setName] = useState('');
  const [minSelections, setMinSelections] = useState(0);
  const [maxSelections, setMaxSelections] = useState(1);
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setMinSelections(initial?.minSelections ?? 0);
    setMaxSelections(initial?.maxSelections ?? 1);
    setTouched({});
  }, [open, initial]);

  const min = Number(minSelections);
  const max = Number(maxSelections);
  const nameError  = touched.name  && !name.trim() ? 'Name is required' : '';
  const rangeError = touched.range && (isNaN(min) || isNaN(max) || min < 0 || max < 1 || max < min)
    ? 'Max must be at least 1 and not less than min'
    : '';

  const submit = e => {
    e.preventDefault();
    setTouched({ name: true, range: true });
    if (!name.trim() || isNaN(min) || isNaN(max) || min < 0 || max < 1 || max < min) return;
    onSubmit({ ...(initial || {}), name: name.trim(), minSelections: min, maxSelections: max });
  };

  const isEdit = mode === 'edit';

  return (
    <Modal
      open={open} onClose={onClose}
      title={isEdit ? 'Edit modifier group' : 'New modifier group'}
      subtitle={isEdit ? 'Update this group name or selection rules.' : 'A group of options for an item, e.g. Choose size.'}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" onClick={submit} disabled={loading}>
            {isEdit ? (loading ? 'Saving…' : 'Save changes') : (loading ? 'Creating…' : 'Create group')}
          </Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Group name" htmlFor="mg-name" error={nameError}>
          <Input id="mg-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => setTouched(t => ({ ...t, name: true }))} placeholder="e.g. Choose size" autoFocus error={nameError} />
        </Field>
        <div className="cp-grid-2">
          <Field label="Min selections" htmlFor="mg-min" hint="0 makes the group optional." error={rangeError}>
            <Input id="mg-min" type="number" min={0} value={minSelections} onChange={e => setMinSelections(e.target.value)} onBlur={() => setTouched(t => ({ ...t, range: true }))} error={rangeError} />
          </Field>
          <Field label="Max selections" htmlFor="mg-max" hint="1 = single-select, more = multi-select.">
            <Input id="mg-max" type="number" min={1} value={maxSelections} onChange={e => setMaxSelections(e.target.value)} onBlur={() => setTouched(t => ({ ...t, range: true }))} />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
