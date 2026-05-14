import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/app/context/AuthContext';
import { GuestRoute } from '@/app/router/GuestRoute';
import { VerifyRoute } from '@/app/router/VerifyRoute';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { SignIn, Verify } from '@/app/screens/auth';
import {
  DashboardShell,
  DashboardHome,
  MenuManagement,
  TableManagement,
  OrderManagement,
  Transactions,
} from '@/app/screens/dashboard';
import { ApiDocs } from '@/app/screens/apiDocs';

const PAGE_BLURBS = {
  staff:      { title: 'Staff Management', blurb: 'Add, schedule, and manage your servers, hosts, and back-of-house team.' },
  complaints: { title: 'Complaints',       blurb: 'Guest disputes and chargebacks with full transaction context.' },
  settings:   { title: 'Settings',         blurb: 'Account, billing, terminal pairing, integrations, and team permissions.' },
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

function RestaurantAppRoutes() {
  return (
    <Routes>
      <Route index element={<Navigate to="/sign-in" replace />} />

      <Route element={<GuestRoute />}>
        <Route path="sign-in" element={<SignIn />} />
      </Route>

      <Route element={<VerifyRoute />}>
        <Route path="verify" element={<Verify />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="dashboard" element={<DashboardShell />}>
          <Route index element={<DashboardHome />} />
          <Route path="menu" element={<MenuManagement />} />
          <Route path="tables" element={<TableManagement />} />
          <Route path="orders" element={<OrderManagement />} />
          <Route path="transactions" element={<Transactions />} />
          {Object.entries(PAGE_BLURBS).map(([path, props]) => (
            <Route key={path} path={path} element={<PagePlaceholder {...props} />} />
          ))}
        </Route>
      </Route>

      <Route path="api-docs" element={<ApiDocs />} />

      <Route path="*" element={<Navigate to="/sign-in" replace />} />
    </Routes>
  );
}

export function AppRoutes() {
  return (
    <AuthProvider>
      <RestaurantAppRoutes />
    </AuthProvider>
  );
}
