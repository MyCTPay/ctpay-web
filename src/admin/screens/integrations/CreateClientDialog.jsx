import { useState } from 'react';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { Modal } from '@/common/modal';
import { Checkbox } from '@/common/checkbox';
import { useToast } from '@/common/toast';
import { useAPI } from '@/app/hooks/useAPI';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { api, authApi, FLOWS, isEmail } from './integrationUtils';
import { LoginFields } from './LoginFields';
import { EMPTY_LOGIN, loginBody, loginErrors, loginValid } from './loginForm';

// connector null = not chosen yet: use the first configured connector, even if the list arrives after opening.
const EMPTY = { name: '', connector: null, flows: ['GATEWAY_ONLY'], contactEmail: '' };

/**
 * Creates an integration client (a partner such as BIMPOS; integration-service issues its clientId, clt_...) and,
 * optionally, its first partner portal login (auth-service, tied to that clientId).
 */
export function CreateClientDialog({ open, ...rest }) {
  return open ? <CreateClientForm {...rest} /> : null;
}

function CreateClientForm({ connectors, onClose, onCreated }) {
  const [form, setForm]       = useState(EMPTY);
  const connector = form.connector ?? connectors[0]?.key ?? '';
  const [touched, setTouched] = useState(false);
  const [withLogin, setWithLogin] = useState(true);
  const [login, setLogin]         = useState(EMPTY_LOGIN);

  const { execute: createClient, loading: creatingClient } = useAPI({ errorMessage: 'Failed to create partner.' });
  // auth-service's message says why a login was refused (e.g. the username is already taken).
  const { execute: createLogin, loading: creatingLogin } = useAPI();
  const loading = creatingClient || creatingLogin;
  const { showToast } = useToast();
  const loginErrs = loginErrors(login, touched);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleFlow = (flow, on) =>
    set('flows', on ? [...new Set([...form.flows, flow])] : form.flows.filter(f => f !== flow));

  const errs = {
    name:  touched && !form.name.trim() ? 'Name is required' : '',
    flows: touched && form.flows.length === 0 ? 'Pick at least one flow' : '',
    email: form.contactEmail.trim() && !isEmail(form.contactEmail.trim()) ? 'Not a valid email' : '',
  };

  const submit = async e => {
    e?.preventDefault();
    setTouched(true);
    if (!form.name.trim() || form.flows.length === 0 || errs.email) return;
    if (withLogin && !loginValid(login)) return;
    const { data } = await createClient(api.clients(), {
      method: 'POST',
      body: JSON.stringify({
        name:         form.name.trim(),
        flows:        form.flows,
        connector:    connector || null,
        contactEmail: form.contactEmail.trim() || null,
      }),
    });
    if (!data) return;
    if (!withLogin) {
      showToast({ message: 'Partner created.', variant: 'success' });
      onCreated(data, { loginCreated: false });
      return;
    }
    const { error } = await createLogin(authApi.createLogin(), {
      method: 'POST',
      body: JSON.stringify(loginBody(data.clientId, login)),
    });
    if (!error) showToast({ message: 'Partner and its portal login created.', variant: 'success' });
    // The partner exists either way; if the login failed, the Logins tab opens so it can be added there.
    onCreated(data, { loginCreated: !error });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="New partner"
      subtitle="A partner POS that uses CTPay as its payment gateway. CTPay issues its client id."
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" onClick={submit} disabled={loading}>{loading ? 'Creating…' : 'Create partner'}</Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Partner name" htmlFor="int-name" error={errs.name}>
          <Input
            id="int-name"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="e.g. BIMPOS"
            autoFocus
            error={errs.name}
          />
        </Field>

        <Field
          label="Connector"
          htmlFor="int-connector"
          hint={connectors.length === 0
            ? 'No connector is configured on integration-service, so bills can’t be read yet.'
            : 'How CTPay talks to this partner’s POS (configured on integration-service).'}
        >
          <select
            id="int-connector"
            className="cp-input cp-select"
            value={connector}
            onChange={e => set('connector', e.target.value)}
          >
            {connectors.map(c => <option key={c.key} value={c.key}>{c.key}</option>)}
            <option value="">None yet</option>
          </select>
        </Field>

        <Field label="Flows" error={errs.flows}>
          <div className="cp-stack cp-stack-3">
            {FLOWS.map(f => (
              <Checkbox
                key={f.value}
                id={`int-flow-${f.value}`}
                checked={form.flows.includes(f.value)}
                onChange={on => toggleFlow(f.value, on)}
              >
                <span>
                  <strong>{f.label}</strong>
                  <span className="cp-int-muted"> — {f.blurb}</span>
                </span>
              </Checkbox>
            ))}
          </div>
        </Field>

        <Field label="Contact email" htmlFor="int-email" hint="Optional. Technical contact at the partner." error={errs.email}>
          <Input
            id="int-email"
            type="email"
            value={form.contactEmail}
            onChange={e => set('contactEmail', e.target.value)}
            placeholder="integrations@partner.com"
            error={errs.email}
          />
        </Field>

        <div className="cp-int-box">
          <Checkbox id="int-with-login" checked={withLogin} onChange={setWithLogin}>
            <span><strong>Create a partner portal login</strong>
              <span className="cp-int-muted"> — the username and password the partner signs in with</span></span>
          </Checkbox>
          {withLogin && <LoginFields idPrefix="int-login" values={login} onChange={setLogin} errors={loginErrs} />}
        </div>
      </form>
    </Modal>
  );
}
