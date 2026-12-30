'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronRight,
  MessageSquare,
  Building2,
  FileText,
  Loader2,
  UserCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { authApiUrl, authResponse, getSessionToken } from '@/lib/auth-session';

// Types for the 5 workflow stages
type FlowStep = 'pan_input' | 'itd_otp' | 'prefilling';
const OTP_WAIT_SECONDS = 150;

export default function StartFilingWorkflowPage() {
  const router = useRouter();

  // Current Step
  const [currentStep, setCurrentStep] = useState<FlowStep>('pan_input');

  // Form Fields
  const [panNumber, setPanNumber] = useState('');
  const [nameAsPerPan, setNameAsPerPan] = useState('');
  const [dob, setDob] = useState('');
  
  // Government ITD Aadhaar OTP State (6-digit array)
  const [itdOtp, setItdOtp] = useState(['', '', '', '', '', '']);

  // UI & Loading States
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [supportDrawerOpen, setSupportDrawerOpen] = useState(false);

  // Timer State for OTP resend (seconds)
  const [resendTimer, setResendTimer] = useState(0);
  const resendDeadline = useRef(0);

  // Input refs for segmented OTP
  const itdRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer effect
  useEffect(() => {
    if (currentStep !== 'itd_otp' || resendTimer === 0) return;
    const timeout = window.setTimeout(() => {
      setResendTimer(Math.max(0, Math.ceil((resendDeadline.current - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [currentStep, resendTimer]);

  function startOtpCountdown() {
    resendDeadline.current = Date.now() + OTP_WAIT_SECONDS * 1000;
    setResendTimer(OTP_WAIT_SECONDS);
  }

  // Format timer as M:SS
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Helper for segmented ITD OTP typing
  const handleOtpChange = (val: string, index: number) => {
    const digit = val.replace(/[^0-9]/g, '').slice(-1);
    const targetState = [...itdOtp];
    targetState[index] = digit;
    setItdOtp(targetState);

    if (digit && index < 5) {
      itdRefs.current[index + 1]?.focus();
    }
  };

  // Helper for OTP backspace
  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !itdOtp[index] && index > 0) {
      itdRefs.current[index - 1]?.focus();
    }
  };

  // Helper for OTP paste
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pasted) return;

    const newOtp = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newOtp[i] = pasted[i];
    }
    setItdOtp(newOtp);

    const focusIndex = Math.min(pasted.length, 5);
    itdRefs.current[focusIndex]?.focus();
  };

  // ============================================================
  // PAN and OTP requests
  // ============================================================

  async function requestOtp(pan: string, token: string) {
    const response = await fetch(`${authApiUrl}/api/itr/generate-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ pan_number: pan }),
    });
    return authResponse<{ simulated?: boolean }>(response, 'Could not send an OTP. Try again.');
  }

  async function handlePanSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;

    const pan = panNumber.trim().toUpperCase();
    const name = nameAsPerPan.trim();
    if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(pan) || !name || !/^\d{2}\/\d{2}\/\d{4}$/.test(dob)) {
      setErrorMessage('Enter a valid PAN, the name on your card, and your date of birth as DD/MM/YYYY.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    try {
      const token = getSessionToken();
      if (!token) throw new Error('Log in to verify your PAN.');
      const response = await fetch(`${authApiUrl}/api/itr/verify-pan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ pan_number: pan, name, dob }),
      });
      const verified = await authResponse<{ name?: string; simulated?: boolean }>(response, 'Could not verify your PAN.');
      if (getSessionToken() !== token) return;
      const otp = await requestOtp(pan, token);
      if (getSessionToken() !== token) return;

      localStorage.setItem('verified_pan', pan);
      localStorage.setItem('verified_name', verified.name || name);
      if (verified.simulated || otp.simulated) localStorage.setItem('is_simulated_filing', 'true');
      else localStorage.removeItem('is_simulated_filing');
      setItdOtp(['', '', '', '', '', '']);
      startOtpCountdown();
      setCurrentStep('itd_otp');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not verify your PAN. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (loading || resendTimer > 0) return;
    setLoading(true);
    setErrorMessage('');
    try {
      const token = getSessionToken();
      if (!token) throw new Error('Log in to request an OTP.');
      const otp = await requestOtp(panNumber, token);
      if (getSessionToken() !== token) return;

      if (otp.simulated) localStorage.setItem('is_simulated_filing', 'true');
      setItdOtp(['', '', '', '', '', '']);
      startOtpCountdown();
      itdRefs.current[0]?.focus();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not resend the OTP. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleItdPrefill() {
    if (loading) return;
    setErrorMessage('');
    const otp = itdOtp.join('');
    if (otp.length !== 6) {
      setErrorMessage('Enter the six-digit OTP.');
      return;
    }

    setLoading(true);
    setCurrentStep('prefilling');
    try {
      const token = getSessionToken();
      if (!token) throw new Error('Log in to import your tax details.');
      const response = await fetch(`${authApiUrl}/api/itr/prefill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ pan_number: panNumber, otp }),
      });
      const data = await authResponse<Record<string, unknown>>(response, 'Could not import your tax details.');
      if (getSessionToken() !== token) return;

      if (data.simulated) localStorage.setItem('is_simulated_filing', 'true');
      else localStorage.removeItem('is_simulated_filing');
      localStorage.setItem('parsedTaxData', JSON.stringify({ ...data, pan: panNumber }));
      router.push('/review');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not import your tax details. Try again.');
      setCurrentStep('itd_otp');
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 pt-4">
      {/* ============================================================ */}
      {/* TOP HEADER ROW: Breadcrumb / Title & Customer Support Card   */}
      {/* ============================================================ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {currentStep === 'pan_input' && 'Provide your PAN details'}
            {currentStep === 'itd_otp' && 'Enter Aadhaar / ITD OTP to fetch your tax details'}
            {currentStep === 'prefilling' && 'Importing your tax details'}
          </h1>
        </div>

        {/* Top-Right Customer Support Pill Card (ClearTax Style) */}
        <button
          type="button"
          onClick={() => setSupportDrawerOpen(true)}
          className="self-start sm:self-auto bg-white hover:bg-slate-50 border border-slate-200/90 rounded-2xl px-4 py-2.5 shadow-2xs flex items-center gap-3 cursor-pointer transition-all group"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
              <span>Customer Support</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="text-[11px] text-slate-400">AI and Human Assistance</div>
          </div>
        </button>
      </div>

      {/* ============================================================ */}
      {/* MAIN CONTAINER: Split Card Interface                         */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden min-h-[520px] flex flex-col justify-between">
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1">
          {/* ------------------------------------------------------------ */}
          {/* LEFT PANEL: Dynamic Information & Realistic Card Illustration */}
          {/* ------------------------------------------------------------ */}
          <div className="lg:col-span-5 relative overflow-hidden flex flex-col justify-between p-6 sm:p-8 text-white">
            {/* Background Theme: Blue for PAN, Dark Emerald for ITD */}
            <div
              className={`absolute inset-0 transition-colors duration-500 ${
                currentStep === 'itd_otp' || currentStep === 'prefilling'
                  ? 'bg-gradient-to-b from-[#063327] via-[#04281f] to-[#011711]'
                  : 'bg-gradient-to-b from-[#0b2559] via-[#081f4a] to-[#04122d]'
              }`}
            />

            {/* Subtle Grid Watermark */}
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />

            <div className="relative z-10 space-y-6">
              {/* PAN Illustration Card (Steps 1, 2, 3) */}
              {currentStep === 'pan_input' && (
                <div className="space-y-6">
                  {/* Realistic PAN Card Mockup */}
                  <div className="w-full max-w-xs mx-auto aspect-[1.58/1] rounded-2xl p-4 bg-gradient-to-br from-blue-200 via-sky-100 to-indigo-100 text-slate-800 shadow-xl border border-sky-300/40 relative overflow-hidden">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-slate-400/30 pb-2">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-700">
                        आयकर विभाग <br />
                        <span className="text-[8px] font-normal text-slate-600">INCOME TAX DEPARTMENT</span>
                      </div>
                      <div className="text-[9px] font-bold text-right text-slate-700">
                        भारत सरकार <br />
                        <span className="text-[8px] font-normal text-slate-600">GOVT. OF INDIA</span>
                      </div>
                    </div>

                    {/* Middle: Number & Photo Placeholder */}
                    <div className="flex items-center justify-between mt-3">
                      <div>
                        <div className="text-[8px] text-slate-500">Permanent Account Number</div>
                        <div className="text-sm font-mono font-bold tracking-widest text-slate-900 mt-0.5">
                          {panNumber ? panNumber.toUpperCase() : 'YU00000000'}
                        </div>
                        <div className="text-[8px] text-slate-500 mt-2">Date of Birth</div>
                        <div className="text-[10px] font-mono text-slate-700 font-semibold">
                          {dob || 'DD/MM/YYYY'}
                        </div>
                      </div>

                      {/* Photo & Hologram */}
                      <div className="flex flex-col items-center gap-1.5 shrink-0">
                        <div className="w-8 h-8 rounded bg-gradient-to-tr from-amber-200 to-amber-100 border border-amber-300 shadow-inner flex items-center justify-center text-[7px] text-amber-800 font-bold">
                          HOLO
                        </div>
                        <div className="w-9 h-11 bg-slate-300 rounded border border-slate-400/50 flex items-center justify-center text-slate-500">
                          <UserCheck className="w-5 h-5 text-slate-500" />
                        </div>
                      </div>
                    </div>

                    {/* Bottom strip */}
                    <div className="absolute bottom-1.5 left-4 right-4 text-[7px] text-slate-500 font-mono tracking-tighter">
                      SIGNATURE / हस्ताक्षर
                    </div>
                  </div>

                  {/* Benefit Points */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-base font-bold text-white">Why is PAN required</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      PAN verification is mandatory to fetch your tax details from IT Dept and helps to -
                    </p>
                    <ul className="space-y-2 text-xs text-slate-200">
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                        <span>Eliminate manual data entry</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                        <span>Generate a more accurate tax summary</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                        <span>Auto-fill personal and salary details</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {/* ITD Government Building Illustration (Steps 4 & 5) */}
              {(currentStep === 'itd_otp' || currentStep === 'prefilling') && (
                <div className="space-y-6">
                  {/* Government ITD Pillar graphic */}
                  <div className="w-full max-w-xs mx-auto aspect-[1.58/1] rounded-2xl p-4 bg-gradient-to-b from-emerald-900/60 to-emerald-950/90 border border-emerald-500/30 flex flex-col items-center justify-center relative overflow-hidden shadow-2xl">
                    <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-2">
                      <Building2 className="w-10 h-10 text-emerald-400" />
                    </div>
                    <span className="text-xs font-bold text-emerald-200 tracking-wide uppercase">
                      Income Tax Department
                    </span>
                    <span className="text-[10px] text-emerald-400/80">Government of India Portal</span>
                  </div>

                  <div className="space-y-3 pt-2">
                    <h3 className="text-base font-bold text-white">
                      Pre-fill your details from Income Tax Department
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-200">
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span>Eliminate manual data entry</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span>Generate a more accurate tax summary</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span>Auto-fill personal and salary details</span>
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>


          </div>

          {/* ------------------------------------------------------------ */}
          {/* RIGHT PANEL: Multi-step interactive forms                     */}
          {/* ------------------------------------------------------------ */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <AnimatePresence mode="wait">
              {/* -------------------------------------------------------- */}
              {/* STEP 1: Enter PAN Details (Image 1)                      */}
              {/* -------------------------------------------------------- */}
              {currentStep === 'pan_input' && (
                <motion.div
                  key="step-pan"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="max-w-md mx-auto w-full space-y-6"
                >
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      Enter your PAN Details
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      To verify your PAN and fetch your tax details from IT Dept.
                    </p>
                  </div>

                  <form onSubmit={handlePanSubmit} className="space-y-5">
                    {/* PAN Input */}
                    <div>
                      <label htmlFor="pan-number" className="text-xs font-bold text-slate-700 block mb-1.5">
                        PAN card number
                      </label>
                      <input
                        id="pan-number"
                        type="text"
                        autoCapitalize="characters"
                        spellCheck={false}
                        maxLength={10}
                        placeholder="ABCDE1234F"
                        value={panNumber}
                        onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                        className="w-full px-4 py-3.5 rounded-xl border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none text-base font-mono uppercase tracking-wider transition-all placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="pan-name" className="mb-1.5 block text-xs font-bold text-slate-700">Name as shown on PAN card</label>
                      <input id="pan-name" autoComplete="name" className="input-field" required value={nameAsPerPan}
                        onChange={(event) => setNameAsPerPan(event.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="pan-dob" className="text-xs font-bold text-slate-700 block mb-1.5">
                        Date of Birth
                      </label>
                      <input
                        type="text"
                        id="pan-dob"
                        aria-describedby="pan-dob-format"
                        placeholder="DD/MM/YYYY"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-4 py-3.5 rounded-xl border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none text-sm transition-all placeholder:text-slate-400"
                        required
                      />
                      <span id="pan-dob-format" className="text-xs text-slate-500 mt-1 block">
                        Specify date in a format like DD/MM/YYYY
                      </span>
                    </div>

                    {/* Error Notice */}
                    {errorMessage && (
                      <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                        {errorMessage}
                      </div>
                    )}

                    {/* Continue Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Verifying PAN...
                        </>
                      ) : (
                        'Continue'
                      )}
                    </button>

                    {/* Skip Link */}
                    <div className="text-center pt-2">
                      <Link href="/upload" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
                        Upload Form 16 instead
                      </Link>
                    </div>
                  </form>
                </motion.div>
              )}

              {/* -------------------------------------------------------- */}
              {/* STEP 4: Enter New OTP to fetch details from ITD (Image 4)*/}
              {/* -------------------------------------------------------- */}
              {currentStep === 'itd_otp' && (
                <motion.div
                  key="step-itd-otp"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="max-w-md mx-auto w-full space-y-6"
                >
                  {/* Verified Pill Badge */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>PAN Verification Successful</span>
                  </div>

                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      Enter New OTP to fetch your details from ITD
                    </h2>
                    <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 mt-1">
                      <span>Verifying via IT Dept registered phone</span>
                      <button
                        onClick={() => { setErrorMessage(''); setCurrentStep('pan_input'); }}
                        disabled={loading}
                        className="text-indigo-600 font-semibold hover:underline"
                      >
                        Edit PAN details
                      </button>
                    </div>
                  </div>

                  <div className="space-y-5">
                    {/* ITD OTP Segment */}
                    <div>
                      <p id="otp-label" className="mb-2 text-xs font-bold text-slate-700">Enter the OTP sent to your registered phone</p>
                      <div role="group" aria-labelledby="otp-label" className="grid max-w-xs grid-cols-6 gap-1.5 sm:gap-2">
                        {itdOtp.map((digit, idx) => (
                          <input
                            key={`itd-${idx}`}
                            ref={(el) => {
                            itdRefs.current[idx] = el;
                          }}
                            type="text"
                            aria-label={`OTP digit ${idx + 1}`}
                            autoComplete={idx === 0 ? 'one-time-code' : undefined}
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleOtpChange(e.target.value, idx)}
                            onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                            onPaste={(e) => handleOtpPaste(e)}
                            className="h-12 w-full min-w-0 sm:h-14 text-center text-lg font-bold border-2 border-slate-200 rounded-xl focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none transition-all"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="text-xs text-slate-500">
                      OTPs may take up to 150s{' '}
                      {resendTimer > 0 ? (
                        <span className="text-emerald-700 font-medium">
                          Resend in {formatTimer(resendTimer)}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleResendOtp}
                          disabled={loading}
                          className="text-emerald-700 font-bold hover:underline"
                        >
                          Resend OTP
                        </button>
                      )}
                    </div>

                    {errorMessage && (
                      <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                        {errorMessage}
                      </div>
                    )}

                    {/* Pre-fill now button */}
                    <button
                      onClick={handleItdPrefill}
                      disabled={loading}
                      className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Authorizing ITD...
                        </>
                      ) : (
                        'Pre-fill now'
                      )}
                    </button>

                    <div className="text-center pt-2">
                      <Link href="/upload" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
                        Upload Form 16 instead
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* -------------------------------------------------------- */}
              {/* STEP 5: Pre-fill in 5 seconds sync animation (Image 5)   */}
              {/* -------------------------------------------------------- */}
              {currentStep === 'prefilling' && (
                <motion.div
                  key="step-prefill-anim"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="max-w-md mx-auto w-full text-center space-y-8 py-12"
                >
                  {/* Animated Connecting Nodes */}
                  <div className="flex items-center justify-center gap-4 sm:gap-6 relative">
                    {/* ITD Server Node */}
                    <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-sky-500/25 relative z-10">
                      <Building2 className="w-8 h-8" />
                    </div>

                    {/* Glowing Animated Wave */}
                    <div className="flex items-center gap-1.5 px-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-bounce" />
                    </div>

                    {/* Client Tax Return Node */}
                    <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/25 relative z-10">
                      <FileText className="w-8 h-8" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-800">
                      Fetching your details from IT Portal
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      Downloading Form 26AS, AIS, and pre-filling your salary & TDS records...
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 text-xs text-slate-600">
          <p>Enter verification codes only in your active filing session.</p>
          <Link href="/trust" className="font-semibold text-primary hover:underline">Security and privacy</Link>
        </div>
      </div>

      {/* ============================================================ */}
      {/* CUSTOMER SUPPORT DRAWER / MODAL                              */}
      {/* ============================================================ */}
      <AnimatePresence>
        {supportDrawerOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Tax Support Helpdesk</h3>
                    <p className="text-[11px] text-slate-400">AI and Human Assistance</p>
                  </div>
                </div>
                <button
                  onClick={() => setSupportDrawerOpen(false)}
                  className="p-1 rounded-full hover:bg-slate-100 text-slate-400"
                >
                  ✕
                </button>
              </div>

              <div className="py-4 space-y-3 text-xs text-slate-600">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-800">Q: Not receiving OTP?</span>
                  <p className="mt-1">
                    ITD sends the OTP to the mobile number and email linked to your Aadhaar/PAN. Make sure your phone has active SMS reception, or wait for the 150s resend timer.
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-800">Q: Can I skip pre-fill?</span>
                  <p className="mt-1">
                    Yes! Click &quot;Skip&quot; on any step to manually upload your Form 16 PDF or fill in your salary details.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <Link
                  href="/chat"
                  onClick={() => setSupportDrawerOpen(false)}
                  className="flex-1 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors text-center"
                >
                  Ask AI Tax Assistant
                </Link>
                <button
                  onClick={() => setSupportDrawerOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
