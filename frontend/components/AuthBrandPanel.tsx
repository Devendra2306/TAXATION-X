import Link from 'next/link';
import { ClipboardCheck, FileText, Scale } from 'lucide-react';
import { Logo } from '@/components/Logo';

const steps = [
  { icon: FileText, label: 'Import Form 16' },
  { icon: ClipboardCheck, label: 'Review salary and deductions' },
  { icon: Scale, label: 'Compare tax estimates' },
];

export function AuthBrandPanel() {
  return (
    <aside className="relative isolate hidden w-[42%] shrink-0 flex-col items-start justify-between gap-12 overflow-hidden bg-linear-to-br from-brand-deep via-primary to-brand-blue p-10 text-white lg:flex xl:p-16">
      <div aria-hidden="true" className="dot-pattern pointer-events-none absolute inset-0 -z-10 opacity-15 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <Logo eager className="bg-white px-3 py-2 text-white" />
      <div>
        <p className="mb-6 max-w-md text-4xl leading-tight font-extrabold tracking-tight xl:text-5xl">
          Prepare your return in <span className="text-brand-orange-light">one workspace.</span>
        </p>
        <ul className="space-y-3">
          {steps.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-3 text-sm font-semibold text-slate-100">
              <span className="grid size-9 place-items-center rounded-lg bg-white/10 text-brand-orange-light">
                <Icon size={18} aria-hidden="true" />
              </span>
              {label}
            </li>
          ))}
        </ul>
      </div>
      <Link href="/trust" className="text-sm font-semibold text-slate-200 underline-offset-4 hover:underline">
        Security and privacy
      </Link>
    </aside>
  );
}
