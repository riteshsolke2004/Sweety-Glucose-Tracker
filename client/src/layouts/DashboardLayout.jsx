import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AssistantWidget, Navbar } from '../components/index.js';
import { useAuth } from '../hooks/useAuth.js';

function DashboardLayout({
  title = '',
  subtitle = '',
  actions = null,
  children,
}) {
  const navigate = useNavigate();
  const { user, logout, isLoggingOut } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('You have been logged out.');
    } catch {
      toast.error('Session ended locally.');
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-app-bg flex flex-col overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-brand focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <Navbar
        user={user}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <main
        id="main-content"
        className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24"
      >
        {(title || subtitle || actions) && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="min-w-0">
              {title && (
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-1 text-sm sm:text-base text-muted">
                  {subtitle}
                </p>
              )}
            </div>
            {actions && (
              <div className="shrink-0 flex items-center gap-2.5">{actions}</div>
            )}
          </div>
        )}

        <div className="space-y-6">{children}</div>
      </main>

      {user?.role !== 'DOCTOR' && <AssistantWidget />}
    </div>
  );
}

export default DashboardLayout;
