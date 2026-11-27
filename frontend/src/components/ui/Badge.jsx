import { cn } from '../../lib/cn.js';

const VARIANTS = {
  success: 'bg-success/10 text-success',
  danger: 'bg-danger/10 text-danger',
  warning: 'bg-warning/10 text-warning',
  info: 'bg-info/10 text-info',
  neutral: 'bg-surface2 text-muted',
  primary: 'bg-primary/10 text-primary',
};

export default function Badge({ variant = 'neutral', className, children, ...props }) {
  return (
    <span className={cn('badge', VARIANTS[variant] || VARIANTS.neutral, className)} {...props}>
      {children}
    </span>
  );
}
