import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/context/AuthContext';

/**
 * Renders child routes only when the user is fully authenticated.
 * Redirects to /sign-in otherwise, preserving the intended destination.
 */
export function ProtectedRoute() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/sign-in" replace />;
  }

  return <Outlet />;
}
