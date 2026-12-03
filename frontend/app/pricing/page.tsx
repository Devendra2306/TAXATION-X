"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';

interface Plan {
  name: string;
  target: string;
  covers: { text: string; included: boolean }[];
}

const plans: Plan[] = [
  {
    name: "Basic",
    target: "Salaried Professionals",
    covers: [
      { text: "Salary <50L, Rental & Interest", included: true },
      { text: "CG : MFs, Stocks, Crypto", included: false },
      { text: "FnO & Intraday", included: false },
      { text: "Business Income", included: false },
      { text: "ESOPs & RSUs", included: false },
      { text: "US Stocks & Foreign Income", included: false },
      { text: "Fast DS Declaration", included: false },
    ]
  },
  {
    name: "Premium",
    target: "TRADERS AND FREELANCERS",
    covers: [
      { text: "Salary, Rental & Interest", included: true },
      { text: "CG : MFs, Stocks, Crypto", included: true },
      { text: "FnO & Intraday", included: true },
      { text: "Freelance income", included: true },
      { text: "ESOPs & RSUs", included: false },
      { text: "US Stocks & Foreign Income", included: false },
      { text: "Fast DS Declaration", included: false },
    ]
  },
  {
    name: "Elite",
    target: "GLOBAL WEALTH BUILDERS",
    covers: [
      { text: "Salary, Rental & Interest", included: true },
      { text: "CG : MFs, Stocks, Crypto", included: true },
      { text: "FnO & Intraday", included: true },
      { text: "Business Income > 50 L", included: true },
      { text: "ESOPs & RSUs", included: true },
      { text: "US Stocks & Foreign Income", included: true },
      { text: "Fast DS Declaration", included: false },
    ]
  },
  {
    name: "Luxe",
    target: "MAXIMISE WEALTH",
    covers: [
      { text: "Salary, Rental & Interest", included: true },
      { text: "CG : MFs, Stocks, Crypto", included: true },
      { text: "FnO & Intraday", included: true },
      { text: "Business Income (Any range)", included: true },
      { text: "ESOPs & RSUs", included: true },
      { text: "US Stocks & Foreign Income", included: true },
      { text: "Fast DS Declaration", included: true },
    ]
  }
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl border-b border-border/60 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex gap-4">
            <Link href="/login" className="text-sm font-semibold text-slate-600 hover:text-slate-900 px-4 py-2">Log in</Link>
            <Link href="/signup" className="text-sm font-semibold bg-primary text-white hover:bg-primary/90 px-4 py-2 rounded-lg transition-colors shadow-sm">Sign up</Link>
          </div>
        </div>
      </header>
      
      <main className="flex-1 pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-6"
            >
              Expert-Assisted Tax Filing
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-lg text-slate-600"
            >
              Explore the expert-assisted plans NexTax is preparing for salaried taxpayers, traders, freelancers, and investors.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 xl:gap-8">
            {plans.map((plan, index) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/40 xl:p-8 flex flex-col"
              >
                <div className="mb-6 mt-2">
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">{plan.target}</h3>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-3xl font-extrabold text-slate-900">{plan.name}</span>
                  </div>
                </div>

                <p className="mb-8 self-start rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700">
                  Launching soon
                </p>

                <div className="flex-1 space-y-8">
                  {/* Covers section */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">Planned Coverage</h4>
                    <ul className="space-y-3">
                      {plan.covers.map((item, i) => (
                        <li key={i} className={`flex items-start gap-3 text-sm ${item.included ? 'text-slate-700' : 'text-slate-400'}`}>
                          {item.included ? (
                            <Check size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <X size={18} className="text-slate-300 shrink-0 mt-0.5" />
                          )}
                          <span className={item.included ? 'font-medium' : ''}>{item.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>
              </motion.div>
            ))}
          </div>
          
        </div>
      </main>

    </div>
  );
}
