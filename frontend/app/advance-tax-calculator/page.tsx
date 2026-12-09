'use client';

import { useState, type FormEvent } from 'react';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { estimatePublicTax } from '@/lib/tax-estimate';

const fields = [
  { name: 'gross_salary', label: 'Gross salary' },
  { name: 'other_income', label: 'Other ordinary income' },
  { name: 'chapter_vi_a_deductions', label: 'Section 80C deduction under old regime' },
  { name: 'total_tax_deducted', label: 'Tax deducted or collected at source' },
  { name: 'advance_tax_paid', label: 'Advance tax already paid' },
] as const;

const instalments = [
  { due: '15 June', share: 15 },
  { due: '15 September', share: 45 },
  { due: '15 December', share: 75 },
  { due: '15 March', share: 100 },
];

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export default function AdvanceTaxCalculatorPage() {
  const [result, setResult] = useState<{ tax: number; credits: number; paid: number }>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = (key: string) => Number(form.get(key) || 0);
    setPending(true);
    setResult(undefined);
    setError(undefined);

    try {
      const estimate = await estimatePublicTax({
        assessment_year: String(form.get('assessment_year')),
        gross_salary: amount('gross_salary'),
        other_income: amount('other_income'),
        chapter_vi_a_deductions: amount('chapter_vi_a_deductions'),
        total_tax_deducted: amount('total_tax_deducted'),
      });
      setResult({
        tax: form.get('regime') === 'old' ? estimate.old_regime.total_tax : estimate.new_regime.total_tax,
        credits: amount('total_tax_deducted'),
        paid: amount('advance_tax_paid'),
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to calculate the estimate.');
    } finally {
      setPending(false);
    }
  }

  const afterCredits = result ? Math.max(0, result.tax - result.credits) : 0;
  const advanceTax = afterCredits >= 10000 ? afterCredits : 0;

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main>
        <section className="bg-brand-deep text-white">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Advance tax calculator</h1>
            <p className="mt-4 max-w-xl text-base/7 text-slate-200">
              Estimate advance tax and cumulative instalment targets for a resident individual under 60 with salary or other ordinary income.
            </p>
          </div>
        </section>
        <div className="mx-auto grid max-w-7xl items-start gap-6 px-5 py-10 sm:px-8 lg:grid-cols-2">
          <form onSubmit={calculate} className="card-elevated space-y-4 p-5 sm:p-7">
            <h2 className="text-xl font-bold">Income and payments</h2>
            <fieldset disabled={pending} className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-semibold">
                Financial year
                <select name="assessment_year" className="input-field" defaultValue="2026-27">
                  <option value="2026-27">FY 2025–26 (AY 2026–27)</option>
                  <option value="2025-26">FY 2024–25 (AY 2025–26)</option>
                </select>
              </label>
              <label className="space-y-1 text-sm font-semibold">
                Tax regime
                <select name="regime" className="input-field">
                  <option value="new">New regime</option>
                  <option value="old">Old regime</option>
                </select>
              </label>
              {fields.map(({ name, label }) => (
                <label key={name} className="space-y-1 text-sm font-semibold">
                  {label} (₹)
                  <input name={name} type="number" min="0" max="1000000000000" step="0.01" placeholder="0" className="input-field" />
                </label>
              ))}
            </fieldset>
            <button type="submit" disabled={pending} className="btn-primary w-full">
              {pending ? 'Calculating…' : 'Estimate advance tax'}
            </button>
          </form>

          <section aria-live="polite" className="card-elevated space-y-4 p-5 sm:p-7">
            <h2 className="text-xl font-bold">Advance tax estimate</h2>
            {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
            {pending && <p role="status" className="text-sm text-slate-600">Requesting your estimate…</p>}
            {!result && !error && !pending && <p className="text-sm text-slate-600">Enter your income and payments to see the instalment targets.</p>}
            {result && (
              <>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4"><dt>Estimated tax after withholding</dt><dd>{rupees.format(afterCredits)}</dd></div>
                  <div className="flex justify-between gap-4 font-bold"><dt>Remaining advance tax for the year</dt><dd>{rupees.format(Math.max(0, advanceTax - result.paid))}</dd></div>
                </dl>
                {advanceTax > 0 && (
                  <table className="w-full text-sm">
                    <thead className="bg-accent text-primary">
                      <tr><th className="p-2 text-left" scope="col">By</th><th className="p-2 text-right" scope="col">Cumulative target</th></tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {instalments.map(({ due, share }) => (
                        <tr key={due}>
                          <th className="p-2 text-left font-medium" scope="row">{due} ({share}%)</th>
                          <td className="p-2 text-right tabular-nums">{rupees.format(advanceTax * share / 100)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <a className="inline-flex text-sm font-semibold text-primary underline underline-offset-4" href="https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/ITR1-FAQ">Income Tax Department advance tax guidance</a>
              </>
            )}
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
