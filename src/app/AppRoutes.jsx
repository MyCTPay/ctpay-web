import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/app/context/AuthContext';
import { GuestRoute } from '@/app/router/GuestRoute';
import { VerifyRoute } from '@/app/router/VerifyRoute';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { RequireModule } from '@/app/router/RequireModule';
import { SignIn, Verify } from '@/app/screens/auth';
import { DashboardShell, DashboardHome } from '@/app/screens/dashboard';
import { MenuManagement } from '@/app/screens/menu';
import { TableManagement } from '@/app/screens/tables';
import { OrderManagement } from '@/app/screens/orders';
import { Transactions } from '@/app/screens/transactions';
import { Complaints } from '@/app/screens/complaints';
import { ApiDocs } from '@/app/screens/apiDocs';
import { PaymentPage } from '@/app/screens/payment/PaymentPage';
import { PartnerPaymentPage } from '@/app/screens/partnerPay/PartnerPaymentPage';

const PAGE_BLURBS = {
  staff:    { title: 'Staff Management', blurb: 'Add, schedule, and manage your servers, hosts, and back-of-house team.' },
  settings: { title: 'Settings',         blurb: 'Account, billing, terminal pairing, integrations, and team permissions.' },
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
        <Route element={<DashboardShell />}>
          <Route path="dashboard" element={<DashboardHome />} />
          <Route path="menu" element={<MenuManagement />} />
          <Route path="tables" element={<TableManagement />} />
          <Route path="orders" element={<OrderManagement />} />
          <Route element={<RequireModule module="PAYMENTS" />}>
            <Route path="transactions" element={<Transactions />} />
          </Route>
          <Route path="complaints" element={<Complaints />} />
          {Object.entries(PAGE_BLURBS).map(([path, props]) => (
            <Route key={path} path={path} element={<PagePlaceholder {...props} />} />
          ))}
        </Route>
      </Route>

      <Route path="pay/table/:tableId" element={<PaymentPage />} />
      {/* Bills on a partner POS (BIMPOS…): ?clientId=…&restaurantId=…&tableId=… */}
      <Route path="pay/partner" element={<PartnerPaymentPage />} />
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
