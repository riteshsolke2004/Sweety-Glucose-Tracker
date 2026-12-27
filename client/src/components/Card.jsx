import { cn } from '../utils/cn.js';

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

function Card({
  title = '',
  subtitle = '',
  action = null,
  padding = 'md',
  className = '',
  children,
}) {
  const hasHeader = Boolean(title || subtitle || action);

  return (
    <section
      className={cn(
        'bg-surface rounded-2xl border border-line',
        className
      )}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      {hasHeader && (
        <div
          className={cn(
            'flex items-start justify-between gap-4 border-b border-line',
            padding === 'none' ? 'px-5 py-4' : 'px-5 sm:px-6 py-4'
          )}
        >
          <div className="min-w-0">
            {title && (
              <h2 className="text-base font-semibold text-ink tracking-tight">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-sm text-muted">{subtitle}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}

      <div className={PADDING_CLASSES[padding] ?? PADDING_CLASSES.md}>
        {children}
      </div>
    </section>
  );
}

export default Card;
