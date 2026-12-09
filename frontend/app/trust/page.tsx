import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, KeyRound, MessageSquare } from 'lucide-react';
import { PublicFooter } from '@/components/PublicFooter';
import { PublicHeader } from '@/components/PublicHeader';
import { BRAND_NAME } from '@/lib/brand';

export const metadata: Metadata = { title: `Security and privacy | ${BRAND_NAME}` };

const topics = [
  {
    icon: KeyRound,
    title: 'Account access',
    description: 'Sign in to import Form 16 or open your saved tax preparation draft. The public calculators and sample GST workspace are available without signing in.',
  },
  {
    icon: FileText,
    title: 'Form 16 import',
    description: 'TAXVA uses the salary and TDS details it reads from your uploaded PDF to fill in your draft. When AI extraction is enabled, an unreadable or incomplete import may send the PDF or its text to Google Gemini. Check the extracted figures on the review screen.',
  },
  {
    icon: MessageSquare,
    title: 'AI assistant',
    description: 'The homepage assistant sends your chat messages for a response. Keep PAN, passwords, OTPs, and personal documents out of your messages.',
  },
];

export default function TrustPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main>
        <section className="bg-brand-deep text-white">
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Security and privacy</h1>
            <p className="mt-4 max-w-xl text-base/7 text-slate-200 sm:text-lg/8">
              When {BRAND_NAME} uses your account information, tax documents, and chat messages.
            </p>
          </div>
        </section>
        <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <div className="grid gap-4 md:grid-cols-3">
            {topics.map(({ icon: Icon, title, description }) => (
              <section key={title} className="rounded-2xl border border-border bg-white p-6 shadow-sm">
                <Icon size={22} className="mb-4 text-primary" aria-hidden="true" />
                <h2 className="text-xl font-bold">{title}</h2>
                <p className="mt-2 text-sm/6 text-slate-600">{description}</p>
              </section>
            ))}
          </div>
          <p className="mt-6 text-sm/6 text-slate-600">
            For questions about your account or data, <Link href="/contact" className="font-semibold text-primary underline underline-offset-4">contact {BRAND_NAME}</Link>.
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
