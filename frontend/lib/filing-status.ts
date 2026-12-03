import { CURRENT_ASSESSMENT_YEAR } from './assessmentYear';

export type FilingStatus = {
  status: 'draft' | 'paid' | 'submitting' | 'submitted' | 'everify_pending' | 'verified' | 'failed';
  acknowledgement_number: string | null;
  date_of_filing: string | null;
  verification_deadline: string | null;
  simulated: boolean;
};

export async function fetchFilingStatus(signal: AbortSignal): Promise<FilingStatus> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  const token = localStorage.getItem('access_token') || localStorage.getItem('token');
  if (!token) throw new Error('Sign in to check filing status.');
  const res = await fetch(`${apiUrl}/api/itr/status?assessment_year=${CURRENT_ASSESSMENT_YEAR}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Could not check filing status.');
  return res.json();
}
