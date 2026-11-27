import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  CheckCircle2,
  Info,
  ReceiptText,
  RotateCcw,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import PageHeader from './ui/PageHeader.jsx';
import Card from './ui/Card.jsx';
import Button from './ui/Button.jsx';
import Modal from './ui/Modal.jsx';
import Badge from './ui/Badge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import api, { getErrorMessage, unwrap } from '../lib/api.js';
import { formatAccountNumber, formatCurrency, formatDateTime } from '../lib/format.js';
import { cn } from '../lib/cn.js';

const CONFIG = {
  deposit: {
    title: 'Deposit money',
    subtitle: 'Add funds to your Bankers account. Deposits are credited instantly.',
    icon: ArrowDownToLine,
    endpoint: '/transactions/deposit',
    amountLabel: 'Amount to deposit',
    submitLabel: 'Review deposit',
    successTitle: 'Deposit successful',
    tone: 'success',
    quickAmounts: [500, 1000, 5000, 10000],
  },
  withdraw: {
    title: 'Withdraw money',
    subtitle: 'Move money out of your available balance safely and instantly.',
    icon: ArrowUpFromLine,
    endpoint: '/transactions/withdraw',
    amountLabel: 'Amount to withdraw',
    submitLabel: 'Review withdrawal',
    successTitle: 'Withdrawal successful',
    tone: 'danger',
    quickAmounts: [500, 1000, 5000, 10000],
  },
  transfer: {
    title: 'Transfer money',
    subtitle: 'Send money instantly to another Bankers customer by email.',
    icon: Send,
    endpoint: '/transactions/transfer',
    amountLabel: 'Amount to transfer',
    submitLabel: 'Review transfer',
    successTitle: 'Transfer successful',
    tone: 'primary',
    quickAmounts: [500, 1000, 5000, 10000],
  },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function MoneyOperationPage({ mode }) {
  const config = CONFIG[mode];
  const { user, refresh } = useAuth();
  const toast = useToast();

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [receiverEmail, setReceiverEmail] = useState('');
  const [lookup, setLookup] = useState({ loading: false, data: null, error: null });
  const [formError, setFormError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [idempotencyKey, setIdempotencyKey] = useState('');

  const debouncedEmail = useDebounce(receiverEmail.trim().toLowerCase(), 450);
  const balance = Number(user?.balance || 0);

  useEffect(() => {
    if (mode !== 'transfer') return undefined;
    if (!debouncedEmail || !EMAIL_RE.test(debouncedEmail)) {
      setLookup({ loading: false, data: null, error: null });
      return undefined;
    }
    let active = true;
    setLookup({ loading: true, data: null, error: null });
    api
      .get('/transactions/recipient/lookup', { params: { email: debouncedEmail } })
      .then((response) => {
        if (active) setLookup({ loading: false, data: unwrap(response), error: null });
      })
      .catch((error) => {
        if (active) setLookup({ loading: false, data: null, error: getErrorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [debouncedEmail, mode]);

  const numericAmount = Number(amount);
  const canSubmit = useMemo(() => {
    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) return false;
    if (mode !== 'deposit' && numericAmount > balance) return false;
    if (mode === 'transfer' && !EMAIL_RE.test(receiverEmail.trim())) return false;
    return true;
  }, [amount, numericAmount, mode, balance, receiverEmail]);

  const reset = () => {
    setAmount('');
    setDescription('');
    setReceiverEmail('');
    setLookup({ loading: false, data: null, error: null });
    setFormError('');
    setSuccess(null);
    setIdempotencyKey('');
  };

  const handleReview = (event) => {
    event.preventDefault();
    setFormError('');
    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setFormError('Enter an amount greater than zero.');
      return;
    }
    if (mode !== 'deposit' && numericAmount > balance) {
      setFormError('The amount is greater than your available balance.');
      return;
    }
    if (mode === 'transfer') {
      if (!EMAIL_RE.test(receiverEmail.trim())) {
        setFormError('Enter a valid recipient email address.');
        return;
      }
      if (lookup.error) {
        setFormError(lookup.error);
        return;
      }
      if (lookup.data && !lookup.data.available) {
        setFormError('This recipient account is currently unavailable.');
        return;
      }
    }
    setIdempotencyKey(crypto.randomUUID());
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    setFormError('');
    try {
      const payload = {
        amount: numericAmount.toFixed(2),
        description: description.trim(),
        idempotencyKey,
      };
      if (mode === 'transfer') payload.receiverEmail = receiverEmail.trim().toLowerCase();

      const response = await api.post(config.endpoint, payload);
      const data = unwrap(response);
      setSuccess(data);
      setConfirmOpen(false);
      await refresh();
      toast.success(config.successTitle, `${formatCurrency(numericAmount)} has been processed.`);
    } catch (error) {
      setConfirmOpen(false);
      const message = getErrorMessage(error);
      setFormError(message);
      toast.error(`${config.successTitle.replace('successful', 'failed')}`, message);
    } finally {
      setSubmitting(false);
    }
  };

  const Icon = config.icon;

  if (success) {
    const transaction = success.transaction;
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-success/10 via-surface to-surface px-6 py-10 text-center">
            <div className="mx-auto flex h-16 w-16 animate-pulse-ring items-center justify-center rounded-2xl bg-success/15 text-success">
              <CheckCircle2 size={32} />
            </div>
            <h1 className="mt-5 font-display text-2xl font-extrabold text-ink">{config.successTitle}</h1>
            <p className="mt-1 text-sm text-muted">
              Your transaction was completed and recorded in the database.
            </p>
            <p className="mt-5 font-display text-4xl font-extrabold tracking-tight text-ink">
              {formatCurrency(transaction?.amount || numericAmount)}
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <Badge variant="success">Completed</Badge>
              <Badge variant="neutral">{mode}</Badge>
            </div>
          </div>

          <div className="divide-y divide-line border-t border-line px-6">
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-muted">Reference ID</span>
              <span className="font-mono text-[11px] font-semibold text-ink">
                {transaction?.referenceId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-muted">Date</span>
              <span className="text-xs font-semibold text-ink">{formatDateTime(transaction?.date)}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <span className="text-xs text-muted">New balance</span>
              <span className="text-xs font-semibold text-ink">{formatCurrency(success.balance)}</span>
            </div>
            {success.recipient && (
              <div className="flex items-center justify-between gap-4 py-3">
                <span className="text-xs text-muted">Sent to</span>
                <span className="text-right text-xs font-semibold text-ink">
                  {success.recipient.name}
                  <span className="block text-[10px] font-normal text-muted">{success.recipient.email}</span>
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 border-t border-line p-5 sm:flex-row">
            <Link to="/transactions" className="btn-primary flex-1">
              <ReceiptText size={16} />
              View transaction
            </Link>
            <Button variant="secondary" icon={RotateCcw} onClick={reset} className="flex-1">
              Make another
            </Button>
            <Link to="/dashboard" className="btn-ghost flex-1">
              Dashboard
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Banking"
        title={config.title}
        description={config.subtitle}
        actions={
          <Link to="/dashboard" className="btn-secondary">
            Back to dashboard
          </Link>
        }
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5 sm:p-6">
          <form onSubmit={handleReview} className="space-y-5">
            {mode === 'transfer' && (
              <div>
                <label htmlFor="receiver" className="label">
                  Recipient email
                </label>
                <div className="relative">
                  <input
                    id="receiver"
                    type="email"
                    value={receiverEmail}
                    onChange={(event) => setReceiverEmail(event.target.value)}
                    placeholder="recipient@example.com"
                    className="input pr-10"
                    autoComplete="off"
                  />
                  {lookup.loading && (
                    <span className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                  )}
                </div>
                {lookup.data && (
                  <div className="mt-2 flex items-center gap-2 rounded-xl border border-success/20 bg-success/5 px-3 py-2">
                    <CheckCircle2 size={15} className="shrink-0 text-success" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">{lookup.data.name}</p>
                      <p className="truncate text-[10px] text-muted">
                        {lookup.data.accountNumber} · {lookup.data.email}
                      </p>
                    </div>
                  </div>
                )}
                {lookup.error && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-danger">
                    <Info size={13} />
                    {lookup.error}
                  </p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="amount" className="label">
                {config.amountLabel}
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg font-bold text-muted">
                  ₹
                </span>
                <input
                  id="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    setFormError('');
                  }}
                  placeholder="0.00"
                  className="input h-14 pl-9 font-display text-2xl font-bold tracking-tight"
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {config.quickAmounts.map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => {
                        setAmount(String(quick));
                        setFormError('');
                      }}
                      className={cn(
                        'rounded-lg border px-2.5 py-1 text-xs font-semibold transition',
                        Number(amount) === quick
                          ? 'border-primary/30 bg-primary/10 text-primary'
                          : 'border-line text-muted hover:border-primary/30 hover:text-ink',
                      )}
                    >
                      {formatCurrency(quick, { compact: true })}
                    </button>
                  ))}
                </div>
                {mode !== 'deposit' && (
                  <button
                    type="button"
                    onClick={() => setAmount(Number(user?.balance || 0).toFixed(2))}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Use available balance
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="description" className="label">
                Description <span className="font-normal normal-case text-muted/60">(optional)</span>
              </label>
              <input
                id="description"
                type="text"
                maxLength={255}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={
                  mode === 'transfer' ? 'e.g. Rent, lunch, project payment' : 'Add a short note'
                }
                className="input"
              />
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 px-3.5 py-3 text-xs font-medium text-danger">
                <Info size={15} className="mt-0.5 shrink-0" />
                {formError}
              </div>
            )}

            <Button type="submit" size="lg" icon={ArrowRight} disabled={!canSubmit} className="w-full">
              {config.submitLabel}
            </Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="border-b border-line bg-surface2/60 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Wallet size={16} />
                </span>
                <p className="text-sm font-bold text-ink">Available balance</p>
              </div>
            </div>
            <div className="p-5">
              <p className="font-display text-2xl font-extrabold text-ink">{formatCurrency(user?.balance)}</p>
              <p className="mt-1 text-xs text-muted">
                Account {formatAccountNumber(user?.accountNumber)}
              </p>
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Minimum amount</span>
                  <span className="font-semibold text-ink">₹0.01</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Fees</span>
                  <span className="font-semibold text-success">No fees</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Processing</span>
                  <span className="font-semibold text-ink">Instant</span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-success" />
              <p className="text-sm font-bold text-ink">Protected transaction</p>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              Every operation is validated, recorded with a unique reference ID and stored in MySQL.
              Transfers use database transactions so balances can never update partially.
            </p>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-surface2 px-3 py-2 text-[11px] text-muted">
              <Icon size={14} className="text-primary" />
              You will review the details before anything is confirmed.
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => (submitting ? null : setConfirmOpen(false))}
        title={`Confirm ${mode}`}
        description="Check the details below before completing this operation."
        size="sm"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              variant={config.tone === 'danger' ? 'danger' : 'primary'}
              onClick={handleConfirm}
              loading={submitting}
            >
              Confirm {mode}
            </Button>
          </div>
        }
      >
        <div className="text-center">
          <span
            className={cn(
              'mx-auto flex h-14 w-14 items-center justify-center rounded-2xl',
              config.tone === 'danger'
                ? 'bg-danger/10 text-danger'
                : config.tone === 'success'
                  ? 'bg-success/10 text-success'
                  : 'bg-primary/10 text-primary',
            )}
          >
            <Icon size={25} />
          </span>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">
            {config.amountLabel}
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-ink">
            {formatCurrency(numericAmount)}
          </p>
        </div>

        <div className="mt-5 divide-y divide-line rounded-2xl border border-line">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-xs text-muted">From</span>
            <span className="text-right text-xs font-semibold text-ink">
              {user?.name}
              <span className="block text-[10px] font-normal text-muted">
                {formatAccountNumber(user?.accountNumber)}
              </span>
            </span>
          </div>
          {mode === 'transfer' && (
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="text-xs text-muted">To</span>
              <span className="text-right text-xs font-semibold text-ink">
                {lookup.data?.name || 'Recipient'}
                <span className="block text-[10px] font-normal text-muted">{receiverEmail}</span>
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-xs text-muted">Description</span>
            <span className="max-w-[65%] text-right text-xs font-semibold text-ink">
              {description.trim() || '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-xs text-muted">Reference</span>
            <span className="text-right text-[10px] font-medium text-muted">
              Generated automatically
            </span>
          </div>
        </div>

        {mode !== 'deposit' && (
          <p className="mt-4 rounded-xl border border-warning/20 bg-warning/5 px-3.5 py-2.5 text-[11px] leading-relaxed text-warning">
            This will immediately update your available balance. Make sure the details are correct.
          </p>
        )}
      </Modal>
    </div>
  );
}
