import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import api, { getErrorMessage, unwrap } from '../lib/api.js';
import { useClickOutside } from '../hooks/useClickOutside.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatRelative } from '../lib/format.js';
import { cn } from '../lib/cn.js';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ notifications: [], unreadCount: 0 });
  const [loading, setLoading] = useState(false);
  const ref = useClickOutside(() => setOpen(false), open);
  const toast = useToast();

  const load = async () => {
    try {
      const response = await api.get('/notifications', { params: { limit: 6 } });
      setData(unwrap(response));
    } catch {
      // The bell is non-critical; failures stay silent.
    }
  };

  useEffect(() => {
    load();
    const interval = window.setInterval(load, 60000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open]);

  const markAll = async () => {
    setLoading(true);
    try {
      await api.post('/notifications/read-all');
      setData((current) => ({
        ...current,
        unreadCount: 0,
        notifications: current.notifications.map((item) => ({ ...item, isRead: true })),
      }));
    } catch (error) {
      toast.error('Could not update notifications', getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="relative rounded-xl border border-line bg-surface p-2.5 text-muted transition hover:border-primary/30 hover:text-ink"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={18} />
        {data.unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-surface">
            {data.unreadCount > 9 ? '9+' : data.unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[340px] animate-scale-in overflow-hidden rounded-2xl border border-line bg-surface shadow-float">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-bold text-ink">Notifications</p>
              <p className="text-xs text-muted">{data.unreadCount} unread</p>
            </div>
            {data.unreadCount > 0 && (
              <button
                type="button"
                onClick={markAll}
                disabled={loading}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition hover:bg-primary/10"
              >
                <CheckCheck size={13} />
                Mark all
              </button>
            )}
          </div>
          <div className="max-h-[340px] overflow-y-auto">
            {data.notifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell size={24} className="mx-auto mb-2 text-muted/50" />
                <p className="text-sm font-medium text-ink">No notifications yet</p>
                <p className="mt-1 text-xs text-muted">Account activity will appear here.</p>
              </div>
            ) : (
              data.notifications.map((item) => (
                <Link
                  key={item.id}
                  to="/notifications"
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex gap-3 border-b border-line/70 px-4 py-3 transition last:border-0 hover:bg-surface2',
                    !item.isRead && 'bg-primary/[0.035]',
                  )}
                >
                  <Circle
                    size={8}
                    className={cn('mt-1.5 shrink-0', item.isRead ? 'text-transparent' : 'fill-primary text-primary')}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{item.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">{item.message}</p>
                    <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-muted/70">
                      {formatRelative(item.createdAt)}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line px-4 py-2.5 text-center text-xs font-semibold text-primary transition hover:bg-surface2"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
