import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, UserRound } from 'lucide-react';
import NotificationBell from './NotificationBell.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useClickOutside } from '../hooks/useClickOutside.js';
import { getInitials } from '../lib/format.js';

const TITLES = {
  '/dashboard': 'Dashboard',
  '/transactions': 'Transactions',
  '/deposit': 'Deposit money',
  '/withdraw': 'Withdraw money',
  '/transfer': 'Transfer money',
  '/profile': 'Profile',
  '/notifications': 'Notifications',
  '/admin': 'Administration',
};

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useClickOutside(() => setMenuOpen(false), menuOpen);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-xl border border-line bg-surface p-2.5 text-muted transition hover:text-ink lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={18} />
          </button>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold text-ink sm:text-lg">
              {TITLES[location.pathname] || 'Bankers'}
            </p>
            <p className="hidden text-xs text-muted sm:block">
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <NotificationBell />
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((current) => !current)}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface p-1.5 pr-2 transition hover:border-primary/30"
              aria-expanded={menuOpen}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-info text-xs font-bold text-white">
                {getInitials(user?.name)}
              </span>
              <span className="hidden max-w-[130px] truncate text-xs font-semibold text-ink sm:block">
                {user?.name}
              </span>
              <ChevronDown size={14} className="text-muted" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 z-50 mt-2 w-56 animate-scale-in overflow-hidden rounded-2xl border border-line bg-surface shadow-float">
                <div className="border-b border-line px-4 py-3">
                  <p className="truncate text-sm font-bold text-ink">{user?.name}</p>
                  <p className="truncate text-xs text-muted">{user?.email}</p>
                </div>
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-muted transition hover:bg-surface2 hover:text-ink"
                >
                  <UserRound size={16} />
                  My profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-danger transition hover:bg-danger/10"
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
