'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function GrowthCalculator({ mode }: { mode: 'sip' | 'nps' }) {
  const isNps = mode === 'nps';
  const [contribution, setContribution] = useState('');
  const [annualRate, setAnnualRate] = useState('');
  const [duration, setDuration] = useState('');
  const monthlyContribution = Number(contribution);
  const rate = Number(annualRate) / 100 / 12;
  const durationValue = Number(duration);
  const minimumDuration = isNps ? 18 : 1;
  const maximumDuration = isNps ? 60 : 100;
  const months = (isNps ? 60 - durationValue : durationValue) * 12;
  const invested = monthlyContribution * months;
  const total = rate === 0 ? invested : monthlyContribution * Math.expm1(months * Math.log1p(rate)) / rate * (1 + rate);
  const complete = contribution !== '' && annualRate !== '' && duration !== '';
  const valid = complete && monthlyContribution >= 0 && Math.abs(Number(annualRate)) <= 100 &&
    Number.isInteger(durationValue) && durationValue >= minimumDuration && durationValue <= maximumDuration &&
    Number.isFinite(total);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-9 sm:px-8 sm:py-14">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{isNps ? 'NPS calculator' : 'SIP calculator'}</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          {isNps ? 'Estimate how your monthly contributions could grow by age 60.' : 'Estimate how a monthly investment could grow over time.'}
        </p>
        <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7">
            <div>
              <label htmlFor="monthly-contribution" className="mb-1.5 block text-sm font-semibold">Monthly {isNps ? 'contribution' : 'investment'} (₹)</label>
              <input id="monthly-contribution" type="number" min="0" step="any" inputMode="decimal" value={contribution}
                onChange={(event) => setContribution(event.target.value)} className="input-field" />
            </div>
            <div>
              <label htmlFor="annual-return" className="mb-1.5 block text-sm font-semibold">Expected annual return (%)</label>
              <input id="annual-return" type="number" min="-100" max="100" step="any" inputMode="decimal" value={annualRate}
                onChange={(event) => setAnnualRate(event.target.value)} className="input-field" />
            </div>
            <div>
              <label htmlFor="investment-duration" className="mb-1.5 block text-sm font-semibold">{isNps ? 'Current age (years)' : 'Investment period (years)'}</label>
              <input id="investment-duration" type="number" min={minimumDuration} max={maximumDuration} step="1" inputMode="numeric" value={duration}
                onChange={(event) => setDuration(event.target.value)} className="input-field" />
            </div>
            {complete && !valid && (
              <p role="alert" className="text-sm text-red-700">Enter an amount of ₹0 or more, a return from −100% to 100%, and a whole number of years from {minimumDuration} to {maximumDuration}.</p>
            )}
          </div>
          <section aria-labelledby="growth-result" className="rounded-2xl bg-linear-to-br from-brand-deep to-primary p-5 text-white shadow-sm sm:p-7">
            <h2 id="growth-result" className="flex items-center gap-2 text-lg font-bold">
              <Calculator size={20} className="text-brand-orange-light" aria-hidden="true" /> {isNps ? 'Projected wealth at age 60' : 'Projected investment value'}
            </h2>
            <div role="status" className="mt-5">
              {valid ? (
                <dl className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <dt className="text-sm text-slate-200">Total invested</dt>
                    <dd className="break-all font-semibold tabular-nums">{currency.format(invested)}</dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <dt className="text-sm text-slate-200">Estimated returns</dt>
                    <dd className="break-all font-semibold tabular-nums">{currency.format(total - invested)}</dd>
                  </div>
                  <div className="border-t border-white/20 pt-3">
                    <dt className="text-sm text-slate-200">Total value</dt>
                    <dd className="mt-1 break-all text-3xl font-extrabold text-brand-orange-light tabular-nums">{currency.format(total)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm leading-6 text-slate-200">Enter your amounts to see an estimate.</p>
              )}
            </div>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
