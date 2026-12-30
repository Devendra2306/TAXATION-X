const appOrigin = 'https://taxva.invalid';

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

export function authPageHref(page: 'login' | 'signup', redirect: string | null, registered = false) {
  const destination = postAuthDestination(redirect);
  const query = new URLSearchParams();
  if (destination !== '/dashboard') query.set('redirect', destination);
  if (registered) query.set('registered', 'true');
  return `/${page}${query.size ? `?${query}` : ''}`;
}
