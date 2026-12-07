'use client';

import { useRef, useState, type ReactNode } from 'react';
import { ChevronRight, ClipboardCheck, Download, FileText, GitCompareArrows } from 'lucide-react';
import { cn } from '@/lib/utils';
import { reconciliation, rupees, sales, totals } from './sample-data';
import { BRAND_NAME } from '@/lib/brand';

const steps = [
  { id: 'sales', form: 'GSTR-1', label: 'Sales summary', icon: FileText },
  { id: 'reconciliation', form: 'GSTR-2B', label: 'Purchase reconciliation', icon: GitCompareArrows },
  { id: 'review', form: 'GSTR-3B', label: 'Return review', icon: ClipboardCheck },
] as const;

const filters = ['All invoices', 'Needs review', 'Matched'] as const;
type Filter = (typeof filters)[number];

const reconciliationColumns = ['Invoice', 'Supplier', 'Books GST', 'GSTR-2B GST', 'Status'];
const valueCell = 'whitespace-nowrap text-right font-semibold tabular-nums';

function DataTable({ columns, label, children }: { columns: string[]; label: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto rounded-xl border border-slate-200 focus-visible:outline-2 focus-visible:outline-teal-700">
      <table className="w-full text-left text-sm [&_td]:px-3.5 [&_td]:py-3 [&_th]:px-3.5 [&_th]:py-3">
        <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className={cn('whitespace-nowrap', column.endsWith('GST') || column === 'Taxable value' ? 'text-right' : undefined)}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

function downloadReport(rows: typeof reconciliation, filter: Filter) {
  const records = rows.map(({ invoice, supplier, tax, statementTax, status }) => [invoice, supplier, tax, statementTax ?? '', status]);
  const csv = [reconciliationColumns, ...records]
    .map((row) => row.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(','))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${BRAND_NAME.toLowerCase()}-sample-gstr-2b-${filter.toLowerCase().replaceAll(' ', '-')}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function GstWorkspace() {
  const [activeStep, setActiveStep] = useState<(typeof steps)[number]['id']>('reconciliation');
  const [filter, setFilter] = useState<Filter>('All invoices');
  const reconciliationButton = useRef<HTMLButtonElement>(null);
  const rows = reconciliation.filter(({ status }) => filter === 'All invoices' || (filter === 'Matched' ? status === 'Matched' : status !== 'Matched'));

  return (
    <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[245px_minmax(0,1fr)]">
      <div role="group" aria-label="GST workflow" className="grid gap-1 border-b border-slate-200 bg-slate-50 p-3 sm:grid-cols-3 lg:content-start lg:grid-cols-1 lg:border-r lg:border-b-0">
        {steps.map(({ id, form, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            ref={id === 'reconciliation' ? reconciliationButton : undefined}
            aria-pressed={activeStep === id}
            onClick={() => setActiveStep(id)}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-teal-700',
              activeStep === id ? 'border-teal-200 bg-teal-50 text-teal-950' : 'border-transparent text-slate-700 hover:bg-white',
            )}
          >
            <Icon size={18} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-sm font-bold">{form}</span>
              <span className="block text-xs leading-relaxed">{label}</span>
            </span>
            {activeStep === id && <ChevronRight size={16} className="hidden lg:block" aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className="min-w-0 p-4 sm:p-6">
        {activeStep === 'sales' && (
          <section aria-labelledby="sales-title">
            <h3 id="sales-title" className="text-xl font-bold">GSTR-1 sales summary</h3>
            <p className="mt-1 mb-4 text-sm text-slate-600">{sales.length} sales invoices · {rupees(totals.sales)} in taxable sales</p>
            <DataTable columns={['Invoice', 'Customer', 'Taxable value', 'Output GST']} label="Sample GSTR-1 invoices">
              {sales.map(({ invoice, customer, taxable, tax }) => (
                <tr key={invoice}>
                  <td className="whitespace-nowrap font-semibold">{invoice}</td>
                  <td>{customer}</td>
                  <td className={valueCell}>{rupees(taxable)}</td>
                  <td className={valueCell}>{rupees(tax)}</td>
                </tr>
              ))}
            </DataTable>
          </section>
        )}

        {activeStep === 'reconciliation' && (
          <section aria-labelledby="reconciliation-title">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 id="reconciliation-title" className="text-xl font-bold">GSTR-2B reconciliation</h3>
                <p className="mt-1 text-sm text-slate-600">Compare purchase invoices against the sample GSTR-2B statement.</p>
              </div>
              <button type="button" onClick={() => downloadReport(rows, filter)} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50">
                <Download size={16} aria-hidden="true" /> Export CSV
              </button>
            </div>
            <div className="my-4 flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label="Invoice status filter" className="flex flex-wrap gap-2">
                {filters.map((option) => (
                  <button
                    type="button"
                    key={option}
                    aria-pressed={filter === option}
                    onClick={() => setFilter(option)}
                    className={cn('cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold', filter === option ? 'border-teal-700 bg-teal-800 text-white' : 'border-slate-200 text-slate-700 hover:bg-slate-50')}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <span role="status" className="text-xs font-medium text-slate-600">{rows.length} of {reconciliation.length} invoices</span>
            </div>
            <DataTable columns={reconciliationColumns} label="Sample GSTR-2B reconciliation results">
              {rows.map(({ invoice, supplier, tax, statementTax, status }) => (
                <tr key={invoice}>
                  <td className="whitespace-nowrap font-semibold">{invoice}</td>
                  <td>{supplier}</td>
                  <td className={valueCell}>{rupees(tax)}</td>
                  <td className={valueCell}>{statementTax === undefined ? '—' : rupees(statementTax)}</td>
                  <td>
                    <span className={cn('whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold', status === 'Matched' ? 'bg-teal-50 text-teal-900' : 'bg-amber-50 text-amber-900')}>{status}</span>
                  </td>
                </tr>
              ))}
            </DataTable>
          </section>
        )}

        {activeStep === 'review' && (
          <section aria-labelledby="review-title">
            <h3 id="review-title" className="text-xl font-bold">GSTR-3B review</h3>
            <p className="mt-1 text-sm text-slate-600">Compare the output GST and matched purchase GST from this example.</p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Output GST', value: rupees(totals.outputTax) },
                { label: 'Matched purchase GST', value: rupees(totals.matchedTax) },
                { label: 'Invoices needing review', value: totals.reviewCount },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <dt className="text-sm font-medium text-slate-600">{label}</dt>
                  <dd className="mt-1 text-xl font-extrabold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">
              Matched purchase GST still requires an eligibility review before it can be claimed as input tax credit.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter('Needs review');
                setActiveStep('reconciliation');
                reconciliationButton.current?.focus();
              }}
              className="mt-4 inline-flex cursor-pointer items-center gap-1 text-sm font-bold text-teal-800 hover:underline"
            >
              Review invoice discrepancies <ChevronRight size={16} aria-hidden="true" />
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
