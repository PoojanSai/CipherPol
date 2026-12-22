import { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  KeyRound,
  LogOut,
  MailCheck,
  MailWarning,
  RefreshCw,
  Shield,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { UserAccount } from '../types/verification';
import {
  formatFirebaseAuthError,
  requestPasswordReset,
} from '../services/authService';

interface SettingsPageProps {
  user: UserAccount | null;
  savedReportCount: number;
  onUpdateDisplayName: (newName: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  onClearSavedHistory: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenArchive: () => void;
  onSignIn: () => void;
  onNotify?: (message: string) => void;
}

export function SettingsPage({
  user,
  savedReportCount,
  onUpdateDisplayName,
  onResendVerification,
  onRefreshVerification,
  onClearSavedHistory,
  onDeleteAccount,
  onSignOut,
  onOpenArchive,
  onSignIn,
  onNotify,
}: SettingsPageProps) {
  const [displayName, setDisplayName] = useState(user?.name ?? '');
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [resetBusy, setResetBusy] = useState(false);
  const [resetMessage, setResetMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="bg-radar-grid min-h-[calc(100vh-4rem)] py-14 sm:py-20">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-xs">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <UserIcon className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900">
              Account &amp; Settings
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              You are currently using VeriRadar in <strong>Guest Mode</strong>. Sign in or create a
              free account to sync a private Verification Archive across devices, manage profile
              settings, and export saved reports anytime.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onSignIn}
                className="gradient-brand-btn rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              >
                Sign In or Register
              </button>
              <button
                type="button"
                onClick={onOpenArchive}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Guest Archive
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameFeedback(null);
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setNameFeedback({ type: 'err', text: 'Display name must be at least 2 characters.' });
      return;
    }
    if (trimmed.length > 100) {
      setNameFeedback({ type: 'err', text: 'Display name must be 100 characters or fewer.' });
      return;
    }
    setSavingName(true);
    try {
      await onUpdateDisplayName(trimmed);
      setNameFeedback({ type: 'ok', text: 'Display name updated successfully.' });
      onNotify?.('Display name updated.');
    } catch (err) {
      setNameFeedback({ type: 'err', text: formatFirebaseAuthError(err) });
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordReset = async () => {
    setResetMessage(null);
    if (!user.email) return;
    setResetBusy(true);
    try {
      await requestPasswordReset(user.email);
      setResetMessage({
        type: 'ok',
        text: `Password reset instructions sent to ${user.email}. Check your inbox and spam folder.`,
      });
      onNotify?.(`Password reset email sent to ${user.email}`);
    } catch (err) {
      setResetMessage({ type: 'err', text: formatFirebaseAuthError(err) });
    } finally {
      setResetBusy(false);
    }
  };

  const handleConfirmClearHistory = async () => {
    setClearingHistory(true);
    try {
      await onClearSavedHistory();
      setConfirmClearOpen(false);
      onNotify?.('All saved cloud verification reports have been deleted.');
    } finally {
      setClearingHistory(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await onDeleteAccount();
      setConfirmDeleteOpen(false);
    } catch (err) {
      setDeleteError(formatFirebaseAuthError(err));
      setConfirmDeleteOpen(false);
    } finally {
      setDeletingAccount(false);
    }
  };

  const isPasswordProvider = user.providerId === 'password';

  return (
    <div className="bg-radar-grid min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-indigo-600">
              Account &amp; Privacy Controls
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-slate-900">
              User Settings
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Manage your profile identity, authentication security, and private cloud archive.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <LogOut className="h-4 w-4 text-slate-500" />
            Sign Out
          </button>
        </div>

        {/* Profile Information & Editable Display Name */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <UserIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Profile Information
              </h2>
              <p className="text-xs text-slate-500">
                Your Firebase Authentication identity and verification status
              </p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Email Address</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900">{user.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Sign-in Method</dt>
              <dd className="mt-0.5 font-semibold text-slate-800">
                {user.providerId === 'google.com' ? 'Google Sign-In' : 'Email & Password'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Email Verification</dt>
              <dd className="mt-0.5">
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <MailCheck className="h-3.5 w-3.5" />
                    Verified — Cloud Archive Enabled
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                    <MailWarning className="h-3.5 w-3.5" />
                    Unverified — Verify to sync cloud reports
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">User ID (UID)</dt>
              <dd className="mt-0.5 truncate font-mono text-slate-700" title={user.id}>
                {user.id}
              </dd>
            </div>
          </dl>

          {!user.emailVerified && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
              <span className="flex-1">
                Verify your email address to enable permanent private Firestore archive storage.
              </span>
              <button
                type="button"
                onClick={() => void onResendVerification()}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
              >
                Resend Verification Email
              </button>
              <button
                type="button"
                onClick={() => void onRefreshVerification()}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
              >
                <RefreshCw className="h-3 w-3" />
                Refresh Status
              </button>
            </div>
          )}

          {/* Edit Display Name Form */}
          <form onSubmit={(e) => void handleSaveName(e)} className="mt-5 space-y-3">
            <label
              htmlFor="settings-display-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Display Name
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="settings-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={100}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                placeholder="Your display name"
              />
              <button
                type="submit"
                disabled={savingName}
                className="gradient-brand-btn rounded-xl px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60 whitespace-nowrap"
              >
                {savingName ? 'Saving...' : 'Save Display Name'}
              </button>
            </div>
            {nameFeedback && (
              <p
                role="status"
                className={`flex items-center gap-1.5 text-xs font-medium ${
                  nameFeedback.type === 'ok' ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {nameFeedback.type === 'ok' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                )}
                {nameFeedback.text}
              </p>
            )}
          </form>
        </section>

        {/* Security & Password Reset */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Authentication &amp; Password Reset
              </h2>
              <p className="text-xs text-slate-500">
                Request a password reset email or review your sign-in provider
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <div className="text-xs text-slate-600">
              {isPasswordProvider ? (
                <p>
                  Send a secure Firebase password reset link to{' '}
                  <strong className="font-mono text-slate-900">{user.email}</strong>.
                </p>
              ) : (
                <p>
                  Your account uses <strong>Google Sign-In</strong>. You can still send a password
                  reset link if you also linked an email password, or manage security directly in
                  your Google account.
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={resetBusy}
              onClick={() => void handlePasswordReset()}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {resetBusy ? 'Sending...' : 'Send Password Reset Email'}
            </button>
          </div>
          {resetMessage && (
            <p
              role="status"
              className={`mt-2.5 text-xs font-medium ${
                resetMessage.type === 'ok' ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {resetMessage.text}
            </p>
          )}
        </section>

        {/* Manage Verification History */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <Archive className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Private Verification Archive
              </h2>
              <p className="text-xs text-slate-500">
                Only your authenticated account can read, download, or delete your saved reports
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <div className="text-xs text-slate-700">
              <p className="font-semibold text-slate-900">
                {savedReportCount} private verification report{savedReportCount === 1 ? '' : 's'}{' '}
                stored in your cloud archive
              </p>
              <p className="mt-0.5 text-slate-500">
                Sample educational reports remain visible separately and are never counted against
                your private records.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenArchive}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                Open Archive
              </button>
              {savedReportCount > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Clear Saved History
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Danger Zone — Delete Account */}
        <section className="rounded-2xl border border-red-200/90 bg-white p-6 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600">
              <Shield className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-red-900">Delete Account</h2>
              <p className="text-xs text-slate-600">
                Permanently remove your profile, all saved cloud verification reports, and your
                Firebase Authentication login.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-red-100 bg-red-50/45 p-4 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-red-900">
              This action permanently deletes your stored analyses and account credentials and
              cannot be undone.
            </p>
            <button
              type="button"
              disabled={deletingAccount}
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete My Account
            </button>
          </div>
          {deleteError && (
            <p role="alert" className="mt-2.5 text-xs font-medium text-red-600">
              {deleteError}
            </p>
          )}
        </section>
      </div>

      {/* Clear History Dialog */}
      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear All Saved Verification Reports?"
        description={`This will permanently delete all ${savedReportCount} private report${
          savedReportCount === 1 ? '' : 's'
        } from your cloud archive. This action cannot be undone.`}
        confirmLabel={clearingHistory ? 'Clearing...' : 'Delete All Reports'}
        destructive
        busy={clearingHistory}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => void handleConfirmClearHistory()}
      />

      {/* Delete Account Dialog */}
      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Permanently Delete Your Account?"
        description={`This will erase your profile (${user.email}), delete all ${savedReportCount} saved verification reports from Firestore, and remove your authentication account permanently.`}
        confirmLabel={deletingAccount ? 'Deleting Account...' : 'Permanently Delete Account'}
        destructive
        busy={deletingAccount}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => void handleConfirmDeleteAccount()}
      />
    </div>
  );
}
