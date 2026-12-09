'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, CheckCircle2, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CURRENT_ASSESSMENT_YEAR } from '@/lib/assessmentYear';

export default function UploadPage() {
  const [isDragging, setIsDragging] = useState(false);
  const uploadStarted = useRef(false);
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  
  const router = useRouter();

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };

  // --- FILE UPLOAD LOGIC ---
  const importForm16 = async () => {
    if (uploadStarted.current) return;
    if (files.length === 0 || files.some((file) => !file.name.toLowerCase().endsWith('.pdf'))) {
      setStatus('error');
      setErrorMessage('Choose Form 16 PDFs to continue.');
      return;
    }
    if (files.length > 5) {
      setStatus('error');
      setErrorMessage('Choose up to five PDFs.');
      return;
    }

    uploadStarted.current = true;
    setStatus('processing');
    setErrorMessage('');
    router.prefetch('/review');
    try {
      const token = localStorage.getItem('access_token') || localStorage.getItem('token');
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const formData = new FormData();
      const isBatch = files.length > 1;
      for (const file of files) formData.append(isBatch ? 'files' : 'file', file);

      const response = await fetch(`${API_URL}/api/upload/form16${isBatch ? '/batch' : ''}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.detail || 'Upload failed. Please check your PDF and try again.');
      }

      const data = await response.json();
      
      localStorage.setItem('parsedTaxData', JSON.stringify(data.parsed_data));
      setStatus('success');
      router.push('/review');
    } catch (error: unknown) {
      uploadStarted.current = false;
      setStatus('error');
      const msg = error instanceof Error ? error.message : 'Upload failed. Please check your PDF and try again.';
      setErrorMessage(msg);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    if (!uploadStarted.current && e.dataTransfer.files.length) {
      setFiles(Array.from(e.dataTransfer.files));
      setStatus('idle');
    }
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selection = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selection.length) {
      setFiles(selection);
      setStatus('idle');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      <PageHeader
        title="Import Tax Data"
        subtitle="Upload your Form 16 or check whether government prefill is available."
      />

      <div className="grid md:grid-cols-2 gap-8">
        
        {/* Government Auto-Fetch Box (routes directly to dedicated single-point OTP verification) */}
        <div className="bg-gradient-to-b from-indigo-50 to-white rounded-3xl border-2 border-indigo-100 p-8 flex flex-col justify-between shadow-sm">
           <div>
             <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center mb-6">
               <ShieldCheck className="w-6 h-6 text-indigo-600" />
             </div>
             <h3 className="text-xl font-bold text-slate-800 mb-2">Government Prefill</h3>
             <p className="text-slate-600 mb-6 text-sm leading-relaxed">
               If prefill is available, complete the PAN and OTP checks to import supported tax data.
             </p>
           </div>

           <div>
             <Link
               href="/verify-pan"
               className="w-full py-3.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2"
             >
               Start PAN &amp; Aadhaar Flow <ArrowRight className="w-4 h-4" />
             </Link>
             <p className="text-xs text-slate-400 text-center mt-3">
               Uses single-session OTP authentication
             </p>
           </div>
        </div>

        {/* Manual Upload Box */}
        <div className={`bg-white rounded-3xl border-2 p-8 transition-all flex flex-col justify-center text-center ${isDragging ? 'border-primary bg-primary/5 scale-[1.02]' : 'border-dashed border-slate-300'}`}
             onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
          
          {status === 'idle' || status === 'error' ? (
            <>
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <UploadCloud className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Manual Upload</h3>
              <p className="text-slate-500 text-sm mb-5">Choose one Form 16 per employer for AY {CURRENT_ASSESSMENT_YEAR}. Select all the files together to replace the salary and TDS figures in your draft.</p>
              
              <label className="cursor-pointer bg-slate-900 text-white font-bold py-3.5 px-8 rounded-xl hover:bg-slate-800 transition-colors focus-within:ring-2 focus-within:ring-indigo-600 focus-within:ring-offset-2">
                {files.length ? 'Change selected files' : 'Choose Form 16 PDFs'}
                <input type="file" multiple className="sr-only" accept=".pdf,application/pdf" onChange={handleFileChange} />
              </label>
              {files.length > 0 && (
                <>
                  <ul className="my-4 space-y-1 break-all text-left text-sm text-slate-700" aria-label="Selected Form 16 PDFs">
                    {files.map((file, index) => <li key={index}>{file.name}</li>)}
                  </ul>
                  <button type="button" onClick={importForm16} className="btn-primary">Import {files.length === 1 ? 'Form 16' : `${files.length} Form 16s`}</button>
                </>
              )}
              {status === 'error' && (
                <div role="alert" className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm max-w-md mx-auto text-left">
                  <p className="font-semibold text-rose-800">Extraction Unsuccessful</p>
                  <p className="mt-1">{errorMessage || 'Upload failed. Please check your PDF and try again.'}</p>
                </div>
              )}
              <Link href="/review" className="mt-4 text-sm font-semibold text-indigo-700 hover:underline">Enter or review details manually</Link>
            </>
          ) : (
            <div className="py-8 flex flex-col items-center justify-center space-y-6">
              {status === 'success' ? (
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-bold text-emerald-900">Extraction Complete</h3>
                  <Link href="/review" className="mt-2 font-semibold text-indigo-700 hover:underline">Open return review</Link>
                </div>
              ) : (
                <div role="status" className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  Reading {files.length === 1 ? 'your Form 16' : 'your Form 16 PDFs'}…
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
