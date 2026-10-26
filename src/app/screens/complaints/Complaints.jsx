import { useState, useMemo, useEffect, useCallback } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { useAuth } from '@/app/context/AuthContext';
import { useAPI } from '@/app/hooks/useAPI';
import { ORDER_ROOT, COMPLAINT_ROOT } from '@/config/api';

const Icon = AdminIcon;

function Btn({ variant = 'primary', children, style, ...rest }) {
  return (
    <button type="button" className={`cp-btn cp-btn--${variant}`} style={style} {...rest}>
      {children}
    </button>
  );
}

/* ---- Constants ---- */
const COMPLAINT_TYPES = [
  'Incorrect charge',
  'Food quality',
  'Service issue',
  'Order error',
  'Other',
];

const CHARGE_TYPES = new Set(['Incorrect charge']);

const TYPE_TO_ENUM = {
  'Incorrect charge': 'INCORRECT_CHARGE',
  'Food quality':     'FOOD_QUALITY',
  'Service issue':    'SERVICE_ISSUE',
  'Order error':      'ORDER_ERROR',
  'Other':            'OTHER',
};

const ENUM_TO_TYPE = Object.fromEntries(Object.entries(TYPE_TO_ENUM).map(([k, v]) => [v, k]));

const STATUS_META = {
  'Open':        { label: 'Open',        pill: 'pending' },
  'In progress': { label: 'In progress', pill: 'pending' },
  'Resolved':    { label: 'Resolved',    pill: 'ok'      },
  'Closed':      { label: 'Closed',      pill: 'ok'      },
};

/* ---- Helpers ---- */
const usd = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const fmtDate = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

const normalizeStatus = s => {
  const map = { OPEN: 'Open', IN_PROGRESS: 'In progress', RESOLVED: 'Resolved', CLOSED: 'Closed' };
  return map[String(s ?? '')] ?? 'Open';
};

const mapComplaint = raw => ({
  id:          String(raw.id),
  orderNumber: raw.orderNumber != null ? String(raw.orderNumber) : null,
  type:        ENUM_TO_TYPE[raw.complaintType] ?? 'Other',
  orderId:     raw.orderId ?? null,
  paymentId:   raw.paymentId ?? null,
  status:      normalizeStatus(raw.status),
  createdAt:   raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
  updatedAt:   raw.updatedAt ?? raw.updated_at ?? null,
  amount:      raw.disputedAmount != null ? Number(raw.disputedAmount) : null,
  subject:     raw.subject ?? '',
  description: raw.description ?? '',
});

/* ---- Detail modal ---- */
function ComplaintDetail({ complaint: c, open, onClose, onEdit, onStatusChange }) {
  if (!c) return null;
  const meta = STATUS_META[c.status] ?? STATUS_META['Open'];
  const isCharge = CHARGE_TYPES.has(c.type);
  const isActionable = c.status === 'Open' || c.status === 'In progress';

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Complaint ${c.id}`}
      subtitle={
        <span>
          {fmtDate(c.createdAt)} · {fmtTime(c.createdAt)}
          {' · '}
          <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`} style={{ marginLeft: 4 }}>{meta.label}</span>
        </span>
      }
      footer={
        <>
          <div style={{ display: 'flex', gap: 'var(--space-3)', marginRight: 'auto' }}>
            <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
            <Btn variant="ghost" onClick={() => { onEdit(c); onClose(); }}>Edit</Btn>
          </div>
          {isActionable && (
            <>
              <Btn variant="ghost" style={{ color: '#ff8585' }} onClick={() => { onStatusChange(c, 'CLOSED'); onClose(); }}>
                Mark as closed
              </Btn>
              <Btn variant="primary" onClick={() => { onStatusChange(c, 'RESOLVED'); onClose(); }}>
                <Icon.Check /> Mark resolved
              </Btn>
            </>
          )}
        </>
      }
    >
      <div className="cp-stack cp-stack-5">
        <div className="cp-cmp-detail-grid">
          <div className="cp-cmp-detail-cell">
            <div className="cp-inv__meta-item-label">Type</div>
            <div className="cp-inv__meta-item-value">{c.type}</div>
          </div>
          <div className="cp-cmp-detail-cell">
            <div className="cp-inv__meta-item-label">Subject</div>
            <div className="cp-inv__meta-item-value">{c.subject}</div>
          </div>
          <div className="cp-cmp-detail-cell">
            <div className="cp-inv__meta-item-label">Date filed</div>
            <div className="cp-inv__meta-item-value">
              {fmtDate(c.createdAt)}
              <br />
              <span style={{ color: 'var(--color-text-muted)' }}>{fmtTime(c.createdAt)}</span>
            </div>
          </div>
          {isCharge && (
            <div className="cp-cmp-detail-cell">
              <div className="cp-inv__meta-item-label">Disputed amount</div>
              <div className="cp-inv__meta-item-value" style={{ color: '#ff8585' }}>
                {c.amount != null ? usd(c.amount) : '—'}
              </div>
            </div>
          )}
        </div>

        {c.description && (
          <div className="cp-banner" role="note">
            <span className="cp-banner__icon"><Icon.Info /></span>
            <div>
              <div className="cp-banner__title">Description</div>
              <p className="cp-banner__body">{c.description}</p>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ---- Create dialog ---- */
function CreateComplaintDialog({ open, onClose, onSubmit, orders = [], ordersLoading = false }) {
  const { execute: fetchPayments, loading: paymentsLoading } = useAPI({ showErrorToast: false });

  const [type, setType] = useState(COMPLAINT_TYPES[0]);
  const [orderId, setOrderId] = useState('');
  const [payments, setPayments] = useState([]);
  const [paymentId, setPaymentId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(COMPLAINT_TYPES[0]);
    setOrderId('');
    setPayments([]);
    setPaymentId('');
    setSubject('');
    setDescription('');
    setAmount('');
    setTouched(false);
  }, [open]);

  useEffect(() => {
    if (!orderId) { setPayments([]); setPaymentId(''); return; }
    fetchPayments(`${ORDER_ROOT}/orders/${orderId}/payments?method=CARD`).then(({ data }) => {
      if (!data) return;
      const list = Array.isArray(data) ? data : (data.content ?? data.data ?? []);
      setPayments(list);
      if (list.length === 1) setPaymentId(String(list[0].id));
      else setPaymentId('');
    });
  }, [orderId]);

  const isCharge = CHARGE_TYPES.has(type);
  const orderIdError   = touched && !orderId ? 'Order is required' : '';
  const paymentIdError = touched && orderId && !paymentsLoading && payments.length > 0 && !paymentId
    ? 'Payment is required'
    : '';
  const subjectError = touched && !subject.trim() ? 'Subject is required' : '';
  const amountError  = touched && isCharge && amount && isNaN(Number(amount)) ? 'Enter a valid amount' : '';

  const submit = e => {
    e.preventDefault();
    setTouched(true);
    if (!orderId || !paymentId || !subject.trim()) return;
    if (isCharge && amount && isNaN(Number(amount))) return;
    onSubmit({
      complaintType:   TYPE_TO_ENUM[type],
      orderId:         Number(orderId),
      paymentId:       Number(paymentId),
      disputedAmount:  isCharge && amount ? Number(amount) : null,
      subject:         subject.trim(),
      description:     description.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New complaint"
      subtitle="File a new guest complaint or dispute"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" onClick={submit}>Submit complaint</Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Complaint type" htmlFor="cmp-type">
          <select
            id="cmp-type"
            className="cp-input"
            value={type}
            onChange={e => setType(e.target.value)}
          >
            {COMPLAINT_TYPES.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </Field>

        <Field label="Order" htmlFor="cmp-order" error={orderIdError}>
          <select
            id="cmp-order"
            className="cp-input"
            value={orderId}
            onChange={e => setOrderId(e.target.value)}
            disabled={ordersLoading}
          >
            <option value="">{ordersLoading ? 'Loading orders…' : 'Select an order'}</option>
            {orders.map(o => (
              <option key={o.id} value={o.id}>
                {o.number ? `#${o.number}` : o.id}
                {o.total != null ? ` — ${usd(o.total)}` : ''}
              </option>
            ))}
          </select>
        </Field>

        {orderId && (
          <Field label="Payment" htmlFor="cmp-payment" error={paymentIdError}>
            <select
              id="cmp-payment"
              className="cp-input"
              value={paymentId}
              onChange={e => setPaymentId(e.target.value)}
              disabled={paymentsLoading || payments.length === 1}
            >
              {paymentsLoading && <option value="">Loading payments…</option>}
              {!paymentsLoading && payments.length === 0 && <option value="">No payments found</option>}
              {!paymentsLoading && payments.length > 1 && <option value="">Select a payment</option>}
              {payments.map(p => (
                <option key={p.id} value={p.id}>
                  {p.amount != null ? usd(Number(p.amount)) : `Payment ${p.id}`}
                  {p.status        ? ` · ${p.status}`        : ''}
                  {p.paymentMethod ? ` · ${p.paymentMethod}` : ''}
                </option>
              ))}
            </select>
          </Field>
        )}

        <Field label="Subject" htmlFor="cmp-subject" error={subjectError}>
          <Input
            id="cmp-subject"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="Brief summary of the issue"
            autoFocus
            error={subjectError}
          />
        </Field>

        {isCharge && (
          <Field label="Disputed amount (optional)" htmlFor="cmp-amount" error={amountError} hint="Leave blank if unknown">
            <Input
              id="cmp-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
              error={amountError}
            />
          </Field>
        )}

        <Field label="Description (optional)" htmlFor="cmp-desc">
          <textarea
            id="cmp-desc"
            className="cp-input"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Describe the issue…"
            rows={3}
            style={{ resize: 'vertical' }}
          />
        </Field>
      </form>
    </Modal>
  );
}

/* ---- Edit dialog ---- */
function EditComplaintDialog({ open, complaint, onClose, onSubmit, orders = [], ordersLoading = false }) {
  const [type, setType] = useState(COMPLAINT_TYPES[0]);
  const [orderId, setOrderId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open || !complaint) return;
    setType(complaint.type ?? COMPLAINT_TYPES[0]);
    setOrderId(complaint.orderId != null ? String(complaint.orderId) : '');
    setSubject(complaint.subject ?? '');
    setDescription(complaint.description ?? '');
    setAmount(complaint.amount != null ? String(complaint.amount) : '');
    setTouched(false);
  }, [open, complaint]);

  const isCharge = CHARGE_TYPES.has(type);
  const subjectError = touched && !subject.trim() ? 'Subject is required' : '';
  const amountError  = touched && isCharge && amount && isNaN(Number(amount)) ? 'Enter a valid amount' : '';

  const submit = e => {
    e.preventDefault();
    setTouched(true);
    if (!subject.trim()) return;
    if (isCharge && amount && isNaN(Number(amount))) return;
    onSubmit({
      complaintType:  TYPE_TO_ENUM[type],
      orderId:        orderId ? Number(orderId) : null,
      disputedAmount: isCharge && amount ? Number(amount) : null,
      subject:        subject.trim(),
      description:    description.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={complaint ? `Edit complaint ${complaint.id}` : 'Edit complaint'}
      subtitle="Update the complaint details"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" onClick={submit}>Save changes</Btn>
        </>
      }
    >
      <form className="cp-stack cp-stack-5" onSubmit={submit} noValidate>
        <Field label="Complaint type" htmlFor="edit-cmp-type">
          <select
            id="edit-cmp-type"
            className="cp-input"
            value={type}
            onChange={e => setType(e.target.value)}
          >
            {COMPLAINT_TYPES.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </Field>

        <Field label="Order (optional)" htmlFor="edit-cmp-order">
          <select
            id="edit-cmp-order"
            className="cp-input"
            value={orderId}
            onChange={e => setOrderId(e.target.value)}
            disabled={ordersLoading}
          >
            <option value="">{ordersLoading ? 'Loading orders…' : 'No order selected'}</option>
            {orders.map(o => (
              <option key={o.id} value={o.id}>
                {o.number ? `#${o.number}` : o.id}
                {o.total != null ? ` — ${usd(o.total)}` : ''}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Subject" htmlFor="edit-cmp-subject" error={subjectError}>
          <Input
            id="edit-cmp-subject"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="Brief summary of the issue"
            error={subjectError}
          />
        </Field>

        {isCharge && (
          <Field label="Disputed amount (optional)" htmlFor="edit-cmp-amount" error={amountError} hint="Leave blank if unknown">
            <Input
              id="edit-cmp-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
              error={amountError}
            />
          </Field>
        )}

        <Field label="Description (optional)" htmlFor="edit-cmp-desc">
          <textarea
            id="edit-cmp-desc"
            className="cp-input"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Describe the issue…"
            rows={3}
            style={{ resize: 'vertical' }}
          />
        </Field>
      </form>
    </Modal>
  );
}

/* ---- Page ---- */
export function Complaints() {
  const { user } = useAuth();
  const branchId = user?.branchId ?? null;

  const { execute: fetchComplaints, loading: complaintsLoading } = useAPI({ errorMessage: 'Failed to load complaints.' });
  const { execute: createComplaint } = useAPI({ successMessage: 'Complaint submitted.',  errorMessage: 'Failed to submit complaint.'  });
  const { execute: updateComplaint } = useAPI({ successMessage: 'Complaint updated.',    errorMessage: 'Failed to update complaint.'   });
  const { execute: updateStatus    } = useAPI({ successMessage: 'Status updated.',       errorMessage: 'Failed to update status.'      });
  const { execute: fetchOrders, loading: ordersLoading } = useAPI({ showErrorToast: false });

  const [orders, setOrders] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const loadComplaints = useCallback(async () => {
    if (branchId == null) return;
    const { data } = await fetchComplaints(`${COMPLAINT_ROOT}/complaints?branchId=${branchId}`);
    if (!data) return;
    const list = Array.isArray(data) ? data : (data.content ?? data.data ?? []);
    setComplaints(list.map(mapComplaint));
  }, [branchId, fetchComplaints]);

  useEffect(() => { loadComplaints(); }, [loadComplaints]);

  const editOpen = editTarget !== null;

  useEffect(() => {
    if ((!createOpen && !editOpen) || branchId == null) return;
    const params = new URLSearchParams();
    if (user?.restaurantId != null) params.set('restaurantId', user.restaurantId);
    params.set('branchId', branchId);
    params.set('paymentStatus', 'PAID');
    fetchOrders(`${ORDER_ROOT}/orders?${params.toString()}`).then(({ data }) => {
      if (!data) return;
      const list = Array.isArray(data) ? data : (data.content ?? data.data ?? []);
      setOrders(list.map(o => ({
        id:     o.id ?? o.orderId,
        number: String(o.orderNumber ?? o.orderNum ?? o.number ?? o.id ?? ''),
        total:  Number(o.totalAmount ?? o.total ?? o.grandTotal ?? 0) || 0,
      })));
    });
  }, [createOpen, editOpen]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints
      .filter(c => {
        if (filter !== 'All' && c.status !== filter) return false;
        if (q) {
          const hay = [c.id, c.type, c.subject, c.description || ''].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        String(b.updatedAt ?? b.createdAt ?? '').localeCompare(String(a.updatedAt ?? a.createdAt ?? ''))
      );
  }, [complaints, filter, search]);

  const stats = useMemo(() => {
    let open = 0, inProgress = 0, resolved = 0, closed = 0, disputedTotal = 0;
    for (const c of complaints) {
      if (c.status === 'Open') open++;
      else if (c.status === 'In progress') inProgress++;
      else if (c.status === 'Resolved') resolved++;
      else if (c.status === 'Closed') closed++;
      if (c.amount != null) disputedTotal += c.amount;
    }
    return { open, inProgress, resolved, closed, disputedTotal };
  }, [complaints]);

  const activeComplaint = active ? complaints.find(c => c.id === active) ?? null : null;

  const handleStatusChange = async (complaint, newStatus) => {
    const { data } = await updateStatus(`${COMPLAINT_ROOT}/complaints/${complaint.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    });
    if (data) {
      setComplaints(cs => cs.map(c => c.id === complaint.id ? mapComplaint(data) : c));
    } else {
      setComplaints(cs => cs.map(c => c.id === complaint.id ? { ...c, status: normalizeStatus(newStatus) } : c));
    }
  };

  const handleEdit = async formData => {
    const { data } = await updateComplaint(`${COMPLAINT_ROOT}/complaints/${editTarget.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...formData, branchId }),
    });
    if (data) {
      setComplaints(cs => cs.map(c => c.id === editTarget.id ? mapComplaint(data) : c));
    }
    setEditTarget(null);
  };

  const handleCreate = async formData => {
    const { data } = await createComplaint(`${COMPLAINT_ROOT}/complaints`, {
      method: 'POST',
      body: JSON.stringify({ ...formData, branchId }),
    });
    if (data) {
      setComplaints(cs => [mapComplaint(data), ...cs]);
    }
    setCreateOpen(false);
  };

  const FILTERS = ['All', 'Open', 'In progress', 'Resolved', 'Closed'];

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Complaints</h1>
          <div className="cp-dash__sub">{complaints.length} total · {stats.open} open</div>
        </div>
        <div className="cp-menu__items-actions">
          <Btn variant="primary" onClick={() => setCreateOpen(true)}>
            <Icon.Plus /> New complaint
          </Btn>
        </div>
      </header>

      <section className="cp-orders-quick">
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Open</div>
          <div className="cp-orders-quick__value">{stats.open}</div>
          <div className="cp-orders-quick__sub">awaiting review</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">In progress</div>
          <div className="cp-orders-quick__value">{stats.inProgress}</div>
          <div className="cp-orders-quick__sub">being handled</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Resolved</div>
          <div className="cp-orders-quick__value">{stats.resolved}</div>
          <div className="cp-orders-quick__sub">closed successfully</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Closed</div>
          <div className="cp-orders-quick__value">{stats.closed}</div>
          <div className="cp-orders-quick__sub">not actioned</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Disputed</div>
          <div className="cp-orders-quick__value" style={{ color: '#ff8585' }}>{usd(stats.disputedTotal)}</div>
          <div className="cp-orders-quick__sub">total amount in dispute</div>
        </div>
      </section>

      <div className="cp-txn-toolbar">
        <div className="cp-txn-toolbar__left">
          <div className="cp-segmented" role="tablist" aria-label="Status filter">
            {FILTERS.map(f => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                className={`cp-segmented__btn ${filter === f ? 'cp-segmented__btn--active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="cp-txn-toolbar__right">
          <div className="cp-menu__search">
            <Icon.Search />
            <input
              type="search"
              placeholder="Search id, type, subject…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search complaints"
            />
          </div>
        </div>
      </div>

      {complaintsLoading ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>Loading complaints…</h3>
        </div>
      ) : filtered.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>No complaints match this filter.</h3>
        </div>
      ) : (
        <table className="cp-txn-table">
          <thead>
            <tr>
              <th style={{ width: 160 }}>Date filed</th>
              <th style={{ width: 120 }}>Order #</th>
              <th style={{ width: 180 }}>Type</th>
              <th>Subject</th>
              <th style={{ textAlign: 'right', width: 130 }}>Amount</th>
              <th style={{ width: 130 }}>Status</th>
              <th style={{ width: 32 }} aria-label="Open" />
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => {
              const meta = STATUS_META[c.status] || STATUS_META['Open'];
              return (
                <tr
                  key={c.id}
                  tabIndex={0}
                  onClick={() => setActive(c.id)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(c.id); } }}
                >
                  <td>
                    <div className="cp-txn-table__date">{fmtDate(c.createdAt)}</div>
                    <div className="cp-txn-table__date-sub">{fmtTime(c.createdAt)}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__id">{c.orderNumber ?? '—'}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{c.type}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{c.subject}</div>
                    {c.description && (
                      <div className="cp-txn-table__desc-sub" style={{ fontStyle: 'italic' }}>
                        {c.description.length > 60 ? `${c.description.slice(0, 60)}…` : c.description}
                      </div>
                    )}
                  </td>
                  <td className="cp-txn-table__amount" style={{ color: c.amount != null ? '#ff8585' : 'var(--color-text-muted)' }}>
                    {c.amount != null ? usd(c.amount) : '—'}
                  </td>
                  <td>
                    <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`}>{meta.label}</span>
                  </td>
                  <td className="cp-txn-table__chev">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <ComplaintDetail
        complaint={activeComplaint}
        open={!!activeComplaint}
        onClose={() => setActive(null)}
        onEdit={c => setEditTarget(c)}
        onStatusChange={handleStatusChange}
      />

      <CreateComplaintDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        orders={orders}
        ordersLoading={ordersLoading}
      />

      <EditComplaintDialog
        open={editOpen}
        complaint={editTarget}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEdit}
        orders={orders}
        ordersLoading={ordersLoading}
      />
    </>
  );
}
