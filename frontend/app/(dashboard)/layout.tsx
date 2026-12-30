'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity, Download, FileText, LayoutDashboard, Lightbulb, Loader2, LogOut, Menu,
  MessageSquare, Scale, ShieldCheck, Upload, X,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { CURRENT_ASSESSMENT_YEAR } from '@/lib/assessmentYear';
import { authPageHref } from '@/lib/auth-navigation';
import { authApiUrl, clearAuthSession, getSessionToken, isSessionStorageEvent, saveAuthSession } from '@/lib/auth-session';
import { DashboardNameContext } from '@/lib/dashboard-profile';

const navItems = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Import tax data', href: '/upload', icon: Upload },
  { label: 'Review tax details', href: '/review', icon: FileText },
  { label: 'Compare regimes', href: '/compare', icon: Scale },
  { label: 'Deduction checklist', href: '/optimizer', icon: Lightbulb },
  { label: 'Verify PAN', href: '/verify-pan', icon: ShieldCheck },
  { label: 'Refund status', href: '/refund', icon: Activity },
  { label: 'Download ITR', href: '/export', icon: Download },
  { label: 'AI tax assistant', href: '/chat', icon: MessageSquare },
];

function WorkspaceNav({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Filing workspace" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {navItems.map(({ label, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={pathname === href ? 'page' : undefined}
          className={pathname === href ? 'sidebar-link-active' : 'sidebar-link-inactive'}
        >
          <Icon size={18} className="shrink-0" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const drawer = useRef<HTMLDialogElement>(null);
  const profileMenu = useRef<HTMLDetailsElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [session, setSession] = useState<{ name: string } | 'unavailable' | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      const token = getSessionToken();
      const redirect = () => {
        const { pathname, search, hash } = window.location;
        router.replace(authPageHref('login', pathname + search + hash));
      };
      if (!token) {
        redirect();
        return;
      }

      try {
        const response = await fetch(`${authApiUrl}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
          cache: 'no-store',
        });
        if (controller.signal.aborted || getSessionToken() !== token) return;
        if (response.status === 401) {
          clearAuthSession();
          redirect();
          return;
        }
        if (!response.ok) throw new Error('Could not verify your session.');

        const user: { email: string; full_name: string | null } = await response.json();
        if (controller.signal.aborted || getSessionToken() !== token) return;
        if (localStorage.getItem('user_email') !== user.email) {
          saveAuthSession({ access_token: token, user });
        }
        setSession({ name: user.full_name?.trim() || user.email.split('@')[0] || 'Taxpayer' });
      } catch {
        if (!controller.signal.aborted) setSession('unavailable');
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, [attempt, router]);

  useEffect(() => {
    const viewport = window.matchMedia('(min-width: 1024px)');
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) drawer.current?.close();
    }
    function checkStorage(event: StorageEvent) {
      if (!isSessionStorageEvent(event)) return;
      setSession(null);
      setAttempt((previous) => previous + 1);
    }
    function closeProfileMenu(event: PointerEvent) {
      const menu = profileMenu.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    viewport.addEventListener('change', closeOnDesktop);
    window.addEventListener('storage', checkStorage);
    document.addEventListener('pointerdown', closeProfileMenu);
    return () => {
      viewport.removeEventListener('change', closeOnDesktop);
      window.removeEventListener('storage', checkStorage);
      document.removeEventListener('pointerdown', closeProfileMenu);
    };
  }, []);

  function handleLogout() {
    setSession(null);
    clearAuthSession();
    router.replace('/login');
  }

  if (!session || session === 'unavailable') {
    return (
      <main className="grid min-h-dvh place-items-center px-4">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-white p-6 text-center shadow-sm">
          <Logo eager size="sm" className="mb-4" />
          {session === 'unavailable' ? (
            <>
              <p role="alert" className="text-sm text-foreground">We couldn’t verify your session. Check your connection and try again.</p>
              <button type="button" className="btn-primary mt-4" onClick={() => {
                setSession(null);
                setAttempt((previous) => previous + 1);
              }}>Try again</button>
            </>
          ) : (
            <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Opening your workspace…
            </p>
          )}
        </div>
      </main>
    );
  }

  const section = navItems.find(({ href }) => href === pathname)?.label ?? 'Filing workspace';
  const initials = session.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();

  return (
    <div className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-white lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
          <Logo eager href="/dashboard" />
        </div>
        <WorkspaceNav pathname={pathname} />
        <p className="border-t border-border px-5 py-4 text-xs font-medium text-muted-foreground">Assessment year {CURRENT_ASSESSMENT_YEAR}</p>
      </aside>

      <dialog
        ref={drawer}
        aria-labelledby="workspace-menu-title"
        className="fixed inset-y-0 right-auto left-0 m-0 h-dvh max-h-none w-72 max-w-full border-0 bg-white p-0 text-foreground shadow-xl backdrop:bg-brand-deep/50"
        onClick={(event) => { if (event.target === event.currentTarget) drawer.current?.close(); }}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border px-4">
            <h2 id="workspace-menu-title" className="text-sm font-bold">Filing workspace</h2>
            <button type="button" aria-label="Close workspace navigation" className="grid size-10 place-items-center rounded-lg hover:bg-accent" onClick={() => drawer.current?.close()}>
              <X size={21} aria-hidden="true" />
            </button>
          </div>
          <WorkspaceNav pathname={pathname} onNavigate={() => drawer.current?.close()} />
          <p className="border-t border-border px-4 py-4 text-xs text-muted-foreground">Assessment year {CURRENT_ASSESSMENT_YEAR}</p>
        </div>
      </dialog>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Open workspace navigation" className="grid size-10 shrink-0 place-items-center rounded-lg border border-border text-primary hover:bg-accent lg:hidden" onClick={() => drawer.current?.showModal()}>
              <Menu size={21} aria-hidden="true" />
            </button>
            <Logo eager size="sm" href="/dashboard" className="lg:hidden" />
            <span className="hidden truncate text-sm font-semibold text-muted-foreground sm:inline">{section}</span>
          </div>

          <details
            ref={profileMenu}
            className="relative shrink-0"
            onKeyDown={(event) => {
              if (event.key === 'Escape' && profileMenu.current?.open) {
                profileMenu.current.open = false;
                profileMenu.current.querySelector('summary')?.focus();
              }
            }}
          >
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-border p-1 text-sm font-semibold hover:bg-accent sm:pr-3 [&::-webkit-details-marker]:hidden">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-white" aria-hidden="true">{initials}</span>
              <span className="sr-only sm:not-sr-only sm:max-w-36 sm:truncate">{session.name}</span>
            </summary>
            <div className="absolute right-0 top-full mt-2 w-52 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-white p-1.5 shadow-lg">
              <p className="truncate border-b border-border px-3 py-2 text-xs text-muted-foreground">{session.name}</p>
              <Link href="/contact" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-accent" onClick={() => { if (profileMenu.current) profileMenu.current.open = false; }}>Contact support</Link>
              <button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-accent" onClick={handleLogout}>
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            </div>
          </details>
        </header>
        <main id="workspace-content" tabIndex={-1} className="mx-auto min-w-0 max-w-7xl px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8">
          <DashboardNameContext.Provider value={session.name}>{children}</DashboardNameContext.Provider>
        </main>
      </div>
    </div>
  );
}
