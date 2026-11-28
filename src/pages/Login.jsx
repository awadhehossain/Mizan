import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authErrorMessage, resetPassword, signInWithEmail, signInWithGoogle, signUpWithEmail } from '../firebase/auth.js';
import StarPattern from '../components/background/StarPattern.jsx';
import Logo from '../components/layout/Logo.jsx';
import ThemeToggle from '../components/layout/ThemeToggle.jsx';
import SegmentedControl from '../components/ui/SegmentedControl.jsx';
import { GoogleIcon } from '../components/ui/Icons.jsx';

/** Sign in / create account / reset password. Routing sends signed-in users to /app. */
export default function Login() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'reset'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const switchMode = (m) => {
    setMode(m);
    setError('');
    setNotice('');
  };

  const run = async (fn) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const email = form.email.trim();
    if (mode === 'reset') {
      return run(async () => {
        await resetPassword(email);
        setNotice('If an account exists for this email, a reset link is on its way. Check your inbox (and spam).');
      });
    }
    if (mode === 'signup') {
      if (!form.name.trim()) return setError('Please tell us your name.');
      if (form.password.length < 6) return setError('Use at least 6 characters for your password.');
      return run(() => signUpWithEmail({ name: form.name.trim(), email, password: form.password }));
    }
    return run(() => signInWithEmail({ email, password: form.password }));
  };

  return (
    <div className="relative isolate flex min-h-screen flex-col">
      <StarPattern />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" aria-label="Mizan home">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="arch-card w-full max-w-md px-6 pb-8 sm:px-8">
          <p lang="ar" dir="rtl" className="arabic text-center text-2xl text-gold-600 dark:text-gold-400">
            بِسْمِ ٱللَّٰهِ
          </p>
          <h1 className="heading mt-2 text-center text-2xl">
            {mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Welcome back'}
          </h1>
          <p className="muted mt-1 mb-6 text-center text-sm">Your deeds stay private — only you can see them.</p>

          {mode !== 'reset' ? (
            <>
              <button
                type="button"
                className="btn w-full border border-navy-900/15 bg-white py-3 text-navy-900 hover:bg-ivory-100 dark:border-ivory-100/10"
                onClick={() => run(signInWithGoogle)}
                disabled={busy}
              >
                <GoogleIcon /> Continue with Google
              </button>
              <div className="muted my-5 flex items-center gap-3 text-xs">
                <span className="h-px flex-1 bg-current opacity-30" /> or with email <span className="h-px flex-1 bg-current opacity-30" />
              </div>
              <div className="mb-4 flex justify-center">
                <SegmentedControl
                  label="Sign in or sign up"
                  value={mode}
                  onChange={switchMode}
                  options={[
                    { value: 'signin', label: 'Sign in' },
                    { value: 'signup', label: 'Create account' },
                  ]}
                />
              </div>
            </>
          ) : null}

          <form onSubmit={submit} className="space-y-4" noValidate>
            {mode === 'signup' ? (
              <div>
                <label htmlFor="name" className="label">
                  Name
                </label>
                <input id="name" className="input" autoComplete="name" maxLength={100} value={form.name} onChange={set('name')} />
              </div>
            ) : null}
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input id="email" type="email" className="input" autoComplete="email" value={form.email} onChange={set('email')} required />
            </div>
            {mode !== 'reset' ? (
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="label">
                    Password
                  </label>
                  {mode === 'signin' ? (
                    <button type="button" className="mb-1.5 text-xs font-semibold text-jade-600 hover:underline dark:text-gold-300" onClick={() => switchMode('reset')}>
                      Forgot password?
                    </button>
                  ) : null}
                </div>
                <input
                  id="password"
                  type="password"
                  className="input"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={form.password}
                  onChange={set('password')}
                  required
                />
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className="rounded-lg bg-jade-500/10 px-3 py-2 text-sm text-jade-700 dark:text-jade-300">
                {notice}
              </p>
            ) : null}

            <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}
            </button>
          </form>

          {mode === 'reset' ? (
            <p className="mt-5 text-center text-sm">
              <button type="button" className="font-semibold text-jade-600 hover:underline dark:text-gold-300" onClick={() => switchMode('signin')}>
                Back to sign in
              </button>
            </p>
          ) : null}
        </div>
      </main>
    </div>
  );
}
