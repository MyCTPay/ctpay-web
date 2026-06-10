import { useState, useMemo, useEffect } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { Field } from '@/common/field';
import { Input } from '@/common/input';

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

const STATUS_META = {
  Requested: { label: 'Requested', pill: 'pending'  },
  Denied:    { label: 'Denied',    pill: 'refund'   },
  Resolved:  { label: 'Resolved',  pill: 'ok'       },
};

/* ---- Seed data ---- */
const SEED = [
  {
    id: 'CP-0006',
    type: 'Incorrect charge',
    status: 'Requested',
    createdAt: '2026-05-03T14:22:00',
    amount: 45.50,
    requester: 'John Smith',
    description: 'Charged twice for the same item on order #1018.',
  },
  {
    id: 'CP-0005',
    type: 'Food quality',
    status: 'Resolved',
    createdAt: '2026-05-03T12:15:00',
    amount: null,
    requester: 'Maria Garcia',
    description: 'Branzino was overcooked and had to be returned to kitchen.',
  },
  {
    id: 'CP-0004',
    type: 'Service issue',
    status: 'Denied',
    createdAt: '2026-05-02T20:45:00',
    amount: null,
    requester: 'David Lee',
    description: 'Server was dismissive when asked about allergens.',
  },
  {
    id: 'CP-0003',
    type: 'Order error',
    status: 'Requested',
    createdAt: '2026-05-02T19:30:00',
    amount: null,
    requester: 'Sarah Johnson',
    description: 'Wrong dish brought to table — ordered cacio e pepe but received ravioli.',
  },
  {
    id: 'CP-0002',
    type: 'Incorrect charge',
    status: 'Resolved',
    createdAt: '2026-05-01T21:10:00',
    amount: 96.00,
    requester: 'Mike Brown',
    description: 'Bistecca was removed from the order but still appeared on the bill.',
  },
  {
    id: 'CP-0001',
    type: 'Other',
    status: 'Requested',
    createdAt: '2026-05-01T18:55:00',
    amount: null,
    requester: 'Emma Wilson',
    description: 'Unpleasant dining experience due to an excessively noisy adjacent table.',
  },
];

/* ---- Helpers ---- */
const usd = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const fmtDate = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const newId = complaints => `CP-${String(complaints.length + 1).padStart(4, '0')}`;

/* ---- Detail modal ---- */
function ComplaintDetail({ complaint: c, open, onClose, onStatusChange }) {
  if (!c) return null;
  const meta = STATUS_META[c.status];
  const isCharge = CHARGE_TYPES.has(c.type);

  return (
    <Modal
      open={open}
      onClose={onClose}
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
          <Btn variant="ghost" onClick={onClose}>Close</Btn>
          {c.status === 'Requested' && (
            <>
              <Btn variant="ghost" style={{ color: '#ff8585' }} onClick={() => { onStatusChange(c.id, 'Denied'); onClose(); }}>
                Deny
              </Btn>
              <Btn variant="primary" onClick={() => { onStatusChange(c.id, 'Resolved'); onClose(); }}>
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
            <div className="cp-inv__meta-item-label">Requester</div>
            <div className="cp-inv__meta-item-value">{c.requester}</div>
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
function CreateComplaintDialog({ open, nextId, onClose, onSubmit }) {
  const [type, setType] = useState(COMPLAINT_TYPES[0]);
  const [requester, setRequester] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(COMPLAINT_TYPES[0]);
    setRequester('');
    setDescription('');
    setAmount('');
    setTouched(false);
  }, [open]);

  const isCharge = CHARGE_TYPES.has(type);
  const requesterError = touched && !requester.trim() ? 'Requester name is required' : '';
  const amountError = touched && isCharge && amount && isNaN(Number(amount)) ? 'Enter a valid amount' : '';

  const submit = e => {
    e.preventDefault();
    setTouched(true);
    if (!requester.trim()) return;
    if (isCharge && amount && isNaN(Number(amount))) return;
    onSubmit({
      id: nextId,
      type,
      status: 'Requested',
      createdAt: new Date().toISOString(),
      amount: isCharge && amount ? Number(amount) : null,
      requester: requester.trim(),
      description: description.trim(),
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

        <Field label="Requester" htmlFor="cmp-requester" error={requesterError}>
          <Input
            id="cmp-requester"
            value={requester}
            onChange={e => setRequester(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="e.g. John Smith"
            autoFocus
            error={requesterError}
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

/* ---- Page ---- */
export function Complaints() {
  const [complaints, setComplaints] = useState(SEED);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter(c => {
      if (filter !== 'All' && c.status !== filter) return false;
      if (q) {
        const hay = [c.id, c.type, c.requester, c.description || ''].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, filter, search]);

  const stats = useMemo(() => {
    let requested = 0, resolved = 0, denied = 0, disputedTotal = 0;
    for (const c of complaints) {
      if (c.status === 'Requested') requested++;
      else if (c.status === 'Resolved') resolved++;
      else if (c.status === 'Denied') denied++;
      if (c.amount != null) disputedTotal += c.amount;
    }
    return { requested, resolved, denied, disputedTotal };
  }, [complaints]);

  const activeComplaint = active ? complaints.find(c => c.id === active) ?? null : null;

  const handleStatusChange = (id, newStatus) => {
    setComplaints(cs => cs.map(c => c.id === id ? { ...c, status: newStatus } : c));
  };

  const handleCreate = data => {
    setComplaints(cs => [data, ...cs]);
    setCreateOpen(false);
  };

  const FILTERS = ['All', 'Requested', 'Denied', 'Resolved'];

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Complaints</h1>
          <div className="cp-dash__sub">{complaints.length} total · {stats.requested} open</div>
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
          <div className="cp-orders-quick__value">{stats.requested}</div>
          <div className="cp-orders-quick__sub">awaiting review</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Resolved</div>
          <div className="cp-orders-quick__value">{stats.resolved}</div>
          <div className="cp-orders-quick__sub">closed successfully</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Denied</div>
          <div className="cp-orders-quick__value">{stats.denied}</div>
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
              placeholder="Search id, type, requester…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search complaints"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="cp-menu__empty cp-menu__empty--lg">
          <h3>No complaints match this filter.</h3>
        </div>
      ) : (
        <table className="cp-txn-table">
          <thead>
            <tr>
              <th style={{ width: 160 }}>Date filed</th>
              <th style={{ width: 120 }}>ID</th>
              <th style={{ width: 180 }}>Type</th>
              <th>Requester</th>
              <th style={{ textAlign: 'right', width: 130 }}>Amount</th>
              <th style={{ width: 130 }}>Status</th>
              <th style={{ width: 32 }} aria-label="Open" />
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => {
              const meta = STATUS_META[c.status] || STATUS_META.Requested;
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
                    <div className="cp-txn-table__id">{c.id}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{c.type}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{c.requester}</div>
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
        onStatusChange={handleStatusChange}
      />

      <CreateComplaintDialog
        open={createOpen}
        nextId={newId(complaints)}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
      />
    </>
  );
}