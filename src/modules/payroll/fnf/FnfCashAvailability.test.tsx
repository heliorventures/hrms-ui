// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { FnfCaseWorkspace } from './FnfCaseWorkspace';

const permission = vi.hoisted(() => ({ cashSettle: true }));
vi.mock('./useFnfPermissions', () => ({
  useFnfPermissions: () => ({
    prepare: false,
    approve: false,
    recover: true,
    configure: false,
    cashSettle: permission.cashSettle,
  }),
}));
vi.mock('./useFnfCase', () => ({
  useFnfCase: () => ({
    data: {
      candidates: { stage: null },
      issued: {
        statement: {
          finalized: true,
          fnfId: 'fnf',
          employeeId: 'employee',
          separationId: 'separation',
          revision: 1,
          fingerprint: 'sealed',
        },
        cash: {
          liabilityId: 'liability',
          sourceVersion: 'source-revision',
          status: 'UNPAID',
          issuedMinor: 10000,
          outstandingMinor: 10000,
        },
      },
    },
    load: vi.fn(),
  }),
}));
vi.mock('./FnfCaseHeader', () => ({ FnfCaseHeader: () => null }));
vi.mock('./FnfStatementView', () => ({ FnfStatementView: () => null }));

afterEach(cleanup);
beforeEach(() => {
  permission.cashSettle = true;
});

it('offers cash evidence recording for an issued positive FNF with cash settlement authority', () => {
  render(
    <FnfCaseWorkspace
      client={new GraphQLClient('https://example.invalid/graphql')}
      separationId="separation"
    />
  );
  expect(screen.getByRole('button', { name: 'Record F&F cash payment' })).toBeTruthy();
});

it('does not offer cash recording with F&F recovery authority alone', () => {
  permission.cashSettle = false;
  render(
    <FnfCaseWorkspace
      client={new GraphQLClient('https://example.invalid/graphql')}
      separationId="separation"
    />
  );
  expect(screen.queryByRole('button', { name: 'Record F&F cash payment' })).toBeNull();
});
