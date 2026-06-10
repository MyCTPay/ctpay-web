import { useState, useMemo } from 'react';
import { AdminIcon } from '@/common/icon';
import { Modal } from '@/common/modal';
import { useToast } from '@/common/toast';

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

const STATUS_META = {
  Requested: { label: 'Requested', pill: 'pending' },
  Denied:    { label: 'Denied',    pill: 'refund'  },
  Resolved:  { label: 'Resolved',  pill: 'ok'      },
};

/* ---- Seed data ---- */
const RESTAURANTS = [
  { id: 'r_001', name: 'Trattoria Roma'   },
  { id: 'r_002', name: 'The Olive Bistro' },
  { id: 'r_003', name: 'Sakura Garden'    },
  { id: 'r_004', name: 'Casa Mexicana'    },
];

const SEED = [
  { id: 'CP-0012', restaurantId: 'r_001', restaurantName: 'Trattoria Roma',   type: 'Incorrect charge', status: 'Requested', createdAt: '2026-06-02T14:22:00', amount: 45.50, requester: 'John Smith',    description: 'Charged twice for the same item on order #1018.' },
  { id: 'CP-0011', restaurantId: 'r_002', restaurantName: 'The Olive Bistro', type: 'Food quality',     status: 'Resolved',  createdAt: '2026-06-01T12:15:00', amount: null,  requester: 'Maria Garcia',  description: 'Branzino was overcooked and returned to kitchen.' },
  { id: 'CP-0010', restaurantId: 'r_003', restaurantName: 'Sakura Garden',    type: 'Service issue',    status: 'Denied',    createdAt: '2026-06-01T20:45:00', amount: null,  requester: 'David Lee',     description: 'Server was dismissive when asked about allergens.' },
  { id: 'CP-0009', restaurantId: 'r_001', restaurantName: 'Trattoria Roma',   type: 'Order error',      status: 'Requested', createdAt: '2026-06-01T19:30:00', amount: null,  requester: 'Sarah Johnson', description: 'Wrong dish brought to table — ordered pasta but received risotto.' },
  { id: 'CP-0008', restaurantId: 'r_004', restaurantName: 'Casa Mexicana',    type: 'Incorrect charge', status: 'Resolved',  createdAt: '2026-05-31T21:10:00', amount: 96.00, requester: 'Mike Brown',    description: 'Item removed from order but still appeared on the bill.' },
  { id: 'CP-0007', restaurantId: 'r_002', restaurantName: 'The Olive Bistro', type: 'Other',            status: 'Requested', createdAt: '2026-05-31T18:55:00', amount: null,  requester: 'Emma Wilson',   description: 'Unpleasant experience due to a noisy adjacent table.' },
  { id: 'CP-0006', restaurantId: 'r_003', restaurantName: 'Sakura Garden',    type: 'Incorrect charge', status: 'Requested', createdAt: '2026-05-30T16:22:00', amount: 28.00, requester: 'Alex Kim',      description: 'Billed for items that were not ordered.' },
  { id: 'CP-0005', restaurantId: 'r_004', restaurantName: 'Casa Mexicana',    type: 'Food quality',     status: 'Denied',    createdAt: '2026-05-30T13:10:00', amount: null,  requester: 'Laura Torres',  description: 'Cold food delivered after a long wait.' },
  { id: 'CP-0004', restaurantId: 'r_001', restaurantName: 'Trattoria Roma',   type: 'Incorrect charge', status: 'Resolved',  createdAt: '2026-05-29T19:44:00', amount: 15.00, requester: 'Chris Evans',   description: 'Wine charge appeared twice on the bill.' },
];

/* ---- Helpers ---- */
const usd     = n   => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const fmtDate = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/* ---- Detail modal ---- */
function ComplaintDetail({ complaint: c, open, onClose, onStatusChange, onRefund }) {
  if (!c) return null;
  const meta     = STATUS_META[c.status];
  const isCharge = CHARGE_TYPES.has(c.type);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Complaint ${c.id}`}
      subtitle={
        <span>
          {c.restaurantName} · {fmtDate(c.createdAt)} · {fmtTime(c.createdAt)}
          {' · '}
          <span className={`cp-tx__pill cp-tx__pill--${meta.pill}`} style={{ marginLeft: 4 }}>{meta.label}</span>
        </span>
      }
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Close</Btn>
          {isCharge && (
            <Btn
              variant="ghost"
              style={{ color: '#fbbf24' }}
              onClick={() => { onRefund(c.id); onClose(); }}
            >
              Initiate refund
            </Btn>
          )}
          {c.status === 'Requested' && (
            <>
              <Btn
                variant="ghost"
                style={{ color: '#ff8585' }}
                onClick={() => { onStatusChange(c.id, 'Denied'); onClose(); }}
              >
                Deny
              </Btn>
              <Btn
                variant="primary"
                onClick={() => { onStatusChange(c.id, 'Resolved'); onClose(); }}
              >
                <Icon.Check /> Mark resolved
              </Btn>
            </>
          )}
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        <div className="cp-inv__meta">
          <div>
            <div className="cp-inv__meta-item-label">Restaurant</div>
            <div className="cp-inv__meta-item-value">{c.restaurantName}</div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Type</div>
            <div className="cp-inv__meta-item-value">{c.type}</div>
          </div>
          <div>
            <div className="cp-inv__meta-item-label">Requester</div>
            <div className="cp-inv__meta-item-value">{c.requester}</div>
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
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState(SEED);
  const [filterStatus,     setFilterStatus]     = useState('All');
  const [filterRestaurant, setFilterRestaurant] = useState('all');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter(c => {
      if (filterStatus !== 'All' && c.status !== filterStatus) return false;
      if (filterRestaurant !== 'all' && c.restaurantId !== filterRestaurant) return false;
      if (q) {
        const hay = [c.id, c.type, c.requester, c.restaurantName, c.description || ''].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, filterStatus, filterRestaurant, search]);

  const stats = useMemo(() => {
    let requested = 0, resolved = 0, denied = 0, disputedTotal = 0;
    for (const c of complaints) {
      if (c.status === 'Requested') requested++;
      else if (c.status === 'Resolved') resolved++;
      else if (c.status === 'Denied') denied++;
      if (c.amount != null) disputedTotal += c.amount;
    }
    return { total: complaints.length, requested, resolved, denied, disputedTotal };
  }, [complaints]);

  const activeComplaint = active ? complaints.find(c => c.id === active) ?? null : null;

  const handleStatusChange = (id, newStatus) => {
    setComplaints(cs => cs.map(c => c.id === id ? { ...c, status: newStatus } : c));
    showToast({
      message: newStatus === 'Resolved' ? `Complaint ${id} marked as resolved.` : `Complaint ${id} denied.`,
      variant: newStatus === 'Resolved' ? 'success' : 'info',
    });
  };

  const handleRefund = id => {
    const c = complaints.find(x => x.id === id);
    showToast({
      message: `Refund of ${c?.amount != null ? usd(c.amount) : 'unknown amount'} initiated for complaint ${id}.`,
      variant: 'info',
    });
  };

  const STATUS_FILTERS = ['All', 'Requested', 'Denied', 'Resolved'];

  return (
    <>
      <header className="cp-page-header">
        <div>
          <h1 className="cp-dash__title">Complaints</h1>
          <div className="cp-dash__sub">
            {stats.total} total · {stats.requested} open · {RESTAURANTS.length} restaurants
          </div>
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
          <div className="cp-orders-quick__value" style={{ color: '#4ade80' }}>{stats.resolved}</div>
          <div className="cp-orders-quick__sub">closed successfully</div>
        </div>
        <div className="cp-orders-quick__item">
          <div className="cp-orders-quick__label">Denied</div>
          <div className="cp-orders-quick__value" style={{ color: '#94a3b8' }}>{stats.denied}</div>
          <div className="cp-orders-quick__sub">not actioned</div>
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
          <select
            className="cp-input cp-select"
            value={filterRestaurant}
            onChange={e => setFilterRestaurant(e.target.value)}
            aria-label="Filter by restaurant"
            style={{ width: 'auto' }}
          >
            <option value="all">All restaurants</option>
            {RESTAURANTS.map(r => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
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
              <th style={{ width: 155 }}>Date filed</th>
              <th style={{ width: 115 }}>ID</th>
              <th style={{ width: 195 }}>Restaurant</th>
              <th style={{ width: 165 }}>Type</th>
              <th>Requester</th>
              <th style={{ textAlign: 'right', width: 120 }}>Amount</th>
              <th style={{ width: 125 }}>Status</th>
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
                    <div className="cp-txn-table__desc">{c.restaurantName}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{c.type}</div>
                  </td>
                  <td>
                    <div className="cp-txn-table__desc">{c.requester}</div>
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
