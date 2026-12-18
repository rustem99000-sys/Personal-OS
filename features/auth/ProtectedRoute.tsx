import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { Spinner } from '../../ui/Spinner';

export function ProtectedRoute() {
  const { session, loading, recovery } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner fullPage />;
  if (!session) return <Navigate to="/giris" replace state={{ from: location.pathname }} />;
  if (recovery) return <Navigate to="/yeni-sifre" replace />;
  return <Outlet />;
}
