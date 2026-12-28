import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  X,
} from 'lucide-react';
import { cn } from '../utils/cn.js';
import Button from './Button.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const BASE_NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/readings', label: 'Logbook', icon: BookOpen },
];

const DOCTOR_NAV_ITEM = {
  to: '/doctor',
  label: 'Patients',
  icon: Stethoscope,
};

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'U';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

function Navbar({
  user = null,
  onLogout = null,
  isLoggingOut = false,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const displayName = user?.name || 'Patient';
  const initials = getInitials(displayName);
  const isDoctor = user?.role === 'DOCTOR';
  const homePath = isDoctor ? '/doctor' : '/dashboard';
  const navItems = isDoctor ? [DOCTOR_NAV_ITEM] : BASE_NAV_ITEMS;

  const handleLogoutClick = () => {
    setMobileMenuOpen(false);
    onLogout?.();
  };

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-8 min-w-0">
          <Link
            to={homePath}
            className="flex items-center gap-2.5 shrink-0 rounded-lg"
          >
            <span className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-ink">
              Sweety
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-brand-soft text-brand-dark'
                      : 'text-muted hover:text-ink hover:bg-app-bg'
                  )
                }
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          <ThemeToggle />

          <div className="flex items-center gap-2.5 pl-1 pr-3 border-r border-line">
            <span
              className="w-8 h-8 rounded-full bg-brand-soft text-brand-dark text-xs font-semibold flex items-center justify-center border border-brand-border"
              aria-hidden="true"
            >
              {initials}
            </span>
            <span className="text-sm font-medium text-ink max-w-[160px] truncate">
              {displayName}
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogoutClick}
            isLoading={isLoggingOut}
            leftIcon={<LogOut className="w-4 h-4" />}
            aria-label="Log out"
          >
            Logout
          </Button>
        </div>

        <div className="flex md:hidden items-center gap-2 shrink-0">
          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-line text-ink hover:bg-app-bg transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="md:hidden border-t border-line bg-surface px-4 py-3 space-y-2"
        >
          <nav aria-label="Mobile navigation" className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-soft text-brand-dark'
                      : 'text-muted hover:text-ink hover:bg-app-bg'
                  )
                }
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="pt-3 mt-2 border-t border-line flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-8 h-8 rounded-full bg-brand-soft text-brand-dark text-xs font-semibold flex items-center justify-center border border-brand-border shrink-0"
                aria-hidden="true"
              >
                {initials}
              </span>
              <span className="text-sm font-medium text-ink truncate">
                {displayName}
              </span>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleLogoutClick}
              isLoading={isLoggingOut}
              leftIcon={<LogOut className="w-4 h-4" />}
            >
              Logout
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
