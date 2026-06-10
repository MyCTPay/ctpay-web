import { useState, useEffect } from 'react';
import { Modal } from '@/common/modal';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Textarea } from '@/common/textarea';
import { Btn } from './shared';

export function CategoryDialog({ open, nextOrder, onClose, onSubmit, loading }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName('');
    setDescription('');
    setSortOrder(nextOrder ?? 1);
    setTouched(false);
  }, [open, nextOrder]);

  const nameError = touched && !name.trim() ? 'Name is required' : '';

  const submit = e => {
    e.preventDefault();
    setTouched(true);
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), description: description.trim(), sortOrder: Number(sortOrder) || 1 });
  };

  return (
    <Modal
      open={open} onClose={onClose}
      title="New category"
      subtitle="Add a new section to this menu."
      footer={<><Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn><Btn variant="primary" onClick={submit} disabled={loading}>{loading ? 'Creating…' : 'Create category'}</Btn></>}
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Category name" htmlFor="cat-name" error={nameError}>
          <Input id="cat-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. Starters" autoFocus error={nameError} />
        </Field>
        <Field label="Description (optional)" htmlFor="cat-desc" hint="Shown under the section heading on your menu.">
          <Textarea id="cat-desc" value={description} onChange={e => setDescription(e.target.value)} placeholder="A short blurb for guests…" rows={3} />
        </Field>
        <Field label="Sort order" htmlFor="cat-order" hint="Lower numbers appear first.">
          <Input id="cat-order" type="number" min={1} value={sortOrder} onChange={e => setSortOrder(e.target.value)} style={{ maxWidth: 120 }} />
        </Field>
      </form>
    </Modal>
  );
}
