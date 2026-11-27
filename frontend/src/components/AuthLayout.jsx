import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const FEATURES = [
  { icon: ShieldCheck, text: 'Secure JWT sessions and hashed passwords' },
  { icon: Zap, text: 'Instant transfers backed by MySQL transactions' },
  { icon: Sparkles, text: 'Clear statements and monthly insights' },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen bg-bg">
      <div className="relative hidden w-[46%] overflow-hidden bg-gradient-to-br from-[#0B1B3A] via-[#0B1B3A] to-[#102A5C] p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-info/15 blur-3xl" />
        <div className="relative">
          <Logo inverted />
        </div>

        <div className="relative my-auto max-w-md">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/70">
            <Sparkles size={13} className="text-info" />
            Modern banking, made simple
          </p>
          <h1 className="font-display text-4xl font-extrabold leading-[1.12] tracking-tight">
            Your money,
            <br />
            <span className="bg-gradient-to-r from-info via-white to-primary bg-clip-text text-transparent">
              beautifully managed.
            </span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/60">
            Deposits, withdrawals, transfers and statements — all in one secure workspace built on
            your existing banking account.
          </p>

          <div className="mt-8 space-y-3">
            {FEATURES.map((feature) => (
              <div key={feature.text} className="flex items-center gap-3 text-sm text-white/70">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-info">
                  <feature.icon size={15} />
                </span>
                {feature.text}
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-white/40">
          <CheckCircle2 size={14} />
          Trusted by customers for secure everyday banking
        </div>
      </div>

      <div className="relative flex flex-1 flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            to="/"
            className="hidden items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink lg:flex"
          >
            <ArrowLeft size={14} />
            Back to home
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-10 sm:px-8">
          <div className="w-full max-w-md animate-fade-up">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {title}
            </h2>
            {subtitle && <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>}
            <div className="mt-7">{children}</div>
            {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
