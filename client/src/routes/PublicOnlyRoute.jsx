import { Navigate } from 'react-router-dom';
import { Loader } from '../components/index.js';
import { useAuth } from '../hooks/useAuth.js';

function PublicOnlyRoute({ children }) {
  const { user, isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <Loader fullScreen size="lg" label="Loading Sweety..." />;
  }

  if (isAuthenticated) {
    const destination = user?.role === 'DOCTOR' ? '/doctor' : '/dashboard';
    return <Navigate to={destination} replace />;
  }

  return children;
}

export default PublicOnlyRoute;
