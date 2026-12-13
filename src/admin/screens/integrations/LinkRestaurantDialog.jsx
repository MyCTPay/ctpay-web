import { useState } from 'react';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { RESTAURANT_ROOT } from '@/config/api';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { api, FLOWS, asList } from './integrationUtils';

/**
 * Links a CTPay restaurant to the partner: CTPay restaurant + the partner's own id for it (externalRestaurantRef,
 * the restaurantId in the partner's links) + the flow + optionally the CTPay branch payments are recorded against.
 */
export function LinkRestaurantDialog({ open, ...rest }) {
  return open ? <LinkRestaurantForm {...rest} /> : null;
}

function LinkRestaurantForm({ client, restaurants, owners, onClose, onLinked }) {
  const allowedFlows = FLOWS.filter(f => client.flows?.includes(f.value));
  // A CTPay restaurant belongs to one partner at most (integration-service refuses RESTAURANT_ALREADY_LINKED).
  const ownerOf   = id => owners?.get(id)
    ?? ((client.restaurants ?? []).some(r => r.restaurantId === id) ? client : null);
  const available = restaurants.filter(r => !ownerOf(r.id));
  const taken     = restaurants.filter(r => ownerOf(r.id));

  const [form, setForm]         = useState(() => (
    { restaurantId: '', flow: allowedFlows[0]?.value ?? '', externalRestaurantRef: '', branchId: '' }));
  const [branches, setBranches] = useState([]);
  const [touched, setTouched]   = useState(false);

  const { execute: link, loading } = useAPI({ successMessage: 'Restaurant linked.', errorMessage: 'Failed to link restaurant.' });
  const { execute: fetchBranches } = useAPI({ errorMessage: 'Failed to load branches.' });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const pickRestaurant = async id => {
    setForm(f => ({ ...f, restaurantId: id, branchId: '' }));
    setBranches([]);
    if (!id) return;
    const { data } = await fetchBranches(`${RESTAURANT_ROOT}/restaurants/${id}/branches`);
    if (data) setBranches(asList(data));
  };

  const errs = {
    restaurantId: touched && !form.restaurantId ? 'Pick a restaurant' : '',
    ref:          touched && !form.externalRestaurantRef.trim() ? 'The partner’s id for this restaurant is required' : '',
    flow:         touched && !form.flow ? 'Pick a flow' : '',
  };

  const submit = async e => {
    e?.preventDefault();
    setTouched(true);
    if (!form.restaurantId || !form.externalRestaurantRef.trim() || !form.flow) return;
    const { data } = await link(api.links(client.clientId), {
      method: 'POST',
      body: JSON.stringify({
        restaurantId:          Number(form.restaurantId),
        flow:                  form.flow,
        externalRestaurantRef: form.externalRestaurantRef.trim(),
        branchId:              form.branchId ? Number(form.branchId) : null,
      }),
    });
    if (data) onLinked(data);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Link a restaurant"
      subtitle={`Connect a CTPay restaurant to its account at ${client.name}.`}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" onClick={submit} disabled={loading || available.length === 0}>
            {loading ? 'Linking…' : 'Link restaurant'}
          </Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="CTPay restaurant" htmlFor="link-rest" error={errs.restaurantId}
               hint={available.length === 0 ? 'Every restaurant is already linked to a partner.' :
                 'It needs the PAYMENTS module on (Restaurants → Lite modules).'}>
          <select id="link-rest" className="cp-input cp-select" value={form.restaurantId}
                  onChange={e => pickRestaurant(e.target.value)} aria-invalid={errs.restaurantId ? 'true' : undefined}>
            <option value="">Select a restaurant…</option>
            {available.map(r => <option key={r.id} value={r.id}>{r.name} (#{r.id})</option>)}
            {taken.length > 0 && (
              <optgroup label="Already linked">
                {taken.map(r => (
                  <option key={r.id} value={r.id} disabled>
                    {r.name} (#{r.id}) · {ownerOf(r.id).clientId === client.clientId ? 'this partner' : ownerOf(r.id).name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </Field>

        <div className="cp-grid-2">
          <Field label={`${client.name} restaurant id`} htmlFor="link-ref" error={errs.ref}
                 hint="The partner’s own id. It’s the restaurantId in their payment links.">
            <Input id="link-ref" value={form.externalRestaurantRef}
                   onChange={e => set('externalRestaurantRef', e.target.value)} placeholder="e.g. 77" error={errs.ref} />
          </Field>
          <Field label="Record payments on branch" htmlFor="link-branch" hint="Optional.">
            <select id="link-branch" className="cp-input cp-select" value={form.branchId}
                    onChange={e => set('branchId', e.target.value)} disabled={!form.restaurantId}>
              <option value="">No branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
        </div>

        <Field label="Flow" htmlFor="link-flow" error={errs.flow}
               hint={allowedFlows.find(f => f.value === form.flow)?.blurb}>
          <select id="link-flow" className="cp-input cp-select" value={form.flow} onChange={e => set('flow', e.target.value)}>
            {allowedFlows.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </Field>
      </form>
    </Modal>
  );
}
