// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import {
  RenameTimesheetProjectDocument,
  TimesheetProjectCatalogueDocument,
} from '../../../api/graphql/graphql';

import TimesheetCatalogue from './TimesheetCatalogue';

const fixture = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => fixture }));
afterEach(() => {
  cleanup();
  fixture.request.mockReset();
});

it('pages through the complete project list and renames by stable code', async () => {
  const rows = Array.from({ length: 101 }, (_, index) => ({
    code: `P${index}`,
    name: `Project ${index}`,
  }));
  fixture.request.mockImplementation(
    (document: unknown, vars: { offset?: number; code?: string; name?: string }) => {
      if (document === TimesheetProjectCatalogueDocument)
        return Promise.resolve({
          timesheetProjectCatalogue: rows.slice(vars.offset ?? 0, (vars.offset ?? 0) + 100),
        });
      if (document === RenameTimesheetProjectDocument) {
        const row = rows.find((item) => item.code === vars.code);
        if (!row || !vars.name) throw new Error('A rename requires an existing code and name.');
        row.name = vars.name;
        return Promise.resolve({ renameTimesheetProject: row });
      }
      throw new Error('unexpected operation');
    }
  );
  render(<TimesheetCatalogue kind="projects" canManage />);
  await screen.findByText('Project 0');
  fireEvent.click(screen.getAllByRole('button', { name: 'Edit name' })[0]);
  fireEvent.change(screen.getByLabelText('Edit name'), { target: { value: 'Corrected' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save name' }));
  await screen.findByText('Corrected');
  expect(fixture.request).toHaveBeenCalledWith(RenameTimesheetProjectDocument, {
    code: 'P0',
    name: 'Corrected',
  });
  await waitFor(() =>
    expect(fixture.request).toHaveBeenCalledWith(TimesheetProjectCatalogueDocument, {
      offset: 100,
      limit: 100,
    })
  );
});

it('shows rows to read-only users without editing controls', async () => {
  fixture.request.mockResolvedValue({
    timesheetProjectCatalogue: [{ code: 'P1', name: 'Read only' }],
  });
  render(<TimesheetCatalogue kind="projects" canManage={false} />);
  await screen.findByText('Read only');
  expect(screen.queryByRole('button', { name: 'Edit name' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
});
