import { Landmark } from 'lucide-react';
import { cn } from '../lib/cn.js';

export default function Logo({ inverted = false, compact = false, className }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary to-navy text-white shadow-glow">
        <Landmark size={20} strokeWidth={2.1} />
        <span className="absolute -right-2 -top-2 h-5 w-5 rounded-full bg-white/20" />
      </span>
      {!compact && (
        <span className="leading-none">
          <span
            className={cn(
              'block font-display text-lg font-extrabold tracking-tight',
              inverted ? 'text-white' : 'text-ink',
            )}
          >
            Bankers
          </span>
          <span
            className={cn(
              'mt-1 block text-[10px] font-semibold uppercase tracking-[0.24em]',
              inverted ? 'text-white/50' : 'text-muted',
            )}
          >
            Banking
          </span>
        </span>
      )}
    </div>
  );
}
