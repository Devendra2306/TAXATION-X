import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { COMPANY_NAME } from '@/lib/brand';

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 pb-24 pt-8 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div>
          <Logo size="sm" />
          <p className="mt-3 text-sm text-slate-600">{COMPANY_NAME}</p>
        </div>
        <nav aria-label="Company" className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold text-primary">
          <Link href="/about" className="hover:underline">About</Link>
          <Link href="/trust" className="hover:underline">Security and privacy</Link>
          <Link href="/contact" className="hover:underline">Contact</Link>
          <Link href="/careers" className="hover:underline">Careers</Link>
        </nav>
      </div>
    </footer>
  );
}
