import { useState } from 'react';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Checkbox } from '@/common/checkbox';
import { Switch } from '@/common/switch';
import { useToast } from '@/common/toast';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { api, authApi, FLOWS, copyText, flowOneLinkExample, isEmail, fmtDateTime } from './integrationUtils';

/** Client id, the flow 1 link format, and the partner's editable settings (PATCH sends only what changed). */
export function ClientDetailsTab({ client, connectors, onSaved, onDeleted }) {
  const { showToast } = useToast();
  const [form, setForm] = useState(() => ({
    name:         client.name ?? '',
    contactEmail: client.contactEmail ?? '',
    connector:    client.connector ?? '',
    flows:        client.flows ?? [],
    active:       client.status === 'ACTIVE',
  }));

  const [confirmDelete, setConfirmDelete] = useState(false);
  // The server explains a refusal (PARTNER_HAS_PAYMENTS: suspend instead), so its message is shown as is.
  const { execute: deleteClient, loading: deleting } = useAPI({ successMessage: 'Partner deleted.' });
  const { execute: deleteLogins } = useAPI({
    errorMessage: 'Partner deleted, but its portal logins could not be removed. Delete them from auth-service.',
  });

  const { execute: patchClient, loading } = useAPI({
    successMessage: 'Partner updated.',
    errorMessage:   'Failed to update partner.',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleFlow = (flow, on) =>
    set('flows', on ? [...new Set([...form.flows, flow])] : form.flows.filter(f => f !== flow));

  const emailErr = form.contactEmail.trim() && !isEmail(form.contactEmail.trim()) ? 'Not a valid email' : '';
  const nameErr  = !form.name.trim() ? 'Name is required' : '';
  const flowsErr = form.flows.length === 0 ? 'Pick at least one flow' : '';

  const copy = async (text, what) => {
    const ok = await copyText(text);
    showToast({ message: ok ? `${what} copied.` : 'Could not copy.', variant: ok ? 'success' : 'error' });
  };

  const save = async () => {
    if (nameErr || emailErr || flowsErr) return;
    const patch = {};
    if (form.name.trim() !== client.name) patch.name = form.name.trim();
    if (form.contactEmail.trim() !== (client.contactEmail ?? '')) patch.contactEmail = form.contactEmail.trim() || null;
    if (form.connector !== (client.connector ?? '')) patch.connector = form.connector;
    const flowsChanged = [...form.flows].sort().join() !== [...(client.flows ?? [])].sort().join();
    if (flowsChanged) patch.flows = form.flows;
    const status = form.active ? 'ACTIVE' : 'SUSPENDED';
    if (status !== client.status) patch.status = status;
    if (Object.keys(patch).length === 0) return;

    const { data } = await patchClient(api.client(client.clientId), { method: 'PATCH', body: JSON.stringify(patch) });
    if (data) onSaved(data);
  };

  const remove = async () => {
    const { error } = await deleteClient(api.client(client.clientId), { method: 'DELETE' });
    setConfirmDelete(false);
    if (error) return;
    // Its portal logins (auth-service) would point at a partner that no longer exists.
    await deleteLogins(authApi.logins(client.clientId), { method: 'DELETE' });
    onDeleted(client.clientId);
  };

  const linkCount = client.restaurants?.length ?? 0;
  const linkExample = flowOneLinkExample(client.clientId);
  const unknownConnector = form.connector && !connectors.some(c => c.key === form.connector);

  return (
    <div className="cp-stack cp-stack-5">
      <div className="cp-int-box">
        <div className="cp-int-box__row">
          <div>
            <div className="cp-int-box__label">Client id</div>
            <code className="cp-int-code cp-int-code--lg">{client.clientId}</code>
          </div>
          <Btn variant="secondary" onClick={() => copy(client.clientId, 'Client id')}>Copy</Btn>
        </div>
        {client.flows?.includes('GATEWAY_ONLY') && (
          <div className="cp-int-box__row">
            <div style={{ minWidth: 0 }}>
              <div className="cp-int-box__label">Flow 1 payment link (built by the partner)</div>
              <code className="cp-int-code cp-int-code--wrap">{linkExample}</code>
            </div>
            <Btn variant="secondary" onClick={() => copy(linkExample, 'Link format')}>Copy</Btn>
          </div>
        )}
        <div className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)' }}>
          Created {fmtDateTime(client.createdAt)} · updated {fmtDateTime(client.updatedAt)}
        </div>
      </div>

      <div className="cp-grid-2">
        <Field label="Partner name" htmlFor="int-edit-name" error={nameErr}>
          <Input id="int-edit-name" value={form.name} onChange={e => set('name', e.target.value)} error={nameErr} />
        </Field>
        <Field label="Contact email" htmlFor="int-edit-email" error={emailErr}>
          <Input
            id="int-edit-email"
            type="email"
            value={form.contactEmail}
            onChange={e => set('contactEmail', e.target.value)}
            placeholder="Optional"
            error={emailErr}
          />
        </Field>
      </div>

      <Field label="Connector" htmlFor="int-edit-connector"
             error={unknownConnector ? `“${form.connector}” is not configured on integration-service.` : ''}>
        <select id="int-edit-connector" className="cp-input cp-select" value={form.connector}
                onChange={e => set('connector', e.target.value)}>
          {unknownConnector && <option value={form.connector}>{form.connector}</option>}
          {connectors.map(c => <option key={c.key} value={c.key}>{c.key}</option>)}
          {!client.connector && <option value="">None yet</option>}
        </select>
      </Field>

      <Field label="Flows" error={flowsErr}>
        <div className="cp-stack cp-stack-3">
          {FLOWS.map(f => (
            <Checkbox key={f.value} id={`int-edit-flow-${f.value}`} checked={form.flows.includes(f.value)}
                      onChange={on => toggleFlow(f.value, on)}>
              <span><strong>{f.label}</strong><span className="cp-int-muted"> — {f.blurb}</span></span>
            </Checkbox>
          ))}
        </div>
      </Field>

      <div className="cp-rest-branch-row">
        <div className="cp-rest-branch-row__info">
          <div className="cp-rest-branch-row__name">{form.active ? 'Active' : 'Suspended'}</div>
          <div className="cp-rest-branch-row__meta">
            <span>{form.active ? 'Links and QR codes work' : 'Links and QR codes refused'}</span>
          </div>
        </div>
        <div className="cp-rest-branch-row__right">
          <Switch id="int-edit-active" checked={form.active} onChange={on => set('active', on)} />
        </div>
      </div>

      <p className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)', margin: 0 }}>
        Suspending a partner stops all its payment links and printed QR codes right away.
      </p>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Btn variant="primary" onClick={save} disabled={loading || !!(nameErr || emailErr || flowsErr)}>
          {loading ? 'Saving…' : 'Save changes'}
        </Btn>
      </div>

      <div className="cp-int-danger">
        <div>
          <div className="cp-rest-branch-row__name">Delete partner</div>
          <div className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)' }}>
            Only for a partner that never took a payment, such as one created by mistake. A partner with payments
            can only be suspended.
          </div>
        </div>
        <Btn variant="secondary" className="cp-btn cp-btn--secondary cp-int-danger__btn" onClick={() => setConfirmDelete(true)}>
          Delete…
        </Btn>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete ${client.name}?`}
        subtitle={client.clientId}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancel</Btn>
            <Btn variant="primary" className="cp-btn cp-btn--primary cp-int-danger__btn--solid" onClick={remove} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete partner'}
            </Btn>
          </>
        }
      >
        <div className="cp-stack cp-stack-3">
          <p style={{ margin: 0 }}>This can’t be undone. CTPay deletes:</p>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>the partner and its client id <code className="cp-int-code">{client.clientId}</code>, so its payment links stop working</li>
            <li>its partner portal logins, so nobody at {client.name} can sign in any more</li>
            <li>
              {linkCount === 0 ? 'no restaurant links (none linked)' : `its ${linkCount} restaurant ${linkCount === 1 ? 'link' : 'links'}`}
              {linkCount > 0 && ', with their saved logins and synced tables (printed QR codes stop working)'}
            </li>
          </ul>
          <p className="cp-int-muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
            The CTPay restaurants themselves are kept, and can be linked to another partner.
          </p>
        </div>
      </Modal>
    </div>
  );
}
