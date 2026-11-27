import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../../lib/format.js';

function VolumeTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 shadow-float">
      <p className="mb-1 text-xs font-bold text-ink">{label}</p>
      {payload.map((item) => (
        <div key={item.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-[11px] text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
            {item.name}
          </span>
          <span className="text-[11px] font-semibold text-ink">{formatCurrency(item.value)}</span>
        </div>
      ))}
    </div>
  );
}

export default function VolumeChart({ monthly = [] }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={monthly} margin={{ top: 8, right: 4, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
            dy={8}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'rgb(var(--muted))', fontSize: 10 }}
            tickFormatter={(value) => formatCurrency(value, { compact: true })}
            width={62}
          />
          <Tooltip content={<VolumeTooltip />} cursor={{ fill: 'rgb(var(--primary) / 0.05)' }} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 11, color: 'rgb(var(--muted))', paddingTop: 10 }}
          />
          <Bar dataKey="deposits" name="Deposits" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={22} />
          <Bar dataKey="withdrawals" name="Withdrawals" fill="#EF4444" radius={[5, 5, 0, 0]} maxBarSize={22} />
          <Bar dataKey="transfers" name="Transfers" fill="#3B82F6" radius={[5, 5, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
