import { cn } from '../utils/cn.js';

const TONE_CLASSES = {
  brand: 'bg-brand-soft text-brand',
  success: 'bg-success-soft text-success',
  error: 'bg-error-soft text-error',
  blue: 'bg-info-soft text-info',
  neutral: 'bg-app-bg text-muted',
  inverted: 'bg-white/15 text-white',
};

function StatCard({
  label,
  value,
  unit = '',
  subtitle = '',
  icon = null,
  tone = 'brand',
  variant = 'surface',
  isLoading = false,
  className = '',
}) {
  const IconComponent = icon;
  const isPrimary = variant === 'primary';
  const hasValue = value !== null && value !== undefined && value !== '';

  return (
    <div
      className={cn(
        'rounded-2xl border p-5 flex flex-col justify-between gap-3 transition-colors',
        isPrimary
          ? 'bg-brand border-brand-dark/20 text-white'
          : 'bg-surface border-line text-ink',
        className
      )}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={cn(
            'text-sm font-medium',
            isPrimary ? 'text-white/85' : 'text-muted'
          )}
        >
          {label}
        </p>
        {IconComponent && (
          <div
            className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
              isPrimary
                ? TONE_CLASSES.inverted
                : TONE_CLASSES[tone] || TONE_CLASSES.brand
            )}
            aria-hidden="true"
          >
            <IconComponent className="w-4 h-4" />
          </div>
        )}
      </div>

      {isLoading ? (
        <div
          className={cn(
            'h-8 w-24 rounded-lg animate-pulse',
            isPrimary ? 'bg-white/20' : 'bg-app-bg'
          )}
          aria-hidden="true"
        />
      ) : (
        <div className="flex items-baseline gap-1.5">
          <span
            className={cn(
              'text-2xl sm:text-3xl font-bold tracking-tight tabular-nums',
              isPrimary ? 'text-white' : 'text-ink'
            )}
          >
            {hasValue ? value : '—'}
          </span>
          {hasValue && unit && (
            <span
              className={cn(
                'text-xs font-medium',
                isPrimary ? 'text-white/80' : 'text-muted'
              )}
            >
              {unit}
            </span>
          )}
        </div>
      )}

      {subtitle && (
        <p
          className={cn(
            'text-xs',
            isPrimary ? 'text-white/75' : 'text-muted'
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default StatCard;
