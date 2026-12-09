import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { Target, Users, Shield, Zap } from 'lucide-react';
import { BRAND_NAME, COMPANY_NAME } from '@/lib/brand';

export const metadata: Metadata = { title: `About ${BRAND_NAME}` };

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main>
        <section className="bg-brand-deep text-white">
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">About {BRAND_NAME}</h1>
            <p className="mt-4 max-w-xl text-base/7 text-slate-200 sm:text-lg/8">
              We build tax preparation and compliance tools for individuals and small businesses in India.
            </p>
          </div>
        </section>
        <div className="mx-auto grid max-w-6xl gap-4 px-5 py-10 sm:grid-cols-2 sm:px-8 sm:py-14">
          <section className="rounded-2xl border border-border bg-white p-6">
            <Target size={22} className="mb-4 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-bold">Our focus</h2>
            <p className="mt-2 text-sm/6 text-slate-600">Make it easier to gather your documents, check the numbers in your return, and understand your tax estimate.</p>
          </section>
          <section className="rounded-2xl border border-border bg-white p-6">
            <Users size={22} className="mb-4 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-bold">Who we are</h2>
            <p className="mt-2 text-sm/6 text-slate-600">{BRAND_NAME} is operated by {COMPANY_NAME}.</p>
          </section>
          <section className="rounded-2xl border border-border bg-white p-6">
            <Zap size={22} className="mb-4 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-bold">What you can do today</h2>
            <p className="mt-2 text-sm/6 text-slate-600">Review Form 16 details, compare tax regimes, or explore a GST workflow with sample data.</p>
            <Link href="/#services" className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline">Explore services</Link>
          </section>
          <section className="rounded-2xl border border-border bg-white p-6">
            <Shield size={22} className="mb-4 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-bold">Account and document privacy</h2>
            <p className="mt-2 text-sm/6 text-slate-600">Read how the site uses your account, Form 16 documents, and chat messages.</p>
            <Link href="/trust" className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline">Security and privacy</Link>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
