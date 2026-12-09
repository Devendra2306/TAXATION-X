import Link from 'next/link';
import { CURRENT_ASSESSMENT_YEAR } from '@/lib/assessmentYear';

export default function RefundPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-16">
      <Link href="/dashboard" className="text-sm font-semibold text-indigo-700 hover:underline">Back to dashboard</Link>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Refund status</h1>
        <p className="mt-2 text-sm text-slate-600">Check the official refund status for AY {CURRENT_ASSESSMENT_YEAR} on the Income Tax portal.</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <a href="https://www.incometax.gov.in/iec/foportal/" className="btn-primary">Open Income Tax portal</a>
          <Link href="/export" className="text-sm font-semibold text-indigo-700 hover:underline">View filing status</Link>
        </div>
      </section>
    </div>
  );
}
