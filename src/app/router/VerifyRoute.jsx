import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/context/AuthContext';

/**
 * Renders child routes only when there is a pending (unverified) user in progress.
 * Redirects to /sign-in if the OTP flow was never started, and to /dashboard
 * if the user somehow already completed authentication.
 */
export function VerifyRoute() {
  const { user, pendingUser, loading } = useAuth();

  if (loading) return null;

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!pendingUser) {
    return <Navigate to="/sign-in" replace />;
  }

  return <Outlet />;
}
