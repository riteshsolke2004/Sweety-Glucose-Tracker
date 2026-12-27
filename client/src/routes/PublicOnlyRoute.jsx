import { Navigate } from 'react-router-dom';
import { Loader } from '../components/index.js';
import { useAuth } from '../hooks/useAuth.js';

function PublicOnlyRoute({ children, redirectTo = '/dashboard' }) {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <Loader fullScreen size="lg" label="Loading Sweety..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}

export default PublicOnlyRoute;
