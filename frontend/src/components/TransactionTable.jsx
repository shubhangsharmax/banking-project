import { ArrowDownLeft, ArrowUpRight, ReceiptText, Send, Wallet } from 'lucide-react';
import Badge from './ui/Badge.jsx';
import { cn } from '../lib/cn.js';
import { formatCurrency, formatDateTime } from '../lib/format.js';

const TYPE_META = {
  deposit: { label: 'Deposit', icon: ArrowDownLeft, tone: 'bg-success/10 text-success' },
  withdrawal: { label: 'Withdrawal', icon: ArrowUpRight, tone: 'bg-danger/10 text-danger' },
  transfer: { label: 'Transfer', icon: Send, tone: 'bg-primary/10 text-primary' },
};

function descriptionFor(txn) {
  if (txn.counterparty) {
    return txn.direction === 'credit'
      ? `From ${txn.counterparty.name}`
      : `To ${txn.counterparty.name}`;
  }
  return txn.description || (txn.type === 'deposit' ? 'Money deposited' : 'Money withdrawn');
}

export default function TransactionTable({ transactions = [], onSelect, compact = false }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead>
          <tr className="border-b border-line text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            <th className="px-4 py-3">Transaction</th>
            <th className="px-4 py-3">Date</th>
            {!compact && <th className="px-4 py-3">Reference</th>}
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((txn) => {
            const meta = TYPE_META[txn.type] || TYPE_META.transfer;
            const Icon = meta.icon;
            return (
              <tr
                key={txn.id}
                onClick={() => onSelect?.(txn)}
                className={cn(
                  'group border-b border-line/70 transition last:border-0',
                  onSelect && 'cursor-pointer hover:bg-surface2',
                )}
              >
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', meta.tone)}>
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{meta.label}</p>
                      <p className="max-w-[220px] truncate text-xs text-muted">{descriptionFor(txn)}</p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted">{formatDateTime(txn.date)}</td>
                {!compact && (
                  <td className="px-4 py-3.5">
                    <span className="rounded-lg bg-surface2 px-2 py-1 font-mono text-[10px] text-muted">
                      {txn.referenceId || '—'}
                    </span>
                  </td>
                )}
                <td className="px-4 py-3.5">
                  <Badge variant={txn.status === 'completed' ? 'success' : txn.status === 'pending' ? 'warning' : 'danger'}>
                    {txn.status}
                  </Badge>
                </td>
                <td
                  className={cn(
                    'whitespace-nowrap px-4 py-3.5 text-right text-sm font-bold',
                    txn.direction === 'credit' ? 'text-success' : 'text-danger',
                  )}
                >
                  {txn.direction === 'credit' ? '+' : '−'}
                  {formatCurrency(txn.amount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export { TYPE_META, descriptionFor };
