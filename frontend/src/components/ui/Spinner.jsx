import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export default function Spinner({ className, size = 20 }) {
  return <Loader2 size={size} className={cn('animate-spin text-primary', className)} />;
}

export function FullPageLoader({ label = 'Loading your workspace…' }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
        <Spinner size={26} />
        <span className="absolute inset-0 animate-pulse-ring rounded-2xl" />
      </div>
      <p className="text-sm font-medium text-muted">{label}</p>
    </div>
  );
}
