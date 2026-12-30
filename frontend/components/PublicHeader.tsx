'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { cn } from '@/lib/utils';

const links = [
  { label: 'Services', href: '/#services' },
  { label: 'Calculators', href: '/#calculators' },
  { label: 'GST workspace', href: '/gst-filing' },
  { label: 'Pricing', href: '/pricing' },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const navigation = links.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      onClick={() => setMenuOpen(false)}
      aria-current={pathname === href ? 'page' : undefined}
      className={cn(
        'rounded-lg px-3 py-2.5 transition-colors hover:bg-accent hover:text-primary',
        pathname === href ? 'bg-accent text-primary' : 'text-slate-600',
      )}
    >
      {label}
    </Link>
  ));

  return (
    <header
      className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo eager />
        <nav aria-label="Main navigation" className="hidden items-center gap-1 whitespace-nowrap text-sm font-semibold lg:flex">
          {navigation}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="whitespace-nowrap rounded-lg px-2 py-2.5 text-sm font-semibold text-slate-700 hover:text-primary">
            Log in
          </Link>
          <Link href="/upload" className="hidden items-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-blue lg:inline-flex">
            Start preparation <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="grid size-11 cursor-pointer place-items-center rounded-lg border border-border text-primary hover:bg-accent lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="public-mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <nav
        id="public-mobile-menu"
        aria-label="Main navigation"
        className={cn('gap-1 border-t border-border px-5 py-3 text-sm font-semibold lg:hidden', menuOpen ? 'grid' : 'hidden')}
      >
        {navigation}
        <Link href="/upload" className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-white" onClick={() => setMenuOpen(false)}>
          Start preparation <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </nav>
    </header>
  );
}
