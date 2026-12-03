"use client";

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, FileText, TrendingUp } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { calculateFilingTotal } from '@/lib/filing-price';
import { serviceInquiryHref } from '@/lib/marketing';

const prices = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const plans = [
  {
    name: 'Salary',
    icon: FileText,
    coverage: 'Salary and Form 16',
    description: 'Upload Form 16 PDFs from one or more employers, review the extracted details, and compare tax regimes.',
    price: `Planned from ${prices.format(calculateFilingTotal().total)}`,
    pricingNote: 'Proposed filing price including GST. Start preparation for free.',
    href: '/upload',
    action: 'Start preparation',
  },
  {
    name: 'Investments',
    icon: TrendingUp,
    coverage: 'Domestic shares and mutual funds',
    description: 'Ask about reviewing investment statements and reporting capital gains or losses.',
    price: 'Request a quote',
    pricingNote: 'Pricing depends on the statements and transactions that need review.',
    href: serviceInquiryHref('the Investments plan'),
    action: 'Ask about investment filing',
  },
  {
    name: 'Specialist',
    icon: BriefcaseBusiness,
    coverage: 'Business, freelance, trading, crypto, or foreign income',
    description: 'Discuss your income sources and what documentation or specialist review is needed.',
    price: 'Request a quote',
    pricingNote: 'Pricing depends on the scope of specialist work.',
    href: serviceInquiryHref('the Specialist plan'),
    action: 'Ask about specialist filing',
  },
];

const incomeOptions = [
  { label: 'Salary or Form 16', tier: 0 },
  { label: 'Domestic shares or mutual funds', tier: 1 },
  { label: 'Business, freelance, or F&O income', tier: 2 },
  { label: 'Crypto or foreign income', tier: 2 },
];

export default function PricingPage() {
  const [selected, setSelected] = useState<string[]>([]);
  const recommendedTier = incomeOptions.reduce(
    (tier, option) => selected.includes(option.label) ? Math.max(tier, option.tier) : tier,
    -1,
  );
  const recommended = plans[recommendedTier];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/login" className="text-slate-600 hover:text-indigo-700">Log in</Link>
            <Link href="/upload" className="rounded-lg bg-indigo-700 px-3 py-2 text-white hover:bg-indigo-600">Start preparation</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        <div className="mb-9 max-w-2xl">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Filing plans and pricing</h1>
          <p className="mt-4 text-lg text-slate-600">Start with Form 16 preparation. Returns that include investments or require specialist review are priced by complexity.</p>
        </div>

        <section className="mb-10 grid gap-5 rounded-3xl bg-slate-900 p-5 text-white sm:p-7 lg:grid-cols-2" aria-labelledby="plan-finder">
          <fieldset>
            <legend id="plan-finder" className="text-xl font-bold">Find your plan</legend>
            <p className="mt-1 text-sm text-slate-300">Select all the income sources that apply.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {incomeOptions.map(({ label }) => (
                <label key={label} className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 px-3 py-2.5 text-sm hover:bg-white/10 has-checked:border-cyan-300 has-checked:bg-white/10">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-cyan-300"
                    checked={selected.includes(label)}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setSelected((previous) => checked ? [...previous, label] : previous.filter((item) => item !== label));
                    }}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex min-h-28 flex-col justify-center rounded-2xl bg-white/10 p-4 sm:p-5">
            <div aria-live="polite" aria-atomic="true">
              {recommended ? (
                <>
                  <p className="text-xs font-semibold text-cyan-200">Suggested plan</p>
                  <p className="mt-1 text-lg font-bold">{recommended.name}</p>
                  <p className="mt-1 text-sm text-slate-200">{recommended.pricingNote}</p>
                </>
              ) : (
                <p className="text-sm text-slate-200">Your suggested plan will appear here.</p>
              )}
            </div>
            {recommended && (
              <a className="mt-3 self-start text-sm font-semibold text-cyan-200 underline-offset-4 hover:underline" href={`#plan-${recommendedTier}`}>
                View {recommended.name} plan
              </a>
            )}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3" aria-label="Compare filing plans">
          {plans.map(({ name, icon: Icon, coverage, description, price, pricingNote, href, action }, index) => (
            <article key={name} id={`plan-${index}`} className="flex scroll-mt-24 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm target:border-indigo-500 target:ring-2 target:ring-indigo-100 sm:p-6">
              <Icon size={24} className="mb-4 text-indigo-700" aria-hidden="true" />
              <h2 className="text-xl font-bold">{name}</h2>
              <p className="mt-1 text-sm font-semibold text-slate-700">{coverage}</p>
              <p className="mt-3 text-sm text-slate-600">{description}</p>
              <div className="mt-auto pt-6">
                <p className="text-2xl font-bold tracking-tight">{price}</p>
                <p className="mb-4 mt-1 text-sm text-slate-600">{pricingNote}</p>
                {index === 0 ? (
                  <Link href={href} className="inline-flex items-center gap-2 font-semibold text-indigo-700 hover:underline">
                    {action} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ) : (
                  <a href={href} className="inline-flex items-center gap-2 font-semibold text-indigo-700 hover:underline">
                    {action} <ArrowRight size={16} aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
