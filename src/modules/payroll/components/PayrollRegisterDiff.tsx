import type { PayrollRegister } from '../taxProjectionTypes';

export const PayrollRegisterDiff = ({
  before,
  after,
}: {
  before: PayrollRegister;
  after: PayrollRegister;
}) => {
  const prior = new Map(before.rows.map((row) => [row.employee_id, row]));
  const changes = after.rows.flatMap((row) => {
    const old = prior.get(row.employee_id);
    const fields = new Set([...Object.keys(old?.values ?? {}), ...Object.keys(row.values)]);
    return [...fields]
      .filter((key) => old?.values[key] !== row.values[key])
      .map((key) => ({
        id: `${row.employee_id}:${key}`,
        employee: row.employee,
        key,
        before: old?.values[key] ?? '—',
        after: row.values[key] ?? '—',
      }));
  });
  const remaining = new Set(after.rows.map((row) => row.employee_id));
  for (const row of before.rows) {
    if (!remaining.has(row.employee_id))
      changes.push({
        id: `${row.employee_id}:roster`,
        employee: row.employee,
        key: 'Roster',
        before: row.outcome,
        after: 'Removed from this draft',
      });
  }
  return (
    <details className="rounded border p-3">
      <summary>
        Changes from revision {before.revision} to {after.revision}: {changes.length} component or
        total values
      </summary>
      <ul className="max-h-64 overflow-auto text-sm">
        {changes.map((change) => (
          <li key={change.id}>
            {change.employee} · {change.key}: {change.before} → {change.after}
          </li>
        ))}
      </ul>
    </details>
  );
};
