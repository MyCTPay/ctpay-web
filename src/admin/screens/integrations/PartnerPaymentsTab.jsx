import { useEffect, useState } from 'react';
import { Field } from '@/common/field';
import { Textarea } from '@/common/textarea';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { RestaurantBtn as Btn } from '@/admin/screens/restaurants/RestaurantBtn';
import {
  api, asList, fmtDateTime, fmtMoney, PAYMENT_STATUS_META, PAYMENT_STATUSES,
} from './integrationUtils';

// Mirrors PartnerPaymentService: retry re-asks the bank for an open/abandoned checkout, or re-reports a captured
// payment to the partner; resolve is for staff who settled it outside CTPay (refund, entered at the POS…).
const RETRYABLE  = new Set(['CHECKOUT_PENDING', 'CANCELLED', 'EXPIRED', 'NEEDS_ATTENTION', 'CONFIRM_RETRY']);
const RESOLVABLE = new Set(['NEEDS_ATTENTION', 'CONFIRM_RETRY']);

/** The partner's diner payments, newest first, with the staff actions for ones that need someone. */
export function PartnerPaymentsTab({ client, restaurants }) {
  const [status, setStatus]     = useState('NEEDS_ATTENTION');
  const [payments, setPayments] = useState(null);
  const [resolving, setResolving] = useState(null);
  const [note, setNote]         = useState('');
  const [busy, setBusy]         = useState(null);

  const { execute: fetchPayments, loading } = useAPI({ errorMessage: 'Failed to load payments.' });
  const { execute: retry }   = useAPI({ successMessage: 'Retried.' });
  const { execute: resolve, loading: resolveLoading } = useAPI({ successMessage: 'Marked as resolved.' });

  const load = () =>
    fetchPayments(api.payments(client.clientId, status)).then(({ data }) => setPayments(data ? asList(data) : []));

  useEffect(() => {
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.clientId, status]);

  const replace = updated => setPayments(ps => ps.map(p => (p.paymentId === updated.paymentId ? updated : p)));

  const doRetry = async p => {
    setBusy(p.paymentId);
    const { data } = await retry(api.retry(p.paymentId), { method: 'POST' });
    setBusy(null);
    if (data) replace(data);
  };

  const doResolve = async () => {
    const { data } = await resolve(api.resolve(resolving.paymentId), {
      method: 'POST',
      body: JSON.stringify({ note: note.trim() || null }),
    });
    if (data) replace(data);
    setResolving(null);
    setNote('');
  };

  const nameOf = id => restaurants.find(r => r.id === id)?.name ?? (id ? `#${id}` : '—');

  return (
    <div className="cp-stack cp-stack-4">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <select className="cp-input cp-select" style={{ maxWidth: 240 }} value={status}
                onChange={e => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {PAYMENT_STATUSES.map(s => <option key={s} value={s}>{PAYMENT_STATUS_META[s].label}</option>)}
        </select>
        <Btn variant="ghost" onClick={load} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Btn>
      </div>

      {payments === null || (loading && payments.length === 0) ? (
        <p className="cp-int-muted">Loading payments…</p>
      ) : payments.length === 0 ? (
        <div className="cp-rest-branches-empty">
          <p>{status === 'NEEDS_ATTENTION' ? 'Nothing needs attention.' : 'No payments.'}</p>
        </div>
      ) : (
        <table className="cp-txn-table">
          <thead>
            <tr>
              <th>Payment</th>
              <th style={{ width: 150 }}>Amount</th>
              <th style={{ width: 160 }} aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {payments.map(p => {
              const sm = PAYMENT_STATUS_META[p.status] ?? { label: p.status, cls: 'inactive' };
              return (
                <tr key={p.paymentId}>
                  <td>
                    <div className="cp-txn-table__id"><code className="cp-int-code">{p.paymentId}</code></div>
                    <div className="cp-txn-table__id-sub">
                      {nameOf(p.restaurantId)} · table {p.tableRef} · {p.mode === 'BY_ITEM' ? 'by item' : 'full bill'}
                    </div>
                    <div className="cp-txn-table__id-sub">
                      {fmtDateTime(p.createdAt)}
                      {p.ctpayPaymentId && <> · CTPay payment #{p.ctpayPaymentId}</>}
                    </div>
                    {p.lastError && <div className="cp-int-error-line">{p.lastError}</div>}
                  </td>
                  <td>
                    <div className="cp-int-nowrap">{fmtMoney(p.amount, p.currency)}</div>
                    {Number(p.tipAmount) > 0 && (
                      <div className="cp-int-nowrap cp-int-muted">incl. tip {fmtMoney(p.tipAmount, p.currency)}</div>
                    )}
                    <span className={`cp-rest-pill cp-rest-pill--${sm.cls}`} style={{ marginTop: 6 }}>{sm.label}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      {RETRYABLE.has(p.status) && (
                        <Btn variant="secondary" onClick={() => doRetry(p)} disabled={busy === p.paymentId}>
                          {busy === p.paymentId ? '…' : 'Retry'}
                        </Btn>
                      )}
                      {RESOLVABLE.has(p.status) && (
                        <Btn variant="ghost" onClick={() => { setResolving(p); setNote(''); }}>Resolve</Btn>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <Modal
        open={!!resolving}
        onClose={() => setResolving(null)}
        title="Mark as resolved"
        subtitle={resolving ? `${resolving.paymentId} · ${fmtMoney(resolving.amount, resolving.currency)}` : ''}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setResolving(null)} disabled={resolveLoading}>Cancel</Btn>
            <Btn variant="primary" onClick={doResolve} disabled={resolveLoading}>{resolveLoading ? 'Saving…' : 'Mark resolved'}</Btn>
          </>
        }
      >
        <div className="cp-stack cp-stack-4">
          <p style={{ margin: 0 }}>
            Use this when staff settled the payment outside CTPay, for example refunded it or entered it at the POS.
            CTPay stops trying to report it to {client.name} and frees the bill lines.
          </p>
          <Field label="Note" htmlFor="resolve-note" hint="What was done. Kept on the payment.">
            <Textarea id="resolve-note" value={note} onChange={e => setNote(e.target.value)} rows={3} maxLength={500} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
