import { Outlet } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { Sidebar } from '../../layout/sidebar';

export function DashboardShell() {
  const { user, signOut } = useAuth();

  return (
    <div className="cp-shell">
      <Sidebar user={user} onLogout={signOut} />
      <main className="cp-shell__main">
        <div className="cp-shell__content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
