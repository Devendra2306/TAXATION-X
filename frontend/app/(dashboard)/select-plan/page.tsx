'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CURRENT_ASSESSMENT_YEAR } from '@/lib/assessmentYear';
import { formatPrice, initiatePayUCheckout, usePaymentPlans } from '@/lib/payu';
import { hasCapitalGainsOrLosses, investmentQuoteHref } from '@/lib/filing-price';

export default function PayAndContinueFilingPage() {
  const { plans, error: priceError } = usePaymentPlans();
  const [withPlanning, setWithPlanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [needsInvestmentQuote] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return hasCapitalGainsOrLosses(JSON.parse(localStorage.getItem('parsedTaxData') ?? '{}')?.capital_gains);
    } catch {
      return false;
    }
  });
  const [paymentError, setPaymentError] = useState<string>();
  const [previousFailure] = useState(() => {
    if (typeof window === 'undefined') return undefined;
    const outcome = new URLSearchParams(window.location.search).get('payment');
    if (outcome === 'failed') return 'Your previous payment attempt failed or was cancelled.';
    if (outcome === 'error') return 'We could not verify your payment. Check your PayU receipt before retrying.';
    return undefined;
  });
  const planId = withPlanning ? 'salaried_with_planning' : 'salaried';
  const price = plans?.[planId];

  async function handleCheckout() {
    setIsProcessing(true);
    setPaymentError(undefined);
    try {
      await initiatePayUCheckout({ planId });
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'Unable to start checkout.');
      setIsProcessing(false);
    }
  }

  if (needsInvestmentQuote) {
    return (
      <section className="card-elevated mx-auto max-w-xl space-y-4 p-6">
        <h1 className="page-title">Investment filing needs a quote</h1>
        <p className="text-sm text-slate-600">Your draft includes capital gains or losses. Pricing depends on the statements and transactions that need review.</p>
        <div className="flex flex-wrap gap-4 text-sm font-semibold text-primary">
          <Link href={investmentQuoteHref} className="hover:underline">View investment filing</Link>
          <Link href="/review" className="hover:underline">Back to return review</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <Link href="/review" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Back to review
      </Link>
      <h1 className="page-title">ITR-1 filing checkout</h1>
      <p className="text-sm text-slate-600">Salaried individual filing for AY {CURRENT_ASSESSMENT_YEAR}. PayU will handle the payment.</p>

      {(paymentError || previousFailure || priceError) && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {paymentError || priceError || previousFailure}
        </p>
      )}

      <div className="card-elevated space-y-5 p-6">
        <h2 className="text-lg font-bold">Payment summary</h2>
        {price && plans ? (
          <>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-accent p-4 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={withPlanning}
                disabled={isProcessing}
                onChange={(event) => setWithPlanning(event.target.checked)}
              />
              Include tax planning <span className="ml-auto font-semibold">+{formatPrice(plans.salaried_with_planning.addon)}</span>
            </label>
            <dl className="space-y-3 text-sm text-slate-600">
              <div className="flex justify-between"><dt>Filing plan</dt><dd>{formatPrice(price.base)}</dd></div>
              <div className="flex justify-between"><dt>Discount</dt><dd>−{formatPrice(price.discount)}</dd></div>
              {price.addon > 0 && <div className="flex justify-between"><dt>Tax planning</dt><dd>{formatPrice(price.addon)}</dd></div>}
              <div className="flex justify-between"><dt>GST</dt><dd>{formatPrice(price.gst)}</dd></div>
              <div className="flex justify-between border-t border-border pt-3 font-bold text-foreground">
                <dt>Total</dt><dd>{formatPrice(price.total)}</dd>
              </div>
            </dl>
            <button type="button" className="btn-primary w-full" disabled={isProcessing} onClick={handleCheckout}>
              {isProcessing ? 'Opening PayU…' : 'Continue to PayU'} <ArrowRight size={16} aria-hidden="true" />
            </button>
          </>
        ) : !priceError && <p role="status" className="text-sm text-slate-600">Loading plan prices…</p>}
      </div>
    </section>
  );
}
