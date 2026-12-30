import Link from 'next/link';
import { ArrowRight, ClipboardList } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';

const deductions = [
  { section: 'Section 80C', title: 'Eligible investments and expenses', detail: 'Review items such as provident fund contributions, insurance premiums, and eligible investments in your records.' },
  { section: 'Section 80D', title: 'Health insurance premiums', detail: 'Gather the policy details and receipts for premiums you paid during the financial year.' },
  { section: 'Section 80CCD(1B)', title: 'National Pension System contributions', detail: 'Check your NPS statement for any eligible personal contributions.' },
  { section: 'Section 80TTA', title: 'Savings account interest', detail: 'Check your bank interest statements before reviewing whether this deduction applies.' },
];

export default function OptimizerPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <PageHeader title="Deduction checklist" subtitle="Review your records before comparing your tax estimate under both regimes." />
      <ul className="grid gap-4 sm:grid-cols-2">
        {deductions.map(({ section, title, detail }) => (
          <li key={section} className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <ClipboardList className="mb-3 text-primary" size={20} aria-hidden="true" />
            <p className="text-xs font-semibold text-muted-foreground">{section}</p>
            <h2 className="mt-1 font-bold">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{detail}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/review" className="btn-primary">Review tax details <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link href="/compare" className="btn-secondary">Compare regimes</Link>
      </div>
    </div>
  );
}
