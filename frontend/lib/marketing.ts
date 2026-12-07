import { BRAND_NAME } from '@/lib/brand';

export function serviceInquiryHref(service: string) {
  return `mailto:support@nextax.in?subject=${encodeURIComponent(`${BRAND_NAME} inquiry about ${service}`)}`;
}
