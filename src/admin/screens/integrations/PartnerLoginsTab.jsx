import { useEffect, useState } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { Switch } from '@/common/switch';
import { useAPI } from '@/app/hooks/useAPI';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import { LoginFields } from './LoginFields';
import { EMPTY_LOGIN, loginBody, loginErrors, loginValid } from './loginForm';
import { asList, authApi, fmtDateTime } from './integrationUtils';

const Icon = AdminIcon;

/**
 * Usernames and passwords for the partner portal. Each login is a user in auth-service tied to this partner's
 * clientId (their access token carries it as partner_client_id). Only CTPay admins set and reset passwords.
 */
export function PartnerLoginsTab({ client }) {
  const [logins, setLogins] = useState(null);
  const [dialog, setDialog] = useState({ kind: null, login: null });

  const { execute: fetchLogins, loading } = useAPI({ errorMessage: 'Failed to load logins.' });
  const { execute: setStatus } = useAPI({ errorMessage: 'Failed to change the login.' });

  const load = () => fetchLogins(authApi.logins(client.clientId)).then(({ data }) => setLogins(data ? asList(data) : []));

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.clientId]);

  const replace = u => setLogins(ls => ls.map(l => (l.id === u.id ? u : l)));
  const close = () => setDialog({ kind: null, login: null });

  const toggle = async (login, on) => {
    const { data } = await setStatus(authApi.loginStatus(login.id), {
      method: 'PATCH',
      body: JSON.stringify({ status: on ? 'ACTIVE' : 'DISABLED' }),
    });
    if (data) replace(data);
  };

  return (
    <div className="cp-stack cp-stack-4">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span className="cp-int-muted" style={{ fontSize: 'var(--fs-sm)' }}>
          Usernames {client.name} signs in to the partner portal with. Only CTPay can reset their passwords.
        </span>
        <Btn variant="primary" onClick={() => setDialog({ kind: 'add', login: null })}><Icon.Plus /> Add login</Btn>
      </div>

      {logins === null || (loading && logins.length === 0) ? (
        <p className="cp-int-muted">Loading logins…</p>
      ) : logins.length === 0 ? (
        <div className="cp-rest-branches-empty">
          <p>No logins yet. {client.name} can’t sign in to the partner portal until you add one.</p>
        </div>
      ) : (
        <div className="cp-rest-branch-list">
          {logins.map(l => (
            <div key={l.id} className="cp-rest-branch-row cp-int-link-row" data-login-username={l.username}>
              <div className="cp-rest-branch-row__info">
                <div className="cp-rest-branch-row__name">
                  <code className="cp-int-code">{l.username}</code>{' '}
                  {l.status === 'ACTIVE'
                    ? <span className="cp-rest-pill cp-rest-pill--active">Active</span>
                    : <span className="cp-rest-pill cp-rest-pill--inactive">Disabled</span>}
                </div>
                <div className="cp-rest-branch-row__meta">
                  <span>added {fmtDateTime(l.createdAt)}</span>
                  {l.passwordChangedAt && <span>password reset {fmtDateTime(l.passwordChangedAt)}</span>}
                </div>
              </div>
              <div className="cp-rest-branch-row__right cp-int-link-row__actions">
                <Switch id={`login-active-${l.id}`} checked={l.status === 'ACTIVE'} onChange={on => toggle(l, on)} />
                <Btn variant="secondary" onClick={() => setDialog({ kind: 'password', login: l })}>Reset password</Btn>
                <button type="button" className="cp-iconbtn cp-iconbtn--danger" aria-label={`Delete login ${l.username}`}
                        onClick={() => setDialog({ kind: 'delete', login: l })}>
                  <Icon.Trash />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {dialog.kind === 'add' && (
        <AddLoginDialog client={client} onClose={close}
                        onAdded={u => { setLogins(ls => [...(ls ?? []), u]); close(); }} />
      )}
      {dialog.kind === 'password' && (
        <SetPasswordDialog login={dialog.login} onClose={close} onSaved={u => { replace(u); close(); }} />
      )}
      {dialog.kind === 'delete' && (
        <DeleteLoginDialog login={dialog.login} onClose={close}
                           onDeleted={id => { setLogins(ls => ls.filter(l => l.id !== id)); close(); }} />
      )}
    </div>
  );
}

function AddLoginDialog({ client, onClose, onAdded }) {
  const [values, setValues]   = useState(EMPTY_LOGIN);
  const [touched, setTouched] = useState(false);
  // auth-service says why it refused (e.g. "Username already taken").
  const { execute: create, loading } = useAPI({ successMessage: 'Login added.' });
  const errors = loginErrors(values, touched);

  const submit = async e => {
    e?.preventDefault();
    setTouched(true);
    if (!loginValid(values)) return;
    const { data } = await create(authApi.createLogin(), { method: 'POST', body: JSON.stringify(loginBody(client.clientId, values)) });
    if (data) onAdded(data);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Add a partner portal login"
      subtitle={`${client.name} · ${client.clientId}`}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" onClick={submit} disabled={loading}>{loading ? 'Adding…' : 'Add login'}</Btn>
        </>
      }
    >
      <form onSubmit={submit} noValidate autoComplete="off" className="cp-stack cp-stack-4">
        <LoginFields idPrefix="add-login" values={values} onChange={setValues} errors={errors} />
        <p className="cp-int-muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
          Give the username and password to {client.name} yourself. CTPay won’t show the password again.
        </p>
      </form>
    </Modal>
  );
}

function SetPasswordDialog({ login, onClose, onSaved }) {
  const [values, setValues]   = useState({ password: '' });
  const [touched, setTouched] = useState(false);
  const { execute: save, loading } = useAPI({ successMessage: 'Password reset.' });
  const errors = loginErrors(values, touched, { passwordOnly: true });

  const submit = async e => {
    e?.preventDefault();
    setTouched(true);
    if (!loginValid(values, { passwordOnly: true })) return;
    const { data } = await save(authApi.loginPassword(login.id), { method: 'PUT', body: JSON.stringify({ password: values.password }) });
    if (data) onSaved(data);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Reset password"
      subtitle={login.username}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" onClick={submit} disabled={loading}>{loading ? 'Saving…' : 'Reset password'}</Btn>
        </>
      }
    >
      <form onSubmit={submit} noValidate autoComplete="off" className="cp-stack cp-stack-4">
        <LoginFields idPrefix="set-password" values={{ ...EMPTY_LOGIN, ...values }} passwordOnly passwordLabel="New password"
                     onChange={v => setValues({ password: v.password })} errors={errors} />
        <p className="cp-int-muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>
          The old password stops working right away, and anyone signed in with it is signed out within the hour.
          Give the new password to the partner yourself.
        </p>
      </form>
    </Modal>
  );
}

function DeleteLoginDialog({ login, onClose, onDeleted }) {
  const { execute: remove, loading } = useAPI({ successMessage: 'Login deleted.', errorMessage: 'Failed to delete the login.' });

  const submit = async () => {
    const { error } = await remove(authApi.login(login.id), { method: 'DELETE' });
    if (!error) onDeleted(login.id);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Delete this login?"
      subtitle={login.username}
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={loading}>Cancel</Btn>
          <Btn variant="primary" className="cp-btn cp-btn--primary cp-int-danger__btn--solid" onClick={submit} disabled={loading}>
            {loading ? 'Deleting…' : 'Delete login'}
          </Btn>
        </>
      }
    >
      <p style={{ margin: 0 }}>
        They can no longer sign in to the partner portal. To block them only for a while, turn the login off instead.
      </p>
    </Modal>
  );
}
