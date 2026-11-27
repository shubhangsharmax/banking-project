import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Download,
  RefreshCw,
  Send,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import BalanceCard from '../components/BalanceCard.jsx';
import AccountInfoCard from '../components/AccountInfoCard.jsx';
import QuickActions from '../components/QuickActions.jsx';
import StatCard from '../components/StatCard.jsx';
import TransactionTable from '../components/TransactionTable.jsx';
import TransactionDetailModal from '../components/TransactionDetailModal.jsx';
import CashflowChart from '../components/Charts/CashflowChart.jsx';
import SpendingDonut from '../components/Charts/SpendingDonut.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api, { downloadStatement, getErrorMessage, unwrap } from '../lib/api.js';
import { formatCurrency } from '../lib/format.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user: authUser } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statementLoading, setStatementLoading] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/dashboard');
      setData(unwrap(response));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleStatement = async () => {
    setStatementLoading(true);
    try {
      await downloadStatement('pdf');
      toast.success('Statement downloaded', 'Your PDF account statement is ready.');
    } catch (requestError) {
      toast.error('Statement failed', getErrorMessage(requestError));
    } finally {
      setStatementLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <EmptyState
          icon={RefreshCw}
          title="We could not load your dashboard"
          message={error}
          action={
            <Button icon={RefreshCw} onClick={load}>
              Try again
            </Button>
          }
        />
      </Card>
    );
  }

  const { stats, user, monthly, breakdown, recentTransactions } = data;
  const displayUser = { ...authUser, ...user };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={greeting()}
        title={`${displayUser.name?.split(' ')[0] || 'Welcome'} 👋`}
        description="Here is a clear view of your money, activity and monthly trends."
        actions={
          <>
            <Link to="/transfer" className="btn-secondary">
              <Send size={15} />
              Transfer
            </Link>
            <Link to="/deposit" className="btn-primary">
              <ArrowDownToLine size={15} />
              Deposit
            </Link>
          </>
        }
      />

      <QuickActions />

      <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
        <BalanceCard user={displayUser} onStatement={handleStatement} statementLoading={statementLoading} />
        <AccountInfoCard user={displayUser} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total deposits"
          value={formatCurrency(stats.totalDeposits)}
          icon={ArrowDownToLine}
          tone="success"
          hint="All money added to your account"
        />
        <StatCard
          label="Total withdrawals"
          value={formatCurrency(stats.totalWithdrawals)}
          icon={ArrowUpFromLine}
          tone="danger"
          hint="All money withdrawn"
        />
        <StatCard
          label="This month income"
          value={formatCurrency(stats.monthlyIncome)}
          icon={TrendingUp}
          tone="info"
          trend={stats.savingsRate}
          trendLabel="of income saved"
        />
        <StatCard
          label="This month expenses"
          value={formatCurrency(stats.monthlyExpenses)}
          icon={TrendingDown}
          tone="warning"
          hint={`${stats.monthlyTransactions} transaction${stats.monthlyTransactions === 1 ? '' : 's'} this month`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-ink">Income vs expenses</p>
              <p className="text-xs text-muted">Last 6 months of account activity</p>
            </div>
            <span className="rounded-lg bg-success/10 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-success">
              Live data
            </span>
          </div>
          <CashflowChart monthly={monthly} />
        </Card>

        <Card className="p-5">
          <div className="mb-2">
            <p className="text-sm font-bold text-ink">Spending overview</p>
            <p className="text-xs text-muted">This month by transaction type</p>
          </div>
          <SpendingDonut breakdown={breakdown} />
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <p className="text-sm font-bold text-ink">Recent transactions</p>
            <p className="text-xs text-muted">Your latest account activity</p>
          </div>
          <Link
            to="/transactions"
            className="flex items-center gap-1 text-xs font-semibold text-primary transition hover:underline"
          >
            View all
          </Link>
        </div>
        {recentTransactions.length ? (
          <TransactionTable
            transactions={recentTransactions}
            onSelect={setSelected}
            compact
          />
        ) : (
          <EmptyState
            icon={Wallet}
            title="No transactions yet"
            message="Make your first deposit to start building your account history."
            action={
              <Link to="/deposit" className="btn-primary">
                <ArrowDownToLine size={15} />
                Deposit money
              </Link>
            }
            className="py-10"
          />
        )}
      </Card>

      <Card className="flex flex-col items-start justify-between gap-4 bg-gradient-to-r from-primary/5 via-surface to-surface p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-ink">Need your full account history?</p>
          <p className="mt-1 text-xs text-muted">
            Download a PDF statement or export transactions to CSV from the transactions page.
          </p>
        </div>
        <Link to="/transactions" className="btn-secondary shrink-0">
          <Download size={15} />
          Download statement
        </Link>
      </Card>

      <TransactionDetailModal
        transaction={selected}
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
