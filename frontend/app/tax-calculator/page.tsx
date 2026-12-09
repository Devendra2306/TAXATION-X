'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { estimatePublicTax, type TaxEstimate } from '@/lib/tax-estimate';

const inputs = [
  { name: 'gross_salary', label: 'Gross salary' },
  { name: 'salary_exemptions', label: 'Eligible salary exemptions', hint: 'Old regime only. Include eligible HRA or LTA.' },
  { name: 'interest_income', label: 'Interest income' },
  { name: 'other_income', label: 'Other income taxed at slab rates' },
  { name: 'chapter_vi_a_deductions', label: 'Section 80C deduction' },
  { name: 'home_loan_interest', label: 'Eligible home loan interest' },
  { name: 'nps_deduction', label: 'Eligible NPS deduction (80CCD(1B))' },
  { name: 'medical_deduction', label: 'Eligible health insurance deduction (80D)' },
  { name: 'interest_deduction', label: 'Eligible interest deduction (80TTA/80TTB)' },
] as const;

const rows = [
  { label: 'Gross income', field: 'gross_income' },
  { label: 'Deductions and exemptions', field: 'total_deductions' },
  { label: 'Taxable income', field: 'taxable_income' },
  { label: 'Surcharge after marginal relief', field: 'surcharge' },
  { label: 'Health and education cess', field: 'cess' },
  { label: 'Total estimated tax', field: 'total_tax' },
] as const;

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export default function TaxCalculatorPage() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<TaxEstimate>();
  const [error, setError] = useState<string>();

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amounts = Object.fromEntries(inputs.map(({ name }) => [name, Number(form.get(name) || 0)]));
    setPending(true);
    setError(undefined);
    setResult(undefined);

    try {
      setResult(await estimatePublicTax({
        ...amounts,
        assessment_year: String(form.get('assessment_year')),
        age_group: String(form.get('age_group')),
      }));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to calculate your estimate.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main>
        <section className="bg-brand-deep text-white">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Income tax calculator</h1>
            <p className="mt-4 max-w-xl text-base/7 text-slate-200">
              Compare the old and new regimes for a resident individual with salary, interest, or other income taxed at ordinary slab rates.
              Leave out capital gains and income with a separate surcharge cap, such as dividends.
            </p>
          </div>
        </section>
        <div className="mx-auto grid max-w-7xl items-start gap-6 px-5 py-10 sm:px-8 lg:grid-cols-2">
          <form onSubmit={calculate} className="card-elevated grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
            <h2 className="text-xl font-bold sm:col-span-2">Income and deductions</h2>
            <fieldset disabled={pending} className="col-span-full grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-semibold">
                Financial year
                <select name="assessment_year" className="input-field" defaultValue="2026-27">
                  <option value="2026-27">FY 2025–26 (AY 2026–27)</option>
                  <option value="2025-26">FY 2024–25 (AY 2025–26)</option>
                </select>
              </label>
              <label className="space-y-1 text-sm font-semibold">
                Age group
                <select name="age_group" className="input-field">
                  <option value="below60">Under 60</option>
                  <option value="senior">60 to 79</option>
                  <option value="super">80 or older</option>
                </select>
              </label>
              {inputs.map((input) => (
                <label key={input.name} className="space-y-1 text-sm font-semibold">
                  {input.label} (₹)
                  <input name={input.name} type="number" min="0" max="1000000000000" step="0.01" placeholder="0" className="input-field" />
                  {'hint' in input && <span className="block text-xs font-normal text-slate-600">{input.hint}</span>}
                </label>
              ))}
            </fieldset>
            <button type="submit" disabled={pending} className="btn-primary sm:col-span-2">
              {pending ? 'Calculating…' : 'Calculate tax estimate'}
            </button>
          </form>

          <section aria-live="polite" className="card-elevated p-5 sm:p-7">
            <h2 className="mb-4 text-xl font-bold">Regime comparison</h2>
            {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
            {pending && <p role="status" className="text-sm text-slate-600">Requesting your estimate…</p>}
            {!result && !error && !pending && <p className="text-sm text-slate-600">Enter your amounts and calculate to see your estimate.</p>}
            {result && (
              <>
                <p className="mb-4 text-sm text-slate-700">
                  {result.recommendation.savings === 0
                    ? 'Both regimes have the same estimated tax.'
                    : (result.recommendation.regime === 'new' ? 'New' : 'Old') + ' regime estimate is lower by ' + rupees.format(result.recommendation.savings) + '.'}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-accent text-primary">
                      <tr>
                        <th className="p-2 text-left" scope="col">Amount</th>
                        <th className="p-2 text-right" scope="col">Old</th>
                        <th className="p-2 text-right" scope="col">New</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {rows.map(({ label, field }) => (
                        <tr key={field}>
                          <th className="p-2 text-left font-medium" scope="row">{label}</th>
                          <td className="p-2 text-right tabular-nums">{rupees.format(result.old_regime[field])}</td>
                          <td className="p-2 text-right tabular-nums">{rupees.format(result.new_regime[field])}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {result.warnings.map((warning) => <p key={warning} className="mt-3 text-xs text-slate-600">{warning}</p>)}
                <Link href="/upload" className="mt-5 inline-flex text-sm font-semibold text-primary hover:underline">Start tax preparation</Link>
              </>
            )}
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
