import { Navigate, useLocation } from 'react-router-dom';
import Loader from './Loader.jsx';
import { useAuth } from '../hooks/useAuth.js';

function ProtectedRoute({ children, redirectTo = '/login' }) {
  const { isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <Loader fullScreen size="lg" label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace state={{ from: location }} />;
  }

  return children;
}

export default ProtectedRoute;
