const appOrigin = 'https://nextax.invalid';

export function postAuthDestination(redirect: string | null) {
  if (!redirect?.startsWith('/')) return '/dashboard';

  try {
    const url = new URL(redirect, appOrigin);
    if (url.origin === appOrigin && !url.pathname.startsWith('//')) {
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    // An invalid redirect still lets the user sign in.
  }
  return '/dashboard';
}
