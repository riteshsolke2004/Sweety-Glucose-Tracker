import { Loader2 } from 'lucide-react';
import { cn } from '../utils/cn.js';

const VARIANT_CLASSES = {
  primary:
    'bg-brand text-white hover:bg-brand-dark border border-transparent shadow-xs',
  secondary:
    'bg-surface text-ink hover:bg-app-bg border border-line',
  ghost:
    'bg-transparent text-muted hover:text-ink hover:bg-app-bg border border-transparent',
  danger:
    'bg-error text-white hover:opacity-90 border border-transparent shadow-xs',
  soft:
    'bg-brand-soft text-brand-dark hover:bg-brand-border/60 border border-transparent',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-base gap-2',
};

function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  fullWidth = false,
  leftIcon = null,
  rightIcon = null,
  className = '',
  ...props
}) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition-colors duration-150 cursor-pointer select-none',
        'disabled:opacity-60 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0" aria-hidden="true">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && (
        <span className="shrink-0" aria-hidden="true">{rightIcon}</span>
      )}
    </button>
  );
}

export default Button;
