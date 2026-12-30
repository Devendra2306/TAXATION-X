import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { BRAND_NAME } from '@/lib/brand';
import wordmark from '@/public/taxva-wordmark.webp';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  eager?: boolean;
}

const sizes = {
  sm: 'w-24',
  md: 'w-32',
  lg: 'w-40',
};

export function Logo({ className, size = 'md', href = '/', eager = false }: LogoProps) {
  const content = (
    <Image
      src={wordmark}
      alt={BRAND_NAME}
      className={cn('block h-auto', sizes[size])}
      loading={eager ? 'eager' : undefined}
      unoptimized
    />
  );
  const wrapper = cn('inline-flex shrink-0', className);

  if (href) {
    return (
      <Link href={href} className={cn(wrapper, 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current')}>
        {content}
      </Link>
    );
  }

  return <span className={wrapper}>{content}</span>;
}
