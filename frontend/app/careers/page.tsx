import type { Metadata } from 'next';
import { ArrowUpRight } from 'lucide-react';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { BRAND_NAME } from '@/lib/brand';
import { serviceInquiryHref } from '@/lib/marketing';

export const metadata: Metadata = { title: `Careers at ${BRAND_NAME}` };

export default function CareersPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-20">
        <div className="rounded-3xl bg-brand-deep px-6 py-10 text-white sm:px-10 sm:py-14">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Careers at {BRAND_NAME}</h1>
          <p className="mt-4 max-w-xl text-base/7 text-slate-200 sm:text-lg/8">
            Interested in building tax and compliance tools for people and businesses in India? Email us to ask about current openings.
          </p>
          <a href={serviceInquiryHref('careers')} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand-orange px-5 py-3 text-sm font-bold text-brand-deep hover:bg-brand-orange-light">
            Email about careers <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
