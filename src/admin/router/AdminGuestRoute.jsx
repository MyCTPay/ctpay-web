import { Navigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '@/admin/context/AdminAuthContext';

export function AdminGuestRoute() {
  const { admin, loading } = useAdminAuth();
  if (loading) return null;
  return admin ? <Navigate to="/admin/dashboard" replace /> : <Outlet />;
}
