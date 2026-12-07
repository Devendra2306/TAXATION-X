'use client';

import React, { useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  Sparkles,
  FileText,
  User,
  X,
  Percent,
  Check,
  Activity
} from 'lucide-react';
import { DashboardNameContext } from '@/lib/dashboard-profile';
import { CURRENT_ASSESSMENT_YEAR } from '@/lib/assessmentYear';
import { fetchFilingStatus, type FilingStatus } from '@/lib/filing-status';
import { serviceInquiryHref } from '@/lib/marketing';
import { BRAND_NAME } from '@/lib/brand';

const filingGuideSteps = [
  {
    href: '/verify-pan',
    title: 'Verify your PAN',
    description: 'Enter your PAN to start verification. If prefill is available, you can choose to import your tax data.',
  },
  {
    href: '/upload',
    title: 'Import your tax data',
    description: 'Upload Form 16 PDFs from all your employers together if you are importing salary documents yourself.',
  },
  {
    href: '/review',
    title: 'Review your return',
    description: 'Check your income, deductions, and tax already paid. Compare the Old and New regimes before continuing.',
  },
  {
    href: '/export',
    title: 'Open filing options',
    description: 'After reviewing your return, see the available filing and download options. If you have submitted a return, check its status here.',
  },
];

export default function DashboardPage() {
  const filingGuide = useRef<HTMLDialogElement>(null);
  // User state
  const userName = useContext(DashboardNameContext);
  const [pan] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('verified_pan') : null));
  const [hasTaxData] = useState(() => (typeof window !== 'undefined' && Boolean(localStorage.getItem('parsedTaxData'))));
  const [filing, setFiling] = useState<FilingStatus | null>();

  useEffect(() => {
    const controller = new AbortController();
    fetchFilingStatus(controller.signal)
      .then((status) => { if (!controller.signal.aborted) setFiling(status); })
      .catch(() => { if (!controller.signal.aborted) setFiling(null); });
    return () => controller.abort();
  }, []);

  const isVerified = filing?.status === 'verified';
  const isFiled = isVerified || filing?.status === 'submitted' || filing?.status === 'everify_pending';
  const confirmedVerification = isVerified && !filing?.simulated;
  const filingLabel = filing === undefined ? 'Checking filing status'
    : filing === null ? 'Filing status unavailable'
    : isFiled ? (filing.simulated ? 'Demo filing' : confirmedVerification ? 'E-verified' : 'Submitted · e-verification pending')
    : filing.status === 'submitting' ? 'Submission in progress' : filing.status === 'failed' ? 'Submission failed' : 'Preparation';

  // Modals state
  // Determine current filing step
  const step1Complete = Boolean(pan);
  const step2Complete = hasTaxData;
  const currentStep = isFiled ? 3 : !step1Complete ? 0 : !step2Complete ? 1 : 2;
  const currentCtaHref = filingGuideSteps[currentStep].href;

  const ctaButtonText = !step1Complete
    ? 'Start Preparation'
    : !step2Complete
    ? 'Upload Form 16 / Data'
    : 'Review Return';

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16">
      {/* ============================================================ */}
      {/* 1. MAIN HERO FILING CARD + RIGHT ACTION CARDS                */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 8 Columns: Main Filing Status Card */}
        <div className="lg:col-span-8 flex flex-col justify-between bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 relative overflow-hidden">
          {/* Subtle decorative background watermark */}
          <div className="absolute -right-12 -bottom-16 w-64 h-64 bg-gradient-to-br from-indigo-50/80 via-blue-50/40 to-transparent rounded-full pointer-events-none -z-0 flex items-center justify-center">
            <Percent className="w-40 h-40 text-indigo-100/40 transform -rotate-12" />
          </div>

          <div className="relative z-10 space-y-6">
            {/* Filing Status Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              <span className={`w-2 h-2 rounded-full ${isFiled ? 'bg-emerald-500' : 'bg-emerald-500 animate-pulse'}`} />
              <span>
                AY {CURRENT_ASSESSMENT_YEAR} · {filingLabel}
              </span>
            </div>

            {isFiled ? (
              /* ALREADY FILED HERO STATE */
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-wider">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{filingLabel}</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                    {filing?.simulated ? 'Demo return status' : confirmedVerification ? 'Your return is e-verified' : 'Your return is awaiting e-verification'}
                  </h1>
                  <p className="text-slate-500 text-xs sm:text-sm mt-1">
                    {filing?.simulated ? 'This is a simulated return.' : confirmedVerification ? 'You can view the acknowledgement for this return.' : 'Open filing status to review your acknowledgement and complete verification.'}
                  </p>
                </div>

                <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">ITR-V Acknowledgement Number</span>
                    <span className="font-mono font-bold text-emerald-900 text-sm">{filing?.acknowledgement_number || 'Unavailable'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Submission Date</span>
                    <span className="font-semibold text-slate-800">{filing?.date_of_filing || 'Unavailable'}</span>
                  </div>
                </div>
              </div>
            ) : (
              /* STANDARD 3-STEP PROGRESSION */
              <>
                <div>
                  <p className="text-slate-500 text-sm font-medium">Hello {userName},</p>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                    Prepare your income tax return
                  </h1>
                  <p className="text-slate-500 text-xs sm:text-sm mt-1">
                    Import your Form 16, review your details, and compare tax estimates.
                  </p>
                </div>

                {/* 3-Step Process Timeline */}
                <div className="pt-2">
                  <div className="grid grid-cols-3 gap-2 relative">
                    {/* Connecting background line */}
                    <div className="absolute top-4 left-[16%] right-[16%] h-0.5 bg-slate-200 -z-0" />

                    {/* Step 1 */}
                    <div className="flex flex-col items-center text-center relative z-10">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-xs ${
                          step1Complete
                            ? 'bg-emerald-600 text-white ring-4 ring-emerald-50'
                            : 'bg-white border-2 border-indigo-600 text-indigo-600'
                        }`}
                      >
                        {step1Complete ? <Check className="w-4 h-4" /> : '1'}
                      </div>
                      <span className="text-xs font-semibold text-slate-800 mt-2">
                        PAN and prefill options
                      </span>
                      <span className="text-[11px] text-slate-400 hidden sm:block">
                        {step1Complete ? 'PAN saved' : 'Check availability'}
                      </span>
                    </div>

                    {/* Step 2 */}
                    <div className="flex flex-col items-center text-center relative z-10">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-xs ${
                          step2Complete
                            ? 'bg-emerald-600 text-white ring-4 ring-emerald-50'
                            : step1Complete
                            ? 'bg-white border-2 border-indigo-600 text-indigo-600'
                            : 'bg-white border-2 border-slate-300 text-slate-400'
                        }`}
                      >
                        {step2Complete ? <Check className="w-4 h-4" /> : '2'}
                      </div>
                      <span className="text-xs font-semibold text-slate-800 mt-2">
                        Add your Details
                      </span>
                      <span className="text-[11px] text-slate-400 hidden sm:block">
                        Form 16 & Deductions
                      </span>
                    </div>

                    {/* Step 3 */}
                    <div className="flex flex-col items-center text-center relative z-10">
                      <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-300 text-slate-400 flex items-center justify-center text-xs font-bold shadow-xs">
                        3
                      </div>
                      <span className="text-xs font-semibold text-slate-800 mt-2">
                        Review tax estimate
                      </span>
                      <span className="text-[11px] text-slate-400 hidden sm:block">
                        Compare regimes
                      </span>
                    </div>
                  </div>

                  {/* Know more link */}
                  <div className="mt-4 text-center sm:text-left">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => filingGuide.current?.showModal()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
                    >
                      Know more about steps <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Primary CTA Button Strip */}
          <div className="relative z-10 pt-6 mt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            {isFiled ? (
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                {confirmedVerification && <Link
                  href="/refund"
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
                >
                  <Activity className="w-4 h-4" />
                  <span>Track Refund Status</span>
                </Link>}
                <Link
                  href="/export"
                  className="px-5 py-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors flex items-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  <span>View filing status</span>
                </Link>
                <Link
                  href="/verify-pan"
                  onClick={() => {
                    localStorage.removeItem('verified_pan');
                    localStorage.removeItem('verified_name');
                    localStorage.removeItem('parsedTaxData');
                    localStorage.removeItem('itr_filed');
                    localStorage.removeItem('ack_number');
                  }}
                  className="px-4 py-3 text-indigo-600 hover:text-indigo-700 font-semibold text-xs"
                >
                  + File for Another Person
                </Link>
              </div>
            ) : (
              <Link
                href={currentCtaHref}
                className="w-full sm:w-auto px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-600/20 hover:shadow-lg transition-all text-center flex items-center justify-center gap-2 group"
              >
                <span>{ctaButtonText}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            )}

            <span className="text-xs text-slate-400">
              {!isFiled && 'Compare your estimates under the Old and New regimes'}
            </span>
          </div>
        </div>

        {/* Right 4 Columns: Side Cards (Expert Assist & Guide) */}
        <div className="lg:col-span-4 flex flex-col gap-6 justify-between">
          {/* Card 1: Expert CA Assistance */}
          <div className="bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/40 rounded-3xl border border-indigo-100 p-6 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/25 shrink-0">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-100/70 px-2 py-0.5 rounded-full">
                    CA Assisted
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">Need an expert to file?</h3>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Ask about assistance with capital gains, foreign assets, or other complex income.
              </p>
            </div>

            <div className="pt-4 mt-2">
              <a
                href={serviceInquiryHref('tax expert assistance')}
                className="block w-full py-2.5 px-4 bg-white hover:bg-indigo-50/80 text-indigo-600 border border-indigo-200 rounded-xl font-bold text-xs transition-colors shadow-2xs text-center"
              >
                Ask about availability
              </a>
            </div>
          </div>

          {/* Card 2: Filing guide */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 flex flex-col justify-between shadow-xs">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Step by step guide for ITR filing
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Find your next step or open any step in the filing process.
                </p>
              </div>
            </div>

            <div className="pt-4 mt-1 border-t border-slate-100">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => filingGuide.current?.showModal()}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors"
              >
                View Guide <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 3. BOTTOM CARDS (My Returns, My Profile, Free Plan Promo)    */}
      {/* ============================================================ */}
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card: My Tax Returns */}
          <Link
            href="/export"
            className="group block bg-white rounded-3xl border border-slate-200/90 p-6 hover:border-indigo-300 hover:shadow-md transition-all"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    My Tax Returns
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    A comprehensive record of your past ITR filings, acknowledgements, and e-verification receipts.
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all shrink-0 mt-1" />
            </div>
          </Link>

          {/* Card: My Profile */}
          <Link
            href="/verify-pan"
            className="group block bg-white rounded-3xl border border-slate-200/90 p-6 hover:border-indigo-300 hover:shadow-md transition-all"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    My Profile
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Personal contact details, verified PAN ({pan || 'Not Linked'}), bank account for tax refund, and settings.
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all shrink-0 mt-1" />
            </div>
          </Link>
        </div>

        {/* Wide Card: Start for free, pay only when you file */}
        <div className="bg-gradient-to-r from-indigo-50/90 via-white to-blue-50/70 rounded-3xl border border-indigo-100 p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20 shrink-0">
              <Sparkles className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Start for free, pay only when you file
              </h3>
              <p className="text-xs text-slate-600 mt-1 max-w-xl leading-relaxed">
                Compare preparation plans and request a quote for complex returns.
              </p>
            </div>
          </div>

          <Link
            href="/select-plan"
            className="shrink-0 px-6 py-2.5 bg-white hover:bg-slate-50 text-indigo-600 border border-indigo-200 rounded-xl font-bold text-xs transition-colors shadow-2xs flex items-center gap-1.5"
          >
            <span>View Plans</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 4. LEGAL DISCLAIMER & FOOTER CREDITS                         */}
      {/* ============================================================ */}
      <div className="pt-8 border-t border-slate-200 text-[11px] text-slate-400 leading-relaxed space-y-3">
        <p>
          {BRAND_NAME} helps you prepare and review your return. Filing options depend on provider availability.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-4 text-slate-500">
            <Link href="/trust" className="hover:text-slate-800 transition-colors">Terms of Use</Link>
            <span>•</span>
            <Link href="/trust" className="hover:text-slate-800 transition-colors">Privacy Policy</Link>
            <span>•</span>
            <Link href="/trust" className="hover:text-slate-800 transition-colors">Security Standards</Link>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 5. INTERACTIVE MODALS                                        */}
      {/* ============================================================ */}

      <dialog
        ref={filingGuide}
        aria-labelledby="filing-guide-title"
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-black/50 sm:p-8"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="filing-guide-title" className="text-xl font-bold">ITR Filing Guide</h2>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Close filing guide"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </div>

        <ol className="space-y-2">
          {filingGuideSteps.map((step, index) => (
            <li key={step.href}>
              <Link
                href={step.href}
                onNavigate={() => filingGuide.current?.close()}
                aria-current={index === currentStep ? 'step' : undefined}
                className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                  index === currentStep
                    ? 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-bold">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  {index === currentStep && (
                    <span className="mb-0.5 block text-xs font-semibold text-indigo-700">
                      {isFiled ? 'Check filing status' : 'Next step'}
                    </span>
                  )}
                  <span className="block text-sm font-bold">{step.title}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-600">{step.description}</span>
                </span>
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </dialog>

    </div>
  );
}
