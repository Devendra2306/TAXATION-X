'use client';

import { useEffect, useState } from 'react';
import { CURRENT_ASSESSMENT_YEAR } from './assessmentYear';

type RegimeEstimate = {
  gross_income: number;
  standard_deduction: number;
  total_deductions: number;
  taxable_income: number;
  surcharge: number;
  surcharge_marginal_relief: number;
  cess: number;
  total_tax: number;
};

export type TaxEstimate = {
  old_regime: RegimeEstimate & { deductions_80c: number; home_loan_interest: number };
  new_regime: RegimeEstimate;
  recommendation: { regime: 'new' | 'old'; savings: number; refund: number; best_tax: number };
  warnings: string[];
};

export async function estimatePublicTax(inputs: Record<string, number | string>): Promise<TaxEstimate> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  const response = await fetch(`${apiUrl}/api/tax/compute-direct`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inputs),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(typeof data?.detail === 'string' ? data.detail : 'Unable to calculate the estimate. Check your inputs and try again.');
  }
  return data;
}

export function useTaxEstimate() {
  const [request, setRequest] = useState(0);
  const [response, setResponse] = useState<{ request: number; result?: TaxEstimate; error?: string }>();

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const token = localStorage.getItem('access_token') || localStorage.getItem('token');
        if (!token) throw new Error('Sign in to calculate your tax estimate.');
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await fetch(`${apiUrl}/api/tax/compute`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ assessment_year: CURRENT_ASSESSMENT_YEAR }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(typeof data?.detail === 'string' ? data.detail : 'Unable to calculate your tax estimate.');
        }
        const result: TaxEstimate = await res.json();
        if (!controller.signal.aborted) setResponse({ request, result });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({ request, error: error instanceof Error ? error.message : 'Unable to calculate your tax estimate.' });
        }
      }
    };
    void load();
    return () => controller.abort();
  }, [request]);

  return {
    result: response?.request === request ? response.result : undefined,
    error: response?.request === request ? response.error : undefined,
    refresh: () => setRequest((previous) => previous + 1),
  };
}
