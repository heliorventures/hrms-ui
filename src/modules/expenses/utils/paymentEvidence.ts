export const paymentEvidence = (amount: string, valueDate: string, reference: string) => {
  if (!/^\d+(?:\.\d{1,2})?$/.test(amount) || amount.length > 18) {
    throw new Error('Enter the exact positive amount observed, with at most two decimal places.');
  }
  const [whole, fraction = ''] = amount.split('.');
  const minor = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (minor <= 0n || minor > 100_000_000_000_000n)
    throw new Error('The observed payment amount is outside the supported range.');
  const date = new Date(`${valueDate}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(valueDate) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== valueDate
  )
    throw new Error('Enter the actual payment value date.');
  if (reference.trim().length < 5 || reference.trim().length > 2000)
    throw new Error('Enter a payment evidence reference between 5 and 2000 characters.');
  return { amount, value_date: valueDate, evidence_reference: reference.trim() };
};
