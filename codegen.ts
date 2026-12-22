import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { CodegenConfig } from '@graphql-codegen/cli';

const __dirname = dirname(fileURLToPath(import.meta.url));

function gatewayUrlFromPublicConfig(): string {
  const path = join(__dirname, 'public', 'config.json');
  const raw = readFileSync(path, 'utf8');
  const j = JSON.parse(raw) as { gatewayUrl?: string };
  const u = j.gatewayUrl?.trim();
  if (!u) {
    throw new Error(`public/config.json must define a non-empty "gatewayUrl" (read from ${path})`);
  }
  return u.replace(/\/$/, '');
}

/**
 * Optional override when running codegen without the same tree (e.g. CI).
 * Use an empty/unset variable to always use `public/config.json` (PowerShell keeps env vars —
 * run `Remove-Item Env:CODEGEN_SCHEMA_URL` if a stale override breaks schema load).
 */
const schemaUrlOverride = process.env.CODEGEN_SCHEMA_URL?.trim();
const schemaPathOverride = process.env.CODEGEN_SCHEMA_PATH?.trim();
if (schemaUrlOverride && schemaPathOverride) {
  throw new Error('Set only one of CODEGEN_SCHEMA_URL and CODEGEN_SCHEMA_PATH.');
}
const schemaLocation = schemaPathOverride
  ? resolve(__dirname, schemaPathOverride)
  : schemaUrlOverride && schemaUrlOverride.length > 0
    ? schemaUrlOverride
    : gatewayUrlFromPublicConfig();
if (schemaUrlOverride && schemaUrlOverride.length > 0 && !/^https?:\/\//i.test(schemaUrlOverride)) {
  throw new Error(
    `CODEGEN_SCHEMA_URL must start with http:// or https:// (got "${schemaUrlOverride}"). Remove it to use gatewayUrl from public/config.json.`
  );
}

/** Local extensions support a development gateway that has not restarted yet. */
const schemaExtensions = [
  join(__dirname, 'src', 'api', 'schema-extensions', 'payroll-run.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'bank-payments.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'payroll-standard-components.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'payroll-unpaid-leave.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'tenant-import.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'tax-admin.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'backlog-catchup.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'hrms-rbac.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'hrms-timesheet-attendance.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'hrms-expense.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'hrms-notification.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'hrms-employee-profile.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'employee-export.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'employee-probation.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'leave-accrual.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'feedback-assets.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'feedback-leave.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'hrms-leave.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'comp-off.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'workplace-setup.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'performance-survey.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'hr-reports.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'prejoining.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'hrms-guidance.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'company-working-calendar.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'departments.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'loans.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'organization.graphql'),
  join(__dirname, 'src', 'api', 'schema-extensions', 'notification-email.graphql'),
];

// A source export is authoritative: extensions must not hide missing server fields.
const schema: CodegenConfig['schema'] = schemaPathOverride
  ? [schemaLocation]
  : [schemaLocation, ...schemaExtensions];

const config: CodegenConfig = {
  schema,
  // Tenant and operator operations share schema validation; callers retain their own JWT clients.
  documents: ['src/api/documents/**/*.graphql'],
  ignoreNoDocuments: true,
  generates: {
    'src/api/graphql/': {
      preset: 'client',
      config: {
        scalars: { ID: 'string', NaiveDate: 'string', NaiveTime: 'string', DateTime: 'string' },
      },
      presetConfig: {
        gqlTagName: 'graphql',
      },
    },
  },
};

export default config;
