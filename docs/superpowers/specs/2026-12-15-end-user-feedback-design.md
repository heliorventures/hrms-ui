# End-user HRMS feedback: audit and proposed design

Date: 2026-12-15. Scope: the eleven requests supplied in chat. This is a source audit and proposed design, not evidence of production acceptance.

## Intent and constraints

Make routine HR tasks easier for employees and administrators, automate policy-based credits, and identify loan release blockers before deploying the existing branch.

- Keep `feat/organization-cross-company-management` in `hrms-ui`, `hrms-svc`, and `hrms-database`. Do not create another branch or worktree.
- Preserve the existing service `Cargo.lock` modification and untracked UI department design/plan dated 2026-12-08.
- No automatic staging, commits, deployment, tenant data changes, or migration execution.
- Use native executables directly; no `rtk`, Dart, or Flutter commands.
- Tests, lint, typechecks, builds, and runtime acceptance remain user-owned until explicitly delegated. None ran during this audit.
- Source inspection used scoped searches, selected excerpts, and TypeScript AST declaration extraction. Parallel reviewers inspected separate domains; a dedicated GPT 6.1 sol summariser handles execution/history handoffs.

## Current implementation: all eleven requests

Paths below are relative to `D:/work/heliorventures`. Line references identify the inspected source snapshot.

| ID | Request | Source-audit status | Evidence and gap |
|---|---|---|---|
| 1 | Download all employee data | Partial reporting; requested export missing | `hrms-ui/src/modules/reports/reportCatalog.ts:68` and `ReportResult.tsx:83` provide a date-filtered employee joiners/exits CSV. It is not a complete employee export. The admin employee list requests 100 rows (`modules/admin/AdminEmployeesPage.tsx:61`); directory data is paginated (`api/documents/organizationEmployee.graphql:16`). Full private records are separate collections in that document, starting at line 89. |
| 2 | Show/hide login password | Missing | `hrms-ui/src/modules/auth/LoginPage.tsx:171` hardcodes `type="password"` without a visibility control. |
| 3 | Automatic comp-off for holiday/scheduled weekly-off work | Partial: manual claims and approval exist | `hrms-ui/src/modules/leave/compOffDocuments.ts:5`; `hrms-svc/crates/kabipay-leave/src/services/comp_off.rs:172` creates employee-submitted pending claims; approval credits units at line 185. The traced earning path does not derive eligibility from attendance. `hrms-database/changelog/migrations/0078_comp_off/comp_off.xml:74` requires a unique non-null claim for every credit. |
| 4 | Accrual after successful probation | Missing eligibility rule; accrual machinery exists | `hrms-svc/crates/kabipay-leave/src/services/leave_admin.rs:243` calculates monthly eligibility from joining date. Annual entitlement takes precedence at line 277. Provisioning uses UTC date and rewrites entitlement in `leave_service.rs:1892` and `:1920`. An imported `employee.confirmation_date` already exists; see migration `0092_tenant_import_tracking/tenant_import_tracking.xml:7` and `kabipay-tenant-import/src/employee_import.rs:118`. Reuse requires lifecycle/provenance review. |
| 5 | Upcoming probation-end notifications | Missing | Planned `probation_end_date` exists at `hrms-database/changelog/migrations/0007_employee_core/employee_core.xml:31`, but no normal management flow was identified. `kabipay-notification/src/services/automated_events.rs:18` supports birthdays/anniversaries. `kabipay-tenant-maintenance/src/schedule.rs:274` registers celebrations, not probation reminders. |
| 6 | Production-ready loan management | Substantial implementation; confirmed source-level release blocker | `hrms-svc/crates/kabipay-payroll/src/services/loan_reconciliation.rs:61` processes ten accounts and event acknowledgments in one transaction. An account error rolls back earlier audits and the ordered batch can repeat indefinitely. Readiness cannot be certified from source alone. Details below. |
| 7 | Email in basic employee profile | Partial: available in another section | `hrms-ui/src/modules/profile/ProfileSettingsPage.tsx:180` embeds `EmployeeProfileShell`. The active shell defaults to Overview (`modules/organization/employee-profile/EmployeeProfileShell.tsx:40`). Overview/sidebar omit email; Personal Info shows read-only Work Email (`tabs/PersonalInfoTab.tsx:267`), mapped from the linked account. Directory-only access has a different, restricted view. |
| 8 | Employee acknowledgment/acceptance of assets | Missing | `kabipay-assets/src/resolvers/types.rs:93` has assignment/return fields, no acceptance. `services/asset_service.rs:781` locks and immediately assigns an asset as ACTIVE/ASSIGNED. Self asset reads exist, but assignment/return mutations require `assets:manage` (`resolvers/mutation.rs:46`). |
| 9 | Additional asset configuration/specifications | Missing | `hrms-ui/src/modules/workplace/assets/AssetModal.tsx:123`, asset inputs in `kabipay-assets/src/resolvers/types.rs:224`, and migration `0022_assets/assets.xml:35` have no dedicated configuration field. Assignment condition and return remarks serve different purposes. |
| 10 | Project/task tables and name editing | Missing UI; project rename primitive partly exists | `hrms-ui/src/modules/admin/AdminHrTimesheetSettingsPage.tsx:138` saves a project and reloads a selector, not a table. Projects require manually entered code (`:288`). Tasks are a textarea of codes (`:329`). `kabipay-attendance/src/resolvers/mutation.rs:606` updates project value by its existing code; `:633` replaces a JSON string array of tasks. |
| 11 | Generate master codes from names | Missing in inspected business-master create flows | Manual inputs found in project/task settings, expense categories (`modules/admin/components/ExpenseCategoryModal.tsx:36`), asset categories (`modules/workplace/assets/AssetCategoryModal.tsx:61`), leave types (`modules/admin/components/LeaveTypesSection.tsx:85`), benefit types (`modules/workplace/benefitsSetup.tsx:173`), departments (`modules/admin/departments/CreateDepartmentDialog.tsx:51`), and salary components (`modules/payroll/PayrollCompensationSections.tsx:44`). Complete the named inventory before implementation; do not equate employee identifiers, statutory codes, role capabilities, or tenant routing keys with generated business-master codes. |

## Architecture and approaches

**Recommended architect's choice:** extend the existing tenant-scoped Rust services, GraphQL contracts, React screens, and Liquibase migrations. Keep existing identifiers stable. Add narrow services for earning, accrual, reminders, export, and code allocation rather than expanding large resolvers with unrelated logic.

Alternatives considered: UI-only convenience changes would not provide authoritative automatic credits, safe code uniqueness, or asset acceptance authorization. Replacing the modules with a generic workflow/master framework would enlarge the deployment and migration risk without being necessary for these requests. Neither is recommended.

### Employee and authentication experience (1, 2, 7)

- Add an accessible show/hide button beside the existing login password input. Keep its value, label, autocomplete, validation, and submit path intact. Visibility resets when the screen is recreated.
- Show the existing authorized Work Email in the basic Overview/sidebar presentation. This request is display-only; changing login identity requires its existing identity-management flow. Do not fetch private profile data for directory-only viewers merely to display email.
- Add an employee-export action backed by an explicitly authorized server export, not a download of the visible page. The user selected all employees with permitted core HR fields in CSV. Include status explicitly; full bank/identity/education/history bundles are outside the selected export scope.
- Materialize the selected rows and column manifest under one consistent database snapshot before publishing the download. Pagination alone is not snapshot consistency. For a large asynchronous export, release the snapshot after bounded materialization, persist count/completeness evidence, and authorize the artifact download again. Cancel explicitly if resource limits prevent a complete export.
- Enforce tenant and employee-field permissions on the server, escape CSV cells including spreadsheet formulas, and surface export failure rather than silently truncating. Keep all status/filter choices explicit. Large exports should use a bounded export job/download contract if the measured data size requires it.

### Attendance earning (3)

Automatically credit qualifying finalized work on a holiday or that employee's scheduled weekly off; do not use a generic Saturday/Sunday rule. Use authoritative employee calendar snapshots and the tenant business clock. A holiday overlapping a weekly off earns only once for that date.

Add durable earning-source identity, policy provenance, units, and attendance revision to the existing comp-off model. Automatic and manually approved earnings must share a per-employee/date cap, lock and deduplication boundary. Do not fabricate a human approver to satisfy the existing approved-claim constraint.

Use repeatable reconciliation rather than a one-time punch-out side effect. The user selected each employee's shift-based full-day/half-day attendance thresholds. A correction must produce an auditable compensating entry. If credit has been used or reserved, preserve allocations and route the discrepancy for HR review instead of deleting history or creating an invalid balance. Reuse existing policy precedence, caps, and validity rules; record the earning basis.

### Probation lifecycle, accrual, reminders (4, 5)

Use separate concepts: planned probation end and successful confirmation effective date. Date passage or ACTIVE status is insufficient proof of success. First establish the existing imported `confirmation_date` semantics and make it maintainable through an authorized, audited HR lifecycle action; avoid adding a duplicate confirmation field. Preserve imported provenance and handle employees hired without probation explicitly.

**User-confirmed accrual rule:** successful confirmation releases the eligible leave accumulated from joining, including the probation period, through the confirmation month. An employee joining in June and confirmed in September receives the policy-allowed June, July, August and September credits after confirmation. No probation-period balance becomes available before successful confirmation. After catch-up, normal policy-based accrual continues.

Use joining/period dates to calculate the earned amount, successful confirmation as the release gate, the tenant business date, and effective-dated applicable leave policies. Do not move the accrual start to September or the next month. The four-month example is explicit; midmonth proration, annual-policy calculation, and cross-year expiry/carry treatment need the reviewed policy contract. Late recording of a confirmation must catch up all eligible uncredited periods through the current accrual period, without duplicating periods already posted.

Calculate ledger deltas so imported/preexisting balances, manual adjustments, used/pending leave, and carry-forward survive catch-up and reruns. A stable entitlement-period identity must not include a mutable confirmation/policy revision in a way that permits double credit; revisions are calculation provenance and compensating deltas. Reuse the accrual-log table if its contract supports this; do not overwrite the entire entitlement. Preview any historical reconciliation and avoid blindly adding catch-up to already imported entitlement. Specify annual entitlement treatment rather than leaving the existing annual-priority branch as a bypass.

Reminders reuse notification delivery and tenant-maintenance scheduling, with an explicit new event type and job. Proposed defaults for review: HR and direct manager receive reminders 30 and 7 days before planned end; employee receives the 7-day reminder. Missing dates are excluded and surfaced as a data-quality issue. Occurrence identity includes tenant, employee, planned-date revision and lead interval. Revalidate confirmed/extended/deleted employment before delivery. Guarantee durable occurrence deduplication; use provider idempotency keys and delivery receipts where supported. For a timeout after an external send, reconcile the provider receipt before retry; if the provider cannot resolve an ambiguous send, surface that uncertainty rather than claiming exactly-once delivery. Neither lead days nor recipients are approved business policy yet.

### Assets (8, 9)

Keep inventory occupancy separate from employee acceptance: assignment still reserves the physical asset immediately. Add allocation-bound pending/accepted status, authenticated accepting employee/user, and server timestamp. Acceptance requires the current assignee, same tenant, and a current active allocation. Repeat acceptance is idempotent; returned, retired, or reassigned allocations cannot be newly accepted. Preserve acceptance on the historical allocation after return.

Proposed rollout: existing active allocations become pending acceptance, with no fabricated historical acceptance. Administrators see pending/accepted in allocation history, and employees get a reachable self-service assets list/action even when they cannot manage inventory. No new rejection/approval workflow is included in this request.

Add nullable `configuration_details` text to the asset record, proposed maximum 4,000 characters. Carry it through database/entity/service/API/form/list/detail/export contracts. Render as plain text; allow clearing. Allocation notes remain separate. The limit and existing-allocation rollout are architect proposals for review.

### Catalogues and automatic master codes (10, 11)

Generate authoritative codes on the server when creating business masters from a name. Keep a shared pure name-normalization/candidate function, with domain-specific transactional allocation against each table's real unique index. Respect each domain's length/case rules and the department database's uppercase authority. Handle whitespace, punctuation, Unicode names, empty normalized output, truncation, duplicate names, and concurrent collisions without asking a user to invent a code. Reserve suffix space before truncation; retry only uniqueness conflicts with a bounded attempt count and return an actionable error if exhausted.

Preserve every existing/imported code; name edits never regenerate it. Retain an explicitly privileged import/integration path for supplied codes where existing callers require it. Built-in semantic salary/leave codes must retain their meanings; new user-defined masters can be generated without rewriting formula or policy references.

Projects already have stable `master_data.data_key` codes and names in `value`. Add create-by-name and rename-by-existing-code contracts. List/search/paginate projects in a table with Edit name. Avoid the current silent 100-row list boundary.

Task codes currently serve both identity and label and are embedded in historical descriptions (`hrms-ui/src/utils/timesheetDescription.ts:1`). Introduce a typed task catalogue with stable code and separate name. Recommended storage: versioned `{ code, name }` items in the existing per-project master row, decoded alongside legacy string arrays and normalized on write under the same project lock. Backfill labels from legacy codes, without rewriting historical entries. Update all task readers, selectors, reports and exports to resolve labels while preserving codes and unknown historical values. A stale bulk-list client must not overwrite the new format: reject that old write or adapt it explicitly without dropping names.

Use an expand/contract rollout: first deploy legacy-and-new readers with new-format writes disabled. Verify every service replica, maintenance job and integration reader is compatible before enabling the writer. After new-format data exists, rollback must target that compatible reader release; rolling back to the original string-only reader is unsafe without an explicitly verified reverse data conversion that preserves the new labels. Keep the existing GraphQL string-list read API as an adapter returning codes during the compatibility window.

Display name and Edit action are the primary table columns; system codes can be secondary read-only metadata. Use the application's existing table, dialog, permissions, empty/error/loading states and feedback patterns.

## Loan production-readiness assessment (6)

### Confirmed source-level blocker L1: reconciliation batch isolation and fairness

`hrms-svc/crates/kabipay-payroll/src/services/loan_reconciliation.rs:61-71` opens one transaction for up to ten due loans, all audits, and event acknowledgment. An error returns before commit. `kabipay-loans/src/audit/events.rs:14-22` orders by previous check then account ID, so persistent errors can repeatedly roll back the same batch. `kabipay-payroll/src/fnf/worker.rs:59-67` retries every 30 seconds and emits a generic warning.

Give each account its own transaction, persist account-specific failure/attempt state separately from failed financial work, and use durable retry/backoff with fair selection so failed accounts do not occupy the first batch indefinitely. A tenant-wide connection failure must not be mistaken for a completed account audit. Keep event acknowledgments in a separate transaction and require all affected accounts to have matching verified versions. Persist failure visibility and alertable backlog age. Do not treat account isolation alone as the complete fix.

The recovery guard currently checks recorded `blocked` statuses (`kabipay-loans/src/recovery.rs:127`). Decide and encode eligibility for known audit failure/staleness at recovery commit, with clear domain errors. Preserve legitimate initial funding before a first scheduled check; do not impose a blanket rule that every new loan needs a previous audit. Exercise existing correction/override authority rather than adding an unreviewed bypass.

### Conditional hardening L2: malformed private outbox events

`kabipay-loans/src/audit/events.rs:40` casts JSON revision text to bigint. A malformed or overflowing revision can abort acknowledgment and, currently, the whole account batch. The normal writer produces numeric revisions (`repository.rs:163`), so this is a corruption/other-writer scenario, not a confirmed public API exploit. Validate event envelopes at creation, safely classify invalid existing envelopes, preserve/quarantine them with evidence, alert, and continue valid events. Keep one bad event from suppressing successful audits or acknowledging unchecked work.

### Existing controls inspected; runtime proof still required

| Area | Source anchors in `hrms-svc/crates` | What source supports |
|---|---|---|
| Request/approval | `kabipay-loans/src/lifecycle.rs:151`, `:236`, `:280`; `workflow.rs:83`; shared `workflow_approval.rs:27` | Policy, exposure, version, current-step scope and self-approval controls exist. |
| Disbursement | `kabipay-payroll/src/loans/funding.rs:36`; `kabipay-loans/src/payments.rs:101` | Retry handling, HR status/lock checks, funding ceiling and account/employee state checks exist. |
| Repayment/corrections | `kabipay-loans/src/payments.rs:192`; `reconciliation.rs:36`; `correction.rs:13` | Debt/excess allocation, replay preview and versioned correction controls exist; posted data has append-only database protections. |
| Payroll | `kabipay-loans/src/recovery.rs:226`, `:412`; `kabipay-payroll/src/services/payroll_finalize.rs:39`, `:103` | Quotes/caps/fingerprints and caller-owned atomic loan/payroll persistence exist. |
| Idempotency | `kabipay-loans/src/service.rs:236`; database migration `0103_employee_loans/employee_loans.xml:312` | Actor/key/request hash and source uniqueness controls exist. |
| Exit/FNF | `kabipay-loans/src/exit_authorization.rs:145`, `:202`; `exit_servicing.rs:35`; payroll `fnf/coordination.rs:130` | Reviewed exposure fingerprint, HR reconciliation and arrangement/transaction paths exist. |
| Tenant/RBAC | `kabipay-loans/src/permissions.rs:51`; `access.rs:24`; migration 0103 composite FKs | Tenant, issuer, exact scope, employee access and relational boundaries exist. |
| UI | `hrms-ui/src/routes/loanRouteConfig.tsx:9`; `modules/loans/MyLoansPage.tsx:28`; `useLoanAdministration.tsx:54` | Self request/display and permission-gated company administration have reachable route definitions. |

These checks do not prove all remaining bugs are absent. Migration application, runtime grants, browser journeys, worker startup/readiness, financial integration cases, reversals, and release-environment monitoring must be verified before calling the module production-ready.

## Confirmed choices and remaining policy review

The user selected core HR employee CSV export and each employee's shift-based comp-off thresholds. The user explicitly corrected the initial accrual alternatives: after confirmation, credit the eligible leave accumulated since joining, including probation months. June joining through September confirmation includes all four months, subject to the policy allowance. These choices supersede the original no-back-credit alternatives.

Remaining design proposals requiring review: probation reminder lead days/recipients; automatic-credit expiry anchor; existing manual-claim and consumed-credit correction policy; first partial joining-month calculation; annual entitlement and cross-year carry/expiry during confirmation catch-up; no-probation employee eligibility; treatment of imported balances that may already contain probation accrual; asset text limit and existing-allocation acceptance rollout. Confirmation edits/reversal must reconcile by delta under an audited action; no historical balance write is authorized by this document. Resolve the applicable policies before affected code/data changes.

## Delivery order and acceptance boundary

1. Repair and validate loan reconciliation isolation/fairness and event failure handling.
2. Independently deliver password visibility and basic-profile email placement.
3. Parallel domain streams: core HR CSV export; assets; master codes plus project/task management; probation lifecycle followed by joining-date catch-up on confirmation and reminders; attendance-derived comp-off with shift thresholds.
4. Serialize shared schema/client generation and migration-number allocation. Current migrations already reach 0135; choose new unused forward numbers at implementation time.
5. Validate with user-run focused suites, disposable migration/integration fixtures, then authorized staging/browser acceptance. Deploy only the retained branch after review; this audit performs no deployment.

## Independent design review

A fresh builder/coverage reviewer confirmed that all eleven requests are mapped. The review identified mixed-version task readers, consistent export snapshots and ambiguous external notification delivery as implementation risks; the design and plan now include explicit controls for each. Financial and leave policy choices above remain review gates, not assumed approvals.
