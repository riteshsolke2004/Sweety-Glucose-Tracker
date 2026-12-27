import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme.js';
import { cn } from '../utils/cn.js';

function ThemeToggle({ className = '', showLabel = false }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-app-bg transition-colors duration-150 cursor-pointer',
        showLabel ? 'h-9 px-3 text-sm font-medium' : 'w-9 h-9',
        className
      )}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}

export default ThemeToggle;
