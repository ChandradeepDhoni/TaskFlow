import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingScreen } from './ui';

export default function ProtectedRoute() {
  const { loading, session } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingScreen label="Checking your session…" />;
  return session?.token ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}
