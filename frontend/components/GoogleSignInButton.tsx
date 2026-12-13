"use client";

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { postAuthDestination } from '@/lib/auth-navigation';

type GoogleIdentity = {
  initialize: (options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }) => void;
  renderButton: (element: HTMLElement, options: {
    theme: 'outline';
    size: 'large';
    shape: 'rectangular';
    text: 'signin_with' | 'signup_with';
    width: number;
  }) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

type Props = {
  text: 'signin_with' | 'signup_with';
  disabled: boolean;
  pending: boolean;
  onPendingChange: (pending: boolean) => void;
  onError: (message: string) => void;
};

export function GoogleSignInButton({ text, disabled, pending, onPendingChange, onError }: Props) {
  const router = useRouter();
  const button = useRef<HTMLDivElement>(null);
  const submitting = useRef(false);
  const [scriptStatus, setScriptStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const handleCredential = useEffectEvent(async (credential: string, signal: AbortSignal) => {
    if (disabled || submitting.current || signal.aborted) return;

    submitting.current = true;
    onPendingChange(true);
    onError('');
    try {
      const response = await fetch(`${apiUrl}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: credential }),
        signal,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(typeof data.detail === 'string' ? data.detail : 'Google sign-in failed. Try again.');
      }
      if (signal.aborted) return;

      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('user_email', data.user.email);
      if (data.user.full_name) {
        localStorage.setItem('verified_name', data.user.full_name);
      } else {
        localStorage.removeItem('verified_name');
      }
      router.push(postAuthDestination(new URLSearchParams(window.location.search).get('redirect')));
    } catch (error) {
      if (!signal.aborted) {
        onError(error instanceof Error ? error.message : 'Google sign-in failed. Try again.');
      }
    } finally {
      submitting.current = false;
      if (!signal.aborted) onPendingChange(false);
    }
  });

  useEffect(() => {
    const google = window.google?.accounts.id;
    const container = button.current;
    if (!clientId || scriptStatus !== 'ready' || !google || !container) return;

    const controller = new AbortController();
    google.initialize({
      client_id: clientId,
      callback: ({ credential }) => void handleCredential(credential, controller.signal),
    });
    google.renderButton(container, {
      theme: 'outline',
      size: 'large',
      shape: 'rectangular',
      text,
      width: Math.min(container.clientWidth, 400),
    });

    return () => {
      controller.abort();
      container.replaceChildren();
    };
  }, [scriptStatus, text]);

  if (!clientId || scriptStatus === 'error') {
    return <p role="status" className="text-sm text-muted-foreground">Google sign-in is unavailable.</p>;
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        onReady={() => setScriptStatus(window.google?.accounts.id ? 'ready' : 'error')}
        onError={() => setScriptStatus('error')}
      />
      <div ref={button} className="min-h-10" inert={disabled} aria-busy={pending} />
      {pending && <p role="status" className="mt-2 text-sm text-muted-foreground">Signing in with Google…</p>}
    </>
  );
}
