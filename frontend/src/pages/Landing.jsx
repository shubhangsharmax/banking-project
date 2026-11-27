import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../lib/format.js';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Secure by design',
    text: 'JWT sessions, bcrypt hashing and strict account authorization protect every request.',
  },
  {
    icon: Zap,
    title: 'Instant transfers',
    text: 'Send money to another customer in seconds with atomic MySQL transactions.',
  },
  {
    icon: FileText,
    title: 'Clear statements',
    text: 'Download a professional PDF statement or export every transaction to CSV.',
  },
  {
    icon: BarChart3,
    title: 'Useful insights',
    text: 'See monthly income, expenses and spending patterns without complicated setup.',
  },
];

const STEPS = [
  { number: '01', title: 'Sign in securely', text: 'Use your existing Bankers account and password.' },
  { number: '02', title: 'Manage your money', text: 'Deposit, withdraw or transfer funds in a few clicks.' },
  { number: '03', title: 'Track everything', text: 'Search history, review references and download statements.' },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.12),transparent_60%)]" />

      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted md:flex">
          <a href="#features" className="transition hover:text-ink">Features</a>
          <a href="#security" className="transition hover:text-ink">Security</a>
          <a href="#how" className="transition hover:text-ink">How it works</a>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Link to="/dashboard" className="btn-primary">
              Dashboard
              <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost hidden sm:inline-flex">Sign in</Link>
              <Link to="/register" className="btn-primary">Get started</Link>
            </>
          )}
        </div>
      </header>

      <main className="relative z-10">
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:pb-28 lg:pt-16">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold text-primary">
              <Sparkles size={13} />
              A cleaner way to manage everyday banking
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Banking that feels
              <span className="block bg-gradient-to-r from-primary via-info to-primary bg-clip-text text-transparent">
                effortless.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
              Deposits, withdrawals, transfers and statements in one secure workspace. Built on your
              existing MySQL banking data with a modern React experience.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to={user ? '/dashboard' : '/register'} className="btn-primary px-6 py-3 text-sm">
                {user ? 'Open dashboard' : 'Create your account'}
                <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-sm">
                Sign in to your account
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-success" />
                Existing accounts supported
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-success" />
                No monthly fees
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-success" />
                Instant statements
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:120ms]">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-primary/20 via-info/10 to-transparent blur-2xl" />
            <div className="relative rounded-[2rem] border border-line bg-surface p-4 shadow-float">
              <div className="rounded-[1.5rem] bg-gradient-to-br from-[#0B1B3A] via-[#102A5C] to-[#1D4ED8] p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">
                    <Wallet size={12} />
                    Total balance
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/70">
                    Active
                  </span>
                </div>
                <p className="mt-3 font-display text-3xl font-extrabold tracking-tight">
                  {formatCurrency(128450)}
                </p>
                <p className="mt-1 text-[11px] text-white/50">Available · {formatCurrency(128450)}</p>
                <div className="mt-5 flex items-end gap-1.5">
                  {[38, 55, 44, 68, 52, 78, 64, 88, 72, 96].map((height, index) => (
                    <span
                      key={index}
                      className="flex-1 rounded-t bg-white/25"
                      style={{ height: `${height * 0.45}px` }}
                    />
                  ))}
                </div>
                <div className="mt-3 flex justify-between text-[9px] text-white/35">
                  <span>Jan</span>
                  <span>Jun</span>
                  <span>Dec</span>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {[
                  { label: 'Transfer to Bob', amount: '−₹2,500.00', tone: 'text-danger', icon: ArrowRight },
                  { label: 'Deposit received', amount: '+₹10,000.00', tone: 'text-success', icon: ArrowRight },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface2 text-muted">
                      <item.icon size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">{item.label}</p>
                      <p className="text-[10px] text-muted">Completed · just now</p>
                    </div>
                    <span className={`text-xs font-bold ${item.tone}`}>{item.amount}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -left-5 top-24 hidden animate-float rounded-xl border border-line bg-surface px-3 py-2 shadow-float sm:block">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-success/10 text-success">
                  <Lock size={13} />
                </span>
                <div>
                  <p className="text-[10px] font-bold text-ink">Protected</p>
                  <p className="text-[9px] text-muted">Bank-grade security</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y border-line bg-surface/60 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Everything you need</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Simple tools, serious banking
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                A focused set of features that make everyday account management clear and fast.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="card card-hover p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <feature.icon size={20} />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-ink">{feature.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{feature.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="security" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Security first</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Your data and money stay protected
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                The backend verifies every session, validates every amount and uses MySQL
                transactions to keep balances consistent. Existing password hashes continue to work
                and are upgraded transparently after sign-in.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  'Passwords hashed with bcrypt — never stored in plain text',
                  'HTTP-only JWT cookie with rate-limited sign-in',
                  'Row-level locking during withdrawals and transfers',
                  'Every transaction gets a unique reference ID',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-muted">
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-primary/15 to-info/10 blur-2xl" />
              <div className="relative card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10 text-success">
                    <ShieldCheck size={24} />
                  </span>
                  <div>
                    <p className="font-display text-lg font-bold text-ink">Account protection</p>
                    <p className="text-xs text-muted">Active on every request</p>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  {[
                    { label: 'Authentication', value: 'JWT + bcrypt' },
                    { label: 'Database', value: 'MySQL · atomic transactions' },
                    { label: 'Authorization', value: 'Ownership checks' },
                    { label: 'Statements', value: 'PDF + CSV' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between rounded-xl bg-surface2 px-3.5 py-2.5">
                      <span className="text-xs text-muted">{row.label}</span>
                      <span className="text-xs font-semibold text-ink">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="border-y border-line bg-surface/60 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">How it works</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                Three steps to get going
              </h2>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.number} className="card p-6">
                  <span className="font-display text-3xl font-extrabold text-primary/25">{step.number}</span>
                  <h3 className="mt-3 font-display text-base font-bold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1B3A] via-[#102A5C] to-[#1D4ED8] px-6 py-12 text-center text-white sm:px-12">
            <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-info/20 blur-3xl" />
            <h2 className="relative font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Ready to manage your money better?
            </h2>
            <p className="relative mx-auto mt-3 max-w-xl text-sm text-white/65">
              Sign in with your existing account or create a new one in under a minute.
            </p>
            <div className="relative mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to={user ? '/dashboard' : '/register'} className="btn bg-white px-6 py-3 text-sm text-navy hover:bg-white/90">
                {user ? 'Go to dashboard' : 'Create free account'}
                <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="btn border border-white/20 bg-white/10 px-6 py-3 text-sm text-white hover:bg-white/15">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <Logo />
          <p className="text-xs text-muted">© {new Date().getFullYear()} Bankers. All rights reserved.</p>
          <div className="flex items-center gap-4 text-xs text-muted">
            <Link to="/login" className="transition hover:text-ink">Sign in</Link>
            <Link to="/register" className="transition hover:text-ink">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
