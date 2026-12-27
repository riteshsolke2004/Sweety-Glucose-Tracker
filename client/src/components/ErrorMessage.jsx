import { AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '../utils/cn.js';
import Button from './Button.jsx';

function ErrorMessage({
  title = 'Something went wrong',
  message = '',
  onRetry = null,
  className = '',
}) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-error/25 bg-error-soft px-4 py-3',
        className
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertCircle
          className="w-4 h-4 text-error shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0">
          {title && (
            <p className="text-sm font-semibold text-ink">{title}</p>
          )}
          <p className="text-sm text-error break-words">{message}</p>
        </div>
      </div>

      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          className="shrink-0 self-start sm:self-center"
        >
          Retry
        </Button>
      )}
    </div>
  );
}

export default ErrorMessage;
