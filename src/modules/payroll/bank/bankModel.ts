export interface FileDefinition {
  columns: { field: string; heading: string }[];
  delimiter: string;
  header: boolean;
  bom: boolean;
  debitAccount: string;
}
export interface BankTemplate {
  id: string;
  code: string;
  revision: number;
  name: string;
  enabled: boolean;
  definition: FileDefinition;
}
export type TemplateSummary = Omit<BankTemplate, 'definition'>;
export interface Candidate {
  liabilityId: string;
  employeeId: string;
  sourceVersion: string;
  employeeCode: string;
  name: string;
  available: string;
  bankId: string | null;
  bankUpdatedAt: string | null;
  maskedAccount: string | null;
  ifsc: string | null;
  blockedReason: string | null;
}
export interface SelectedCandidate extends Candidate {
  amount: string;
  beneficiaryName: string;
}
export type SelectedCandidates = Partial<Record<string, SelectedCandidate>>;
export interface BatchSummary {
  id: string;
  month: number;
  year: number;
  status: string;
  valueDate: string;
  totalMinor: string;
  count: number;
  checksum: string;
  exportedAt: string | null;
}
export interface BatchItem {
  id: string;
  amountMinor: string;
  settledMinor: string;
  reversedMinor: string;
  state: string;
  employeeCode: string;
  beneficiaryName: string;
  ifsc: string;
  maskedAccount: string;
  settlements?: {
    id: string;
    amountMinor: string;
    reversedMinor: string;
    externalReference: string;
    returns?: {
      id: string;
      amountMinor: string;
      externalReference: string;
      createdAt: string;
      evidence: { reason: string; evidence: { evidenceReference: string } };
    }[];
  }[];
}
export interface BatchDetail extends BatchSummary {
  items: BatchItem[];
}
export interface Page<T> {
  items: T[];
  next: string | null;
}
export interface CandidatePage extends Page<Candidate> {
  legacyReviewCount: number;
}
export const BANK_FIELDS = [
  ['employeeCode', 'Employee code'],
  ['beneficiaryName', 'Beneficiary name'],
  ['bankName', 'Bank name'],
  ['accountNumber', 'Account number'],
  ['ifsc', 'IFSC'],
  ['amount', 'Amount'],
  ['currency', 'Currency'],
  ['valueDate', 'Value date'],
  ['reference', 'Payment reference'],
  ['narration', 'Narration'],
  ['debitAccount', 'Debit account'],
] as const;
const DEFAULT_FIELDS = new Set([
  'employeeCode',
  'beneficiaryName',
  'accountNumber',
  'ifsc',
  'amount',
  'valueDate',
  'reference',
  'narration',
]);
export const templateDefinition = (): FileDefinition => ({
  columns: BANK_FIELDS.filter(([field]) => DEFAULT_FIELDS.has(field)).map(([field, heading]) => ({
    field,
    heading,
  })),
  delimiter: ',',
  header: true,
  bom: false,
  debitAccount: '',
});
export const formatMinor = (raw: string) => {
  const value = BigInt(raw);
  const sign = value < 0n ? '-' : '';
  const absolute = value < 0n ? -value : value;
  return `${sign}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
};
const checkedAmount = (raw: string) => {
  if (!/^\d{1,13}(?:\.\d{1,2})?$/.test(raw))
    throw new Error('Enter a positive amount with at most two decimal places.');
  const [whole, fraction = ''] = raw.split('.');
  const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (amount <= 0n) throw new Error('Payment amount must be positive.');
  return amount;
};
export const prepareSelections = (selected: SelectedCandidates) =>
  Object.values(selected)
    .filter((item): item is SelectedCandidate => item !== undefined)
    .map((item) => {
      if (!item.bankId || !item.bankUpdatedAt || item.blockedReason || !item.beneficiaryName.trim())
        throw new Error(
          'Review the beneficiary name and verified primary bank account for every selected employee.'
        );
      if (checkedAmount(item.amount) > checkedAmount(item.available))
        throw new Error('Payment exceeds the available outstanding balance.');
      return {
        liabilityId: item.liabilityId,
        employeeId: item.employeeId,
        sourceVersion: item.sourceVersion,
        amount: item.amount,
        bankId: item.bankId,
        bankUpdatedAt: item.bankUpdatedAt,
        beneficiaryName: item.beneficiaryName.trim(),
      };
    });
