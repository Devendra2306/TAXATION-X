"use client";

import { motion } from 'framer-motion';
import {
  Bot,
  PhoneCall,
  FileText,
  Landmark,
  Building2,
  Briefcase,
  Calculator,
  Users,
  SearchCheck,
  MessageSquare,
  Clock,
  DollarSign,
  UploadCloud,
  CheckCircle2,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Logo } from '@/components/Logo';
import Chatbot from '@/components/Chatbot';
import { serviceInquiryHref } from '@/lib/marketing';
import { BRAND_NAME } from '@/lib/brand';

const calculators = [
  { title: 'Income tax calculator', detail: 'Compare the Old and New regimes', href: '/tax-calculator' },
  { title: 'Advance tax calculator', detail: 'Estimate your advance tax instalments', href: '/advance-tax-calculator' },
  { title: 'HRA calculator', detail: 'Estimate your HRA exemption', href: '/hra-calculator' },
  { title: 'NPS calculator', detail: 'Model retirement contributions', href: '/nps-calculator' },
  { title: 'SIP calculator', detail: 'Explore regular investment scenarios', href: '/sip-calculator' },
];

const services = [
  { icon: FileText, title: 'Income Tax Preparation', desc: 'Review Form 16 and compare tax regimes', href: '/upload', action: 'Start preparation' },
  { icon: DollarSign, title: 'Filing Plans & Pricing', desc: 'Find a plan based on your income sources', href: '/pricing', action: 'Compare plans' },
  { icon: Landmark, title: 'Direct E-Filing', desc: 'Government prefill, return submission, and e-verification' },
  { icon: Landmark, title: 'GST Auto-Filing', desc: 'Explore GSTR-1, GSTR-2B reconciliation, and GSTR-3B with sample data', href: '/gst-filing', action: 'Try the GST workspace' },
  { icon: Calculator, title: 'TDS & TCS', desc: 'Quarterly returns and certificate workflows' },
  { icon: Building2, title: 'Business Tax Returns', desc: 'Returns for professionals, firms, and companies' },
  { icon: UploadCloud, title: 'Form 16 Import', desc: 'Extract salary and TDS from one or more employers', href: '/upload', action: 'Open document import' },
  { icon: Briefcase, title: 'Crypto & International Tax', desc: 'Crypto trades and foreign-income reporting' },
  { icon: Clock, title: 'Advance Tax Planning', desc: 'Estimate instalments and interest', href: '/advance-tax-calculator', action: 'Open calculator' },
  { icon: Users, title: 'CA Practice Portal', desc: 'Client, document, and billing management' },
  { icon: MessageSquare, title: 'WhatsApp Updates', desc: 'Filing receipts and tax reminders' },
  { icon: PhoneCall, title: `Contact ${BRAND_NAME}`, desc: 'Ask about company setup, accounting, audit, or consultation', href: serviceInquiryHref('services'), action: `Email ${BRAND_NAME}` },
];

export default function LandingPage() {
  const [chatbotOpen, setChatbotOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAFAFC] font-sans text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* HEADER */}
      <header className="fixed top-0 w-full z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/60 shadow-sm transition-all">
        <div className="max-w-7xl mx-auto px-6 h-[72px] flex items-center justify-between">
          <Logo className="transition-opacity hover:opacity-90" />
          
          <nav className="hidden lg:flex items-center gap-5 text-[14px] font-medium text-slate-600 xl:gap-8">
            <Link href="/" className="text-indigo-600 font-semibold">Home</Link>
            <Link href="#services" className="hover:text-indigo-600 transition-colors">Services</Link>
            <Link href="/gst-filing" className="hover:text-indigo-600 transition-colors">GST Filing</Link>
            <Link href="/pricing" className="hover:text-indigo-600 transition-colors">Pricing</Link>
            <Link href="/tax-calculator" className="hover:text-indigo-600 transition-colors">Calculators</Link>
            <Link href="/trust" className="hover:text-indigo-600 transition-colors">Security</Link>
            <button
              onClick={() => setChatbotOpen(true)}
              className="hover:text-indigo-600 transition-colors flex items-center gap-1.5 cursor-pointer font-medium"
            >
              <Sparkles size={14} className="text-amber-500" />
              AI Assistant
            </button>
            <Link href="/about" className="hover:text-indigo-600 transition-colors">Company</Link>
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/pricing" className="text-sm font-semibold text-indigo-700 lg:hidden">Pricing</Link>
            <Link href="/login" className="hidden sm:flex text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors py-2 px-2">
              Log in
            </Link>
            <Link href="/upload" className="hidden md:flex items-center gap-2 text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-all py-2.5 px-5 rounded-lg shadow-md shadow-slate-900/10">
              Get Started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <main className="pt-[72px]">
        {/* HERO SECTION - Deep Slate */}
        <section className="bg-[#0A0F1C] relative overflow-hidden pb-56 pt-20 lg:pt-28 px-6">
          {/* Subtle Grid Background */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTTAgNDBoNDBWMEgwem0zOS0xVjFoLTM4djM4eiIgZmlsbD0iI2ZmZiIgZmlsbC1vcGFjaXR5PSIwLjAyNSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-50"></div>
          
          {/* Radial Gradient Glow */}
          <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-indigo-500/20 rounded-full blur-[120px] pointer-events-none"></div>

          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 relative z-10">
            {/* Left Content */}
            <div className="lg:col-span-7 pt-4 xl:pt-12">
              <motion.div 
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-indigo-300 text-xs font-semibold mb-6 tracking-wide uppercase"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Sparkles size={14} />
                Next Generation Tax Platform
              </motion.div>
              
              <motion.h1 
                className="text-5xl md:text-6xl lg:text-[64px] font-extrabold mb-6 text-white leading-[1.05] tracking-tight"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                Prepare your<br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">income tax return.</span>
              </motion.h1>
              
              <motion.p 
                className="text-slate-400 text-lg md:text-xl max-w-lg mb-10 font-normal leading-relaxed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                Upload your Form 16, review your income and deductions, and compare tax regimes in one place.
              </motion.p>

              <div className="flex flex-wrap items-center gap-3">
                <Link href="/upload" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-indigo-500">
                  Start tax preparation <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link href="/pricing" className="inline-flex items-center rounded-xl border border-white/25 px-5 py-3 font-semibold text-white transition-colors hover:bg-white/10">
                  Compare filing plans
                </Link>
              </div>
            </div>
            
            {/* Right Content - Modern Glassmorphism AI Card */}
            <div className="lg:col-span-5 relative flex justify-center lg:justify-end items-center">
              <motion.div 
                className="bg-white/5 backdrop-blur-xl border border-white/10 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] rounded-3xl p-8 w-full max-w-[420px] relative z-20"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4, type: "spring", stiffness: 100 }}
              >
                <div className="absolute -top-6 left-8 w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/30 rotate-3">
                  <Bot className="text-white w-7 h-7 -rotate-3" />
                </div>
                
                <div className="mt-8 mb-8">
                  <h3 className="text-white text-2xl font-bold mb-3 tracking-tight">Meet your AI Tax Expert</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    Ask about income tax terms, Form 16, deductions, and tax regimes.
                  </p>
                </div>
                
                <div className="space-y-4">
                  <button 
                    onClick={() => setChatbotOpen(true)}
                    className="w-full flex items-center justify-center gap-2 bg-white text-slate-900 font-semibold py-3.5 rounded-xl hover:bg-slate-100 transition-all shadow-md active:scale-[0.98] cursor-pointer"
                  >
                    Start AI Chat
                    <MessageSquare size={18} className="text-slate-700" />
                  </button>
                  
                  <div className="flex items-center gap-4 py-1">
                    <div className="flex-1 h-px bg-white/10"></div>
                    <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">or</span>
                    <div className="flex-1 h-px bg-white/10"></div>
                  </div>
                  
                  <a href={serviceInquiryHref('tax preparation')} className="w-full flex items-center justify-center gap-2 bg-transparent border border-white/20 text-white font-semibold py-3.5 rounded-xl hover:bg-white/5 transition-all active:scale-[0.98]">
                    <PhoneCall size={18} className="text-indigo-400" />
                    Contact {BRAND_NAME}
                  </a>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* MAIN OVERLAPPING GRID */}
        <section className="max-w-7xl mx-auto px-6 -mt-40 relative z-30 mb-16">
          <div className="flex flex-col lg:flex-row gap-6">
            
            <div className="flex shrink-0 flex-col rounded-3xl border border-slate-200/60 bg-white p-6 shadow-xl shadow-slate-200/40 lg:w-[300px]">
              <h2 className="mb-4 text-xl font-bold">Calculators</h2>
              <ul className="divide-y divide-slate-100">
                {calculators.map(({ title, detail, href }) => (
                  <li key={href}>
                    <Link href={href} className="group flex items-center justify-between gap-3 py-4">
                      <span>
                        <span className="block text-sm font-semibold text-slate-900 group-hover:text-indigo-700">{title}</span>
                        <span className="mt-1 block text-xs text-slate-600">{detail}</span>
                      </span>
                      <ArrowRight size={16} className="shrink-0 text-indigo-600" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* EXPLORE OUR SERVICES - Bento Grid */}
            <div id="services" className="bg-white rounded-3xl shadow-xl shadow-slate-200/40 border border-slate-200/60 p-7 flex-1 flex flex-col scroll-mt-24">
              <div className="flex items-center justify-between mb-8">
                <h2 className="font-bold text-slate-900 text-xl tracking-tight">Explore Services</h2>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 flex-1">
                {services.map(({ icon: Icon, title, desc, href, action }) => {
                  const destination = href ?? serviceInquiryHref(title);
                  const ServiceLink = destination.startsWith('mailto:') ? 'a' : Link;

                  return (
                    <ServiceLink
                      key={title}
                      href={destination}
                      className="group flex flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-4 transition-colors hover:border-indigo-300 hover:bg-white focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <Icon size={22} className="mb-3 text-indigo-600" aria-hidden="true" />
                      <h3 className="text-sm font-bold">{title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
                      <span className="mt-auto flex items-center gap-1 pt-3 text-xs font-semibold text-indigo-700">
                        {action ?? 'Ask about availability'}
                        <ArrowRight size={13} className="shrink-0" aria-hidden="true" />
                      </span>
                    </ServiceLink>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* TRUST BANNER - Modern minimal */}
        <section className="max-w-7xl mx-auto px-6 mb-24">
          <div className="bg-white border border-slate-200/60 shadow-sm rounded-2xl py-8 px-8 grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-4 divide-x divide-slate-100">
            {[
              { icon: <UploadCloud className="text-indigo-600 w-6 h-6" />, title: 'Form 16 import', desc: 'Extract salary and TDS' },
              { icon: <Users className="text-indigo-600 w-6 h-6" />, title: 'Editable review', desc: 'Check and correct your details' },
              { icon: <Sparkles className="text-indigo-600 w-6 h-6" />, title: 'Tax questions', desc: 'Explore common tax terms' },
              { icon: <Calculator className="text-indigo-600 w-6 h-6" />, title: 'Regime comparison', desc: 'Compare your estimates' },
              { icon: <DollarSign className="text-indigo-600 w-6 h-6" />, title: 'Plan finder', desc: 'Match your income sources' },
            ].map((feature, i) => (
              <div key={i} className={`flex flex-col items-center text-center ${i !== 0 ? 'pl-4' : ''}`}>
                <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mb-3">
                  {feature.icon}
                </div>
                <div className="text-slate-900 text-sm font-bold mb-1">{feature.title}</div>
                <div className="text-slate-500 text-xs font-medium">{feature.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS - Clean corporate layout */}
        <section className="max-w-7xl mx-auto px-6 mb-32">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-slate-900 mb-4 tracking-tight">How it works</h2>
            <p className="text-lg text-slate-500 font-medium max-w-2xl mx-auto">Review your income and tax estimate before filing.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
             {/* Connection Line */}
             <div className="hidden md:block absolute top-8 left-[10%] w-[80%] h-px bg-slate-200 -z-10"></div>
             
             {[
               { num: '01', icon: <Users size={24}/>, title: 'Sign In', desc: 'Open your tax preparation dashboard.' },
               { num: '02', icon: <UploadCloud size={24}/>, title: 'Upload Form 16', desc: 'Add your salary document to prefill your review.' },
               { num: '03', icon: <SearchCheck size={24}/>, title: 'Review Details', desc: 'Check your income, deductions, and taxes paid.' },
               { num: '04', icon: <CheckCircle2 size={24}/>, title: 'Compare Regimes', desc: 'See estimates under the old and new tax regimes.' },
             ].map((step, i) => (
               <div key={i} className="relative flex flex-col items-center text-center group">
                 <div className="w-16 h-16 bg-white border-2 border-slate-100 shadow-sm rounded-full flex items-center justify-center mb-6 text-indigo-600 group-hover:border-indigo-600 group-hover:text-white group-hover:bg-indigo-600 transition-all duration-300">
                   {step.icon}
                 </div>
                 <div className="text-xs font-bold text-indigo-600 mb-2 tracking-widest">{step.num}</div>
                 <h4 className="font-bold text-slate-900 text-lg mb-2">{step.title}</h4>
                 <p className="text-sm text-slate-500 font-medium leading-relaxed px-4">{step.desc}</p>
               </div>
             ))}
          </div>
        </section>
      </main>

      {/* Real Interactive Chatbot Widget */}
      <Chatbot isOpen={chatbotOpen} onClose={() => setChatbotOpen(false)} />

    </div>
  );
}
