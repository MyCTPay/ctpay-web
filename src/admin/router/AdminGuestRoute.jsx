import { Navigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '@/admin/context/AdminAuthContext';

export function AdminGuestRoute() {
  const { admin } = useAdminAuth();
  return admin ? <Navigate to="/admin/dashboard" replace /> : <Outlet />;
}
