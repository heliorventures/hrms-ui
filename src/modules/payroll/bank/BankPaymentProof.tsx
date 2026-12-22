export const BankPaymentProof = ({
  amount,
  account,
  reference,
  onAmount,
  onAccount,
  onReference,
}: {
  amount: string;
  account: string;
  reference: string;
  onAmount: (value: string) => void;
  onAccount: (value: string) => void;
  onReference: (value: string) => void;
}) => (
  <>
    <label>
      Actual paid amount (INR){' '}
      <input
        value={amount}
        inputMode="decimal"
        onChange={(event) => onAmount(event.target.value)}
      />
    </label>
    <label>
      Paying account reference{' '}
      <input value={account} maxLength={120} onChange={(event) => onAccount(event.target.value)} />
    </label>
    <label>
      Bank transaction reference{' '}
      <input
        value={reference}
        maxLength={200}
        onChange={(event) => onReference(event.target.value)}
      />
    </label>
  </>
);
