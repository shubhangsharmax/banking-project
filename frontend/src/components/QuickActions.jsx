import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  FileText,
  Send,
} from 'lucide-react';

const ACTIONS = [
  { to: '/deposit', label: 'Deposit', description: 'Add money', icon: ArrowDownToLine, tone: 'text-success bg-success/10' },
  { to: '/withdraw', label: 'Withdraw', description: 'Take out cash', icon: ArrowUpFromLine, tone: 'text-danger bg-danger/10' },
  { to: '/transfer', label: 'Transfer', description: 'Send to a customer', icon: Send, tone: 'text-primary bg-primary/10' },
  { to: '/transactions', label: 'History', description: 'Search activity', icon: ArrowLeftRight, tone: 'text-info bg-info/10' },
  { to: '/transactions', label: 'Statement', description: 'PDF or CSV', icon: FileText, tone: 'text-warning bg-warning/10' },
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
      {ACTIONS.map((action) => (
        <Link
          key={action.label}
          to={action.to}
          className="group rounded-2xl border border-line bg-surface p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card"
        >
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${action.tone}`}>
            <action.icon size={17} />
          </span>
          <p className="mt-2.5 text-sm font-semibold text-ink">{action.label}</p>
          <p className="text-[11px] text-muted">{action.description}</p>
        </Link>
      ))}
    </div>
  );
}
