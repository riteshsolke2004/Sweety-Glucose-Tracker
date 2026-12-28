import { Navigate, useLocation } from 'react-router-dom';
import Loader from './Loader.jsx';
import { useAuth } from '../hooks/useAuth.js';

function ProtectedRoute({ children, allowedRoles = null, redirectTo = '/login' }) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <Loader fullScreen size="lg" label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace state={{ from: location }} />;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user?.role)) {
    const fallback = user?.role === 'DOCTOR' ? '/doctor' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
}

export default ProtectedRoute;
