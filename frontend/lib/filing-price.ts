export const baseFilingAmount = 1057;
export const filingCouponDiscount = 636;

export function calculateFilingTotal(addonAmount = 0) {
  const subtotal = baseFilingAmount - filingCouponDiscount + addonAmount;
  const gst = Math.round(subtotal * 0.18);
  return { gst, total: subtotal + gst };
}

export const investmentQuoteHref = '/pricing#plan-1';

export function hasCapitalGainsOrLosses(amount: unknown) {
  if (typeof amount !== 'string' && typeof amount !== 'number') return false;
  const value = Number(amount);
  return Number.isFinite(value) && value !== 0;
}
