import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/context/AuthContext';
import { useRestaurantModules } from '@/app/hooks/useRestaurantModules';

/** Renders child routes only when the signed-in restaurant has the given Lite module. */
export function RequireModule({ module, redirectTo = '/dashboard' }) {
  const { user } = useAuth();
  const { modules, loading } = useRestaurantModules(user?.restaurantId);
  if (loading) return null;
  return modules.includes(module) ? <Outlet /> : <Navigate to={redirectTo} replace />;
}
