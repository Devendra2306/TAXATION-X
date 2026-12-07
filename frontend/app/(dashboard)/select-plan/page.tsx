'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Check,
  Lock,
  Award,
  Sparkles,
  ChevronDown,
  Info,
  Clock,
  Star,
  Users,
  Shield,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { initiatePayUCheckout } from '@/lib/payu';
import { baseFilingAmount, calculateFilingTotal, filingCouponDiscount, hasCapitalGainsOrLosses, investmentQuoteHref } from '@/lib/filing-price';
import { BRAND_NAME } from '@/lib/brand';

export default function PayAndContinueFilingPage() {
  // User details
  const [userName, setUserName] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('verified_name') || 'Taxpayer' : 'Taxpayer'));
  const [userPan, setUserPan] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('verified_pan') || '' : ''));
  const [needsInvestmentQuote] = useState(() => {
    if (typeof window !== 'undefined') {
      const parsedTax = localStorage.getItem('parsedTaxData');
      if (parsedTax) {
        try {
          const parsed = JSON.parse(parsedTax);
          return hasCapitalGainsOrLosses(parsed?.capital_gains);
        } catch {}
      }
    }
    return false;
  });

  // Add-on states
  const [includeTaxPlanning, setIncludeTaxPlanning] = useState(false);
  const [couponCode, setCouponCode] = useState('CTPOFFER13');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const outcome = urlParams.get('payment');
      if (outcome === 'failed') {
        return 'The previous payment attempt was cancelled or failed on the gateway. Please try again.';
      }
      if (outcome === 'error') {
        return 'We could not verify the payment. Check your PayU receipt before retrying.';
      }
    }
    return null;
  });

  // Pricing calculations
  const taxPlanningAddon = includeTaxPlanning ? 499 : 0;
  const { gst, total: finalAmount } = calculateFilingTotal(taxPlanningAddon);

  const handlePayAndContinue = async () => {
    setIsProcessing(true);
    setPaymentError(null);
    try {
      await initiatePayUCheckout({
        amount: finalAmount,
        productinfo: 'ITR Filing - Salaried Individual (ITR-1)',
        firstname: userName.split(' ')[0] || 'Taxpayer',
      });
    } catch (err: unknown) {
      setPaymentError(err instanceof Error ? err.message : 'Could not start PayU checkout. Please try again.');
      setIsProcessing(false);
    }
  };

  if (needsInvestmentQuote) {
    return (
      <section className="mx-auto max-w-xl space-y-4 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Investment filing needs a quote</h1>
        <p className="text-sm text-slate-600">Your draft includes capital gains or losses. Pricing depends on the investment statements and transactions that need review.</p>
        <div className="flex flex-wrap gap-4">
          <Link href={investmentQuoteHref} className="font-semibold text-indigo-700 hover:underline">View the Investments plan</Link>
          <Link href="/review" className="font-semibold text-slate-700 hover:underline">Back to return review</Link>
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20 pt-2">
      {/* ============================================================ */}
      {/* TOP HEADER: Back Link & 100% Secured Payments Badge          */}
      {/* ============================================================ */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <Link
          href="/review"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Pay and Continue Filing</span>
        </Link>

        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          <Lock className="w-3.5 h-3.5 text-emerald-600" />
          <span>100% Secured Payments (PayU Gateway)</span>
        </div>
      </div>

      {/* Payment Gateway Error Alert */}
      {paymentError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-xs text-rose-800">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="flex-1">{paymentError}</div>
          <button
            onClick={() => setPaymentError(null)}
            className="text-rose-600 font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/* MAIN CHECKOUT GRID (Left: Benefits, Right: Payment Summary)  */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Columns: Product Highlights & Social Proof */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Hi {userName}, Finish your tax filing now!
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              One-time payment, year-long peace. File now to avoid last minute rush.
            </p>
          </div>

          {/* 3 Benefit Feature Badges (ClearTax Style) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Feature 1 */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-indigo-600 block">ITR Type</span>
              <div className="text-xs font-bold text-slate-900">Auto-selected</div>
              <p className="text-[11px] text-slate-500 leading-tight">the right ITR type for you</p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-emerald-600 block">Auto-fetch details</span>
              <div className="text-xs font-bold text-slate-900">60+ min saved</div>
              <p className="text-[11px] text-slate-500 leading-tight">
                Auto-fetched details from IT Dept, saving you 60+ minutes
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-purple-600 block">Notice Protect</span>
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                <span className="line-through text-slate-400 font-normal">₹1,499</span> FREE
              </div>
              <p className="text-[11px] text-slate-500 leading-tight">
                Notice Management worth ₹1,499 is FREE for you
              </p>
            </div>
          </div>

          {/* Social Proof Pill Strip */}
          <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-2xl flex items-center gap-2.5 text-xs text-purple-950 font-medium">
            <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse shrink-0" />
            <span>
              A yearly payment that&apos;s worth it, <strong>40 users</strong> completed payment in the last 1 hour.
            </span>
          </div>

          {/* Trust Metrics Bar */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-center text-xs">
            <div>
              <div className="font-extrabold text-slate-900 flex items-center justify-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>4.6/5</span>
              </div>
              <span className="text-[11px] text-slate-400">User Ratings</span>
            </div>

            <div className="border-x border-slate-200">
              <div className="font-extrabold text-slate-900">₹ 5346 Cr+</div>
              <span className="text-[11px] text-slate-400">Lifetime Refund</span>
            </div>

            <div>
              <div className="font-extrabold text-slate-900">500k+</div>
              <span className="text-[11px] text-slate-400">Users trust us</span>
            </div>
          </div>

          {/* Notice Protect Shield Strip */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/90 flex items-center gap-3 text-xs text-slate-600 shadow-2xs">
            <Shield className="w-6 h-6 text-indigo-600 shrink-0" />
            <div>
              <strong className="text-slate-900 block font-bold">{BRAND_NAME} NOTICE PROTECT</strong>
              <span>Received an ITD inquiry notice? We handle the response for free. Computation error? 100% Refund guarantee.</span>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Payment Summary Card (ClearTax Style) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 shadow-lg p-6 sm:p-7 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-lg font-extrabold text-slate-900">Payment Summary</h2>
          </div>

          {/* Savings Announcement Banner */}
          <div className="p-3 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-xl text-xs font-bold text-purple-900 flex items-center gap-2">
            <span>🎉</span>
            <span>Checkout discount of ₹{filingCouponDiscount}</span>
          </div>

          <div className="space-y-3.5 text-xs text-slate-600">
            {/* Plan Amount */}
            <div className="flex justify-between items-center">
              <div>
                <span className="font-medium text-slate-800 block">Plan Amount</span>
                <span className="text-[11px] text-indigo-600 cursor-pointer hover:underline">
                  See Breakdown ⌄
                </span>
              </div>
              <span className="font-mono font-bold text-slate-900 text-sm">₹ {baseFilingAmount.toLocaleString('en-IN')}</span>
            </div>

            {/* Coupon Code Strip */}
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-400">Have coupon?</div>
                <div className="font-mono font-bold text-slate-800 text-xs mt-0.5 flex items-center gap-1.5">
                  <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded text-[10px]">
                    {couponCode}
                  </span>
                  <span className="text-[10px] text-emerald-700 font-semibold">Applied</span>
                </div>
              </div>
              <span className="font-mono font-bold text-emerald-600 text-sm">- ₹ {filingCouponDiscount}</span>
            </div>

            {/* Optional Add-on Checkbox */}
            <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                id="taxplanning"
                checked={includeTaxPlanning}
                onChange={(e) => setIncludeTaxPlanning(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded mt-0.5 border-slate-300 focus:ring-indigo-500 cursor-pointer"
              />
              <label htmlFor="taxplanning" className="cursor-pointer text-[11px] flex-1">
                <div className="flex justify-between items-center font-bold text-slate-900">
                  <span>Tax Planning Service</span>
                  <span className="font-mono text-indigo-600">+ ₹ 499</span>
                </div>
                <p className="text-slate-500 mt-0.5">
                  Get personalized 1-on-1 expert advice for next year&apos;s filing &amp; save more.
                </p>
              </label>
            </div>

            {/* GST */}
            <div className="flex justify-between items-center text-slate-500 pt-1">
              <div className="flex items-center gap-1">
                <span>GST @18%</span>
                <span className="text-[10px] text-indigo-600 underline cursor-pointer">Learn More</span>
              </div>
              <span className="font-mono font-bold text-slate-800">₹ {gst}</span>
            </div>

            {/* Amount to Pay */}
            <div className="flex justify-between items-center pt-4 border-t border-slate-100 text-base font-extrabold text-slate-900">
              <span>Amount to Pay</span>
              <div className="flex items-center gap-2">
                <span className="text-xl text-indigo-600 font-mono font-extrabold">
                  ₹ {finalAmount}
                </span>
              </div>
            </div>
          </div>

          {/* Pay Button */}
          <div className="pt-2">
            <button
              onClick={handlePayAndContinue}
              disabled={isProcessing}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Processing Payment...
                </>
              ) : (
                `Pay ₹${finalAmount} & Continue Filing`
              )}
            </button>
          </div>

          <div className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            <span>Encrypted with 256-bit SSL • Bank-Grade Privacy</span>
          </div>
        </div>
      </div>
    </div>
  );
}
