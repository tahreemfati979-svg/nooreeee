import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import {
  AdminApiError,
  adminFetch,
  fetchAdminSession,
  getCachedAdminSession,
  setCachedAdminSession,
  type AdminSessionResponse,
} from '../utils/adminApi';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const cached = getCachedAdminSession();
  const [needsSetup, setNeedsSetup] = useState(Boolean(cached?.needsSetup));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    // Prefetch dashboard shell chunk while user reads/types credentials
    void import('./AdminDashboardPage').catch(() => {});

    if (cached?.authenticated) {
      navigate('/admin', { replace: true });
      return;
    }

    fetchAdminSession()
      .then((session) => {
        if (!active) return;
        if (session.authenticated) {
          navigate('/admin', { replace: true });
          return;
        }
        setNeedsSetup(Boolean(session.needsSetup));
      })
      .catch(() => {
        // Keep form interactive; submit will surface any network error
      });
    return () => {
      active = false;
    };
  }, [navigate, cached?.authenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Invalid email or password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminFetch<AdminSessionResponse>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim(), password }),
        },
        { skipAuthRedirect: true }
      );
      setCachedAdminSession(res);
      navigate('/admin', { replace: true });
    } catch (err) {
      if (err instanceof AdminApiError) {
        setError(err.message);
      } else if (
        err &&
        typeof err === 'object' &&
        'status' in err &&
        'message' in err &&
        typeof (err as { message: unknown }).message === 'string' &&
        (err as { message: string }).message
      ) {
        setError((err as { message: string }).message);
      } else {
        setError('Connection interrupted. Please refresh the page and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid admin email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminFetch<AdminSessionResponse>(
        '/auth/setup',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim(), password }),
        },
        { skipAuthRedirect: true }
      );
      setCachedAdminSession(res);
      navigate('/admin', { replace: true });
    } catch (err) {
      if (err instanceof AdminApiError) {
        setError(err.message);
      } else if (
        err &&
        typeof err === 'object' &&
        'status' in err &&
        'message' in err &&
        typeof (err as { message: unknown }).message === 'string' &&
        (err as { message: string }).message
      ) {
        setError((err as { message: string }).message);
      } else {
        setError('Connection interrupted. Please refresh the page and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-between px-4 py-8 sm:py-12">
      <div className="max-w-md w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#524B4E] hover:text-[#7A233E] transition-colors mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to storefront</span>
        </Link>

        <div className="bg-white border border-[#D4CFC7] rounded-3xl p-7 sm:p-10 shadow-[0_24px_60px_-24px_rgba(22,18,20,0.12)]">
          <div className="space-y-2 text-center mb-8">
            <p className="font-display text-2xl font-semibold text-[#161214] tracking-tight">
              noore&apos;beauty
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#7A233E]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{needsSetup ? 'Initial Admin Setup' : 'Admin Portal'}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#161214] pt-1">
              {needsSetup ? 'Create your admin account' : 'Sign in to dashboard'}
            </h1>
            <p className="text-xs sm:text-sm text-[#524B4E] leading-relaxed">
              {needsSetup
                ? 'This one-time setup locks automatically once your administrator credentials are saved. You can also configure ADMIN_EMAIL and ADMIN_PASSWORD_HASH in Settings > Secrets.'
                : 'Enter your administrator email and password to manage catalog, orders, and store content.'}
            </p>
          </div>

          <form onSubmit={needsSetup ? handleSetup : handleLogin} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="text-xs font-bold text-[#161214] block">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6B6366] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="admin@noorebeauty.com"
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] ps-10 pe-4 py-3 text-sm text-[#161214] placeholder:text-[#8A8285] focus:outline-none focus:border-[#7A233E] focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="text-xs font-bold text-[#161214] block">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B6366] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={needsSetup ? 'At least 8 characters' : 'Enter password'}
                  className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] ps-10 pe-11 py-3 text-sm text-[#161214] placeholder:text-[#8A8285] focus:outline-none focus:border-[#7A233E] focus:bg-white transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-[#6B6366] hover:text-[#161214] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsSetup && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-confirm-password"
                  className="text-xs font-bold text-[#161214] block"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6B6366] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-[#C7C0B6] bg-[#FAF7F2] ps-10 pe-4 py-3 text-sm text-[#161214] placeholder:text-[#8A8285] focus:outline-none focus:border-[#7A233E] focus:bg-white transition-colors"
                  />
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#161214] text-[#FAF7F2] py-3.5 text-sm font-semibold hover:bg-[#7A233E] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && (
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              )}
              <span>
                {submitting
                  ? needsSetup
                    ? 'Creating account…'
                    : 'Signing in…'
                  : needsSetup
                  ? 'Create Admin Account'
                  : 'Sign In'}
              </span>
            </button>
          </form>
        </div>
      </div>

      <p className="text-center text-[11px] text-[#6B6366] pt-8">
        Protected administrator session · HTTP-only cookies &amp; server-side verification
      </p>
    </div>
  );
};
