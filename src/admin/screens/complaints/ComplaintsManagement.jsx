import { useState, useMemo, useEffect, useCallback } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { useAPI } from '@/app/hooks/useAPI';
import { COMPLAINT_ROOT, PAYMENT_ROOT } from '@/config/api';

const Icon = AdminIcon;

function Btn({ variant = 'primary', children, style, ...rest }) {
  return (
    <button type="button" className={`cp-btn cp-btn--${variant}`} style={style} {...rest}>
      {children}
    </button>
  );
}

/* ---- Constants ---- */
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
const usd     = n   => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const fmtDate = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

const normalizeStatus = s => {
  const map = { OPEN: 'Open', IN_PROGRESS: 'In progress', RESOLVED: 'Resolved', CLOSED: 'Closed' };
  return map[String(s ?? '')] ?? 'Open';
};

const mapComplaint = raw => ({
  id:          String(raw.id),
  orderNumber: raw.orderNumber != null ? String(raw.orderNumber) : null,
  branchId:    raw.branchId ?? null,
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
function ComplaintDetail({ complaint: c, open, onClose, onStatusChange, onRefund }) {
  const [confirmRefund, setConfirmRefund] = useState(false);

  useEffect(() => { if (!open) setConfirmRefund(false); }, [open]);

  if (!c) return null;
  const meta         = STATUS_META[c.status] ?? STATUS_META['Open'];
  const isCharge     = CHARGE_TYPES.has(c.type);
  const isActionable = c.status === 'Open' || c.status === 'In progress';
  const canRefund    = c.paymentId != null && c.amount != null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Complaint ${c.id}`}
      subtitle={
        <span>
          Branch {c.branchId} · {fmtDate(c.createdAt)} · {fmtTime(c.createdAt)}
          {' · '}
          <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`} style={{ marginLeft: 4 }}>{meta.label}</span>
        </span>
      }
      footer={
        confirmRefund ? (
          <>
            <span style={{ marginRight: 'auto', alignSelf: 'center', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
              Refund {usd(c.amount)} to the customer?
            </span>
            <Btn variant="ghost" onClick={() => setConfirmRefund(false)}>Cancel</Btn>
            <Btn variant="primary" style={{ background: '#fbbf24', borderColor: '#fbbf24' }}
              onClick={() => { onRefund(c); setConfirmRefund(false); onClose(); }}
            >
              Confirm refund
            </Btn>
          </>
        ) : (
          <>
            <Btn variant="ghost" onClick={onClose}>Close</Btn>
            {canRefund && (
              <Btn variant="ghost" style={{ color: '#fbbf24' }} onClick={() => setConfirmRefund(true)}>
                Initiate refund
              </Btn>
            )}
            {isActionable && (
              <>
                <Btn variant="ghost" style={{ color: '#ff8585' }}
                  onClick={() => { onStatusChange(c, 'CLOSED'); onClose(); }}
                >
                  Mark as closed
                </Btn>
                <Btn variant="primary" onClick={() => { onStatusChange(c, 'RESOLVED'); onClose(); }}>
                  <Icon.Check /> Mark resolved
                </Btn>
              </>
            )}
          </>
        )
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        <div className="cp-inv__meta">
          <div>
            <div className="cp-inv__meta-item-label">Branch</div>
            <div className="cp-inv__meta-item-value">Branch {c.branchId}</div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Type</div>
            <div className="cp-inv__meta-item-value">{c.type}</div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Subject</div>
            <div className="cp-inv__meta-item-value">{c.subject}</div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Date filed</div>
            <div className="cp-inv__meta-item-value">
              {fmtDate(c.createdAt)}
              <br />
              <span style={{ color: 'var(--color-text-muted)' }}>{fmtTime(c.createdAt)}</span>
            </div>
          </div>
          {isCharge && (
            <div>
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

/* ---- Page ---- */
export function ComplaintsManagement() {
  const { execute: fetchComplaints, loading: complaintsLoading } = useAPI({ errorMessage: 'Failed to load complaints.' });
  const { execute: updateStatus   } = useAPI({ successMessage: 'Status updated.',   errorMessage: 'Failed to update status.'   });
  const { execute: refundPayment  } = useAPI({ successMessage: 'Refund initiated.', errorMessage: 'Failed to initiate refund.' });

  const [complaints, setComplaints] = useState([]);
  const [filterStatus, setFilterStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);

  const loadComplaints = useCallback(async () => {
    const { data } = await fetchComplaints(`${COMPLAINT_ROOT}/complaints`);
    if (!data) return;
    const list = Array.isArray(data) ? data : (data.content ?? data.data ?? []);
    setComplaints(list.map(mapComplaint));
  }, [fetchComplaints]);

  useEffect(() => { loadComplaints(); }, [loadComplaints]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints
      .filter(c => {
        if (filterStatus !== 'All' && c.status !== filterStatus) return false;
        if (q) {
          const hay = [c.id, c.type, c.subject, String(c.branchId ?? ''), c.description || ''].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        String(b.updatedAt ?? b.createdAt ?? '').localeCompare(String(a.updatedAt ?? a.createdAt ?? ''))
      );
  }, [complaints, filterStatus, search]);

  const stats = useMemo(() => {
    let open = 0, inProgress = 0, resolved = 0, closed = 0, disputedTotal = 0;
    for (const c of complaints) {
      if (c.status === 'Open') open++;
      else if (c.status === 'In progress') inProgress++;
      else if (c.status === 'Resolved') resolved++;
      else if (c.status === 'Closed') closed++;
      if (c.amount != null) disputedTotal += c.amount;
    }
    return { total: complaints.length, open, inProgress, resolved, closed, disputedTotal };
  }, [complaints]);

  const activeComplaint = active ? complaints.find(c => c.id === active) ?? null : null;

  const handleRefund = async complaint => {
    await refundPayment(`${PAYMENT_ROOT}/payments/${complaint.paymentId}/refunds`, {
      method: 'POST',
      body: JSON.stringify({ amount: complaint.amount }),
    });
  };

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

  const STATUS_FILTERS = ['All', 'Open', 'In progress', 'Resolved', 'Closed'];

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Complaints</h1>
          <div className="cp-dash__sub">
            {stats.total} total · {stats.open} open
          </div>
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
          <div className="cp-orders-quick__value" style={{ color: '#4ade80' }}>{stats.resolved}</div>
          <div className="cp-orders-quick__sub">closed successfully</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Disputed</div>
          <div className="cp-orders-quick__value" style={{ color: '#ff8585' }}>{usd(stats.disputedTotal)}</div>
          <div className="cp-orders-quick__sub">total in dispute</div>
        </div>
      </section>

      <div className="cp-txn-toolbar">
        <div className="cp-txn-toolbar__left">
          <div className="cp-segmented" role="tablist" aria-label="Status filter">
            {STATUS_FILTERS.map(f => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filterStatus === f}
                className={`cp-segmented__btn${filterStatus === f ? ' cp-segmented__btn--active' : ''}`}
                onClick={() => setFilterStatus(f)}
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
              <th style={{ width: 155 }}>Date filed</th>
              <th style={{ width: 100 }}>Order #</th>
              <th style={{ width: 90  }}>Branch</th>
              <th style={{ width: 165 }}>Type</th>
              <th>Subject</th>
              <th style={{ textAlign: 'right', width: 120 }}>Amount</th>
              <th style={{ width: 125 }}>Status</th>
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
                    <div className="cp-txn-table__desc">{c.branchId ?? '—'}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{c.type}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{c.subject}</div>
                    {c.description && (
                      <div className="cp-txn-table__desc-sub" style={{ fontStyle: 'italic' }}>
                        {c.description.length > 55 ? `${c.description.slice(0, 55)}…` : c.description}
                      </div>
                    )}
                  </td>
                  <td
                    className="cp-txn-table__amount"
                    style={{ color: c.amount != null ? '#ff8585' : 'var(--color-text-muted)' }}
                  >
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
        onRefund={handleRefund}
      />
    </>
  );
}
