"use client";
import React, { useState } from 'react';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';

const formatRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export default function HRACalculator() {
  const [basic, setBasic] = useState<number | ''>('');
  const [hraReceived, setHraReceived] = useState<number | ''>('');
  const [rentPaid, setRentPaid] = useState<number | ''>('');
  const [isMetro, setIsMetro] = useState(true);

  const yearlyBasic = Math.max(0, Number(basic)) * 12;
  const yearlyHra = Math.max(0, Number(hraReceived)) * 12;
  const yearlyRent = Math.max(0, Number(rentPaid)) * 12;

  const rule1 = yearlyHra;
  const rule2 = Math.max(0, yearlyRent - (0.10 * yearlyBasic));
  const rule3 = isMetro ? (0.50 * yearlyBasic) : (0.40 * yearlyBasic);

  const exemptHra = Math.min(rule1, rule2, rule3);
  const taxableHra = yearlyHra - exemptHra;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <h1 className="mb-6 text-3xl font-extrabold tracking-tight sm:text-4xl">HRA Exemption Calculator</h1>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7">
            <div>
              <label htmlFor="basic" className="mb-1.5 block text-sm font-semibold">Monthly basic salary (₹)</label>
              <input id="basic" type="number" min="0" step="any" inputMode="decimal" value={basic} onChange={e => setBasic(e.target.value === '' ? '' : Number(e.target.value))} className="input-field" />
            </div>
            <div>
              <label htmlFor="hraReceived" className="mb-1.5 block text-sm font-semibold">Monthly HRA received (₹)</label>
              <input id="hraReceived" type="number" min="0" step="any" inputMode="decimal" value={hraReceived} onChange={e => setHraReceived(e.target.value === '' ? '' : Number(e.target.value))} className="input-field" />
            </div>
            <div>
              <label htmlFor="rentPaid" className="mb-1.5 block text-sm font-semibold">Monthly rent paid (₹)</label>
              <input id="rentPaid" type="number" min="0" step="any" inputMode="decimal" value={rentPaid} onChange={e => setRentPaid(e.target.value === '' ? '' : Number(e.target.value))} className="input-field" />
            </div>
            <div className="flex items-center gap-2 mt-4">
              <input type="checkbox" checked={isMetro} onChange={e => setIsMetro(e.target.checked)} id="metro" className="w-4 h-4" />
              <label htmlFor="metro" className="text-sm font-semibold text-slate-700">Delhi, Mumbai, Kolkata or Chennai</label>
            </div>
          </div>
          <div aria-live="polite" className="flex flex-col justify-center space-y-5 rounded-2xl bg-linear-to-br from-brand-deep to-primary p-5 text-white shadow-sm sm:p-7">
             <h2 className="text-xl font-bold text-emerald-400">Yearly HRA Summary</h2>
            <div>
              <p className="text-slate-400 text-sm">Total HRA Received</p>
              <p className="text-2xl font-bold">{formatRupees.format(yearlyHra)}</p>
            </div>
            <div>
              <p className="text-slate-400 text-sm">Exempted HRA (Tax Free)</p>
              <p className="text-2xl font-bold text-emerald-400">{formatRupees.format(exemptHra)}</p>
            </div>
            <div className="pt-4 border-t border-slate-700">
              <p className="text-slate-400 text-sm">Taxable HRA</p>
              <p className="text-3xl font-bold text-rose-400">{formatRupees.format(taxableHra)}</p>
            </div>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
