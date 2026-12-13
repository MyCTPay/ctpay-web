import { useEffect, useState } from 'react';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { PasswordInput } from '@/common/passwordInput';
import { Modal } from '@/common/modal';
import { Checkbox } from '@/common/checkbox';
import { useAPI } from '@/app/hooks/useAPI';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { api, fmtDateTime } from './integrationUtils';

const LABELS = { username: 'Username', password: 'Password' };
const label = f => LABELS[f] ?? f.charAt(0).toUpperCase() + f.slice(1);

/**
 * Saves the restaurant's own login at the partner POS. Write-only: the server never returns a saved login, it is
 * stored encrypted. By default the server first tries the login against the partner and refuses one it rejects.
 */
export function PartnerLoginDialog({ open, link, ...rest }) {
  return open && link ? <PartnerLoginForm link={link} {...rest} /> : null;
}

function PartnerLoginForm({ client, link, restaurantName, onClose, onChanged }) {
  const [status, setStatus]   = useState(null);
  const [values, setValues]   = useState({});
  const [verify, setVerify]   = useState(true);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const { execute: fetchStatus } = useAPI({ errorMessage: 'Failed to load login status.' });
  const { execute: saveLogin, loading: saving } = useAPI({ successMessage: 'Login saved.' });
  const { execute: removeLogin, loading: removing } = useAPI({ successMessage: 'Login removed.', errorMessage: 'Failed to remove login.' });

  useEffect(() => {
    fetchStatus(api.credentials(client.clientId, link.restaurantId)).then(({ data }) => { if (data) setStatus(data); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.clientId, link.restaurantId]);

  const fields = status?.fields?.length ? status.fields : ['username', 'password'];
  const complete = fields.every(f => (values[f] ?? '').trim() !== '');
  const connectorLevel = status?.scope === 'CONNECTOR';

  const save = async e => {
    e?.preventDefault();
    if (!complete) return;
    const { data } = await saveLogin(api.credentials(client.clientId, link.restaurantId, verify), {
      method: 'PUT',
      body: JSON.stringify(values),
    });
    setValues({});
    if (data) { setStatus(data); onChanged(); }
  };

  const remove = async () => {
    const { data } = await removeLogin(api.credentials(client.clientId, link.restaurantId), { method: 'DELETE' });
    setConfirmRemove(false);
    if (data) { setStatus(data); onChanged(); }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`${client.name} POS login`}
      subtitle={`${restaurantName} · ${client.name} restaurant ${link.externalRestaurantRef}`}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={saving || removing}>Close</Btn>
          {!connectorLevel && (
            <Btn variant="primary" onClick={save} disabled={!complete || saving}>
              {saving ? (verify ? 'Checking…' : 'Saving…') : status?.saved ? 'Replace login' : 'Save login'}
            </Btn>
          )}
        </>
      }
    >
      <div className="cp-stack cp-stack-5">
        <div className="cp-int-box">
          {status === null ? (
            <span className="cp-int-muted">Loading…</span>
          ) : connectorLevel ? (
            <span>This connector uses one login for every restaurant, set on integration-service. Nothing to enter here.</span>
          ) : status.saved ? (
            <div className="cp-int-box__row">
              <span>
                <span className="cp-rest-pill cp-rest-pill--active">Saved</span>{' '}
                <span className="cp-int-muted">on {fmtDateTime(status.savedAt)}</span>
              </span>
              {confirmRemove ? (
                <span style={{ display: 'flex', gap: 8 }}>
                  <Btn variant="ghost" onClick={() => setConfirmRemove(false)}>Keep</Btn>
                  <Btn variant="secondary" onClick={remove} disabled={removing}>{removing ? 'Removing…' : 'Remove login'}</Btn>
                </span>
              ) : (
                <Btn variant="ghost" onClick={() => setConfirmRemove(true)}>Remove</Btn>
              )}
            </div>
          ) : (
            <span><span className="cp-rest-pill cp-rest-pill--pending">Not saved</span>{' '}
              <span className="cp-int-muted">Bills can’t be read until a login is saved.</span></span>
          )}
        </div>

        {!connectorLevel && status !== null && (
          <form className="cp-stack cp-stack-4" onSubmit={save} noValidate autoComplete="off">
            {fields.map(f => (
              <Field key={f} label={label(f)} htmlFor={`partner-login-${f}`}>
                {/password|secret/i.test(f) ? (
                  <PasswordInput id={`partner-login-${f}`} value={values[f] ?? ''} autoComplete="new-password"
                                 onChange={e => setValues(v => ({ ...v, [f]: e.target.value }))} />
                ) : (
                  <Input id={`partner-login-${f}`} value={values[f] ?? ''} autoComplete="off"
                         onChange={e => setValues(v => ({ ...v, [f]: e.target.value }))} />
                )}
              </Field>
            ))}
            <Checkbox id="partner-login-verify" checked={verify} onChange={setVerify}>
              <span>Check the login with {client.name} before saving
                <span className="cp-int-muted"> (untick only if {client.name} is unreachable)</span></span>
            </Checkbox>
            <p className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)', margin: 0 }}>
              Stored encrypted. CTPay never shows a saved login again; to change it, enter a new one.
            </p>
          </form>
        )}
      </div>
    </Modal>
  );
}
