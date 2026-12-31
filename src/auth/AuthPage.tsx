import { FormEvent, useState } from 'react';
import { useAuth } from './AuthContext';

type AuthMode = 'signup' | 'login';

export function AuthPage() {
  const { signUp, signIn } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setPassword('');
    setShowPassword(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'signup') {
        if (name.trim().length < 2) throw new Error('Please enter your name.');
        await signUp(name, email, password);
      } else {
        await signIn(email, password);
      }
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'signup' ? 'Create account' : 'Log in'}
    >
      <div className="absolute inset-0 bg-on-surface/20 backdrop-blur-[2px]" />
      <div className="relative my-auto w-full max-w-md rounded-xl border border-outline bg-surface-container-lowest p-5 shadow-lg sm:p-8">
        <div className="mb-6 sm:mb-8">
          <p className="font-display text-headline-lg text-on-surface">Freductive</p>
          <h1 className="font-display text-title-xl text-on-surface mt-2">
            {mode === 'signup' ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-body-md text-on-surface-variant mt-2">
            {mode === 'signup'
              ? 'Sign up to start planning your focus.'
              : 'Log in to continue where you left off.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === 'signup' && (
            <label className="flex flex-col gap-1.5 text-body-sm text-on-surface">
              Name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
                minLength={2}
                className="h-11 rounded-md border border-outline bg-surface px-3 text-base outline-none focus:border-secondary"
              />
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-body-sm text-on-surface">
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              className="h-11 rounded-md border border-outline bg-surface px-3 text-base outline-none focus:border-secondary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-body-sm text-on-surface">
            Password
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={8}
                className="h-11 w-full rounded-md border border-outline bg-surface px-3 pr-11 text-base outline-none focus:border-secondary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </label>

          {error && (
            <p role="alert" className="rounded-md bg-error-container px-3 py-2 text-body-sm text-on-error-container">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-11 rounded-md bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
          >
            {busy ? 'Please wait...' : mode === 'signup' ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-body-sm text-on-surface-variant">
          {mode === 'signup' ? 'Already have an account?' : 'New to Freductive?'}{' '}
          <button
            type="button"
            onClick={() => switchMode(mode === 'signup' ? 'login' : 'signup')}
            className="font-label text-secondary-emphasis hover:underline"
          >
            {mode === 'signup' ? 'Log in' : 'Sign up'}
          </button>
        </p>
      </div>
    </div>
  );
}
