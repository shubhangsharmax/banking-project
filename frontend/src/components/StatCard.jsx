import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import Card from './ui/Card.jsx';
import { cn } from '../lib/cn.js';

const TONES = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  danger: 'bg-danger/10 text-danger',
  warning: 'bg-warning/10 text-warning',
  info: 'bg-info/10 text-info',
};

export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  trend,
  trendLabel,
  hint,
  className,
}) {
  const TrendIcon = trend > 0 ? ArrowUpRight : trend < 0 ? ArrowDownRight : Minus;
  return (
    <Card className={cn('p-5', className)} hover>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
          <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
            {value}
          </p>
        </div>
        {Icon && (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', TONES[tone])}>
            <Icon size={19} strokeWidth={2} />
          </span>
        )}
      </div>
      {(trend !== undefined || hint) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend !== undefined && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-semibold',
                trend > 0 ? 'text-success' : trend < 0 ? 'text-danger' : 'text-muted',
              )}
            >
              <TrendIcon size={13} />
              {Math.abs(trend)}%
            </span>
          )}
          <span className="text-muted">{trendLabel || hint}</span>
        </div>
      )}
    </Card>
  );
}
