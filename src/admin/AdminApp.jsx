import { Routes, Route, Navigate } from 'react-router-dom';
import { Outlet } from 'react-router-dom';
import { AdminAuthProvider } from '@/admin/context/AdminAuthContext';
import { AdminGuestRoute } from '@/admin/router/AdminGuestRoute';
import { AdminProtectedRoute } from '@/admin/router/AdminProtectedRoute';
import { AdminSidebar } from '@/admin/layout/sidebar';
import { AdminSignIn } from '@/admin/screens/auth';
import { RestaurantManagement } from '@/admin/screens/restaurants';
import { ComplaintsManagement } from '@/admin/screens/complaints';
import { IntegrationManagement } from '@/admin/screens/integrations';

const PAGE_BLURBS = {
  stats: { title: 'Statistics', blurb: 'Platform-wide revenue, transaction volume, and restaurant health metrics.' },
};

function PagePlaceholder({ title, blurb }) {
  return (
    <div className="cp-page-empty">
      <div className="cp-page-empty__inner">
        <h2 className="cp-page-empty__title">{title}</h2>
        <p className="cp-page-empty__blurb">{blurb}</p>
        <span className="cp-page-empty__badge">Coming soon</span>
      </div>
    </div>
  );
}

function AdminShell() {
  return (
    <div className="cp-shell">
      <AdminSidebar />
      <main className="cp-shell__main">
        <div className="cp-shell__content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<Navigate to="sign-in" replace />} />

      <Route element={<AdminGuestRoute />}>
        <Route path="sign-in" element={<AdminSignIn />} />
      </Route>

      <Route element={<AdminProtectedRoute />}>
        <Route path="dashboard" element={<AdminShell />}>
          <Route index element={<Navigate to="restaurants" replace />} />
          <Route path="restaurants" element={<RestaurantManagement />} />
          <Route path="complaints"  element={<ComplaintsManagement />} />
          <Route path="integrations" element={<IntegrationManagement />} />
          {Object.entries(PAGE_BLURBS).map(([path, props]) => (
            <Route key={path} path={path} element={<PagePlaceholder {...props} />} />
          ))}
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="sign-in" replace />} />
    </Routes>
  );
}

export function AdminApp() {
  return (
    <AdminAuthProvider>
      <AdminRoutes />
    </AdminAuthProvider>
  );
}
