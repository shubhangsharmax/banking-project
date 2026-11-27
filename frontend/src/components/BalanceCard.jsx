import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Send, Wallet } from 'lucide-react';
import { formatAccountNumber, formatCurrency } from '../lib/format.js';

export default function BalanceCard({ user, onStatement, statementLoading }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1B3A] via-[#102A5C] to-[#1D4ED8] p-6 text-white shadow-float sm:p-7">
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 right-10 h-48 w-48 rounded-full bg-info/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:18px_18px]" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
            <Wallet size={14} />
            Total balance
          </p>
          <p className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {formatCurrency(user?.balance)}
          </p>
          <p className="mt-1 text-xs text-white/55">
            Available to spend · {formatCurrency(user?.balance)}
          </p>
        </div>
        <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75">
          {user?.status === 'active' ? 'Active' : 'Frozen'}
        </span>
      </div>

      <div className="relative mt-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">
            Account number
          </p>
          <p className="mt-1 font-mono text-sm font-semibold tracking-wider text-white/85">
            {formatAccountNumber(user?.accountNumber)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/transfer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-navy transition hover:bg-white/90"
          >
            <Send size={14} />
            Send money
          </Link>
          <button
            type="button"
            onClick={onStatement}
            disabled={statementLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-60"
          >
            <Download size={14} />
            {statementLoading ? 'Preparing…' : 'Statement'}
          </button>
        </div>
      </div>

      <div className="relative mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-white/45">
        <span>Bankers · Secure account</span>
        <span className="inline-flex items-center gap-1 text-white/65">
          View activity <ArrowUpRight size={13} />
        </span>
      </div>
    </div>
  );
}
