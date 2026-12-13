import { NavLink, useNavigate } from 'react-router-dom';
import { Logo } from '@/common/logo';
import { AdminIcon } from '@/common/icon';
import { useAdminAuth } from '@/admin/context/AdminAuthContext';

const NAV_ITEMS = [
  { path: '/admin/dashboard/restaurants', label: 'Restaurants', icon: 'Restaurant' },
  { path: '/admin/dashboard/integrations', label: 'Integrations', icon: 'Plug' },
  { path: '/admin/dashboard/stats',       label: 'Statistics',  icon: 'Dashboard'  },
  { path: '/admin/dashboard/complaints',  label: 'Complaints',  icon: 'Complaint'  },
];

export function AdminSidebar() {
  const navigate = useNavigate();
  const { admin, signOut } = useAdminAuth();
  const initials = (admin?.name || '?').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();

  return (
    <aside className="cp-sidebar">
      <div className="cp-sidebar__brand">
        <Logo variant="admin" onClick={() => navigate('/admin/dashboard')} style={{ cursor: 'pointer' }} />
        <span style={{
          display: 'block',
          fontSize: 9,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.18em',
          color: 'var(--color-text-muted)',
          marginTop: 4,
          paddingLeft: 2,
        }}>
          Admin portal
        </span>
      </div>

      <nav className="cp-sidebar__nav" aria-label="Admin navigation">
        <ul className="cp-sidebar__list">
          {NAV_ITEMS.map(item => {
            const Ico = AdminIcon[item.icon];
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `cp-sidebar__link${isActive ? ' cp-sidebar__link--active' : ''}`
                  }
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
            <div className="cp-sidebar__user-name">{admin?.name}</div>
            <div className="cp-sidebar__user-sub">CTPay admin</div>
          </div>
        </div>

        <button type="button" className="cp-sidebar__logout" onClick={signOut}>
          <AdminIcon.Logout />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
