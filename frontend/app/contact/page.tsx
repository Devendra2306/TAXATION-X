import type { Metadata } from 'next';
import { ArrowUpRight, Building2, Mail } from 'lucide-react';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { BRAND_NAME } from '@/lib/brand';
import { serviceInquiryHref, SUPPORT_EMAIL } from '@/lib/marketing';

export const metadata: Metadata = {
  title: `Contact ${BRAND_NAME}`,
  description: `Email ${BRAND_NAME} for support with tax preparation or to ask about business compliance services.`,
};

const contacts = [
  {
    icon: Mail,
    title: 'Account and product support',
    description: 'Get help with sign-in, Form 16 import, or using the calculators and GST workspace.',
    email: SUPPORT_EMAIL,
    href: serviceInquiryHref('product support'),
  },
  {
    icon: Building2,
    title: 'Business and compliance enquiries',
    description: 'Ask about accounting, company setup, business returns, or service availability.',
    email: 'enterprise@nextax.in',
    href: 'mailto:enterprise@nextax.in',
  },
];

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main>
        <section className="bg-brand-deep text-white">
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Contact {BRAND_NAME}</h1>
            <p className="mt-4 max-w-xl text-base/7 text-slate-200 sm:text-lg/8">
              Email our team for help using the site or to ask about tax and compliance services.
            </p>
          </div>
        </section>
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <div className="grid gap-4 md:grid-cols-2">
            {contacts.map(({ icon: Icon, title, description, email, href }) => (
              <section key={email} className="rounded-2xl border border-border bg-white p-6 shadow-sm">
                <Icon size={22} className="mb-4 text-primary" aria-hidden="true" />
                <h2 className="text-xl font-bold">{title}</h2>
                <p className="mt-2 text-sm/6 text-slate-600">{description}</p>
                <a href={href} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                  {email} <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </section>
            ))}
          </div>
          <p className="mt-6 text-sm/6 text-slate-600">Keep PAN, passwords, OTPs, and tax documents out of your email.</p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
