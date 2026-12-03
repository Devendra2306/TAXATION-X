"use client";

import { useState } from 'react';
import Link from 'next/link';
import { CURRENT_ASSESSMENT_YEAR } from '@/lib/assessmentYear';
import { useTaxEstimate } from '@/lib/tax-estimate';

const fmt = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

export default function ComparePage() {
  const { result, error, refresh } = useTaxEstimate();
  const [selection, setSelection] = useState<'old' | 'new'>();
  const selected = selection ?? result?.recommendation.regime;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Regime Comparison (AY {CURRENT_ASSESSMENT_YEAR})</h1>
        <p className="mt-1 text-sm text-slate-600">Compare estimates from your saved tax profile.</p>
      </header>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <p>{error}</p>
          <button type="button" onClick={refresh} className="mt-2 font-semibold underline">Retry calculation</button>
        </div>
      ) : !result ? (
        <p role="status" className="text-sm text-slate-600">Calculating your tax estimate…</p>
      ) : (
        <>
          {result.warnings.length > 0 && (
            <ul className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              {result.warnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          )}

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 text-indigo-950">
            {result.recommendation.savings === 0
              ? 'Both regimes have the same estimated tax.'
              : `The ${result.recommendation.regime === 'new' ? 'New' : 'Old'} Regime has the lower estimate by ${fmt(result.recommendation.savings)}.`}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {(['new', 'old'] as const).map((regime) => {
              const summary = regime === 'new' ? result.new_regime : result.old_regime;
              const rows = [
                ['Gross income', summary.gross_income],
                ['Standard deduction', summary.standard_deduction],
                ['Other deductions included', summary.total_deductions - summary.standard_deduction],
                ['Taxable income', summary.taxable_income],
              ] as const;
              return (
                <section key={regime} className={`rounded-3xl border bg-white p-6 ${selected === regime ? 'border-indigo-500' : 'border-slate-200'}`}>
                  <h2>
                    <button type="button" onClick={() => setSelection(regime)} aria-pressed={selected === regime} className="text-lg font-bold text-slate-900">
                      {regime === 'new' ? 'New' : 'Old'} Tax Regime
                    </button>
                  </h2>
                  <p className="mt-4 text-xs font-semibold text-slate-600">Estimated total tax</p>
                  <p className="mt-1 text-3xl font-bold text-slate-900">{fmt(summary.total_tax)}</p>
                  <dl className="mt-5 divide-y divide-slate-100 text-sm">
                    {rows.map(([label, amount]) => (
                      <div key={label} className="flex justify-between gap-3 py-2">
                        <dt className="text-slate-600">{label}</dt>
                        <dd className="font-semibold">{fmt(amount)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })}
          </div>
        </>
      )}

      <Link href="/review" className="inline-flex font-semibold text-indigo-700 hover:underline">Back to return review</Link>
    </div>
  );
}
