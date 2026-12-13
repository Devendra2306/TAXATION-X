'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, Calculator, ClipboardCheck, FileText, Layers, Mail, Scale, Sparkles,
} from 'lucide-react';
import Chatbot from '@/components/Chatbot';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { BRAND_NAME } from '@/lib/brand';
import { serviceInquiryHref } from '@/lib/marketing';
import fullLogo from '@/public/taxva-logo.jpeg';

const calculators = [
  { title: 'Income tax', detail: 'Compare the old and new regimes', href: '/tax-calculator' },
  { title: 'Advance tax', detail: 'Estimate your advance tax instalments', href: '/advance-tax-calculator' },
  { title: 'HRA', detail: 'Estimate your rent allowance exemption', href: '/hra-calculator' },
  { title: 'NPS', detail: 'Model your retirement contributions', href: '/nps-calculator' },
  { title: 'SIP', detail: 'Explore regular investment scenarios', href: '/sip-calculator' },
];

const services = [
  {
    icon: FileText,
    title: 'Income tax preparation',
    description: 'Import one or more Form 16 PDFs and review the salary and TDS details.',
    href: '/upload',
    action: 'Start preparation',
  },
  {
    icon: Layers,
    title: 'GST workspace',
    description: 'Try GSTR-1, GSTR-2B reconciliation, and GSTR-3B review with sample data.',
    href: '/gst-filing',
    action: 'Explore the preview',
  },
  {
    icon: Scale,
    title: 'Filing plans',
    description: 'Compare the suggested plans for your income sources.',
    href: '/pricing',
    action: 'Compare plans',
  },
];

const inquiryTopics = [
  'Direct e-filing',
  'TDS and TCS',
  'Business tax returns',
  'Crypto and international tax',
  'CA practice portal',
  'WhatsApp updates',
  'Company setup and accounting',
];

const preparationSteps = [
  { icon: FileText, title: 'Import Form 16', description: 'Sign in and upload your salary documents to fill in your draft.' },
  { icon: ClipboardCheck, title: 'Review your details', description: 'Check the extracted figures and edit your income, deductions, and taxes paid.' },
  { icon: Scale, title: 'Compare regimes', description: 'See your estimated tax under the old and new regimes.' },
];

export default function LandingPage() {
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const chatOpener = useRef<HTMLElement | null>(null);

  function changeChatVisibility(open: boolean) {
    if (open && document.activeElement instanceof HTMLElement) {
      chatOpener.current = document.activeElement;
    }
    setChatbotOpen(open);
    if (!open) requestAnimationFrame(() => chatOpener.current?.focus({ preventScroll: true }));
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader />

      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>
      <main id="main-content" tabIndex={-1}>
        <section aria-labelledby="home-title" className="relative isolate overflow-hidden bg-linear-to-br from-brand-deep via-brand-deep to-primary text-white">
          <div aria-hidden="true" className="dot-pattern pointer-events-none absolute inset-y-0 right-0 -z-10 w-1/2 opacity-10 [mask-image:linear-gradient(to_left,black,transparent)]" />
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-16 lg:py-18">
            <div>
              <Image
                src={fullLogo}
                alt="TAXVA Tax & Compliance Services — टैक्स का टेंशन? TAXVA है ना!"
                loading="eager"
                unoptimized
                className="mb-6 h-auto w-36 rounded-xl sm:w-44"
              />
              <h1 id="home-title" className="max-w-2xl text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl lg:text-[3.5rem] xl:text-6xl">
                Prepare your <span className="text-brand-orange-light md:block">income tax return.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base/7 text-slate-200 sm:text-lg/8">
                Import Form 16, check your income and deductions, and compare tax regimes in one place.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link href="/upload" className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-orange px-5 py-3 text-sm font-bold text-brand-deep transition-colors hover:bg-brand-orange-light focus-visible:outline-white">
                  Start tax preparation <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link href="/tax-calculator" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold hover:bg-white/10 focus-visible:outline-white">
                  <Calculator size={17} aria-hidden="true" /> Estimate my tax
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/7 p-5 sm:p-7">
              <h2 className="mb-3 text-lg font-bold tracking-tight">Filing tools</h2>
              <div className="divide-y divide-white/15">
                <Link href="/pricing" className="group flex items-center gap-3 rounded-lg py-4 text-left focus-visible:outline-2 focus-visible:outline-brand-orange">
                  <Scale size={21} className="shrink-0 text-brand-orange-light" aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold group-hover:text-brand-orange-light">Find a filing plan</span>
                    <span className="mt-1 block text-sm text-slate-300">Start with your income sources.</span>
                  </span>
                  <ArrowRight size={17} className="shrink-0 text-slate-300" aria-hidden="true" />
                </Link>
                <Link href="/gst-filing" className="group flex items-center gap-3 rounded-lg py-4 text-left focus-visible:outline-2 focus-visible:outline-brand-orange">
                  <Layers size={21} className="shrink-0 text-brand-orange-light" aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold group-hover:text-brand-orange-light">Try the GST workspace</span>
                    <span className="mt-1 block text-sm text-slate-300">Explore invoice reconciliation with sample data.</span>
                  </span>
                  <ArrowRight size={17} className="shrink-0 text-slate-300" aria-hidden="true" />
                </Link>
                <button type="button" onClick={() => changeChatVisibility(true)} className="group flex w-full cursor-pointer items-center gap-3 rounded-lg pt-4 pb-1 text-left focus-visible:outline-2 focus-visible:outline-brand-orange">
                  <Sparkles size={21} className="shrink-0 text-brand-orange-light" aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold group-hover:text-brand-orange-light">Ask the AI assistant</span>
                    <span className="mt-1 block text-sm text-slate-300">Get help with Form 16 and common tax terms.</span>
                  </span>
                  <ArrowRight size={17} className="shrink-0 text-slate-300" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-7xl items-start gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
          <section id="services" aria-labelledby="services-title" className="scroll-mt-24">
            <h2 id="services-title" className="mb-5 text-2xl font-extrabold tracking-tight sm:text-3xl">Tax and compliance services</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {services.map(({ icon: Icon, title, description, href, action }) => (
                <Link key={href} href={href} className="group flex flex-col items-start rounded-2xl border border-border bg-white p-5 shadow-sm transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-primary">
                  <span className="mb-4 grid size-10 place-items-center rounded-lg bg-accent text-primary">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-2 text-sm/6 text-slate-600">{description}</p>
                  <span className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold text-primary group-hover:underline">
                    {action} <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-white p-5">
              <h3 className="flex items-center gap-2 font-bold"><Mail size={18} className="text-primary" aria-hidden="true" /> Ask about other services</h3>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-3">
                {inquiryTopics.map((topic) => (
                  <li key={topic}>
                    <a href={serviceInquiryHref(topic)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                      {topic} <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section id="calculators" aria-labelledby="calculators-title" className="scroll-mt-24 rounded-2xl border border-border bg-white px-5 shadow-sm">
            <h2 id="calculators-title" className="flex items-center gap-2 pt-5 pb-2 text-lg font-extrabold">
              <Calculator size={19} className="text-primary" aria-hidden="true" /> Calculators
            </h2>
            <ul className="divide-y divide-border">
              {calculators.map(({ title, detail, href }) => (
                <li key={href}>
                  <Link href={href} className="group flex items-center justify-between gap-3 rounded-md py-3.5 focus-visible:outline-2 focus-visible:outline-primary">
                    <span>
                      <span className="block text-sm font-bold group-hover:text-primary">{title}</span>
                      <span className="mt-0.5 block text-sm text-slate-600">{detail}</span>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-primary" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="steps-title" className="border-t border-border bg-accent">
          <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
            <h2 id="steps-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">How tax preparation works</h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              {preparationSteps.map(({ icon: Icon, title, description }) => (
                <li key={title} className="rounded-2xl border border-border bg-white p-5">
                  <Icon size={22} className="mb-3 text-primary" aria-hidden="true" />
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-2 text-sm/6 text-slate-600">{description}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-sm/6 text-slate-600">
              For direct filing and e-verification, <Link href="/contact" className="font-semibold text-primary underline underline-offset-4">contact {BRAND_NAME}</Link> about availability.
            </p>
          </div>
        </section>
      </main>

      <PublicFooter />
      <Chatbot isOpen={chatbotOpen} onOpenChange={changeChatVisibility} />
    </div>
  );
}
