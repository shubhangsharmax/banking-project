import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const VARIANTS = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  success: 'btn bg-success text-white hover:brightness-95',
};

const SIZES = {
  sm: 'px-3 py-2 text-xs',
  md: '',
  lg: 'px-5 py-3 text-sm',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  className,
  children,
  disabled,
  ...props
}) {
  return (
    <button
      className={cn(VARIANTS[variant] || VARIANTS.primary, SIZES[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : (
        Icon && <Icon size={16} strokeWidth={2.1} />
      )}
      {children}
      {!loading && IconRight && <IconRight size={16} strokeWidth={2.1} />}
    </button>
  );
}
