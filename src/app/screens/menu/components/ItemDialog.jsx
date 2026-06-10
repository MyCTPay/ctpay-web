import { useState, useEffect } from 'react';
import { Modal } from '@/common/modal';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Textarea } from '@/common/textarea';
import { Switch } from '@/common/switch';
import { Btn, byOrder } from './shared';

export function ItemDialog({ open, mode, initial, categories, defaultCategoryId, onClose, onSubmit, loading }) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [available, setAvailable] = useState(true);
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setCategoryId(initial?.categoryId || defaultCategoryId || categories[0]?.id || '');
    setDescription(initial?.description || '');
    setBasePrice(initial ? String(Number(initial.basePrice).toFixed(2)) : '');
    setAvailable(initial?.available ?? true);
    setTouched({});
  }, [open, initial, defaultCategoryId, categories]);

  const nameError     = touched.name     && !name.trim() ? 'Name is required' : '';
  const categoryError = touched.category && !categoryId  ? 'Select a category' : '';
  const priceError    = touched.price    && (basePrice === '' || isNaN(Number(basePrice)) || Number(basePrice) < 0) ? 'Enter a valid price' : '';

  const submit = e => {
    e.preventDefault();
    setTouched({ name: true, category: true, price: true });
    if (!name.trim() || !categoryId || basePrice === '' || isNaN(Number(basePrice))) return;
    onSubmit({
      ...(initial || {}),
      name: name.trim(),
      categoryId: categoryId || null,
      description: description.trim(),
      basePrice: Number(basePrice),
      available,
    });
  };

  const primaryLabel = mode === 'edit'
    ? (loading ? 'Saving…' : 'Save changes')
    : (loading ? 'Creating…' : 'Create item');

  return (
    <Modal
      open={open} onClose={onClose} size="lg"
      title={mode === 'edit' ? 'Edit menu item' : 'New menu item'}
      subtitle={mode === 'edit' ? 'Update details for this item.' : 'Add a dish, drink or anything you sell.'}
      footer={<><Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn><Btn variant="primary" onClick={submit} disabled={loading}>{primaryLabel}</Btn></>}
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <div className="cp-grid-2">
          <Field label="Item name" htmlFor="item-name" error={nameError}>
            <Input id="item-name" value={name} onChange={e => setName(e.target.value)} onBlur={() => setTouched(t => ({ ...t, name: true }))} placeholder="e.g. Margherita pizza" autoFocus error={nameError} />
          </Field>
          <Field label="Category" htmlFor="item-cat" error={categoryError}>
            <select id="item-cat" className="cp-input cp-select" value={categoryId} onChange={e => setCategoryId(e.target.value)} onBlur={() => setTouched(t => ({ ...t, category: true }))}>
              <option value="" disabled>Select a category</option>
              {[...categories].sort(byOrder).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Description" htmlFor="item-desc" hint="Optional. A line or two helps guests choose.">
          <Textarea id="item-desc" value={description} onChange={e => setDescription(e.target.value)} placeholder="Ingredients, preparation, allergens…" rows={3} />
        </Field>
        <Field label="Base price (USD)" htmlFor="item-price" error={priceError}>
          <Input id="item-price" type="number" step="0.01" min="0" value={basePrice} onChange={e => setBasePrice(e.target.value)} onBlur={() => setTouched(t => ({ ...t, price: true }))} placeholder="0.00" error={priceError} style={{ maxWidth: 200 }} />
        </Field>
        <div className="cp-availability">
          <div>
            <div className="cp-availability__title">Available</div>
            <div className="cp-availability__sub">Turn off to 86 this item — it stays on the menu but guests can’t order it.</div>
          </div>
          <Switch id="item-available" checked={available} onChange={setAvailable} />
        </div>
      </form>
    </Modal>
  );
}
