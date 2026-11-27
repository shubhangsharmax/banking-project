import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Badge from '../components/ui/Badge.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api, { getErrorMessage, getValidationErrors, unwrap } from '../lib/api.js';
import {
  formatAccountNumber,
  formatCurrency,
  formatDate,
  formatDateTime,
  getInitials,
} from '../lib/format.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function Profile() {
  useDocumentTitle('Profile');
  const { user: authUser, refresh, setUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', currentPassword: '' });
  const [emailLocked, setEmailLocked] = useState(true);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await api.get('/profile');
        const data = unwrap(response);
        if (!active) return;
        setProfile(data);
        setForm({
          name: data.user.name || '',
          email: data.user.email || '',
          phone: data.user.phone || '',
          address: data.user.address || '',
          currentPassword: '',
        });
      } catch (error) {
        if (active) toast.error('Could not load profile', getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [toast]);

  const displayUser = { ...authUser, ...(profile?.user || {}) };

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
    setFormError('');
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    setFieldErrors({});
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      };
      if (form.email.trim().toLowerCase() !== displayUser.email) {
        payload.email = form.email.trim().toLowerCase();
        if (!form.currentPassword) {
          setFieldErrors({ currentPassword: 'Enter your current password to change your email.' });
          setSaving(false);
          return;
        }
        payload.currentPassword = form.currentPassword;
      }
      const response = await api.put('/profile', payload);
      const data = unwrap(response);
      setProfile((current) => ({ ...current, user: data.user }));
      setUser(data.user);
      setForm((current) => ({ ...current, currentPassword: '' }));
      setEmailLocked(true);
      toast.success('Profile updated', data.message);
      refresh();
    } catch (error) {
      const details = getValidationErrors(error);
      if (details.length) {
        setFieldErrors(Object.fromEntries(details.map((item) => [item.field, item.message])));
      }
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordSaving(true);
    setPasswordError('');
    setPasswordFieldErrors({});
    try {
      const response = await api.put('/profile/password', passwordForm);
      const data = unwrap(response);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      if (data.user) setUser(data.user);
      toast.success('Password changed', 'Your new password is active on this device.');
    } catch (error) {
      const details = getValidationErrors(error);
      if (details.length) {
        setPasswordFieldErrors(Object.fromEntries(details.map((item) => [item.field, item.message])));
      }
      setPasswordError(getErrorMessage(error));
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-56" />
        <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr]">
          <Skeleton className="h-80" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account"
        title="Profile & security"
        description="Keep your personal information up to date and manage your sign-in password."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="h-24 bg-gradient-to-br from-[#0B1B3A] via-[#102A5C] to-[#1D4ED8]" />
            <div className="-mt-10 px-5 pb-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-surface bg-gradient-to-br from-primary to-info font-display text-2xl font-extrabold text-white shadow-card">
                {getInitials(displayUser.name)}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-extrabold text-ink">{displayUser.name}</h2>
                <Badge variant={displayUser.status === 'active' ? 'success' : 'danger'}>
                  <ShieldCheck size={12} />
                  {displayUser.status === 'active' ? 'Active' : 'Frozen'}
                </Badge>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                <Mail size={13} /> {displayUser.email}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                <BadgeCheck size={13} /> Account {formatAccountNumber(displayUser.accountNumber)}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-surface2 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Balance</p>
                  <p className="mt-1 text-sm font-bold text-ink">{formatCurrency(displayUser.balance)}</p>
                </div>
                <div className="rounded-xl bg-surface2 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Transactions</p>
                  <p className="mt-1 text-sm font-bold text-ink">{profile?.stats?.totalTransactions || 0}</p>
                </div>
                <div className="rounded-xl bg-surface2 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Member since</p>
                  <p className="mt-1 text-sm font-bold text-ink">{formatDate(displayUser.createdAt)}</p>
                </div>
                <div className="rounded-xl bg-surface2 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Last sign-in</p>
                  <p className="mt-1 text-sm font-bold text-ink">{formatDateTime(displayUser.lastLoginAt)}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-success" />
              <p className="text-sm font-bold text-ink">Security status</p>
            </div>
            <div className="mt-3 space-y-2.5 text-xs">
              {[
                ['Session', 'HTTP-only JWT cookie'],
                ['Password', 'bcrypt hashed'],
                ['Account', displayUser.status === 'active' ? 'Active and protected' : 'Frozen'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-muted">{label}</span>
                  <span className="font-semibold text-ink">{value}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink">Personal information</p>
                <p className="mt-0.5 text-xs text-muted">
                  Changing your email requires your current password.
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserRound size={17} />
              </span>
            </div>

            <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  name="name"
                  icon={UserRound}
                  value={form.name}
                  error={fieldErrors.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  required
                />
                <Input
                  label="Email address"
                  name="email"
                  type="email"
                  icon={Mail}
                  value={form.email}
                  error={fieldErrors.email}
                  readOnly={emailLocked}
                  onChange={(event) => updateField('email', event.target.value)}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setEmailLocked((current) => !current)}
                      className="rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-primary transition hover:bg-primary/10"
                    >
                      {emailLocked ? 'Edit' : 'Cancel'}
                    </button>
                  }
                  className={emailLocked ? 'opacity-80' : ''}
                />
                <Input
                  label="Phone number"
                  name="phone"
                  icon={Phone}
                  value={form.phone}
                  error={fieldErrors.phone}
                  placeholder="+91 98765 43210"
                  onChange={(event) => updateField('phone', event.target.value)}
                />
                <Input
                  label="Address"
                  name="address"
                  icon={MapPin}
                  value={form.address}
                  error={fieldErrors.address}
                  placeholder="Street, city, state"
                  onChange={(event) => updateField('address', event.target.value)}
                />
              </div>

              {!emailLocked && (
                <Input
                  label="Current password"
                  name="currentPassword"
                  type="password"
                  icon={KeyRound}
                  autoComplete="current-password"
                  value={form.currentPassword}
                  error={fieldErrors.currentPassword}
                  onChange={(event) => updateField('currentPassword', event.target.value)}
                  hint="Required only because you are changing your sign-in email."
                />
              )}

              {formError && (
                <div className="rounded-xl border border-danger/20 bg-danger/5 px-3.5 py-3 text-xs font-medium text-danger">
                  {formError}
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" icon={Save} loading={saving}>
                  Save changes
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink">Change password</p>
                <p className="mt-0.5 text-xs text-muted">
                  Use at least 8 characters with one letter and one number.
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning/10 text-warning">
                <KeyRound size={17} />
              </span>
            </div>

            <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
              <Input
                label="Current password"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                icon={KeyRound}
                value={passwordForm.currentPassword}
                error={passwordFieldErrors.currentPassword}
                onChange={(event) =>
                  setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))
                }
                required
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="New password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  icon={KeyRound}
                  value={passwordForm.newPassword}
                  error={passwordFieldErrors.newPassword}
                  onChange={(event) =>
                    setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))
                  }
                  required
                />
                <Input
                  label="Confirm new password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  icon={KeyRound}
                  value={passwordForm.confirmPassword}
                  error={passwordFieldErrors.confirmPassword}
                  onChange={(event) =>
                    setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))
                  }
                  required
                />
              </div>

              {passwordError && (
                <div className="rounded-xl border border-danger/20 bg-danger/5 px-3.5 py-3 text-xs font-medium text-danger">
                  {passwordError}
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] leading-relaxed text-muted">
                  Other devices will be signed out after a password change.
                </p>
                <Button type="submit" variant="secondary" loading={passwordSaving}>
                  Update password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
