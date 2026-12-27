import { forwardRef, useId } from 'react';
import { cn } from '../utils/cn.js';

const Input = forwardRef(function Input(
  {
    label,
    id,
    type = 'text',
    error = '',
    helperText = '',
    required = false,
    leftIcon = null,
    rightElement = null,
    className = '',
    inputClassName = '',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const describedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className={cn('w-full space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink"
        >
          {label}
          {required && (
            <span className="text-error ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3 text-muted"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          type={type}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            'w-full h-10 rounded-xl bg-surface border text-sm text-ink placeholder:text-muted/70 transition-colors duration-150',
            'focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand',
            'disabled:bg-app-bg disabled:text-muted disabled:cursor-not-allowed',
            leftIcon ? 'pl-9' : 'pl-3.5',
            rightElement ? 'pr-10' : 'pr-3.5',
            error
              ? 'border-error focus:border-error focus:ring-error/20'
              : 'border-line hover:border-muted/50',
            inputClassName
          )}
          {...props}
        />

        {rightElement && (
          <div className="absolute right-2 flex items-center">{rightElement}</div>
        )}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-error">
          {error}
        </p>
      ) : (
        helperText && (
          <p id={helperId} className="text-xs text-muted">
            {helperText}
          </p>
        )
      )}
    </div>
  );
});

export default Input;
