import { Loader2 } from 'lucide-react';
import { cn } from '../utils/cn.js';

const SIZE_CLASSES = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
};

function Loader({
  size = 'md',
  label = 'Loading...',
  showLabel = true,
  fullScreen = false,
  className = '',
}) {
  const content = (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        'inline-flex flex-col items-center justify-center gap-2.5 text-muted',
        className
      )}
    >
      <Loader2
        className={cn('animate-spin text-brand', SIZE_CLASSES[size] || SIZE_CLASSES.md)}
        aria-hidden="true"
      />
      {showLabel && <span className="text-sm font-medium">{label}</span>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-app-bg flex items-center justify-center p-6">
        {content}
      </div>
    );
  }

  return content;
}

export default Loader;
