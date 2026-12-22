import { useState } from 'react';

import Button from '../../../components/common/Button';
import type { PayrollRegister } from '../taxProjectionTypes';

const heading = (code: string) => {
  const canonical: Record<string, string> = {
    'earning:STATUTORY_BONUS': 'Statutory Bonus',
    'earning:PERFORMANCE_BONUS': 'Performance Bonus',
    'earning:INCENTIVE': 'Incentives',
  };
  return canonical[code] ?? code.split('_').join(' ').replace(':', ' · ');
};

export const PayrollRegisterTable = ({
  register,
  onCorrect,
}: {
  register: PayrollRegister;
  onCorrect?: (employeeId: string) => void;
}) => {
  const [page, setPage] = useState(0);
  const rows = register.rows.slice(page * 25, (page + 1) * 25);
  return (
    <section aria-label="Detailed salary muster" className="space-y-2">
      <p className="text-sm">
        Stored salary muster · {register.period} · {register.currency} · revision{' '}
        {register.revision} · {register.total_count} employees. Employer contributions are shown
        separately. LWP is informational and already included in earned gross.
      </p>
      <div className="overflow-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr>
              <th className="p-2">Employee / code</th>
              <th className="p-2">Outcome</th>
              {register.columns.map((code) => (
                <th className="whitespace-nowrap p-2" key={code}>
                  {heading(code)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.employee_id} className="border-t">
                <td className="p-2">
                  {row.employee}
                  <details>
                    <summary>Source evidence / correction</summary>
                    <p>{row.reason}</p>
                    {onCorrect && (
                      <Button variant="outline" onClick={() => onCorrect(row.employee_id)}>
                        Correct monthly inputs
                      </Button>
                    )}
                    <pre className="max-h-48 overflow-auto whitespace-pre-wrap">
                      {JSON.stringify(row.evidence, null, 2)}
                    </pre>
                  </details>
                </td>
                <td className="p-2">{row.outcome}</td>
                {register.columns.map((code) => (
                  <td key={code} className="whitespace-nowrap p-2">
                    {row.values[code] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t font-semibold">
              <td className="p-2">Complete register totals</td>
              <td />
              {register.columns.map((code) => (
                <td key={code} className="p-2">
                  {register.totals[code] ?? '—'}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
          Previous employees
        </Button>
        <span>
          Showing {rows.length ? page * 25 + 1 : 0}–{page * 25 + rows.length} of{' '}
          {register.total_count}
        </span>
        <Button
          variant="outline"
          disabled={(page + 1) * 25 >= register.rows.length}
          onClick={() => setPage(page + 1)}
        >
          Next employees
        </Button>
      </div>
    </section>
  );
};
