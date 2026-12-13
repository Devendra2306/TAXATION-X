"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '@/components/Logo';
import { AuthBrandPanel } from '@/components/AuthBrandPanel';
import { postAuthDestination } from '@/lib/auth-navigation';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';

export default function SignupPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
  });
  const [signInMethod, setSignInMethod] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    router.prefetch(postAuthDestination(new URLSearchParams(window.location.search).get('redirect')));
    // Pre-warm backend API to wake up cold starts (e.g. Render/Serverless)
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    fetch(`${API_URL}/health`, { method: 'GET' }).catch(() => {});
  }, [router]);

  const getDestination = () => postAuthDestination(new URLSearchParams(window.location.search).get('redirect'));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignInMethod('email');
    setError('');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to register');
      }

      // Automatically log them in after registration
      const loginResponse = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          username: formData.email,
          password: formData.password,
        }),
      });

      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        localStorage.setItem('access_token', loginData.access_token);
        if (loginData.user?.full_name) {
          localStorage.setItem('verified_name', loginData.user.full_name);
        } else if (formData.full_name) {
          localStorage.setItem('verified_name', formData.full_name);
        }
        if (loginData.user?.email) {
          localStorage.setItem('user_email', loginData.user.email);
        }
        router.push(getDestination());
      } else {
        router.push(`/login?${new URLSearchParams({ registered: 'true', redirect: getDestination() })}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSignInMethod(null);
    }
  };

  return (
    <div className="min-h-screen flex">
      <AuthBrandPanel />

      {/* Right form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-16 xl:px-20 bg-background">
        <div className="lg:hidden mb-8 flex justify-center">
          <Logo />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-full max-w-[420px]"
        >
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-foreground tracking-tight">Create your account</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-primary hover:text-primary/80 transition-colors">
                Log in
              </Link>
            </p>
          </div>

          <div className="card-elevated p-8">
            <GoogleSignInButton
              text="signup_with"
              disabled={signInMethod !== null}
              pending={signInMethod === 'google'}
              onPendingChange={(pending) => setSignInMethod(pending ? 'google' : null)}
              onError={setError}
            />

            <div className="relative py-3 mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-background px-4 text-muted-foreground text-xs uppercase tracking-wider font-medium">Or continue with email</span>
              </div>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-3 rounded-xl">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="full_name" className="block text-sm font-semibold text-foreground mb-1.5">
                  Full Name
                </label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  required
                  value={formData.full_name}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-foreground mb-1.5">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="john@example.com"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-foreground mb-1.5">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="Min. 8 characters"
                />
              </div>

              <button
                type="submit"
                disabled={signInMethod !== null}
                className="btn-primary w-full py-3.5 disabled:opacity-70"
              >
                {signInMethod === 'email' ? (
                  <Loader2 className="animate-spin h-5 w-5" />
                ) : (
                  <>
                    Create Account <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
