import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import api, { getErrorMessage, unwrap } from '../lib/api.js';
import { formatRelative } from '../lib/format.js';
import { cn } from '../lib/cn.js';

const CATEGORY_META = {
  transaction: { icon: Wallet, tone: 'bg-primary/10 text-primary' },
  security: { icon: ShieldCheck, tone: 'bg-warning/10 text-warning' },
  alert: { icon: AlertTriangle, tone: 'bg-danger/10 text-danger' },
  account: { icon: CheckCircle2, tone: 'bg-success/10 text-success' },
  system: { icon: Info, tone: 'bg-info/10 text-info' },
};

const TABS = [
  { key: 'all', label: 'All notifications' },
  { key: 'unread', label: 'Unread' },
];

export default function Notifications() {
  useDocumentTitle('Notifications');
  const toast = useToast();
  const [tab, setTab] = useState('all');
  const [data, setData] = useState({ notifications: [], unreadCount: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/notifications', {
        params: { limit: 100, unreadOnly: tab === 'unread' },
      });
      setData(unwrap(response));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const markAll = async () => {
    setMarkingAll(true);
    try {
      await api.post('/notifications/read-all');
      toast.success('All caught up', 'Every notification is marked as read.');
      await load();
    } catch (requestError) {
      toast.error('Could not update notifications', getErrorMessage(requestError));
    } finally {
      setMarkingAll(false);
    }
  };

  const markRead = async (notification) => {
    if (notification.isRead) return;
    setUpdatingId(notification.id);
    try {
      await api.patch(`/notifications/${notification.id}/read`);
      setData((current) => ({
        ...current,
        unreadCount: Math.max(0, current.unreadCount - 1),
        notifications: current.notifications.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item,
        ),
      }));
    } catch (requestError) {
      toast.error('Could not update notification', getErrorMessage(requestError));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Deposits, withdrawals, transfers and security updates on your account."
        actions={
          data.unreadCount > 0 ? (
            <Button icon={CheckCheck} onClick={markAll} loading={markingAll}>
              Mark all as read
            </Button>
          ) : null
        }
      />

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex gap-1 rounded-xl bg-surface2 p-1">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                  tab === item.key ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
                )}
              >
                {item.label}
                {item.key === 'unread' && data.unreadCount > 0 && (
                  <span className="ml-1.5 rounded-full bg-primary px-1.5 text-[10px] text-white">
                    {data.unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={load}
            className="rounded-lg p-2 text-muted transition hover:bg-surface2 hover:text-ink"
            aria-label="Refresh notifications"
          >
            <RefreshCw size={15} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="flex gap-3">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-48" />
                  <Skeleton className="h-3 w-full max-w-md" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={RefreshCw}
            title="We could not load notifications"
            message={error}
            action={
              <Button icon={RefreshCw} onClick={load}>
                Try again
              </Button>
            }
          />
        ) : data.notifications.length === 0 ? (
          <EmptyState
            icon={tab === 'unread' ? CheckCheck : BellRing}
            title={tab === 'unread' ? 'You are all caught up' : 'No notifications yet'}
            message={
              tab === 'unread'
                ? 'There are no unread notifications on your account.'
                : 'Account activity and security updates will appear here.'
            }
            className="py-16"
          />
        ) : (
          <div className="divide-y divide-line">
            {data.notifications.map((notification) => {
              const meta = CATEGORY_META[notification.category] || CATEGORY_META.system;
              const Icon = meta.icon;
              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => markRead(notification)}
                  className={cn(
                    'flex w-full items-start gap-3.5 px-4 py-4 text-left transition hover:bg-surface2/70',
                    !notification.isRead && 'bg-primary/[0.03]',
                  )}
                >
                  <span className={cn('mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', meta.tone)}>
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-ink">{notification.title}</p>
                      {!notification.isRead && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{notification.message}</p>
                    <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted/70">
                      {formatRelative(notification.createdAt)}
                      {updatingId === notification.id && ' · updating…'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      <p className="flex items-center gap-1.5 text-[11px] text-muted">
        <Bell size={13} />
        Notifications are generated automatically by the backend after every money movement.
      </p>
    </div>
  );
}
