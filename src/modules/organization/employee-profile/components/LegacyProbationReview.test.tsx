// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { LegacyProbationReview } from './LegacyProbationReview';

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    can: (permission: string) => ['employee:probation_waive', 'leave:manage'].includes(permission),
  }),
}));
it('previews imported evidence and submits the reviewed exemption without inventing confirmation', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const legacy = {
    status: 'ACTIVE',
    classification: 'UNKNOWN',
    joiningDate: '2020-01-01',
    confirmationDate: null,
    provenance: 'UNKNOWN',
    revision: 2,
    eligible: true,
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ legacyProbationPreview: legacy })
    .mockResolvedValueOnce({ reviewLegacyProbation: true })
    .mockResolvedValueOnce({
      legacyProbationPreview: {
        ...legacy,
        classification: 'LEGACY_EXEMPT',
        revision: 3,
        eligible: false,
      },
    });
  Object.defineProperty(client, 'request', { value: request });
  render(<LegacyProbationReview client={client} employeeId="employee-1" />);
  await screen.findByText(/recorded confirmation: none/);
  expect(screen.getByText(/reviewed opening/)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Open leave accrual review' }).getAttribute('href')).toBe(
    '/admin/leave-settings?tab=balances'
  );
  fireEvent.change(screen.getByLabelText('Legacy review reason'), {
    target: { value: ' Documents reviewed ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Approve legacy exemption' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
  expect(request.mock.calls[1][1]).toEqual({
    input: { employeeId: 'employee-1', expectedRevision: 2, reason: 'Documents reviewed' },
  });
  expect(await screen.findByText(/classification: LEGACY_EXEMPT/)).toBeTruthy();
});
