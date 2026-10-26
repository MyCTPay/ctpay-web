import { NavLink, useNavigate } from 'react-router-dom';
import { Logo } from '@/common/logo';
import { AdminIcon } from '@/common/icon';
import { useRestaurantModules } from '@/app/hooks/useRestaurantModules';

const NAV_ITEMS = [
  { path: '/dashboard',     label: 'Dashboard',        icon: 'Dashboard', end: true },
  { path: '/staff',         label: 'Staff Management', icon: 'Staff' },
  { path: '/menu',          label: 'Menu Management',  icon: 'Menu' },
  { path: '/tables',        label: 'Table Management', icon: 'Table' },
  { path: '/orders',        label: 'Order Management', icon: 'Order' },
  { path: '/transactions',  label: 'Transactions',     icon: 'Transactions', module: 'PAYMENTS' },
  { path: '/complaints',    label: 'Complaints',       icon: 'Complaint' },
  { path: '/settings',      label: 'Settings',         icon: 'Settings' },
];

export function Sidebar({ onLogout, user }) {
  const navigate = useNavigate();
  const { modules } = useRestaurantModules(user?.restaurantId);
  const items = NAV_ITEMS.filter(item => !item.module || modules.includes(item.module));

  return (
    <aside className="cp-sidebar">
      <div className="cp-sidebar__brand">
        <Logo variant="admin" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }} />
      </div>

      <nav className="cp-sidebar__nav" aria-label="Primary">
        <ul className="cp-sidebar__list">
          {items.map(item => {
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
        <button type="button" className="cp-sidebar__logout" onClick={onLogout}>
          <AdminIcon.Logout />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
