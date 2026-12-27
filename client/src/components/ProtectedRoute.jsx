import { Navigate, useLocation } from 'react-router-dom';
import Loader from './Loader.jsx';

/**
 * Guards private routes. Pass `isAuthenticated` and `isLoading` from AuthContext
 * once authentication integration is wired in the next module.
 */
function ProtectedRoute({
  children,
  isAuthenticated = true,
  isLoading = false,
  redirectTo = '/login',
}) {
  const location = useLocation();

  if (isLoading) {
    return <Loader fullScreen size="lg" label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace state={{ from: location }} />;
  }

  return children;
}

export default ProtectedRoute;
