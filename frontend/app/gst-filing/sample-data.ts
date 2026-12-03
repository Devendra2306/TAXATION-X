export const sales = [
  { invoice: 'INV-1041', customer: 'Harbor Office Co.', taxable: 120000, tax: 21600 },
  { invoice: 'INV-1042', customer: 'Juniper Retail', taxable: 80000, tax: 14400 },
  { invoice: 'INV-1043', customer: 'Fieldwork Studio', taxable: 48000, tax: 8640 },
];

const purchaseRegister = [
  { invoice: 'PK-302', supplier: 'Pineworks Packaging', tax: 4320 },
  { invoice: 'SC-118', supplier: 'Summit Components', tax: 3600 },
  { invoice: 'BL-284', supplier: 'Bluefield Logistics', tax: 2160 },
  { invoice: 'PL-095', supplier: 'Prairie Labels', tax: 1260 },
  { invoice: 'CL-446', supplier: 'Cedarline Supply', tax: 810 },
];

const statement = new Map([
  ['PK-302', 4320],
  ['SC-118', 3600],
  ['BL-284', 2160],
  ['PL-095', 1080],
]);

export const reconciliation = purchaseRegister.map((entry) => {
  const statementTax = statement.get(entry.invoice);
  const status = statementTax === undefined ? 'Missing from 2B' : statementTax === entry.tax ? 'Matched' : 'Amount mismatch';
  return { ...entry, statementTax, status };
});

const matched = reconciliation.filter(({ status }) => status === 'Matched');

export const totals = {
  sales: sales.reduce((sum, entry) => sum + entry.taxable, 0),
  outputTax: sales.reduce((sum, entry) => sum + entry.tax, 0),
  matchedTax: matched.reduce((sum, entry) => sum + entry.tax, 0),
  matchedCount: matched.length,
  reviewCount: reconciliation.length - matched.length,
};

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const rupees = (amount: number) => currency.format(amount);
