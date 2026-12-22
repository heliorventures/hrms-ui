import type { GraphQLClient } from 'graphql-request';

import { useOwnerKey } from '../../../hooks/useOwnerKey';

import { canReadFnf } from './fnfAccess';
import { FnfCasesList } from './FnfCasesList';
import { FnfCaseWorkspace } from './FnfCaseWorkspace';
import { FnfCashWorkspace } from './FnfCashWorkspace';
import { FnfPolicyEditor } from './FnfPolicyEditor';
import { useFnfCases } from './useFnfCases';
import { useFnfPermissions } from './useFnfPermissions';

const FnfCompanyWorkspace = ({ client }: { client: GraphQLClient }) => {
  const permissions = useFnfPermissions();
  const canRead = canReadFnf(permissions);
  const cases = useFnfCases(client, canRead);
  if (!canRead && !permissions.configure && !permissions.cashSettle) return null;
  return (
    <div className="space-y-4">
      {permissions.configure && <FnfPolicyEditor client={client} />}
      {permissions.cashSettle && !canRead && <FnfCashWorkspace client={client} />}
      {canRead && <FnfCasesList state={cases} />}
      {cases.selected && canRead && (
        <FnfCaseWorkspace key={cases.selected} client={client} separationId={cases.selected} />
      )}
    </div>
  );
};

export const FnfWorkspace = ({ client }: { client: GraphQLClient }) => {
  const key = useOwnerKey(client);
  return <FnfCompanyWorkspace key={key} client={client} />;
};
