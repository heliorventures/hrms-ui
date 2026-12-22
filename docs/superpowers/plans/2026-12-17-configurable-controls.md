# Configurable HRMS Controls Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved payroll, employee, day-value, session and adoption controls without replacing existing financial engines.

**Architecture:** Extend existing tenant services, immutable reviews, posting ledgers and workflow infrastructure. Coordinate source-to-payable allocations separately from cash settlement. Independent subsystems use focused child plans; root owns shared migration ordering, API generation and integration.

**Tech Stack:** Rust, SeaORM/PostgreSQL, Liquibase, React/TypeScript, GraphQL, existing Playwright demo recorder.

**Spec:** `../specs/2026-12-17-configurable-payroll-employee-controls-design.md` (approved 17 December 2026).

## Global Constraints

- Keep `feat/organization-cross-company-management` in every repository; preserve dirty work; no staging or commits.
- Native executables only; no rtk, Dart/Flutter, environment-file changes, secret disclosure or production writes.
- User approved implementation and focused validation; do not reopen design/execution approvals between tasks.
- Use capability plus subject scope, never role-name authority; preserve company database isolation and last-admin controls.
- Calculated nonnegative leave entitlement rounds DOWN to a half day; signed adjustments are differences of quantized targets. Existing IDs and immutable financial evidence remain unchanged.
- Recordings require authorized synthetic environment; bank APIs require identified official bank contract/sandbox. Publication, live transfers and employee communications are not authorized by a product implementation.
- User clarified implementation scope: generate configurable bank-consumable CSV only; defer bank-specific/API integration. Tutorial capture uses the existing heliorprd.heliorsoft.com demo configuration and supplied accounts; credential presence was verified without printing values.
- Runtime grants, master changelog, source-schema exports and generated clients are serial root-owned integration points.

## Review Focus

1. Lost bank acknowledgments must retain reservations; uncertain outcome never permits a replacement payment.
2. A generated claim transfers into salary payable without marking it cash-paid or allowing direct/F&F double payment.
3. Generic edits/imports cannot bypass probation or silently alter approval-relevant dates.
4. Half-day cutover cannot erase consumed/reserved/imported history, repeat year-close carry or over-recover negative corrections.
5. Concurrent refresh/create/approval operations must be deterministic across tenants, tabs and retries.

## Task 1: Client sessions (S1)

**Files:** focused child plan `2026-12-17-client-sessions.md`; auth `jwt.rs`, `handlers.rs`, `tokens.rs`, new `client_session*.rs`; UI `authClient.ts`, `tokenStore.ts`, `AuthContext.tsx`, focused coordination tests; migration `0144_client_session_families`.

**Interfaces:** existing login/refresh responses stay compatible; session-family original login and absolute expiry are persisted, rotation is atomic, replacement expiry never exceeds family expiry. Client refresh coordinates the same tenant family across tabs. Operator issuance remains independent.

- [ ] Write child plan after narrow source inspection; root reviews ownership and integration points.
- [ ] Add failing tests for five-day boundary, repeated/concurrent rotation, failure rollback, tenant mismatch and logout.
- [ ] Implement bounded policy/session persistence, atomic rotation and client coordination; no five-day access JWT.
- [ ] Run focused auth/UI checks; native transactional acceptance uses owned disposable fixtures.
- [ ] Independently review and integrate migration/grants without committing.

## Task 2: Employee identifiers and tenant roles (E5, E6)

**Files:** child plan `2026-12-17-employee-codes-roles.md`; employee `employee_service.rs` create-code ranges, `resolvers/query.rs` directory cursor, `rbac_admin_service.rs` and dedicated new modules; employee add/directory and tenant-role UI; migration `0145_employee_codes_roles`.

**Interfaces:** an empty create code requests atomic NEXT; authorized manual override is audited and reserves uniqueness/high-water. Existing codes remain immutable through routine edits. Directory returns versioned DOJ/code/ID cursor ordering. Custom roles grant only delegable catalogue capabilities/scopes and never remove last effective admin.

- [ ] Write child plan with exact local signatures and ownership; reserve generic status/DOJ lifecycle ranges for Task4.
- [ ] Add failing concurrent/retry/backdated code, cursor tie/null and self-escalation/last-admin tests.
- [ ] Implement code policy/sequence, safe override, DOJ pagination and custom tenant role commands/UI.
- [ ] Run focused employee/RBAC/UI checks and independent authority review.

## Task 3: Half-day values and field formatting (V1, V2)

**Files:** leave `probation_accrual.rs`, `policy_accrual.rs`, quantity validation call sites in `leave_service.rs`/`leave_admin.rs`; new `day_quantity.rs`; UI new `utils/dayQuantity.ts`, leave balance/comp-off/help/tour call sites; payroll `payrollFormatters.ts`; native accrual fixture expectations; migration `0149_day_quantity_policy` if required for persisted cutover/version state.

**Interfaces:** `releasable_months` retains its signature/period keys and yields half-day posting deltas from cumulative exact entitlement; new checked quantity parsing rejects invalid request increments. Legacy non-half baselines are review-required, never silently reformatted into different available balances.

- [ ] Add failing tests: June15 at1.5 monthly releases June0.5 and June-September5.0; monthly1.25 cumulative1/2.5/3.5/5; exact boundaries and signed corrections.
- [ ] Implement downward cumulative calculation with preserved formula evidence and period identities; apply same targets to preview/post/review/carry consumers.
- [ ] Enforce half-day input at authoritative transaction boundaries and implement reviewed transition preview/activation for existing fractional balances/reservations.
- [ ] Replace visible day-valued units and shared day/money formatting without rounding percentages/rates.
- [ ] Run focused leave/UI/native accrual checks, including cross-year carry and imported opening protections.

## Task 4: Probation lifecycle and release (E1, E2)

**Files:** focused child plan `2026-12-17-probation-workflow.md`; employee `probation.rs`, dedicated policy/case modules, generic status/DOJ guard and import path; workflow registry; notification `probation_events.rs`; employee profile probation UI; migration `0146_probation_confirmation_workflow`.

**Interfaces:** case revision binds policy/DOJ/eligibility/approvers; HOD recommendation precedes HR final. Final HR decision commits ACTIVE/provenance and durable release event. Existing leave period keys consume completion once; pending/review-required release is visible.

- [ ] Pin date arithmetic, early/generic bypass, HOD/HR self/scope/revision and concurrent final-decision failures in tests.
- [ ] Implement versioned3/6-month policy, extension/exception and shared transition boundary; legacy UNKNOWN records use classification review.
- [ ] Extend workflow actor resolution and secure notifications/delegation; use exact capability/scope and explicit foreign-principal mapping.
- [ ] Bind durable final outcome to idempotent leave release and review/retry states; verify Nov-to-Feb carry/expiry once.
- [ ] Focused native employee/workflow/notification/accrual and UI validation, followed by independent review.

## Task 5: Payroll register, approval and zero components (P2, P5, P6, P8)

**Files:** child plan `2026-12-17-payroll-register.md`; payroll new `payroll_register.rs`, `payroll_approval.rs`; existing `payroll_draft.rs`, `payroll_finalize.rs`, resolver/query/type modules and `payslip_presentation.rs`; UI draft review/actions/documents; migration `0147_payroll_review_settlement`.

**Interfaces:** approved revision/fingerprint is mandatory in the existing finalization transaction. `PayrollDraft` JSON gains backward-compatible approval/register metadata. Full register export uses stored revision and component projection, complete roster or explicit failure. Three stable bonus/incentive keys produce stored zero rows.

- [ ] Fail generation-without-approval, stale approval, same-maker/checker, concurrent approval and truncated export tests first.
- [ ] Implement submit/approve/reject and source revalidation at finalization, preserving all current transactional financial writes.
- [ ] Implement detail/diff/table/download with component/attendance/LWP/loan/reimbursement/tax/net totals and formula-safe CSV.
- [ ] Add canonical components and zero rendering across register/browser/print/PDF with explicit approval/tax semantics.
- [ ] Validate component sum equality, all renderers, permission matrix and source invalidation in focused suites.

## Task 6: Approved liabilities, claims, advance semantics and late LWP (P3, P4, P7)

**Files:** child plan `2026-12-17-payroll-liabilities.md`; payroll new `employee_liability.rs`, `payroll_claims.rs`, `payroll_adjustments.rs` and integration in draft/finalization/fingerprint/presentation; expense payment commands; existing loans/payroll bridge; extend0147 plus narrowly scoped follow-up migration if required.

**Interfaces:** source reservation -> exclusive generated-payable allocation -> cash settlement are distinct committed states. Retry/partial/reversal and outstanding balances share authority across direct/payroll/F&F. No worker lease expires a committed transfer. Currency/tax decision is frozen and unresolved treatment blocks approval.

- [ ] Fail direct/payroll/F&F over-allocation race and abandoned-draft recovery tests; approved trip estimate is not a payable.
- [ ] Implement shared liability transfer/ledger and claim selection/evidence/tax classification, with approved sources and cutoff.
- [ ] Integrate cash versus taxable salary, already-paid salary versus recoverable advance, loan principal/interest balances and external-payment uniqueness.
- [ ] Implement signed late-LWP recover/refund deltas and priority/cap/insufficient-pay carry without over-recovery or duplicated gross reduction.
- [ ] Focused transactional allocation/reversal/retry/insufficiency and payslip reconciliation checks; verify actual legal mappings from primary applicable sources.

## Task 7: Frozen bank batches and reconciliation (P1)

**Files:** child plan `2026-12-17-bank-payments.md`; payroll new bank-batch/template services and queries/mutations; replace mutable-current bank export path; UI bank workspace; migration `0148_bank_payment_batches`.

**Interfaces:** generated approved payroll payables reserve validated remaining amounts into frozen beneficiary/debit-account/template snapshots. Unknown outcome retains reservation. Only conclusive reject/cancel allows retry; reconciliation closes cash payment, not claim transfer.

- [ ] Fail zero-remaining fallback, changed beneficiary, duplicate batch and uncertain-outcome replacement cases.
- [ ] Implement versioned validated file templates, immutable complete batch/checksum/control totals, restricted bank authority and masked routine views.
- [ ] Implement item attempts/reconciliation, partial failures and evidence-backed cancellation. No export implies paid status.
- [ ] Add typed API adapter boundary; implement/verify an actual adapter only with identified official bank contract and sandbox. Keep generic CSV accurately labelled until certification.
- [ ] Focused native concurrency/reconciliation, file fixture and UI checks; no live transfers.

## Task 8: Authoritative F&F statement (P9)

**Files:** child plan `2026-12-17-fnf-statement.md`; payroll `fnf/review.rs`, `fnf/calculation.rs`, new typed source/statement modules; exit financial UI/print; corresponding0147 extension or serial follow-up.

**Interfaces:** approved authoritative source valuations feed sealed F&F lines; unpaid salary allocates remaining generated payable, never recreates issued earnings. Notice/encashment/tax and residual receivable/debt are typed.

- [ ] Fail fabricated source reference, duplicate salary allocation, missing notice waiver/rate and zero-payout debt clearing cases.
- [ ] Implement typed source resolution and reviewed itemized calculations with liability allocation from Task6.
- [ ] Generate separate browser/print/PDF sealed statement with item/tax/net totals and payment status separate from finalization.
- [ ] Run focused F&F/native source/allocation and document reconciliation checks.

## Task 9: Comp-off earning approval and strict project policy (E3, E4)

**Files:** child plan `2026-12-17-attendance-approval-controls.md`; leave automatic-comp-off/policy/review UI; attendance assignment service/submission guards; migration `0151_attendance_approval_controls`.

**Interfaces:** earning AUTO_CREDIT versus DISCOVER_THEN_HR_APPROVE is a frozen policy choice; pending credits unusable, utilization unchanged. OPEN_ACTIVE_PROJECTS versus ASSIGNED_ONLY governs all entry/submission paths with tenant-active project/task validation.

- [ ] Fail spend-pending, manual/auto duplicate and strict-empty-assignment submission cases.
- [ ] Extend existing evidence, dedup, correction/cap/expiry/used/reserved controls; preserve current policy mode on upgrade.
- [ ] Add server policy enforcement plus clear HR/employee controls; preserve historical timesheets.
- [ ] Focused native comp-off/timesheet concurrency and UI validation/review.

## Task 10: Actual guide coverage and training (A1, A2, A3)

**Files:** child plan `2026-12-17-training-guides.md`; existing video registry/catalogue/recorder scenarios, LMS assignment/completion service/resolvers/UI; migration `0150_training_assignments`.

**Interfaces:** task/audience/permission/content-version registry maps actual playable/captioned clips; programme assignments and completion bind employee/version and do not grant permission. Login visibility behavior is retained.

- [ ] Fail missing entitled task/media/caption and cross-employee/content-version completion cases.
- [ ] Implement registry/recorder scenarios and LMS assignments/progress/completion, with project-task required programme support.
- [ ] Record final UI in authorized synthetic scope under recorder AGENT.md; inspect success frames, playback and captions; package real assets, no placeholder completion claims.
- [ ] Obtain actual bank/demo/legal onboarding inputs only where required; publication/messages/live training invitations are separate operational actions.

## Task 11: Serial integration and complete verification

**Files:** tenant master changelog, runtime-grants catalogue/tests, service schema exporter list, gateway composition, UI schema extensions/generated clients and `docs/superpowers/2026-12-17-configurable-controls-status.md`.

- [ ] Integrate exact migration includes/grants serially, fresh+repeat+upgrade acceptance in owned disposable databases.
- [ ] Compile source schema exporters, compose hash-verified gateway schema, regenerate only affected clients; run focused Rust/React/typecheck/build/lint and meaningful native suites.
- [ ] Fresh independent source-to-requirement review across all21 groups, not only test inventory; fix material findings with behavioral regressions.
- [ ] Record completed/partial/external-input-dependent status separately; retain logs and ruling evidence, no commits/deployment/production-ready overclaim.

## Execution record

Root ledger: `D:/work/heliorventures/.superpowers/sdd/configurable-controls-20261217/progress.md`. Child agents write narrow evidence reports in that directory; dedicated GPT6.1 sol summariser compresses logs before architecture review. Retain this record because changes are intentionally uncommitted. Per-task exact interfaces may be refined in a child plan after local inspection, before that task's code, without another design approval unless behavior materially changes.
