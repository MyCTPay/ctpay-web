import { Routes, Route, Navigate } from 'react-router-dom';
import { GuestRoute } from './router/GuestRoute';
import { VerifyRoute } from './router/VerifyRoute';
import { ProtectedRoute } from './router/ProtectedRoute';
import { SignIn, Verify } from './ui/screens/auth';
import {
  DashboardShell,
  DashboardHome,
  MenuManagement,
  TableManagement,
} from './ui/screens/dashboard';

const PAGE_BLURBS = {
  staff:        { title: 'Staff Management',   blurb: 'Add, schedule, and manage your servers, hosts, and back-of-house team.' },
  orders:       { title: 'Order Management',   blurb: 'Live order queue with KDS routing, course timing, and modifiers.' },
  transactions: { title: 'Transactions',       blurb: 'Settled, pending, and refunded payments — searchable and exportable.' },
  complaints:   { title: 'Complaints',         blurb: 'Guest disputes and chargebacks with full transaction context.' },
  settings:     { title: 'Settings',           blurb: 'Account, billing, terminal pairing, integrations, and team permissions.' },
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

function App() {
  return (
    <Routes>
      {/* Redirect root to sign-in */}
      <Route index element={<Navigate to="/sign-in" replace />} />

      {/* Guest-only routes — redirect away if already authenticated */}
      <Route element={<GuestRoute />}>
        <Route path="sign-in" element={<SignIn />} />
      </Route>

      {/* Verify route — requires a pending (unverified) sign-in in progress */}
      <Route element={<VerifyRoute />}>
        <Route path="verify" element={<Verify />} />
      </Route>

      {/* Protected routes — requires full authentication */}
      <Route element={<ProtectedRoute />}>
        <Route path="dashboard" element={<DashboardShell />}>
          <Route index element={<DashboardHome />} />
          <Route path="menu" element={<MenuManagement />} />
          <Route path="tables" element={<TableManagement />} />
          {Object.entries(PAGE_BLURBS).map(([path, props]) => (
            <Route key={path} path={path} element={<PagePlaceholder {...props} />} />
          ))}
        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/sign-in" replace />} />
    </Routes>
  );
}

export default App;
