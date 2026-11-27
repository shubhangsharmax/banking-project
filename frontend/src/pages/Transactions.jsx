import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarRange,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Badge from '../components/ui/Badge.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import TransactionTable from '../components/TransactionTable.jsx';
import TransactionDetailModal from '../components/TransactionDetailModal.jsx';
import StatementButtons from '../components/StatementButtons.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import api, { getErrorMessage, unwrap } from '../lib/api.js';
import { formatCurrency, monthStartISO, todayISO } from '../lib/format.js';
import { cn } from '../lib/cn.js';

const TYPE_OPTIONS = [
  { value: '', label: 'All types' },
  { value: 'deposit', label: 'Deposits' },
  { value: 'withdrawal', label: 'Withdrawals' },
  { value: 'transfer', label: 'Transfers' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'completed', label: 'Completed' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'amount_desc', label: 'Highest amount' },
  { value: 'amount_asc', label: 'Lowest amount' },
];

const EMPTY_FILTERS = {
  search: '',
  type: '',
  status: '',
  from: '',
  to: '',
  minAmount: '',
  maxAmount: '',
  sort: 'newest',
};

const PAGE_SIZE = 10;

function buildQuery(filters, page) {
  const params = { page, limit: PAGE_SIZE, sort: filters.sort };
  if (filters.search.trim()) params.search = filters.search.trim();
  if (filters.type) params.type = filters.type;
  if (filters.status) params.status = filters.status;
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;
  if (filters.minAmount !== '') params.minAmount = filters.minAmount;
  if (filters.maxAmount !== '') params.maxAmount = filters.maxAmount;
  return params;
}

export default function Transactions() {
  useDocumentTitle('Transactions');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialType = searchParams.get('type') || '';
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, type: initialType });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(Boolean(initialType));
  const [selected, setSelected] = useState(null);
  const debouncedSearch = useDebounce(filters.search, 400);

  const effectiveFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/transactions', { params: buildQuery(effectiveFilters, page) });
      setData(unwrap(response));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [effectiveFilters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const reset = () => {
    setFilters(EMPTY_FILTERS);
    setPage(1);
    setSearchParams({});
  };

  const applyPreset = (preset) => {
    const today = todayISO();
    if (preset === 'month') {
      setFilters((current) => ({ ...current, from: monthStartISO(), to: today }));
    } else if (preset === 'week') {
      const date = new Date();
      date.setDate(date.getDate() - 6);
      const offset = date.getTimezoneOffset();
      const from = new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
      setFilters((current) => ({ ...current, from, to: today }));
    } else if (preset === 'year') {
      const date = new Date();
      const from = `${date.getFullYear()}-01-01`;
      setFilters((current) => ({ ...current, from, to: today }));
    }
    setPage(1);
  };

  const activeFilterCount = [
    filters.type,
    filters.status,
    filters.from,
    filters.to,
    filters.minAmount,
    filters.maxAmount,
  ].filter(Boolean).length;

  const statementFilters = useMemo(() => {
    const params = {};
    if (effectiveFilters.type) params.type = effectiveFilters.type;
    if (effectiveFilters.status) params.status = effectiveFilters.status;
    if (effectiveFilters.from) params.from = effectiveFilters.from;
    if (effectiveFilters.to) params.to = effectiveFilters.to;
    if (effectiveFilters.minAmount !== '') params.minAmount = effectiveFilters.minAmount;
    if (effectiveFilters.maxAmount !== '') params.maxAmount = effectiveFilters.maxAmount;
    if (effectiveFilters.search.trim()) params.search = effectiveFilters.search.trim();
    return params;
  }, [effectiveFilters]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Activity"
        title="Transactions"
        description="Search, filter and export every deposit, withdrawal and transfer on your account."
        actions={<StatementButtons filters={statementFilters} />}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            <ArrowDownLeft size={14} className="text-success" />
            Money in
          </div>
          <p className="mt-2 font-display text-xl font-extrabold text-success">
            {loading && !data ? '—' : formatCurrency(data?.summary?.credits || 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">Deposits and transfers received</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            <ArrowUpRight size={14} className="text-danger" />
            Money out
          </div>
          <p className="mt-2 font-display text-xl font-extrabold text-danger">
            {loading && !data ? '—' : formatCurrency(data?.summary?.debits || 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">Withdrawals and transfers sent</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            <Wallet size={14} className="text-primary" />
            Net movement
          </div>
          <p
            className={cn(
              'mt-2 font-display text-xl font-extrabold',
              Number(data?.summary?.net || 0) < 0 ? 'text-danger' : 'text-ink',
            )}
          >
            {loading && !data ? '—' : formatCurrency(data?.summary?.net || 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            {data?.pagination?.total || 0} matching transactions
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={filters.search}
              onChange={(event) => update('search', event.target.value)}
              placeholder="Search reference, description or customer…"
              className="input pl-10"
              aria-label="Search transactions"
            />
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={filters.sort}
              onChange={(event) => update('sort', event.target.value)}
              aria-label="Sort transactions"
              className="w-full sm:w-44"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Button
              variant={showFilters || activeFilterCount ? 'primary' : 'secondary'}
              icon={SlidersHorizontal}
              onClick={() => setShowFilters((current) => !current)}
            >
              Filters
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-white/20 px-1.5 text-[10px]">{activeFilterCount}</span>
              )}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="animate-fade-in border-b border-line bg-surface2/40 p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Select label="Type" value={filters.type} onChange={(event) => update('type', event.target.value)}>
                {TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <Select
                label="Status"
                value={filters.status}
                onChange={(event) => update('status', event.target.value)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <Input
                label="From date"
                type="date"
                value={filters.from}
                max={filters.to || todayISO()}
                onChange={(event) => update('from', event.target.value)}
              />
              <Input
                label="To date"
                type="date"
                value={filters.to}
                min={filters.from || undefined}
                max={todayISO()}
                onChange={(event) => update('to', event.target.value)}
              />
              <Input
                label="Minimum amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={filters.minAmount}
                onChange={(event) => update('minAmount', event.target.value)}
              />
              <Input
                label="Maximum amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="Any"
                value={filters.maxAmount}
                onChange={(event) => update('maxAmount', event.target.value)}
              />
              <div className="flex flex-col justify-end">
                <span className="label">Quick ranges</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'week', label: '7 days' },
                    { key: 'month', label: 'This month' },
                    { key: 'year', label: 'This year' },
                  ].map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => applyPreset(preset.key)}
                      className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-muted transition hover:border-primary/30 hover:text-ink"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col justify-end">
                <Button variant="ghost" icon={RotateCcw} onClick={reset} className="justify-start">
                  Reset all filters
                </Button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-xl" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-3.5 w-20" />
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={RefreshCw}
            title="We could not load your transactions"
            message={error}
            action={
              <Button icon={RefreshCw} onClick={load}>
                Try again
              </Button>
            }
          />
        ) : data?.transactions?.length ? (
          <>
            <TransactionTable transactions={data.transactions} onSelect={setSelected} />
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              total={data.pagination.total}
              limit={data.pagination.limit}
              onChange={setPage}
            />
          </>
        ) : (
          <EmptyState
            icon={Filter}
            title="No transactions match these filters"
            message={
              activeFilterCount || filters.search
                ? 'Try widening your search or clearing some filters.'
                : 'Your transactions will appear here after your first deposit.'
            }
            action={
              <Button variant="secondary" icon={RotateCcw} onClick={reset}>
                Clear filters
              </Button>
            }
          />
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
        <CalendarRange size={13} />
        Statements include every transaction that matches the active filters.
      </div>

      <TransactionDetailModal
        transaction={selected}
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
