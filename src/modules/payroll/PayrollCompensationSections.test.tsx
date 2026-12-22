// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { SalaryComponentsSection } from './PayrollCompensationSections';

vi.mock('../../hooks/useGraphClient', () => ({ useGraphClient: () => ({ request: vi.fn() }) }));
afterEach(cleanup);
it('requests a name for creation and offers name editing for existing components', () => {
  render(
    <SalaryComponentsSection
      board={{
        employees: [],
        salaryStructures: [],
        salaryComponents: [
          {
            id: '1',
            name: 'Basic',
            code: 'BASIC',
            componentType: 'EARNING',
            isTaxable: true,
            isFixed: true,
            isActive: true,
          },
        ],
      }}
      busy={false}
      loading={false}
      componentForm={{ name: '', componentType: 'EARNING', isTaxable: true, isFixed: true }}
      onComponentFormChange={vi.fn()}
      onSubmit={vi.fn()}
      onRefresh={vi.fn().mockResolvedValue(undefined)}
    />
  );
  expect(screen.getByPlaceholderText('Custom component name')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Initialize standard payroll components' })
  ).toBeTruthy();
  expect(screen.queryByPlaceholderText('Code, e.g. BASIC')).toBeNull();
  expect(screen.getByRole('button', { name: 'Edit name' })).toBeTruthy();
});
