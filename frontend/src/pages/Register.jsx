import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api, { getErrorMessage, unwrap } from '../lib/api.js';
import { formatCurrency } from '../lib/format.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

function passwordScore(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 4);
}

const STRENGTH_LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLORS = ['bg-line', 'bg-danger', 'bg-warning', 'bg-info', 'bg-success'];

export default function Register() {
  useDocumentTitle('Create account');
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [welcomeBonus, setWelcomeBonus] = useState('10000.00');

  useEffect(() => {
    api
      .get('/config')
      .then((response) => setWelcomeBonus(unwrap(response).welcomeBonus))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!loading && user) navigate('/dashboard', { replace: true });
  }, [user, loading, navigate]);

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  const score = passwordScore(form.password);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      setError('Password must contain at least one letter and one number.');
      return;
    }
    setSubmitting(true);
    try {
      const account = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      toast.success('Account created', `Welcome to Bankers, ${account.name}.`);
      navigate('/dashboard', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Open a Bankers account in under a minute. Your data is stored in the existing MySQL database."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Your full name"
          icon={UserRound}
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          required
        />
        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          icon={Mail}
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          required
        />
        <Input
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          icon={Lock}
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          required
          hint="Use at least 8 characters with a letter and a number."
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="rounded-lg p-1.5 text-muted transition hover:bg-surface2 hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        {form.password && (
          <div>
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((index) => (
                <span
                  key={index}
                  className={`h-1.5 flex-1 rounded-full ${
                    index < score ? STRENGTH_COLORS[score] : 'bg-line'
                  }`}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-muted">
              Password strength: <span className="font-semibold text-ink">{STRENGTH_LABELS[score]}</span>
            </p>
          </div>
        )}

        <Input
          label="Confirm password"
          name="confirmPassword"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Repeat your password"
          icon={Lock}
          value={form.confirmPassword}
          onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
          required
        />

        {error && (
          <div className="rounded-xl border border-danger/20 bg-danger/5 px-3.5 py-3 text-xs font-medium text-danger">
            {error}
          </div>
        )}

        <Button type="submit" size="lg" loading={submitting} icon={ArrowRight} className="w-full">
          Create account
        </Button>

        <p className="text-center text-[11px] leading-relaxed text-muted">
          New accounts receive a {formatCurrency(welcomeBonus)} welcome balance, recorded as a real
          deposit in the database.
        </p>
      </form>
    </AuthLayout>
  );
}
