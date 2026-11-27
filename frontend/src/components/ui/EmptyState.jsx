import { Inbox } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export default function EmptyState({ icon: Icon = Inbox, title, message, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface2 text-muted">
        <Icon size={28} strokeWidth={1.6} />
      </div>
      <h3 className="font-display text-base font-bold text-ink">{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
