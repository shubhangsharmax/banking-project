import { useState } from 'react';
import { Check, Copy, Mail, ReceiptText, UserRound } from 'lucide-react';
import Modal from './ui/Modal.jsx';
import Badge from './ui/Badge.jsx';
import { formatCurrency, formatDateTime } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';

export default function TransactionDetailModal({ transaction, open, onClose }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  if (!transaction) return null;

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(transaction.referenceId || '');
      setCopied(true);
      toast.success('Reference copied', 'The transaction reference is on your clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy failed', 'Please copy the reference manually.');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Transaction details" size="sm">
      <div className="text-center">
        <span
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
            transaction.direction === 'credit' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          }`}
        >
          <ReceiptText size={24} />
        </span>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">
          {transaction.direction === 'credit' ? 'Money in' : 'Money out'}
        </p>
        <p
          className={`mt-1 font-display text-3xl font-extrabold tracking-tight ${
            transaction.direction === 'credit' ? 'text-success' : 'text-danger'
          }`}
        >
          {transaction.direction === 'credit' ? '+' : '−'}
          {formatCurrency(transaction.amount)}
        </p>
        <div className="mt-2 flex items-center justify-center gap-2">
          <Badge variant={transaction.status === 'completed' ? 'success' : 'warning'}>
            {transaction.status}
          </Badge>
          <Badge variant="neutral">{transaction.type}</Badge>
        </div>
      </div>

      <div className="mt-5 divide-y divide-line rounded-2xl border border-line">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="text-xs text-muted">Reference ID</span>
          <button
            type="button"
            onClick={copyReference}
            className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-ink transition hover:text-primary"
          >
            {transaction.referenceId}
            {copied ? <Check size={13} className="text-success" /> : <Copy size={13} className="text-muted" />}
          </button>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="text-xs text-muted">Date & time</span>
          <span className="text-xs font-semibold text-ink">{formatDateTime(transaction.date)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="text-xs text-muted">Description</span>
          <span className="max-w-[65%] text-right text-xs font-semibold text-ink">
            {transaction.description || '—'}
          </span>
        </div>
        {transaction.counterparty && (
          <>
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="text-xs text-muted">Counterparty</span>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <UserRound size={13} className="text-muted" />
                {transaction.counterparty.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="text-xs text-muted">Email</span>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Mail size={13} className="text-muted" />
                {transaction.counterparty.email}
              </span>
            </div>
          </>
        )}
        {transaction.balanceAfter && (
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-xs text-muted">Balance after</span>
            <span className="text-xs font-semibold text-ink">{formatCurrency(transaction.balanceAfter)}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}
