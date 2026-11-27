import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import StatCard from '../components/StatCard.jsx';
import TransactionTable from '../components/TransactionTable.jsx';
import VolumeChart from '../components/Charts/VolumeChart.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useToast } from '../context/ToastContext.jsx';
import api, { getErrorMessage, unwrap } from '../lib/api.js';
import {
  formatAccountNumber,
  formatCurrency,
  formatDate,
  formatDateTime,
  getInitials,
} from '../lib/format.js';
import { cn } from '../lib/cn.js';

const PAGE_SIZE = 8;

export default function Admin() {
  useDocumentTitle('Administration');
  const toast = useToast();

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 400);

  const [customers, setCustomers] = useState(null);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState('');

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const response = await api.get('/admin/stats');
      setStats(unwrap(response));
    } catch (error) {
      setStatsError(getErrorMessage(error));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    setCustomersLoading(true);
    setCustomersError('');
    try {
      const params = { page, limit: PAGE_SIZE };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;
      const response = await api.get('/admin/customers', { params });
      setCustomers(unwrap(response));
    } catch (error) {
      setCustomersError(getErrorMessage(error));
    } finally {
      setCustomersLoading(false);
    }
  }, [page, debouncedSearch, status]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openDetail = async (customer) => {
    setDetail({ customer, stats: null, recentTransactions: [] });
    setDetailLoading(true);
    try {
      const response = await api.get(`/admin/customers/${customer.id}`);
      setDetail(unwrap(response));
    } catch (error) {
      toast.error('Could not load customer', getErrorMessage(error));
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async () => {
    if (!statusTarget) return;
    setStatusSaving(true);
    try {
      const nextStatus = statusTarget.status === 'active' ? 'frozen' : 'active';
      const response = await api.patch(`/admin/customers/${statusTarget.id}/status`, {
        status: nextStatus,
      });
      toast.success('Customer updated', unwrap(response).message);
      setStatusTarget(null);
      setDetail(null);
      await Promise.all([loadCustomers(), loadStats()]);
    } catch (error) {
      toast.error('Could not update customer', getErrorMessage(error));
    } finally {
      setStatusSaving(false);
    }
  };

  const summary = stats?.stats;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations"
        title="Administration"
        description="A read-only overview of the bank with the ability to freeze or reactivate customer accounts."
        actions={
          <Button
            variant="secondary"
            icon={RefreshCw}
            onClick={() => {
              loadStats();
              loadCustomers();
            }}
          >
            Refresh data
          </Button>
        }
      />

      {statsLoading && !stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28" />
          ))}
        </div>
      ) : statsError ? (
        <Card>
          <EmptyState
            icon={RefreshCw}
            title="Could not load administration data"
            message={statsError}
            action={
              <Button icon={RefreshCw} onClick={loadStats}>
                Try again
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Customers"
              value={summary.totalCustomers}
              icon={Users}
              tone="primary"
              hint={`${summary.activeCustomers} active · ${summary.frozenCustomers} frozen`}
            />
            <StatCard
              label="Customer balances"
              value={formatCurrency(summary.totalBalance)}
              icon={Wallet}
              tone="success"
              hint="Combined balance held by customers"
            />
            <StatCard
              label="Transactions"
              value={summary.totalTransactions}
              icon={ArrowUpRight}
              tone="info"
              hint={`Volume ${formatCurrency(summary.totalVolume)}`}
            />
            <StatCard
              label="Deposits vs withdrawals"
              value={formatCurrency(summary.totalDeposits)}
              icon={ArrowDownLeft}
              tone="warning"
              hint={`Withdrawals ${formatCurrency(summary.totalWithdrawals)}`}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <Card className="p-5">
              <div className="mb-3">
                <p className="text-sm font-bold text-ink">Monthly transaction volume</p>
                <p className="text-xs text-muted">Deposits, withdrawals and transfers over 6 months</p>
              </div>
              <VolumeChart monthly={stats.monthly} />
            </Card>

            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2">
                <ShieldCheck size={16} className="text-primary" />
                <p className="text-sm font-bold text-ink">Top customers by balance</p>
              </div>
              <div className="space-y-2">
                {stats.topCustomers.map((customer, index) => (
                  <div
                    key={customer.id}
                    className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-info text-[11px] font-bold text-white">
                      {getInitials(customer.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">
                        {index + 1}. {customer.name}
                      </p>
                      <p className="truncate text-[10px] text-muted">{customer.email}</p>
                    </div>
                    <span className="text-xs font-bold text-ink">{formatCurrency(customer.balance)}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-ink">Customers</p>
                <p className="text-xs text-muted">Search accounts and manage their status.</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search name, email, account…"
                    className="input py-2 pl-9 sm:w-64"
                  />
                </div>
                <div className="flex gap-1 rounded-xl bg-surface2 p-1">
                  {[
                    { value: '', label: 'All' },
                    { value: 'active', label: 'Active' },
                    { value: 'frozen', label: 'Frozen' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setStatus(option.value);
                        setPage(1);
                      }}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition',
                        status === option.value
                          ? 'bg-surface text-ink shadow-sm'
                          : 'text-muted hover:text-ink',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {customersLoading ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2, 3, 4].map((item) => (
                  <Skeleton key={item} className="h-12" />
                ))}
              </div>
            ) : customersError ? (
              <EmptyState
                icon={RefreshCw}
                title="Could not load customers"
                message={customersError}
                action={
                  <Button icon={RefreshCw} onClick={loadCustomers}>
                    Try again
                  </Button>
                }
              />
            ) : customers?.customers?.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left">
                    <thead>
                      <tr className="border-b border-line text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Account</th>
                        <th className="px-4 py-3">Balance</th>
                        <th className="px-4 py-3">Transactions</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.customers.map((customer) => (
                        <tr key={customer.id} className="border-b border-line/70 last:border-0">
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => openDetail(customer)}
                              className="flex items-center gap-2.5 text-left"
                            >
                              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-info text-[11px] font-bold text-white">
                                {getInitials(customer.name)}
                              </span>
                              <span className="min-w-0">
                                <span className="flex items-center gap-1 text-xs font-semibold text-ink hover:text-primary">
                                  {customer.name}
                                  <ChevronRight size={12} />
                                </span>
                                <span className="block truncate text-[10px] text-muted">{customer.email}</span>
                              </span>
                            </button>
                          </td>
                          <td className="px-4 py-3 font-mono text-[10px] text-muted">
                            {formatAccountNumber(customer.accountNumber)}
                          </td>
                          <td className="px-4 py-3 text-xs font-bold text-ink">
                            {formatCurrency(customer.balance)}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted">{customer.transactionCount}</td>
                          <td className="px-4 py-3">
                            <Badge variant={customer.status === 'active' ? 'success' : 'danger'}>
                              {customer.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {customer.role === 'admin' ? (
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                                Admin
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setStatusTarget(customer)}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition',
                                  customer.status === 'active'
                                    ? 'border-danger/20 text-danger hover:bg-danger/10'
                                    : 'border-success/20 text-success hover:bg-success/10',
                                )}
                              >
                                {customer.status === 'active' ? <Ban size={12} /> : <CheckCircle2 size={12} />}
                                {customer.status === 'active' ? 'Freeze' : 'Reactivate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  page={customers.pagination.page}
                  totalPages={customers.pagination.totalPages}
                  total={customers.pagination.total}
                  limit={customers.pagination.limit}
                  onChange={setPage}
                />
              </>
            ) : (
              <EmptyState
                icon={Users}
                title="No customers found"
                message="Try a different search term or status filter."
              />
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-3.5">
              <p className="text-sm font-bold text-ink">Latest transactions</p>
              <p className="text-xs text-muted">The eight most recent movements across the bank.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-line text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">From</th>
                    <th className="px-4 py-3">To</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentTransactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-line/70 last:border-0">
                      <td className="px-4 py-3">
                        <span className="rounded-lg bg-surface2 px-2 py-1 font-mono text-[10px] text-muted">
                          {transaction.referenceId}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="primary">{transaction.type}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink">{transaction.sender.name}</td>
                      <td className="px-4 py-3 text-xs text-ink">{transaction.receiver.name}</td>
                      <td className="px-4 py-3 text-xs text-muted">{formatDateTime(transaction.date)}</td>
                      <td className="px-4 py-3 text-right text-xs font-bold text-ink">
                        {formatCurrency(transaction.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Customer details"
        description="Account summary and recent activity."
        size="lg"
      >
        {detail && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface2 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-info text-sm font-bold text-white">
                  {getInitials(detail.customer.name)}
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">{detail.customer.name}</p>
                  <p className="text-xs text-muted">{detail.customer.email}</p>
                  <p className="font-mono text-[10px] text-muted">
                    {formatAccountNumber(detail.customer.accountNumber)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Balance</p>
                <p className="font-display text-lg font-extrabold text-ink">
                  {formatCurrency(detail.customer.balance)}
                </p>
                <Badge variant={detail.customer.status === 'active' ? 'success' : 'danger'}>
                  {detail.customer.status}
                </Badge>
              </div>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {[
                ['Transactions', detail.stats?.totalTransactions ?? '—'],
                ['Deposits', formatCurrency(detail.stats?.totalDeposits || 0)],
                ['Withdrawals', formatCurrency(detail.stats?.totalWithdrawals || 0)],
                ['Phone', detail.customer.phone || 'Not added'],
                ['Member since', formatDate(detail.customer.createdAt)],
                ['Last sign-in', formatDateTime(detail.customer.lastLoginAt)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-line px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-ink">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Recent activity</p>
              {detailLoading ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((item) => (
                    <Skeleton key={item} className="h-12" />
                  ))}
                </div>
              ) : detail.recentTransactions?.length ? (
                <div className="overflow-hidden rounded-2xl border border-line">
                  <TransactionTable transactions={detail.recentTransactions} compact />
                </div>
              ) : (
                <p className="rounded-xl bg-surface2 px-3 py-6 text-center text-xs text-muted">
                  This customer has no transactions yet.
                </p>
              )}
            </div>

            {detail.customer.role !== 'admin' && (
              <div className="mt-4 flex justify-end">
                <Button
                  variant={detail.customer.status === 'active' ? 'danger' : 'success'}
                  icon={detail.customer.status === 'active' ? Ban : CheckCircle2}
                  onClick={() => setStatusTarget(detail.customer)}
                >
                  {detail.customer.status === 'active' ? 'Freeze account' : 'Reactivate account'}
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={changeStatus}
        loading={statusSaving}
        variant={statusTarget?.status === 'active' ? 'danger' : 'primary'}
        title={
          statusTarget?.status === 'active'
            ? `Freeze ${statusTarget?.name}'s account?`
            : `Reactivate ${statusTarget?.name}'s account?`
        }
        message={
          statusTarget?.status === 'active'
            ? 'The customer will not be able to sign in or move money until the account is reactivated.'
            : 'The customer will regain full access to deposits, withdrawals and transfers.'
        }
        confirmLabel={statusTarget?.status === 'active' ? 'Freeze account' : 'Reactivate account'}
      />
    </div>
  );
}
