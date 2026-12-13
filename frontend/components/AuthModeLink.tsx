'use client';

import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authPageHref } from '@/lib/auth-navigation';

const linkClass = 'font-semibold text-primary underline-offset-4 hover:underline';

function DestinationLink({ page, children }: { page: 'login' | 'signup'; children: ReactNode }) {
  const redirect = useSearchParams().get('redirect');
  return <Link href={authPageHref(page, redirect)} className={linkClass}>{children}</Link>;
}

export function AuthModeLink({ page, children }: { page: 'login' | 'signup'; children: ReactNode }) {
  return (
    <Suspense fallback={<Link href={`/${page}`} className={linkClass}>{children}</Link>}>
      <DestinationLink page={page}>{children}</DestinationLink>
    </Suspense>
  );
}
