'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthModeLink } from '@/components/AuthModeLink';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { postAuthDestination } from '@/lib/auth-navigation';
import { authApiUrl, saveAuthSession, signInWithPassword } from '@/lib/auth-session';

function RegistrationNotice() {
  const registered = useSearchParams().get('registered') === 'true';
  return registered && <p role="status" className="rounded-xl bg-accent p-3 text-sm text-primary">Account created. Log in to continue.</p>;
}

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [signInMethod, setSignInMethod] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    router.prefetch(postAuthDestination(new URLSearchParams(window.location.search).get('redirect')));
    void fetch(`${authApiUrl}/health`).catch(() => {});
  }, [router]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signInMethod) return;

    const form = new FormData(event.currentTarget);
    setSignInMethod('email');
    setError('');
    try {
      saveAuthSession(await signInWithPassword(String(form.get('email')).trim(), String(form.get('password'))));
      router.replace(postAuthDestination(new URLSearchParams(window.location.search).get('redirect')));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not sign in. Try again.');
    } finally {
      setSignInMethod(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Log in to TAXVA</h1>
        <p className="mt-2 text-sm text-muted-foreground">New to TAXVA? <AuthModeLink page="signup">Sign up free</AuthModeLink></p>
      </div>
      <Suspense><RegistrationNotice /></Suspense>
      <GoogleSignInButton
        text="signin_with"
        disabled={signInMethod !== null}
        pending={signInMethod === 'google'}
        onPendingChange={(pending) => setSignInMethod(pending ? 'google' : null)}
        onError={setError}
      />
      <div className="flex items-center gap-3 text-xs font-medium text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        Or use email
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold">Email address</label>
          <input id="login-email" name="email" type="email" autoComplete="username" required className="input-field" />
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold">Password</label>
          <div className="relative">
            <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required className="input-field pr-12" />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-primary"
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <button type="submit" disabled={signInMethod !== null} className="btn-primary w-full">
          {signInMethod === 'email' ? <><Loader2 size={17} className="animate-spin" aria-hidden="true" /> Logging in…</> : 'Log in'}
        </button>
      </form>
      <Link href="/contact" className="block text-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
        Need help signing in?
      </Link>
    </div>
  );
}
