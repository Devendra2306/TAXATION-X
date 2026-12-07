import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, CalendarDays, CircleAlert, CircleCheck, FileText, Layers } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { serviceInquiryHref } from '@/lib/marketing';
import { GstWorkspace } from './gst-workspace';
import { reconciliation, rupees, totals } from './sample-data';
import { BRAND_NAME } from '@/lib/brand';

export const metadata: Metadata = {
  title: `GST Auto-Filing Workspace | ${BRAND_NAME}`,
  description: `Explore a sample GST workflow for GSTR-1, GSTR-2B reconciliation, and GSTR-3B review in ${BRAND_NAME}.`,
};

const gstPortal = 'https://www.gst.gov.in/';

export default function GstFilingPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fa] text-[#14263a]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-5">
            <Logo />
            <Link href="/#services" className="hidden border-l border-slate-200 pl-5 text-sm font-semibold text-slate-600 hover:text-teal-800 sm:block">
              All services
            </Link>
          </div>
          <a href={gstPortal} className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:underline">
            Official GST Portal <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </header>

      <main>
        <section aria-labelledby="gst-filing-title" className="bg-[#101f32] text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-9 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:py-20">
            <div>
              <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-teal-200">
                <Layers size={17} aria-hidden="true" /> GST Auto-Filing · Interactive preview
              </p>
              <h1 id="gst-filing-title" className="max-w-2xl text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
                Review your GST returns with <span className="text-teal-200">every invoice in view.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Explore a GSTR-1 sales summary, find purchase invoice discrepancies in GSTR-2B, and see what carries into GSTR-3B review.
              </p>
              <a href="#workspace" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-teal-300 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-teal-200">
                Try the sample workspace <ArrowDown size={16} aria-hidden="true" />
              </a>
              <p className="mt-4 text-sm text-slate-300">Uses sample data. Live filing is unavailable in {BRAND_NAME}.</p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#182d43] p-5 shadow-xl sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <p className="flex items-center gap-2 text-sm font-bold"><FileText size={17} className="text-teal-200" aria-hidden="true" /> Sample return overview</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300"><CalendarDays size={15} aria-hidden="true" /> October 2026</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/5 p-3.5 sm:p-4">
                  <p className="text-xs text-slate-300 sm:text-sm">Taxable sales</p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums sm:text-2xl">{rupees(totals.sales)}</p>
                </div>
                <div className="rounded-xl bg-white/5 p-3.5 sm:p-4">
                  <p className="text-xs text-slate-300 sm:text-sm">Matched purchase GST</p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums sm:text-2xl">{rupees(totals.matchedTax)}</p>
                </div>
              </div>
              <div className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 text-teal-200"><CircleCheck size={15} aria-hidden="true" /> {totals.matchedCount} matched</span>
                  <span className="flex items-center gap-1.5 text-amber-200"><CircleAlert size={15} aria-hidden="true" /> {totals.reviewCount} need review</span>
                </div>
                <div className="mt-3 flex h-1.5 gap-1" aria-hidden="true">
                  {reconciliation.map(({ invoice, status }) => (
                    <span key={invoice} className={status === 'Matched' ? 'flex-1 rounded-full bg-teal-300' : 'flex-1 rounded-full bg-amber-300'} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="workspace" aria-labelledby="gst-workspace-title" className="mx-auto max-w-7xl scroll-mt-4 px-5 py-10 sm:px-8 sm:py-14">
          <div className="mb-5">
            <h2 id="gst-workspace-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">GST return workspace</h2>
            <p className="mt-1.5 text-sm text-slate-600">Fictional business records for October 2026</p>
          </div>
          <GstWorkspace />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-sm">
            <a href="https://tutorial.gst.gov.in/userguide/returns/FAQ_gstr2b.htm" className="inline-flex items-center gap-1.5 font-semibold text-teal-800 hover:underline">
              Official GSTR-2B guide <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a href={serviceInquiryHref('GST auto-filing')} className="inline-flex items-center gap-1.5 font-semibold text-teal-800 hover:underline">
              Ask {BRAND_NAME} about live filing <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
