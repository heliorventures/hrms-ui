# End-user feedback implementation status

December 17 follow-up: the approved configurable-controls work supersedes the four-decimal accrual rule described below. Exact cumulative entitlement is now rounded down to whole/half days before posting; reviewed historical records require an explicit transition. See [the current controls checkpoint](2026-12-17-configurable-controls-status.md). Earlier validation below is historical evidence and does not certify the subsequent changes.

Branch: `feat/organization-cross-company-management` retained in UI, service, database and gateway repositories. No staging, commits, deployment or live data changes were performed. Existing unrelated changes were retained. Validation uses owned disposable databases only.

## Coverage

| Original request | Source changes |
|---|---|
| 1 Employee export | ALL-scoped core-HR CSV export, all non-deleted employees including inactive/terminated, single database snapshot, formula-safe cells, complete-or-error row/size limits, download action. |
| 2 Password visibility | Accessible show/hide control on the employee login page, retaining input value and form behavior. |
| 3 Automatic comp-off | Shift-based half/full-day evidence, authoritative holiday/weekly-off calendars, activation date, bounded scheduled reconciliation, shared manual/automatic caps and guards, protected consumed credits, HR review and audited retain action. |
| 4 Leave accrual | Successful confirmation releases joining-to-confirmation eligible periods once, including a prorated joining month. Period ledger, imported-opening review, audited corrections, historical-year processing and policy-limited carry-forward. |
| 5 Probation reminders | In-app HR/local-manager reminders in 30-day and 7-day windows, employee reminder at 7 days, durable deduplication and dispatch eligibility checks. Existing UNKNOWN/PROBATION records are included. |
| 6 Loans | Per-account audit transactions, durable fenced retry claims, malformed-event quarantine, revision-based event coverage, stale/failed reconciliation recovery guards and backlog visibility. Focused native financial suites passed; deployed acceptance remains separate. |
| 7 Basic profile email | Work email in the permitted basic-profile sidebar, with an unavailable fallback. |
| 8 Asset acceptance | Server-resolved assignee acceptance, active-allocation checks, ordered locks, idempotent evidence, pending existing assignments and retained history. Managers can switch to their own assigned assets. |
| 9 Asset configuration | Optional plain-text specifications, create/edit/clear/read/search, 4,000-character server/database limit and omission-safe older clients. |
| 10 Project/task management | Paginated catalogue tables, add and edit-name actions, stable codes/references, named selectors/calendar/export labels, compatible legacy readers and guarded named writes. |
| 11 Generated master codes | Name-based server allocation for projects/tasks, expense/travel categories, departments, asset categories, benefits, salary components and leave types. Existing codes remain stable on edits. Explicit standard payroll setup preserves built-in component identities. |

## Validation evidence

Joining-month clarification (2026-12-16): the user selected proportional credit for a mid-month joiner. Monthly allowance is prorated by inclusive calendar days employed from the joining date through month-end, rounded half-up once per period to the existing four-decimal storage precision. June 15 at 1.5 days/month earns 0.8 days for June; successful September confirmation releases 5.3 days for June–September once. Later months keep the existing full-month rule; this does not introduce an attendance/absence qualification or change annual entitlement. The same period amounts now drive previews, posting, reviewed baseline markers, corrections and prior-year carry validation. Reviewed baseline credits remain preserved.

Focused follow-up evidence: 74 leave unit tests passed (one existing ignored case), four fresh native accrual scenarios passed, and the dependent maintenance check passed. These reruns cover the existing full-month example, concurrent prorated release, preview/reconciliation, reviewed opening protection, October accrual, full-month capped carry and fractional December-to-January carry. Red/green evidence includes the former skipped month and an exact half-up midpoint defect found by independent review. See `.superpowers/sdd/end-user-feedback-20261215/proration-validation.md`.

Current evidence is consolidated in `.superpowers/sdd/end-user-feedback-20261215/final-validation-summary.md`. Original failed runs and subsequent corrections remain in the domain reports.

| Check | Result |
| --- | --- |
| Source contracts | All 20 Rust schema exports, hash-verified gateway composition, common generation and dedicated department/employee-export/leave-queue generation passed. Source exporters do not start services or connect to databases. |
| React | Production build, final no-emit typecheck and GraphQL caller check (1,114 production files) passed. Build emitted a chunk-size advisory. |
| Focused UI behavior | All 54 initial feature tests and all 39 later affected tests have passing evidence across corrected reruns. Batches overlap and must not be summed. Regressions include prototype-like legacy task keys and switching project while tasks load. |
| Focused lint | 80 TS/TSX paths: all 195 remaining diagnostics reproduce in actual HEAD (128 static, 66 type-aware, one existing root-config parser exclusion). No introduced or unresolved scoped finding remains. The earlier 1,646 whole-repository findings are a historical snapshot including subsequently fixed feature issues; a clean whole-repository lint pass is not claimed. |
| Rust units | Seven affected libraries: 589 passed, eight ignored. Maintenance: 22 passed, three ignored. Executable maintenance inventory: one passed. Relevant native tests ran separately below; unrelated environment-dependent tests remain ignored. |
| Loans/payroll/exit | Loan database 37/37; freshly compiled payroll recovery 25/25 native plus 3/3 calculation tests; exit finance 4/4 native passed. Exit used the current Cargo-built artifact with source/artifact freshness proof after fixture-only corrections. |
| Leave/assets | Accrual confirmation/carry 2/2 native; assets 28 unit plus one native authorization/idempotency/lifecycle-race test passed. Accrual uses the actual migrated tenant with triggers enabled; confirmation is an audited fixture SQL transition, not a GraphQL lifecycle call. |
| Catalogues/masters | Project/task concurrency and legacy-writer protection 1/1, department 10/10 and expense/leave/payroll master codes 5/5 native passed. |
| Comp-off snapshot/guard | Two native tests passed using current Cargo-validated artifacts with input/artifact freshness proofs. Later-source convergence is described below. |
| Native migrations | Ops 43 changesets; fresh tenant 285; repeat zero new; synthetic 0135-to-0143 upgrade 13 new (285 total). Native Liquibase logs were checked against fixture catalogs after restart. |
| Runtime column ACL | Actual migrated clone: 900 required columns, eight admitted statements, nine refused maintenance decisions, stable repeat and stale-plan refusal passed. This is not deployed ACL/RLS or all business-row proof. |
| Additional database checks | Runtime-grant suite ran 120 cases with four skips; focused feedback/department subsets, six SQL-block checks, eight migration XML parses and isolated notification/asset/comp-off SQL checks passed. |

All required local validation gates passed, including offline import/maintenance compilation and two consecutive runs of the formerly colliding fault-injector test (with no leftover objects). Guarded financial fixture generators now include actual management/RBAC/private-source schema and real provisioning lock/hash algorithms. The fixture uses a documented SECURITY INVOKER adapter; production provisioning/owner/isolation guards remain unchanged. Native authority, hash, lock-contention and privacy-fence preflights passed. The audit-injector test uses unique object names and normal cleanup for repeatability.

Checks use explicitly owned disposable fixtures. No staging, commits, deployment, repository environment changes or production data writes were performed. Temporary HEAD lint snapshots are preserved only in an ignored cache.

## Validation command reference

The following commands reproduce source generation from the checked-out Rust source. Exporters compile Rust and do not connect to a database or start a server. Each exporter uses a unique executable name to avoid Cargo example output collisions. From `hrms-svc`:

```powershell
.\scripts\export_feedback_schemas.ps1
```

From `hrms-gateway`, compose the hash-verified source exports with the gateway's stitcher:

```powershell
node --import tsx scripts/compose-source-schema.mts
```

Then from `hrms-ui` (restore any prior environment value after generation):

```powershell
$env:CODEGEN_SCHEMA_PATH = '../.codex-tmp/feedback-source-schemas/composed.graphql'
npm run codegen
node scripts/generate-departments-client.mjs --schema-path ../.codex-tmp/feedback-source-schemas/employee.graphql
node scripts/generate-employee-export-client.mjs --schema-path ../.codex-tmp/feedback-source-schemas/employee.graphql
node node_modules/typescript/bin/tsc -p tsconfig.build.json --noEmit
npm run lint
npm test -- src/modules/auth/LoginPage.test.tsx src/modules/admin/timesheetCatalog/TimesheetCatalogue.test.tsx src/modules/admin/components/LeaveAccrualReview.test.tsx src/modules/organization/employee-profile/components/ProbationManagement.test.tsx src/modules/workplace/AssetsPage.test.tsx src/modules/workplace/assets/assetValidation.test.ts src/modules/payroll/PayrollCompensationSections.test.tsx
npm run build
```

From `hrms-svc`, compile the affected packages and run their applicable unit and domain suites. Examples of focused commands:

```powershell
cargo check --offline -p kabipay-employee -p kabipay-attendance -p kabipay-leave -p kabipay-payroll -p kabipay-loans -p kabipay-assets -p kabipay-benefits -p kabipay-expense -p kabipay-notification -p kabipay-tenant-import -p kabipay-tenant-maintenance
cargo test --offline -p kabipay-common master_code
cargo test --offline -p kabipay-leave
cargo test --offline -p kabipay-tenant-maintenance
.\scripts\test-loans.ps1
.\scripts\test-loans.ps1 -Payroll
.\scripts\test-loans.ps1 -Exit
```

From `hrms-database`:

```powershell
py -3 -m unittest discover -s provisioning/runtime-grants/tests -p test_feedback_requirements.py
py -3 -m unittest discover -s provisioning/runtime-grants/tests -p test_department_requirements.py
node --test tests/unit/migrations/liquibase-sql-blocks.test.cjs
```

Owned PostgreSQL tests are ignored by default and require their documented disposable fixture launchers. Do not point them at tenant data. Domain reports under the task execution directory list the exact fixture tests, including asset races, code collisions, loan recovery/claim races and comp-off snapshot/guard races. Upgrade and effective-role acceptance must use an isolated staging database before deployment.

## Rollout and operating semantics

1. Review/apply migrations 0136–0143 and their exact runtime grants through the normal deployment process. Existing normalized-code collisions HALT the upgrade for reviewed resolution; no historical reference rewrite is included. Evidence-bearing migrations reject destructive rollback and require a forward correction.
2. Deploy all compatible attendance readers/writers with `HRMS_TIMESHEET_NAMED_TASK_WRITES` off. Verify old binaries/direct writers are absent before setting it to `true`; otherwise task add/rename intentionally returns a rollout message. Keep compatible rollback readers once named catalogues exist.
3. Classify historical probation data and review imported leave opening balances before automated new accrual. Existing ACTIVE/ON_LEAVE UNKNOWN employees retain their current balances; unmatched historical data is review-required rather than silently credited or erased.
4. Confirm the new maintenance jobs are admitted, entitled, progressing and observable under the actual maintenance login. Historical accrual cursor claims must be tested with concurrent workers, expiration and a one-connection pool.
5. Comp-off uses one consistent company snapshot and protects existing attendance segments. Later calendar, shift, policy or attendance changes are reconciled on later scans. A reduction touching reserved/used credit requires HR review. This is asynchronous reconciliation, not a guarantee that every source writer is serialized through the credit commit.
6. There is no existing authorized cross-company in-app manager-delivery mechanism. HR receives an explicit follow-up note and the occurrence stores `manager_delivery_review`; direct reminders go to eligible local managers and the employee. No external email delivery is claimed.

Remaining environment acceptance covers deployed credentials and scheduler configuration, browser role/tenant flows, historical accrual cursor concurrency/expiry with a one-connection pool, and the complete standard-payroll-setup-to-payroll workflow. Isolated checks above do not certify those deployment conditions.
