import { Navigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '@/admin/context/AdminAuthContext';

export function AdminProtectedRoute() {
  const { admin, loading } = useAdminAuth();
  if (loading) return null;
  return admin ? <Outlet /> : <Navigate to="/admin/sign-in" replace />;
}
