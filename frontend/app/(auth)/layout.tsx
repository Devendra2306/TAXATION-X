import type { ReactNode } from 'react';
import { AuthBrandPanel } from '@/components/AuthBrandPanel';
import { Logo } from '@/components/Logo';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-background">
      <AuthBrandPanel />
      <main className="flex min-w-0 flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
        <Logo eager className="mx-auto mb-6 lg:hidden" />
        <div className="mx-auto w-full max-w-md rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
