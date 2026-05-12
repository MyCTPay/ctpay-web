import { NavLink, useNavigate } from 'react-router-dom';
import { Logo } from '../../common/logo';
import { AdminIcon } from '../../common/icon';

const NAV_ITEMS = [
  { path: '/dashboard',             label: 'Dashboard',        icon: 'Dashboard', end: true },
  { path: '/dashboard/staff',       label: 'Staff Management', icon: 'Staff' },
  { path: '/dashboard/menu',        label: 'Menu Management',  icon: 'Menu' },
  { path: '/dashboard/tables',      label: 'Table Management', icon: 'Table' },
  { path: '/dashboard/orders',      label: 'Order Management', icon: 'Order' },
  { path: '/dashboard/transactions',label: 'Transactions',     icon: 'Transactions' },
  { path: '/dashboard/complaints',  label: 'Complaints',       icon: 'Complaint' },
  { path: '/dashboard/settings',    label: 'Settings',         icon: 'Settings' },
];

export function Sidebar({ onLogout, user }) {
  const navigate = useNavigate();
  const initials = (user?.displayName || user?.username || '?')
    .split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();

  return (
    <aside className="cp-sidebar">
      <div className="cp-sidebar__brand">
        <Logo variant="admin" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }} />
      </div>

      <nav className="cp-sidebar__nav" aria-label="Primary">
        <ul className="cp-sidebar__list">
          {NAV_ITEMS.map(item => {
            const Ico = AdminIcon[item.icon];
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `cp-sidebar__link${isActive ? ' cp-sidebar__link--active' : ''}`
                  }
                  aria-current={({ isActive }) => (isActive ? 'page' : undefined)}
                >
                  {({ isActive }) => (
                    <>
                      <span className="cp-sidebar__link-icon"><Ico /></span>
                      <span className="cp-sidebar__link-label">{item.label}</span>
                      {isActive && <span className="cp-sidebar__link-dot" aria-hidden="true" />}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="cp-sidebar__footer">
        <div className="cp-sidebar__user">
          <div className="cp-sidebar__avatar">{initials}</div>
          <div className="cp-sidebar__user-meta">
            <div className="cp-sidebar__user-name">{user?.displayName || user?.username}</div>
            <div className="cp-sidebar__user-sub">
              {user?.role === 'staff' ? user?.restaurant : 'Restaurant admin'}
            </div>
          </div>
        </div>

        <button type="button" className="cp-sidebar__logout" onClick={onLogout}>
          <AdminIcon.Logout />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
