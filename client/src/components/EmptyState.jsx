import { ClipboardList } from 'lucide-react';
import { cn } from '../utils/cn.js';

function EmptyState({
  icon = ClipboardList,
  title = 'No data yet',
  description = 'Once you record your readings, they will appear here.',
  action = null,
  className = '',
}) {
  const IconComponent = icon;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-10 px-4',
        className
      )}
    >
      <div
        className="w-12 h-12 rounded-2xl bg-brand-soft text-brand flex items-center justify-center mb-4"
        aria-hidden="true"
      >
        <IconComponent className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-muted leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default EmptyState;
