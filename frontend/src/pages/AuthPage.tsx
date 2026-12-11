import { ArrowLeft, Ticket } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function AuthPage({ initialMode = 'login' }: { initialMode?: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminInviteCode, setAdminInviteCode] = useState('');
  const [showInviteField, setShowInviteField] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        navigate('/');
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          ...(showInviteField && adminInviteCode.trim()
            ? { adminInviteCode: adminInviteCode.trim() }
            : {}),
        });
        setMode('login');
        setPassword('');
        setAdminInviteCode('');
        setShowInviteField(false);
        setSuccessMessage('Account created! Please sign in to continue.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
    setSuccessMessage(null);
  };

  return (
    <div className="min-h-screen bg-stone-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-2">
        <div className="space-y-5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 transition hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            <Ticket className="h-3.5 w-3.5" />
            <span>StagePass Ticketing</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
            Live shows, conferences, and stadium passes without the chaos.
          </h1>
          <p className="text-base leading-relaxed text-stone-600">
            Browse upcoming events, filter by venue or budget, reserve verified seats in real time,
            and manage your bookings from a single clean workspace.
          </p>

          <div className="rounded-2xl border border-stone-200 bg-stone-900 p-4 text-white shadow-sm">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span className="font-mono">CON-PUN-101 · INSTANT PASS</span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300">
                Live Inventory
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold">
              Real-time seat lock · Zero double booking · 1-click pass download
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
              Quick Demo Credentials (Seeded)
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('user@stagepass.dev', 'User@1234')}
                className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                Fill Demo User
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('admin@stagepass.dev', 'Admin@1234')}
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                Fill Demo Admin
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setSuccessMessage(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setSuccessMessage(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1 block text-sm font-medium text-stone-700">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ramprasad Londhe"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1 block text-sm font-medium text-stone-700">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1 block text-sm font-medium text-stone-700">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="inline-flex items-center gap-2 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={showInviteField}
                    onChange={(e) => setShowInviteField(e.target.checked)}
                    className="rounded border-stone-300 text-amber-600 focus:ring-amber-600"
                  />
                  Register as Event Admin (requires invite code)
                </label>
                {showInviteField && (
                  <input
                    type="password"
                    value={adminInviteCode}
                    onChange={(e) => setAdminInviteCode(e.target.value)}
                    placeholder="Admin invite code"
                    className="mt-2 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  />
                )}
              </div>
            )}

            {successMessage && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                {successMessage}
              </p>
            )}

            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-stone-900 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
