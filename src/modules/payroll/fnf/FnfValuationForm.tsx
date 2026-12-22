import type { GraphQLClient } from 'graphql-request';
import { useMemo, useState } from 'react';

import {
  FnfValuationBasisDocument,
  ProposeFnfValuationDocument,
} from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import LoanFields from '../../loans/LoanFields';
import { yesNo, type LoanValues } from '../../loans/loanForm';

import { amount, type Candidates } from './fnfModel';
import { valuationFields } from './fnfValuationFields';
import { valuationExpectedRevision, valuationInput } from './fnfValuationInput';

export const FnfValuationForm = ({
  client,
  separationId,
  date,
  candidates,
  onSaved,
}: {
  client: GraphQLClient;
  separationId: string;
  date: string;
  candidates: Candidates;
  onSaved: () => Promise<void>;
}) => {
  const [values, setValues] = useState<LoanValues>({
    kind: 'LEAVE_ENCASHMENT',
    days: '0',
    waived: '0',
    taxable: '0',
    exempt: '0',
    withholding: '0',
    otherSetoff: 'no',
    loanSetoff: 'no',
  });
  const owner = useMemo(
    () => ({ client, separationId, date, values }),
    [client, separationId, date, values]
  );
  const scope = useAsyncScope(owner, Boolean(date));
  const [basis, setBasis] = useState<{ owner: typeof owner; grossMinor: number } | null>(null);
  const [feedback, setFeedback] = useState<{ owner: typeof owner; text: string } | null>(null);
  const [working, setWorking] = useState<typeof owner | null>(null);
  const currentBasis = basis?.owner === owner ? basis : null;
  const message = feedback?.owner === owner ? feedback.text : '';
  const busy = working === owner;
  const run = async (save: boolean) => {
    const request = scope.begin();
    if (!request) return;
    setWorking(owner);
    setFeedback(null);
    try {
      const input = valuationInput(values, separationId, date, currentBasis?.grossMinor);
      if (save) {
        if (!currentBasis)
          throw new Error('Preview the actual source basis before proposing a valuation.');
        await client.request(ProposeFnfValuationDocument, {
          input,
          expectedRevision: valuationExpectedRevision(values, candidates),
        });
        if (!request.isCurrent()) return;
        setFeedback({
          owner,
          text: 'Valuation proposed. A distinct authorized reviewer must approve its exact source and tax assessment.',
        });
        await onSaved();
      } else {
        const result = await client.request<{ fnfValuationBasis: { grossMinor: number } }>(
          FnfValuationBasisDocument,
          { input }
        );
        if (request.isCurrent())
          setBasis({ owner, grossMinor: result.fnfValuationBasis.grossMinor });
      }
    } catch (cause) {
      if (request.isCurrent()) setFeedback({ owner, text: graphQlUserMessage(cause) });
    } finally {
      if (request.isCurrent()) setWorking(null);
      request.release();
    }
  };
  return (
    <Card title="Propose an actual benefit or recovery valuation">
      <p>
        Leave and notice amounts derive from the selected issued salary, actual entitlement and
        employment terms. Gratuity, bonus and other source assessments require explicit eligibility,
        formula and document evidence, including resolved zero amounts.
      </p>
      <LoanFields
        fields={[
          ...valuationFields(values, candidates),
          {
            key: 'otherSetoff',
            label: 'Permit other recovery from this payment under effective policy',
            options: yesNo,
          },
          {
            key: 'loanSetoff',
            label: 'Permit Loan recovery from this payment under effective policy',
            options: yesNo,
          },
        ]}
        values={values}
        onChange={(key, value) => {
          setValues((current) => ({ ...current, [key]: value }));
          setBasis(null);
        }}
      />
      {currentBasis && (
        <p>
          Authoritative gross / recovery due: {amount(currentBasis.grossMinor)}. Resolve its tax
          assessment before proposal.
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <div className="flex gap-2">
        <Button disabled={busy || !date} onClick={() => void run(false)}>
          Preview actual basis
        </Button>
        <Button disabled={busy || !currentBasis} onClick={() => void run(true)}>
          Propose for independent approval
        </Button>
      </div>
    </Card>
  );
};
