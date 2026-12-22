# End-user HRMS feedback implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking. The user selected parallel agents; keep independent ownership and integrate shared contracts serially.

**Goal:** Deliver the eleven requested employee/admin improvements after preserving existing behavior and removing confirmed loan release blockers.

**Architecture:** Extend existing tenant-scoped Rust/GraphQL modules and React screens with forward Liquibase migrations. Preserve identifiers and historical financial/HR evidence. Share probation lifecycle semantics across accrual and reminders; keep attendance earning and asset acceptance as auditable domain actions.

**Tech Stack:** Rust workspace, SeaORM/PostgreSQL, async-graphql, React 18/TypeScript, existing GraphQL client generation, Liquibase, Vitest and existing Rust/database integration fixtures.

**Spec:** [Audit and proposed design](../specs/2026-12-15-end-user-feedback-design.md). The spec contains the status/evidence matrix for all eleven requests and proposed policy choices. Implementation of policy-dependent tasks requires those choices to be resolved.

## Global constraints

- Keep `feat/organization-cross-company-management` in all three repositories; no branch/worktree creation.
- Preserve existing `hrms-svc/Cargo.lock` changes and untracked UI department design/plan dated 2026-12-08.
- No automatic staging, commits, deployment, tenant data changes, or migration execution.
- Use native executables directly; no `rtk`, Dart, or Flutter commands.
- User owns tests, lint, typechecks, builds and runtime acceptance until explicitly delegated. Commands below are handoff commands, not checks already run.
- Use forward migrations; allocate unused numbers after current migration 0135 and coordinate the changelog/runtime grants.
- Server authorization, tenant boundaries, stable existing/imported codes and historical records apply to every task.
- New behavior is proposed until reviewed; the source audit does not certify production readiness.

## Review focus

1. Concurrent retries: no duplicate financial reports, credits, notifications, acceptances or generated codes; regression cases belong to tasks 1, 3, 6, 8, 9 and 10.
2. Historical/stale data: imports, legacy task arrays, old clients, unknown task codes and missing probation dates remain explicit and recoverable; tasks 2, 3, 7 and 8.
3. Tenant and role boundaries: employee/self access never grants HR export, another employee's acceptance or cross-company visibility; tasks 4, 5, 6 and 10.
4. Corrections after use: attendance edits, extended/reversed confirmation, renamed masters and returned assets preserve audit history; tasks 2, 6, 7, 8 and 10.
5. Batch/time boundaries: more than ten loans, more than 100 employees/projects, local midnight, overnight shifts and year changes cannot silently lose work; tasks 1, 2, 4, 8, 9 and 10.

## Parallel execution and dependencies

| Stream | Tasks | Dependency and ownership |
|---|---|---|
| Finance | 1 | Independent; loan/payroll/account-audit storage owner. Release priority. |
| Experience | 5 | Independent; auth/profile UI owner. |
| Catalogues | 2 then 3 | Shared generator/contracts first; all catalogue readers then table/edit UI. |
| Employee export | 4 | Independent; core HR CSV scope confirmed. |
| Assets | 6 | Shared asset migration and contracts for requests 8 and 9. |
| Probation | 7 then 8 and 9 | One lifecycle owner; accrual and reminders can split only after task 7 contract stabilizes. |
| Attendance earning | 10 | Shift thresholds confirmed; depends on final correction/expiry policy and attendance evidence contract. |
| Release review | 11 | All applicable tasks complete and user validation evidence supplied. |

Use available agent slots for independent domains. A dedicated GPT 6.1 sol summariser compresses execution/history evidence before coordinator/reviewer consumption. Give workers only their task, relevant symbols/files, constraints and interface contracts. Do not give them a whole repository or execution-history dump. One integration owner handles shared GraphQL generation, changelog includes and migration numbering to avoid conflicting writes. Do not rerun broad discovery or completed acceptance without new evidence.

### Task 1: Remove loan reconciliation release blockers (request 6)

**Files:**
- Modify `hrms-svc/crates/kabipay-payroll/src/services/loan_reconciliation.rs` and `src/fnf/worker.rs`.
- Modify `hrms-svc/crates/kabipay-loans/src/audit/{events,store}.rs`, `src/recovery.rs`, and public audit exports as needed.
- Create a forward migration for durable audit attempts/retry scheduling and invalid-event evidence; update entity/runtime grants only where the resulting contract requires it.
- Extend `hrms-svc/crates/kabipay-payroll/tests/loan_recovery.rs`, `hrms-svc/crates/kabipay-loans/tests/database.rs` and actual migration/runtime-grant fixtures.

**Interfaces:** Keep existing caller `reconcile_due(db: &DatabaseConnection, tenant: Uuid) -> KabiPayResult<()>`. Separate selection, per-account transaction, separately persisted failure state, and acknowledgment. Define a typed batch result internally with succeeded/failed/deferred counts; logs identify tenant/account/event safely without disclosing financial payloads. Failed financial work never shares a transaction with recording its failure.

- [ ] Add a failing integration case with more than ten due accounts and a permanent first-account inspection error. Assert healthy accounts commit across sweeps, the failure survives rollback, retry/backoff is durable, and selection progresses beyond the first ten.
- [ ] Add poison-event cases: missing/mismatched/overflow/nonnumeric revision, plus valid events for the same and another employee. Assert invalid evidence remains observable, no unchecked event is acknowledged, valid account audits persist, and healthy events continue.
- [ ] Define the recovery safety rule for known failed/stale audits and exercise it at commit/version validation. Add tests preserving legitimate initial funding, idempotent payroll retry, detected discrepancy blocking, and authorized correction recovery.
- [ ] Implement account transaction isolation, fair bounded retry, separate event acknowledgment and envelope validation/quarantine. Preserve current all-affected-accounts/version acknowledgment condition and employee financial locking.
- [ ] Add observable attempt count, oldest overdue age and last failure with a recovery procedure; distinguish account failure from tenant database outage. Verify worker registration/readiness and deployed grants in staging.
- [ ] Ask the user to run existing commands listed below plus the new regressions; inspect results and resolve failures before advancing loan readiness.

**Verification commands, from `hrms-svc` (not run):** `cargo test -p kabipay-loans-domain --offline`; `cargo test -p kabipay-loans --test ledger --offline`; `.\scripts\test-loans.ps1`; `.\scripts\test-loans.ps1 -Payroll`; `.\scripts\test-loans.ps1 -Exit`. The script uses disposable localhost Docker PostgreSQL and may require cached dependencies/images. It must not point at a tenant database.

**From `hrms-database`:** `npm run test:loan-scopes:integration`; `node --test tests/unit/migrations/employee-loans.test.cjs tests/unit/migrations/loan-schedule-anchor.test.cjs`; `py -3 tests/migrations/test_loan_reconciliation.py`; `py -3 tests/migrations/test_loan_exit_coordination.py`.

**From `hrms-ui`:** `npm test -- src/modules/loans/requestWorkflow.test.tsx src/modules/loans/paymentEditor.test.tsx src/modules/loans/fnfReviewSafety.test.tsx`.

**Acceptance:** request, approve, fund, repay/correct, payroll recover, FNF and reconcile using authorized staging roles; show receipts and balances, denied self-approval/cross-tenant operations, race/retry behavior and monitored worker progress. Source presence or unit tests alone do not close this task.

### Task 2: Server-owned master code allocation (request 11)

**Files:**
- Create `hrms-svc/crates/kabipay-common/src/master_code.rs` and export from its module root for pure normalization/candidate generation.
- Modify domain create services/resolvers in `kabipay-attendance/src/services/hrms_master_service.rs`, `kabipay-expense/src/services/expense_service.rs`, `kabipay-assets/src/services/asset_service.rs`, `kabipay-leave/src/services/leave_admin.rs`, `kabipay-employee/src/services/department_{service,repository}.rs`, and the discovered benefit/salary-component creation paths.
- Modify matching input DTOs, schema documents and generated clients; create forward constraints/index migrations only where current uniqueness is insufficient.
- Update UI create flows: `AdminHrTimesheetSettingsPage.tsx`, `components/ExpenseCategoryModal.tsx`, `hooks/useAdminExpenseCategories.ts`, `components/LeaveTypesSection.tsx`, `hooks/useAdminLeaveSettings.ts`, `departments/CreateDepartmentDialog.tsx`, `modules/workplace/assets/AssetCategoryModal.tsx`, `modules/workplace/benefitsSetup.tsx`, and salary component forms/callers.

**Interfaces:** Proposed shared `master_code_candidate(name: &str, ordinal: u32, max_chars: usize) -> KabiPayResult<String>` generates a candidate only; domain allocation remains transactional and tenant-scoped. Domain create APIs accept name with omitted code and return the saved stable identifier/code/name. Rename APIs accept existing identifier and name and leave code unchanged. Decide Unicode normalization per existing domain/database rules before freezing the helper; do not create competing Rust/PostgreSQL case authorities.

- [ ] Complete the business-master inventory, including dynamically configured forms. Record the backend writer and unique index for each. Preserve semantic built-ins and privileged import supplied-code contracts; distinguish unrelated employee/statutory/capability/routing identifiers.
- [ ] Add candidate and database collision regressions for whitespace, punctuation-only names, Unicode, maximum length, reserved suffix space, case variants, duplicate names, soft-deleted reservations and simultaneous creates.
- [ ] Implement server allocation with bounded retry only on the correct unique-constraint violation. Assert duplicate create cannot overwrite an existing master through the current code-keyed upsert.
- [ ] Remove manual business-master code inputs from create forms and validation; send name and domain settings. Show generated codes as secondary read-only metadata where useful. Name edits must retain code and all existing references.
- [ ] Update help/tours and client/schema artifacts through existing repo commands. Validate all inventoried callers, imports and semantic salary/leave policies before release.

**Acceptance:** create and rename each inventoried master without entering a code; concurrent duplicate names never overwrite one another; all existing/imported references remain stable. Use domain integration suites and `npm test -- src/modules/admin/hooks/useAdminExpenseCategories.test.tsx src/modules/admin/departments/DepartmentsPanel.test.tsx` as starting coverage, with new cases for every changed writer.

### Task 3: Project/task catalogue tables and safe name editing (request 10; depends on 2)

**Files:**
- Modify `hrms-svc/crates/kabipay-attendance/src/services/hrms_master_service.rs`, `src/resolvers/{types,query,mutation}.rs`, and task-catalogue validation.
- Create a focused catalogue compatibility module alongside `hrms_master_service.rs` if needed, rather than mixing format migration into attendance policy code.
- Modify `hrms-ui/src/api/documents/clientOperations.graphql`, `src/api/schema-extensions/hrms-timesheet-attendance.graphql` and generated clients.
- Extract project/task sections from `src/modules/admin/AdminHrTimesheetSettingsPage.tsx` into focused tables/dialogs/hooks.
- Modify `src/modules/attendance/components/TimesheetEntryForm.tsx`, `src/modules/timesheet/components/TimesheetCalendarCard.tsx`, `src/modules/timesheet/TimesheetPage.tsx`, and all discovered task-label consumers. Preserve `src/utils/timesheetDescription.ts` code encoding.

**Interfaces:** `TimesheetTaskOption { code: String, name: String }`; project/task list APIs return code/name with complete pagination. Create-by-name allocates code through task 2. Rename-by-existing-project/task-code changes name only. Decode both legacy JSON string arrays and versioned named items. Existing historical `[task:CODE]` stays unchanged.

- [ ] Add tests for legacy array decode, versioned roundtrip, concurrent per-project edits and old bulk-list writes. Define old-write rejection/adaptation so labels cannot be silently lost during mixed deployments.
- [ ] Stage an expand/contract release: deploy all compatible readers with new-format writing disabled, verify replicas/jobs/integrations, then enable writing. Retain legacy GraphQL code-list read adaptation. Verify rollback to the compatible reader version and block rollback to original string-only readers after new data exists unless a tested reverse conversion preserves names.
- [ ] Add paginated project and selected-project task tables: Name, optional system-code metadata, Edit name action. Include add, edit, cancel, busy/error/empty states and refresh after save. Listing must work for read-authorized users; edit uses existing manage authority.
- [ ] Add create/rename APIs, nonblank/length validation and tenant/project membership checks. Use stable codes; serialize read/modify/write of a per-project task catalogue.
- [ ] Update selectors, history/report labels and CSV output to display names with fallback for unknown historical codes. Rename a used task and confirm historical identity and notes are preserved.
- [ ] Verify more than 100 projects/tasks, case/Unicode input, save failures, read-only access and two administrators editing together. Add a focused `AdminHrTimesheetSettingsPage.test.tsx` plus service format/concurrency regressions; supply user commands once test paths exist.

**Acceptance:** a user sees the newly saved project/task in its table, corrects a typo with Edit name, and can select the corrected name in new entries while old entries and employee project assignments remain valid.

### Task 4: Complete, permission-aware employee export (request 1)

**Files:**
- Create a focused export service and resolver under `hrms-svc/crates/kabipay-employee/src/services/` and `src/resolvers/`, integrated with the existing employee access boundary.
- Modify `hrms-ui/src/modules/admin/AdminEmployeesPage.tsx` or the authorized employee directory toolbar, `src/api/documents/organizationEmployee.graphql`/dedicated export document, and generated employee client.
- Reuse repository CSV/export utilities where their authorization and escaping contracts fit. Add export-job storage only if chosen size/transport requires it.

**Interfaces:** The user selected all employees with permitted core HR fields in CSV. Freeze an explicit column manifest within that scope. A server export identifies tenant, requester, selected fields/filters/statuses and materializes all rows under one consistent database snapshot before publishing a complete download or bounded job status. Paginated cursors alone are insufficient for a snapshot; materialize/count once, then release the snapshot before user download. Recheck artifact download authority. A directory projection must not be reused as implicit permission to read private bundles.

- [ ] Define the permitted core HR column manifest, including email and employment status, using existing field authorities. Full related private-record bundles are outside the selected scope. Document the snapshot timestamp, filters and total rows in the completed export result.
- [ ] Add tests with more than 100 employees and more than one directory page, inactive employees, changing datasets, denied private fields, another tenant and CSV formula/newline/quote inputs.
- [ ] Implement complete consistent-snapshot materialization with the required employee read/export authority, field filtering, CSV encoding and observable failure/cancellation. Bound job memory, snapshot duration and artifact lifetime; abort explicitly rather than publishing partial data. Never report successful export for a truncated page.
- [ ] Add Download employee data with progress, useful filename, clear selected scope and retry/error feedback. Verify downloaded row counts and columns against a read-only staging query.

**Acceptance:** every permitted selected employee/record is present exactly once; no unauthorized field or tenant is included; spreadsheet cells cannot execute an exported text value as a formula. No automatic live export is part of implementation validation.

### Task 5: Password visibility and basic-profile email (requests 2 and 7)

**Files:** `hrms-ui/src/modules/auth/LoginPage.tsx`, its existing test, `src/modules/organization/employee-profile/components/SidebarProfile.tsx` or `tabs/OverviewTab.tsx`, model/authorized work-detail presentation only as needed.

**Interfaces:** reuse existing password state/input ref and authorized profile `email`; no identity mutation or broadened private profile fetch.

- [ ] Add an accessible `type="button"` toggle labeled Show password/Hide password, with state conveyed accessibly and no unintended form submission. Keep input identity, value, autocomplete and validation.
- [ ] Display Work Email in the basic profile with an explicit unavailable state and sensible long-address wrapping; preserve directory-only visibility rules. Do not silently edit linked login email.
- [ ] Extend focused UI tests for toggle value/focus/submission, masked initial state, email/null/long values and restricted viewers. Hand off `npm test -- src/modules/auth/LoginPage.test.tsx` plus the new profile test path. Review in the actual login/profile routes after user validation.

**Acceptance:** users can inspect and re-hide a password without losing input, authenticate through the same flow, and see permitted Work Email without opening Personal Info.

### Task 6: Asset acceptance and configuration details (requests 8 and 9)

**Files:**
- Add forward asset migration and update `hrms-svc/crates/kabipay-db-entities/src/tenant/d0022_assets/` mappings.
- Modify `kabipay-assets/src/resolvers/{types,query,mutation}.rs` and `src/services/asset_service.rs`; isolate acceptance command logic into a focused module if needed.
- Modify `hrms-ui/src/api/documents/assets.graphql`, generated contracts, `src/modules/workplace/assets/{assetTypes,assetValidation}.ts`, `AssetModal.tsx`, `AssetInventorySection.tsx`, `AssetAllocationsSection.tsx`, and `useAssetsWorkspace.ts`.
- Wire a reachable employee self-service assets presentation/action through the appropriate existing route/permission boundary; an HR-only table is insufficient.

**Interfaces:** proposed `acceptAssetAllocation(allocationId: ID!)` resolves actor employee from the authenticated tenant, never from a submitted employee ID. Return saved acceptance status, actor and timestamp. New nullable asset `configurationDetails` is proposed at max 4,000 characters; nullable/empty clearing semantics are explicit across update calls.

- [ ] Add acceptance concurrency/authorization regressions: wrong employee/tenant, duplicate click, stale allocation, return/reassign/retire races and historical acceptance after return.
- [ ] Add migration/backfill checks: existing assignments remain occupied, proposed existing-active acceptance is pending, and no record claims invented employee consent. Confirm this rollout with the design.
- [ ] Implement transactional acceptance against the current active allocation, preserving inventory occupancy and lifecycle locks. Add employee Accept and manager pending/accepted visibility.
- [ ] Add the plain-text configuration field end to end, including create/edit/detail/search/export contracts where applicable. Test multiline/Unicode roundtrip, null/clear, max length, escaped display and denied writes.
- [ ] Extend existing asset test files and lifecycle migration fixtures; give exact user commands for changed suites. Browser acceptance includes self-service route access without `assets:manage`.

**Acceptance:** only the current assignee accepts their assigned asset, retries are safe, administrators see evidence, and additional configuration survives create/edit/read/return without being confused with allocation remarks.

### Task 7: Maintainable probation dates and successful confirmation (prerequisite for 4 and 5)

**Files:** `hrms-svc/crates/kabipay-employee/src/services/{employee_service,imported_profile}.rs`, employee resolvers/types and lifecycle action modules discovered during implementation; `kabipay-tenant-import/src/employee_import.rs` for compatibility; employee/profile/create/edit GraphQL documents and corresponding authorized HR forms. Add forward fields/audit storage only if existing contracts cannot represent provenance/effective-date revisions.

**Interfaces:** use existing `probation_end_date` as planned date and investigate/reuse existing `confirmation_date` as successful effective date. Define an authorized `confirm probation` lifecycle command with employee ID, effective date, reason and expected revision, and a planned-date update/extension action. Return the revised employment record and audit identity. Do not introduce a second confirmation-date field.

- [ ] Inventory writers, import semantics, employment transitions and audit events. Define whether each imported confirmation date is authoritative, needs review, or is unknown. ACTIVE alone is not a confirmation event.
- [ ] Define treatment for hires without probation, extension, late entry, correction/reversal, imported history and employees already receiving leave. Obtain review before historical balance changes.
- [ ] Add date/authorization/version/provenance regressions and implement maintainable dates plus audited successful confirmation. Keep future planned end separate from success.
- [ ] Expose both dates appropriately to the downstream accrual/reminder services and HR UI. Validate that normal HR users can maintain the required data before enabling automation.

**Acceptance:** successful confirmation is a durable, authorized fact with an effective date; no reminder or accrual infers it solely from passing a date or generic ACTIVE status.

### Task 8: Confirmation-based, idempotent leave accrual (request 4; depends on 7)

**Files:** `hrms-svc/crates/kabipay-leave/src/services/{leave_admin,leave_service}.rs`, policy/resolver types and new focused accrual service/ledger adapter; existing accrual-log entity/migration as suitable; `hrms-ui/src/modules/admin/hooks/useAdminLeaveSettings.ts` and policy/balance components; tenant-maintenance registration if automatic accrual is enabled.

**Interfaces:** joining date and effective-dated leave policy determine eligible earned periods; successful confirmation from task 7 releases the accumulated eligible leave. The user requires June joining through September confirmation to include June, July, August and September. Ledger entitlement identity is stable per tenant/employee/leave type/period; calculation/confirmation revisions are provenance for versioned deltas, not a new entitlement identity that permits double credit. Post only the uncredited difference under the employee/balance lock, retaining manual adjustments, imported balances, carry, used and pending allocations.

- [ ] Apply the confirmed joining-date catch-up rule; resolve first partial joining-month, annual-entitlement/no-probation and cross-year carry/expiry treatment. Inspect imported/existing entitlement provenance, and show a read-only expected-difference preview before historical data reconciliation is approved.
- [ ] Add a monthly-policy fixture of 1.5 days: join June 1, remain on probation through August, confirm in September; expect zero released accrual before success and 6.0 eligible days released for June-September after confirmation. October adds 1.5, repeated September confirmation adds zero, and a later confirmation-record correction cannot create duplicate period credits. The 1.5 allowance is a test fixture, not a tenant-policy default.
- [ ] Add regressions for midmonth joining, first-day/year-end confirmation, late/imported/reversed confirmation, already imported probation entitlement, leap month, annual priority, tenant midnight, no-probation hires and concurrent workers. Late-recorded confirmation catches up eligible uncredited periods through the current period.
- [ ] Replace the absence of probation gating and UTC-date provisioning with successful-confirmation release and tenant dates, while retaining joining date as the earning basis. Annual entitlement cannot silently bypass the selected confirmation gate or duplicate monthly catch-up.
- [ ] Replace destructive recomputation with ledger deltas and preserve manual adjustments. Reconcile confirmation changes/reversal explicitly without erasing consumed leave or blindly adding accrual already represented in imported balances.
- [ ] Register bounded automatic runs if required by the reviewed behavior, with retries/failure visibility, and retain an authorized refresh/preview action. Verify existing accrual-log suitability before creating duplicate storage.
- [ ] Hand off `cargo test -p kabipay-leave monthly_accrual`, `cargo test -p kabipay-leave leave_working_dates` and new ledger integration cases, plus relevant UI tests. These existing filters do not by themselves prove new ledger behavior.

**Acceptance:** probation-period leave is unavailable before successful confirmation, then eligible leave from joining through confirmation is credited once. June-September includes four monthly periods under the example. Normal accrual continues afterward; reruns/corrections preserve legitimate imported balances, adjustments and allocations. Historical data changes require preview/review.

### Task 9: Upcoming probation-end notifications (request 5; depends on 7)

**Files:** `hrms-svc/crates/kabipay-notification/src/services/{automated_events,automation_settings}.rs`, notification types/resolvers; `kabipay-tenant-maintenance/src/{schedule_store,schedule}.rs`; admin automation UI/API; forward notification occurrence/config migration and delivery grants as needed.

**Interfaces:** explicit probation-end event and maintenance job consume planned-date revision, successful-confirmation state and tenant clock. Unique occurrence key: tenant/employee/planned-date revision/lead interval/channel or equivalent existing delivery identity. Proposed lead days/recipients in the spec remain unapproved.

- [ ] Confirm recipient/lead-day/channel choices and date-data readiness; missing planned dates produce a visible data-quality count, not guessed dates.
- [ ] Add cases for local-date boundaries, manager changes, extensions/early confirmation before send, duplicate workers, delivery failure/retry, deleted employees and tenant isolation.
- [ ] Implement event/config/job registration plus delivery using existing notification infrastructure. Recheck eligibility at dispatch and deduplicate durable occurrences. Use provider idempotency and receipts where supported; simulate a send-success/local-acknowledgment-failure window. Reconcile ambiguous receipt state before retry or surface unresolved delivery uncertainty explicitly if the provider cannot resolve it.
- [ ] Verify scheduler startup/readiness, deployed grants, monitored failure counts and actual staging delivery to authorized test recipients before enabling the automation for a tenant.

**Acceptance:** correct upcoming reminders have one durable occurrence per intended recipient/channel, and completed/extended probation suppresses stale pending sends. Provider-supported idempotency/reconciliation limits delivery duplicates; no unsupported exactly-once external delivery guarantee is claimed.

### Task 10: Attendance-derived automatic comp-off (request 3)

**Files:** `hrms-svc/crates/kabipay-leave/src/services/comp_off.rs` plus a focused automatic earning/reconciliation module; policy types/resolvers; attendance finalized/regularized evidence adapter in `kabipay-attendance`; common calendar interfaces; forward source-identity/credit-ledger migration and entity mapping; `hrms-ui/src/modules/admin/components/CompOffPolicyModal.tsx` and `compOffPolicyForm.ts` if configuration is exposed; tenant worker registration.

**Interfaces:** consume finalized attendance evidence with tenant, employee, business work date, worked minutes, calendar/shift policy and source revision. Automatic source identity deduplicates across manual approved claims for the same employee/date. Output immutable earning/compensating records with existing credit allocations preserved. Cross-service orchestration must not pretend separate databases share one transaction.

- [ ] Use the confirmed employee shift-based full/half-day thresholds. Resolve expiry anchor and manual/used-credit reconciliation. Immediate automatic credit is the requested behavior; no invented human approval stamp.
- [ ] Add cases for employee-specific weekly off, holiday/off overlap, ordinary weekend working day, office holidays, overnight shifts, open punches, insufficient/half/full time, regularization and changed calendar snapshots.
- [ ] Add concurrency/rerun cases with existing pending/approved manual claims, policy caps/expiry, overlapping evidence revisions and corrections after reservation/use. Define HR review for unrecoverable consumed-credit discrepancies.
- [ ] Implement authoritative calendar eligibility and finalized evidence collection, policy resolution, shared locking/caps, durable deduplication and auditable reconciliation. Replace the current claim-only source contract with explicit automatic source support through a forward migration.
- [ ] Wire bounded scheduled reconciliation/catch-up and notifications/history as appropriate; record progress and failed employee/date revisions so retries are visible and fair.
- [ ] Hand off `cargo test -p kabipay-leave comp_off`, `cargo test -p kabipay-attendance --test attendance_day_policy`, and new earning/migration integration cases. Validate real staging attendance finalization and correction rather than only helper calculations.

**Acceptance:** qualifying off-day work automatically earns the reviewed 0.5/1-unit credit once; nonqualifying work does not; manual claims cannot double earn; corrections retain valid balances and history.

### Task 11: Independent coverage review and same-branch deployment handoff

- [ ] Map every original request 1-11 to changed files, source review, user-supplied validation output and browser/staging acceptance. Explain any deferred decision or incomplete task explicitly.
- [ ] Have a fresh reviewer check domain contracts and the five Review focus cases. Confirm no generated schema/client drift or missing runtime grants/changelog entries.
- [ ] Inspect final `git status`/diff in all three repositories. Verify branch remains `feat/organization-cross-company-management`, existing unrelated changes are preserved, and only intended additions are present.
- [ ] Supply user-run repo checks: `npm run graphql:check`, `npm run lint`, `npm run build` in `hrms-ui`, and scoped Rust formatting/check/test commands appropriate to the actual changed crates. Do not claim a pass without current output.
- [ ] Provide migration order, rollout/configuration defaults, compatibility window, monitored jobs/loan backlog and rollback/data-reconciliation limits. No live database writes or deployment occur without the corresponding authorization.
- [ ] Leave all changes unstaged/uncommitted for user review. Production readiness remains pending until loan regressions, role/grant checks, migration validation and financial/browser journeys pass in the deployment environment.

## Audit execution record

Read-only branch/dirty-work inspection, scoped source searches and TypeScript AST extraction completed. Three parallel auditors covered employee/auth/assets, leave automation, and loans; the coordinator covered master codes/project/task management and rechecked key findings. No product source, database, generated client, dependency or deployment configuration was changed during the audit. No tests, lint, typechecks, builds or live financial operations were run.

A fresh design/coverage reviewer checked all eleven requests. Its findings on mixed-version catalogue readers, consistent export materialization and external notification delivery guarantees were incorporated. User replies confirmed core HR CSV, shift-based comp-off, and retrospective joining-date leave catch-up released upon successful confirmation. The original no-back-credit accrual alternatives are superseded.
