"use client";

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '@/components/Logo';
import { AuthBrandPanel } from '@/components/AuthBrandPanel';
import { postAuthDestination } from '@/lib/auth-navigation';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';

const signupLinkClass = 'font-semibold text-primary hover:text-primary/80 transition-colors';

function SignupLink() {
  const redirect = postAuthDestination(useSearchParams().get('redirect'));
  const href = redirect === '/dashboard' ? '/signup' : `/signup?${new URLSearchParams({ redirect })}`;
  return <Link href={href} className={signupLinkClass}>Sign up free</Link>;
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [signInMethod, setSignInMethod] = useState<'email' | 'google' | null>(null);
  const router = useRouter();


  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    router.prefetch(postAuthDestination(new URLSearchParams(window.location.search).get('redirect')));
    // Pre-warm backend API to wake up cold starts (e.g. Render/Serverless)
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    fetch(`${API_URL}/health`, { method: 'GET' }).catch(() => {});
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignInMethod('email');
    setError('');
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ username: email, password }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to login');
      }
      const data = await response.json();
      localStorage.setItem('access_token', data.access_token);
      if (data.user?.full_name) {
        localStorage.setItem('verified_name', data.user.full_name);
      }
      if (data.user?.email) {
        localStorage.setItem('user_email', data.user.email);
      }
      router.push(postAuthDestination(new URLSearchParams(window.location.search).get('redirect')));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSignInMethod(null);
    }
  };

  return (
    <div className="flex min-h-screen">
      <AuthBrandPanel />

      {/* RIGHT — Form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-16 xl:px-20 relative bg-background">
        <div className="lg:hidden mb-8 flex justify-center">
          <Logo />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto w-full max-w-[420px]"
        >
          <div className="mb-8">
            <p className="text-sm font-semibold text-primary mb-1">Welcome back!</p>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">Log in to your account</h1>
          </div>

          <div className="space-y-4">
            <GoogleSignInButton
              text="signin_with"
              disabled={signInMethod !== null}
              pending={signInMethod === 'google'}
              onPendingChange={(pending) => setSignInMethod(pending ? 'google' : null)}
              onError={setError}
            />

            <div className="relative py-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-background px-4 text-muted-foreground text-xs uppercase tracking-wider font-medium">Or continue with email</span>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-xl"
                >
                  {error}
                </motion.div>
              )}
              <input
                id="email"
                type="email"
                aria-label="Email address"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="input-field"
              />

              <div className="relative">
                <input
                  id="password"
                  aria-label="Password"
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="input-field pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-4 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <button type="submit" disabled={signInMethod !== null} className="btn-primary w-full py-3.5 mt-2 relative overflow-hidden">
                {signInMethod === 'email' ? 'Logging in?' : 'Log in'}
              </button>

              <div className="text-center pt-1">
                <Link href="/contact" className="text-sm font-medium text-primary hover:underline">
                  Need help signing in?
                </Link>
              </div>
            </form>

            <p className="text-center text-sm text-muted-foreground pt-4">
              Don&apos;t have an account?{' '}
              <Suspense fallback={<Link href="/signup" className={signupLinkClass}>Sign up free</Link>}>
                <SignupLink />
              </Suspense>
            </p>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
