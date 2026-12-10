// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import EmployeeDepartmentPicker from './EmployeeDepartmentPicker';

vi.mock('../useCompanyResource', () => ({
  useCompanyResource: (
    _document: unknown,
    variables: { page: { page: number }; search: string | null }
  ) => {
    const { page } = variables.page;
    const name = variables.search || (page === 1 ? 'Finance' : 'Research');
    return {
      loading: false,
      reload: vi.fn(),
      data: {
        employeeDepartmentReferences: {
          nodes: [{ id: name, name, code: name.toUpperCase() }],
          pageInfo: {
            totalCount: 101,
            totalPages: 5,
            currentPage: page,
            perPage: 25,
            hasNextPage: page < 5,
            hasPrevPage: page > 1,
          },
        },
      },
    };
  },
}));

afterEach(cleanup);

const Form = () => {
  const [value, setValue] = useState('');
  return <EmployeeDepartmentPicker value={value} onChange={setValue} />;
};

it('keeps a chosen department when paging and finds departments beyond the first page', () => {
  render(<Form />);
  fireEvent.change(screen.getByLabelText('Department'), { target: { value: 'Finance' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByLabelText<HTMLSelectElement>('Department').value).toBe('Finance');
  fireEvent.change(screen.getByLabelText('Department'), { target: { value: 'Research' } });
  expect(screen.getByLabelText<HTMLSelectElement>('Department').value).toBe('Research');
  fireEvent.change(screen.getByLabelText('Find department'), { target: { value: 'Zulu' } });
  expect(screen.getByRole('option', { name: 'Zulu (ZULU)' })).toBeTruthy();
  expect(screen.getByLabelText<HTMLSelectElement>('Department').value).toBe('Research');
});
