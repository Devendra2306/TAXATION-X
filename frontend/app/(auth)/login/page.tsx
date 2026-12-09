"use client";

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '@/components/Logo';
import { AuthBrandPanel } from '@/components/AuthBrandPanel';
import { postAuthDestination } from '@/lib/auth-navigation';
import { auth } from '@/lib/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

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
            <button 
              type="button"
              disabled={signInMethod !== null}
              onClick={async () => {
                setSignInMethod('google');
                setError('');
                try {
                  const provider = new GoogleAuthProvider();
                  provider.setCustomParameters({ prompt: 'select_account' });
                  const result = await signInWithPopup(auth, provider);
                  
                  const user = result.user;
                  const idToken = await user.getIdToken();
                  
                  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
                    
                  const loginResponse = await fetch(`${API_URL}/api/auth/google`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                      id_token: idToken 
                    }),
                  });
                  
                  if (loginResponse.ok) {
                    const data = await loginResponse.json();
                    localStorage.setItem('access_token', data.access_token);
                    if (data.user?.full_name) {
                      localStorage.setItem('verified_name', data.user.full_name);
                    }
                    if (data.user?.email) {
                      localStorage.setItem('user_email', data.user.email);
                    }
                    router.push(postAuthDestination(new URLSearchParams(window.location.search).get('redirect')));
                  } else {
                    throw new Error('Failed to login with Google on backend');
                  }
                } catch (err) {
                  console.error(err);
                  setError('Google login failed. Try again.');
                } finally {
                  setSignInMethod(null);
                }
              }}
              className="w-full flex justify-center items-center gap-3 bg-white border border-border rounded-xl text-foreground font-medium py-3 text-sm hover:bg-muted hover:border-primary/20 transition-all shadow-sm">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {signInMethod === 'google' ? 'Signing in with Google…' : 'Sign in with Google'}
            </button>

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
