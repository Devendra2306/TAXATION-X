'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { AuthModeLink } from '@/components/AuthModeLink';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { authPageHref, postAuthDestination } from '@/lib/auth-navigation';
import { authApiUrl, authResponse, saveAuthSession, signInWithPassword } from '@/lib/auth-session';

export default function SignupPage() {
  const router = useRouter();
  const [signInMethod, setSignInMethod] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    router.prefetch(postAuthDestination(new URLSearchParams(window.location.search).get('redirect')));
    void fetch(`${authApiUrl}/health`).catch(() => {});
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signInMethod) return;

    const form = new FormData(event.currentTarget);
    const full_name = String(form.get('full_name')).trim();
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const redirect = new URLSearchParams(window.location.search).get('redirect');
    if (!full_name) {
      setError('Enter your full name.');
      return;
    }

    setSignInMethod('email');
    setError('');
    try {
      const response = await fetch(`${authApiUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name, email, password }),
      });
      await authResponse(response, 'Could not create your account. Try again.');
      try {
        saveAuthSession(await signInWithPassword(email, password));
        router.replace(postAuthDestination(redirect));
      } catch {
        router.replace(authPageHref('login', redirect, true));
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not create your account. Try again.');
    } finally {
      setSignInMethod(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Create your account</h1>
        <p className="mt-2 text-sm text-muted-foreground">Already have an account? <AuthModeLink page="login">Log in</AuthModeLink></p>
      </div>
      <GoogleSignInButton
        text="signup_with"
        disabled={signInMethod !== null}
        pending={signInMethod === 'google'}
        onPendingChange={(pending) => setSignInMethod(pending ? 'google' : null)}
        onError={setError}
      />
      <div className="flex items-center gap-3 text-xs font-medium text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        Or use email
      </div>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="signup-name" className="mb-1.5 block text-sm font-semibold">Full name</label>
          <input id="signup-name" name="full_name" autoComplete="name" required className="input-field" />
        </div>
        <div>
          <label htmlFor="signup-email" className="mb-1.5 block text-sm font-semibold">Email address</label>
          <input id="signup-email" name="email" type="email" autoComplete="email" required className="input-field" />
        </div>
        <div>
          <label htmlFor="signup-password" className="mb-1.5 block text-sm font-semibold">Password</label>
          <input id="signup-password" name="password" type="password" autoComplete="new-password" minLength={8} aria-describedby="password-help" required className="input-field" />
          <p id="password-help" className="mt-1.5 text-xs text-muted-foreground">Use at least 8 characters.</p>
        </div>
        <button type="submit" disabled={signInMethod !== null} className="btn-primary w-full">
          {signInMethod === 'email' ? <><Loader2 size={17} className="animate-spin" aria-hidden="true" /> Creating account…</> : <>Create account <ArrowRight size={17} aria-hidden="true" /></>}
        </button>
      </form>
    </div>
  );
}
