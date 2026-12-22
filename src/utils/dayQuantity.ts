const parsedDayQuantity = (value: string | number) => {
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(String(value).trim());
  if (!match) return null;
  const fraction = (match[3] ?? '').replace(/0+$/, '');
  if (fraction !== '' && fraction !== '5') return null;
  const whole = match[2].replace(/^0+(?=\d)/, '');
  const sign = match[1] === '-' && (whole !== '0' || fraction !== '') ? '-' : '';
  return `${sign}${whole}${fraction ? '.5' : ''}`;
};

/** Exact decimal validation; never round an imported balance in the browser. */
export const isHalfDayQuantity = (value: string | number): boolean =>
  parsedDayQuantity(value) !== null;

export const formatDayQuantity = (value?: string | number | null): string => {
  if (value == null || value === '') return '—';
  return parsedDayQuantity(value) ?? 'Review required';
};
