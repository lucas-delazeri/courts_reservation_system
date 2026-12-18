import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';

export function PrivateRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <p>Carregando...</p>;
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/pages/login" replace />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <p>Carregando...</p>;
  }

  return isAuthenticated ? (
    <Navigate to="/pages/location" replace />
  ) : (
    <Outlet />
  );
}
