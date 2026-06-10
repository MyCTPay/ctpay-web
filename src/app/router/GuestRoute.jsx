import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/context/AuthContext';

/**
 * Renders child routes only when the user is NOT authenticated.
 * Redirects already-authenticated users to /dashboard.
 */
export function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
