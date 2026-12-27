import { cn } from '../utils/cn.js';

const TONE_CLASSES = {
  brand: 'bg-brand-soft text-brand',
  success: 'bg-success-soft text-success',
  error: 'bg-error-soft text-error',
  neutral: 'bg-app-bg text-muted',
};

function StatCard({
  label,
  value,
  unit = '',
  subtitle = '',
  icon = null,
  tone = 'brand',
  isLoading = false,
  className = '',
}) {
  const IconComponent = icon;
  const hasValue = value !== null && value !== undefined && value !== '';

  return (
    <div
      className={cn(
        'bg-surface rounded-2xl border border-line p-5 flex flex-col justify-between gap-3',
        className
      )}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        {IconComponent && (
          <div
            className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
              TONE_CLASSES[tone] || TONE_CLASSES.brand
            )}
            aria-hidden="true"
          >
            <IconComponent className="w-4 h-4" />
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="h-8 w-24 rounded-lg bg-app-bg animate-pulse" aria-hidden="true" />
      ) : (
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl sm:text-3xl font-bold tracking-tight text-ink tabular-nums">
            {hasValue ? value : '—'}
          </span>
          {hasValue && unit && (
            <span className="text-xs font-medium text-muted">{unit}</span>
          )}
        </div>
      )}

      {subtitle && (
        <p className="text-xs text-muted">{subtitle}</p>
      )}
    </div>
  );
}

export default StatCard;
