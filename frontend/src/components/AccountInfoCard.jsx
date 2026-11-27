import { Link } from 'react-router-dom';
import { Mail, Phone, ShieldCheck, UserRound } from 'lucide-react';
import Card from './ui/Card.jsx';
import Badge from './ui/Badge.jsx';
import { formatAccountNumber, formatDate } from '../lib/format.js';

export default function AccountInfoCard({ user }) {
  const rows = [
    { label: 'Account number', value: formatAccountNumber(user?.accountNumber), mono: true },
    { label: 'Email address', value: user?.email },
    { label: 'Phone', value: user?.phone || 'Not added' },
    { label: 'Member since', value: formatDate(user?.memberSince || user?.createdAt) },
  ];

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserRound size={17} />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">Account information</p>
            <p className="text-xs text-muted">Your primary banking account</p>
          </div>
        </div>
        <Badge variant={user?.status === 'active' ? 'success' : 'danger'}>
          <ShieldCheck size={12} />
          {user?.status === 'active' ? 'Active' : 'Frozen'}
        </Badge>
      </div>

      <div className="mt-4 divide-y divide-line">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
            <span className="text-xs text-muted">{row.label}</span>
            <span className={`max-w-[60%] truncate text-right text-xs font-semibold text-ink ${row.mono ? 'font-mono' : ''}`}>
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <Link
          to="/profile"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-muted transition hover:border-primary/30 hover:text-ink"
        >
          <UserRound size={13} />
          Edit profile
        </Link>
        <a
          href={`mailto:${user?.email}`}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-muted transition hover:border-primary/30 hover:text-ink"
        >
          <Mail size={13} />
          Email
        </a>
      </div>
    </Card>
  );
}
