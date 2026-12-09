'use client';

import { useEffect, useState } from 'react';
import { CURRENT_ASSESSMENT_YEAR } from './assessmentYear';

/**
 * PayU India Payment Gateway Integration
 * Handles initiation and form submission for PayU checkout
 */

export interface PayUPaymentPayload {
  planId: keyof PaymentPlans;
  firstname?: string;
  phone?: string;
}

type FilingPrice = { base: number; discount: number; addon: number; gst: number; total: number };
type PaymentPlans = {
  salaried: FilingPrice;
  salaried_with_planning: FilingPrice;
  expert: { total: number };
  guidance_call: { total: number };
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
export const formatPrice = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

export function usePaymentPlans() {
  const [plans, setPlans] = useState<PaymentPlans>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${apiUrl}/api/payment/plans`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load plan prices.');
        return response.json();
      })
      .then(setPlans)
      .catch(() => {
        if (!controller.signal.aborted) setError('Unable to load plan prices. Reload the page to try again.');
      });
    return () => controller.abort();
  }, []);

  return { plans, error };
}

export interface PayUInitiateResponse {
  success: boolean;
  txnid: string;
  action_url: string;
  params: Record<string, string>;
}

export async function initiatePayUCheckout(payload: PayUPaymentPayload): Promise<void> {
  
  // Get token if user is signed in
  let token: string | null = null;
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('access_token') || localStorage.getItem('token') || localStorage.getItem('nex_token');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${apiUrl}/api/payment/initiate`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      plan_id: payload.planId,
      assessment_year: CURRENT_ASSESSMENT_YEAR,
      firstname: payload.firstname || 'Taxpayer',
      phone: payload.phone || '9999999999',
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(typeof errorData.detail === 'string' ? errorData.detail : 'Unable to start PayU checkout.');
  }

  const data: PayUInitiateResponse = await response.json();

  if (typeof window !== 'undefined') {
    localStorage.setItem('last_payment_txnid', data.txnid);
  }

  // Create dynamic form and submit to PayU
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = data.action_url;
  form.style.display = 'none';

  for (const [key, value] of Object.entries(data.params)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value ?? '';
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}
