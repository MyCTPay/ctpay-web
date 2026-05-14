import { Navigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '@/admin/context/AdminAuthContext';

export function AdminProtectedRoute() {
  const { admin } = useAdminAuth();
  return admin ? <Outlet /> : <Navigate to="/admin/sign-in" replace />;
}
