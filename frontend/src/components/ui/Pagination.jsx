import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export default function Pagination({ page, totalPages, total, limit, onChange }) {
  if (!total) return null;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  const pages = [];
  const from = Math.max(1, page - 1);
  const to = Math.min(totalPages, page + 1);
  for (let index = from; index <= to; index += 1) pages.push(index);

  return (
    <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-ink">{start}</span>–
        <span className="font-semibold text-ink">{end}</span> of{' '}
        <span className="font-semibold text-ink">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="rounded-lg border border-line p-2 text-muted transition hover:bg-surface2 hover:text-ink disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        {from > 1 && <span className="px-1 text-xs text-muted">…</span>}
        {pages.map((number) => (
          <button
            key={number}
            type="button"
            onClick={() => onChange(number)}
            className={cn(
              'min-w-9 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition',
              number === page
                ? 'bg-primary text-white shadow-sm'
                : 'border border-line text-muted hover:bg-surface2 hover:text-ink',
            )}
          >
            {number}
          </button>
        ))}
        {to < totalPages && <span className="px-1 text-xs text-muted">…</span>}
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className="rounded-lg border border-line p-2 text-muted transition hover:bg-surface2 hover:text-ink disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
