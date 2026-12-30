const tokenKeys = ['access_token', 'token', 'nex_token'];
const accountKeys = [
  'user_email',
  'verified_name',
  'verified_pan',
  'parsedTaxData',
  'is_simulated_filing',
  'itr_filed',
  'ack_number',
  'last_payment_txnid',
];

type AuthSession = {
  access_token: string;
  user: { email: string; full_name: string | null };
};

export const authApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export function getSessionToken() {
  return tokenKeys.map((key) => localStorage.getItem(key)).find(Boolean);
}

export function isSessionStorageEvent(event: StorageEvent) {
  return event.key === null || tokenKeys.includes(event.key);
}

export function clearAuthSession() {
  for (const key of [...tokenKeys, ...accountKeys]) localStorage.removeItem(key);
}

export function saveAuthSession({ access_token, user }: AuthSession) {
  if (localStorage.getItem('user_email') !== user.email) clearAuthSession();
  for (const key of tokenKeys.slice(1)) localStorage.removeItem(key);
  localStorage.setItem('user_email', user.email);
  if (user.full_name) localStorage.setItem('verified_name', user.full_name);
  else localStorage.removeItem('verified_name');
  localStorage.setItem('access_token', access_token);
}

export async function authResponse<T>(response: Response, fallback: string): Promise<T> {
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;

  const detail = data?.detail;
  const validationMessages = Array.isArray(detail)
    ? detail.flatMap((issue) => typeof issue?.msg === 'string' ? [issue.msg] : [])
    : [];
  throw new Error(typeof detail === 'string' ? detail : validationMessages.join(' ') || fallback);
}

export async function signInWithPassword(email: string, password: string) {
  const response = await fetch(`${authApiUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username: email, password }),
  });
  return authResponse<AuthSession>(response, 'Could not sign in. Try again.');
}

export async function exchangeGoogleCredential(credential: string, signal: AbortSignal) {
  const response = await fetch(`${authApiUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_token: credential }),
    signal,
  });
  return authResponse<AuthSession>(response, 'Google sign-in failed. Try again.');
}
