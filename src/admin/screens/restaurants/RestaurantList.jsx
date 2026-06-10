import { AdminIcon } from '@/common/icon';
import { RestaurantBtn as Btn } from './RestaurantBtn';
import { STATUS_META, fmtDate } from './restaurantUtils';

const Icon = AdminIcon;

export function RestaurantList({ loading, filtered, search, onOpenCreate, onEdit }) {
  if (loading) {
    return (
      <div className="cp-menu__empty cp-menu__empty--lg">
        <h3 style={{ color: 'var(--color-text-muted)' }}>Loading restaurants…</h3>
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <div className="cp-menu__empty cp-menu__empty--lg">
        <h3>{search ? 'No restaurants match your search.' : 'No restaurants yet.'}</h3>
        {!search && <Btn variant="primary" onClick={onOpenCreate}><Icon.Plus /> Add your first restaurant</Btn>}
      </div>
    );
  }

  return (
    <table className="cp-txn-table">
      <thead>
        <tr>
          <th>Restaurant</th>
          <th style={{ width: 120 }}>Status</th>
          <th style={{ width: 110 }}>Branches</th>
          <th style={{ width: 130 }}>Created</th>
          <th style={{ width: 88 }} aria-label="Actions" />
        </tr>
      </thead>
      <tbody>
        {filtered.map(r => {
          const sm = STATUS_META[r.status] || STATUS_META.inactive;
          const branchCount = r.branchCount ?? r.branches?.length ?? 0;
          return (
            <tr
              key={r.id}
              tabIndex={0}
              onClick={() => onEdit(r)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEdit(r); } }}
            >
              <td>
                <div className="cp-txn-table__id">{r.name}</div>
                <div className="cp-txn-table__id-sub">/{r.slug}</div>
              </td>
              <td>
                <span className={`cp-rest-pill cp-rest-pill--${sm.cls}`}>{sm.label}</span>
              </td>
              <td>
                {branchCount > 0
                  ? <span className="cp-rest-count">{branchCount} {branchCount === 1 ? 'branch' : 'branches'}</span>
                  : <span style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>—</span>
                }
              </td>
              <td>
                <div className="cp-txn-table__date">{fmtDate(r.createdAt)}</div>
              </td>
              <td className="cp-txn-table__chev" onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button type="button" className="cp-iconbtn" onClick={() => onEdit(r)} aria-label={`Edit ${r.name}`}>
                    <Icon.Edit />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
