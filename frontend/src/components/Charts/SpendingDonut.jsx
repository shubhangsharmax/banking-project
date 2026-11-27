import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import EmptyState from '../ui/EmptyState.jsx';
import { formatCurrency } from '../../lib/format.js';

const COLORS = ['#10B981', '#EF4444', '#3B82F6', '#F59E0B'];

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 shadow-float">
      <p className="text-[11px] font-semibold text-muted">{item.name}</p>
      <p className="text-xs font-bold text-ink">{formatCurrency(item.value)}</p>
    </div>
  );
}

export default function SpendingDonut({ breakdown }) {
  const data = [
    { name: 'Deposits', value: Number(breakdown?.deposits || 0) },
    { name: 'Withdrawals', value: Number(breakdown?.withdrawals || 0) },
    { name: 'Transfers in', value: Number(breakdown?.transfersIn || 0) },
    { name: 'Transfers out', value: Number(breakdown?.transfersOut || 0) },
  ].filter((item) => item.value > 0);

  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (!data.length) {
    return (
      <EmptyState
        icon={PieIcon}
        title="No activity this month"
        message="Your spending breakdown will appear after your first transaction."
        className="py-8"
      />
    );
  }

  return (
    <div>
      <div className="relative h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={56}
              outerRadius={82}
              paddingAngle={3}
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">This month</p>
          <p className="font-display text-lg font-extrabold text-ink">{formatCurrency(total, { compact: true })}</p>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
        {data.map((item, index) => (
          <div key={item.name} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
              <span className="truncate">{item.name}</span>
            </span>
            <span className="text-[11px] font-semibold text-ink">
              {formatCurrency(item.value, { compact: true })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
