export function serviceInquiryHref(service: string) {
  return `mailto:support@nextax.in?subject=${encodeURIComponent(`NexTax inquiry about ${service}`)}`;
}
