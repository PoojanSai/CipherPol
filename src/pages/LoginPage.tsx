import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import {
  formatFirebaseAuthError,
  loginWithEmail,
  registerWithEmail,
  requestPasswordReset,
  signInWithGoogle,
} from '../services/authService';
import type { UserAccount } from '../types/verification';
import { validateAuthForm } from '../utils/verification';

interface LoginPageProps {
  initialMode?: 'login' | 'signup';
  onAuthSuccess: (account: UserAccount, notice?: string) => void;
  onContinueAsGuest: () => void;
}

export function LoginPage({
  initialMode = 'login',
  onAuthSuccess,
  onContinueAsGuest,
}: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setErrors({});
    setAuthError(null);
    setStatusMessage(null);
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setStatusMessage(null);

    const check = validateAuthForm({ mode, name, email, password });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setIsSubmitting(true);

    try {
      if (mode === 'signup') {
        const { account, verificationEmailSent } = await registerWithEmail({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        const notice = verificationEmailSent
          ? `Account created! We sent a verification link to ${account.email}. Verify your email to enable cloud history sync.`
          : 'Account created! Please verify your email address to enable cloud history sync.';
        onAuthSuccess(account, notice);
      } else {
        const account = await loginWithEmail(email.trim(), password);
        onAuthSuccess(account);
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      const account = await signInWithGoogle();
      onAuthSuccess(account);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setStatusMessage(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrors({ email: 'Enter your email address above to receive a password reset link.' });
      return;
    }
    setErrors({});
    setIsSubmitting(true);
    try {
      await requestPasswordReset(trimmedEmail);
      setStatusMessage(
        `Password reset email sent to ${trimmedEmail}. Check your inbox (and spam folder) to choose a new password.`
      );
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-4rem)] grid-cols-1 lg:grid-cols-2">
      {/* Left Brand Showcase Panel (preserves Light-Theme VeriRadar design) */}
      <div className="bg-radar-grid hero-light-wash flex flex-col justify-center border-b border-slate-200/80 px-6 py-16 sm:px-12 lg:border-b-0 lg:border-r lg:px-16 xl:px-24">
        <div className="mx-auto w-full max-w-md">
          <BrandLogo size="lg" />

          <h1 className="mt-8 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:leading-[1.12] [text-wrap:balance]">
            The platform that
            <span className="mt-1 block gradient-brand-text">verifies digital reality</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Detect AI-generated manipulation and verify multimodal misinformation in seconds.
          </p>

          <ul className="mt-10 space-y-4">
            {[
              { icon: Clock, text: 'Multimodal results in seconds' },
              { icon: Lock, text: 'Private cloud verification history per account' },
              { icon: Check, text: 'Live web search citations · Guest mode available' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text} className="flex items-center gap-3.5 text-sm text-slate-700">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-indigo-600 shadow-2xs">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-medium">{item.text}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Right Auth Form Card */}
      <div className="flex items-center justify-center bg-[#F8FAFC] px-4 py-14 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-7 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.12)] sm:p-9">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'login' ? 'Sign In to Your Account' : 'Create Your Account'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === 'login' ? (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrors({});
                    setAuthError(null);
                    setStatusMessage(null);
                  }}
                  className="font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Register →
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrors({});
                    setAuthError(null);
                    setStatusMessage(null);
                  }}
                  className="font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Sign In →
                </button>
              </>
            )}
          </p>

          {/* Google Sign-In Button */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleGoogleSignIn()}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or with email</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{authError}</span>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-relaxed font-medium text-emerald-800"
            >
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{statusMessage}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Elena Rostova"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
                {errors.name && (
                  <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@domain.com"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleForgotPassword()}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                  >
                    Forgot Password
                  </button>
                )}
              </div>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle visibility"
                  aria-pressed={showPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="gradient-brand-btn mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-all active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
            </button>
          </form>

          {/* Guest Mode Option */}
          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-indigo-600"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
              <span>Continue in Guest Mode without signing in</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
