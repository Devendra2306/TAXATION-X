import { NextResponse } from 'next/server';

async function forwardGoogleRequest(path: string, init?: RequestInit) {
  const apiBase = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (apiBase) {
    try {
      const upstream = await fetch(`${apiBase}/api/auth/google${path}`, {
        ...init,
        cache: 'no-store',
        redirect: 'error',
      });
      return new Response(upstream.body, {
        status: upstream.status,
        headers: { 'Content-Type': upstream.headers.get('Content-Type') || 'application/json' },
      });
    } catch {
      // Present a consistent response when the authentication backend is unavailable.
    }
  }
  return NextResponse.json({ detail: 'Google sign-in is temporarily unavailable.' }, { status: 503 });
}

export async function GET() {
  return forwardGoogleRequest('/config');
}

export async function POST(request: Request) {
  return forwardGoogleRequest('', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
  });
}
