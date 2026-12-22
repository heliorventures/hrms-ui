# Comp-off earning approval and strict project assignment

Approved parent Task 9 implements spec E3/E4. Execute inline with Rust/React and TDD guidance. Native PowerShell only; no RTK/Dart/Flutter, secrets/environment inspection, live operations, commits, staging or new branches/worktrees. Preserve dirty work. Root owns day_quantity/day_transition/policy_accrual, source-schema/client generation, master includes and runtime grants. Focused checks are authorized; coordinate every Cargo slot. Owned fixtures only: manifest leave DB for comp-off and migration DB with a distinct random attendance schema, after exact manifest/target guards.

## Storage and interfaces

- Own migration `0151_attendance_approval_controls/attendance_approval_controls.xml`. Add `comp_off_policy.earning_approval_mode` with AUTO_CREDIT database default to preserve existing policies; new-policy service creation defaults DISCOVER_THEN_HR_APPROVE. Optional enum input preserves existing mode on old-client edits. Add non-spendable pending units and rejected-evidence snapshot to automatic sources; extend source/event statuses without rewriting historical events. Ordinary utilization reservations/decisions stay unchanged.
- Own the narrow `comp_off_policy` field in `kabipay-db-entities/src/tenant/d0078_comp_off.rs` and owned constructors. Extend Leave policy DTO/input. Automatic source evidence captures the earning mode; legacy sources mean AUTO_CREDIT. A pending earning has no credit row and cannot be reserved/spent.
- Extend the current automatic review queue with status/pending days. HR approve/reject requires explicit leave manage/ALL, current employee/tenant validation and non-self decision; no role labels. A source ID, expected source version, exact reviewed snapshot and reason bind the decision. Re-read Attendance shift/calendar/segments in the same repeatable-read company transaction and employee guard as maintenance. Reconcile changed evidence and reject a stale decision; never credit cached/fabricated evidence. Approval uses existing manual-offset, caps, expiry and used/reserved protections and writes actor/reason audit. Rejection suppresses only the exact rejected evidence; changed evidence can return for review.
- Reuse Attendance's exported collector through an acyclic Leave -> Attendance dependency (Attendance does not depend on Leave), matching existing tenant-maintenance orchestration. Root must verify actual Leave role/binding and add the collector's exact read/row-lock columns; no service-name role inference.
- Extend existing TimesheetLockPolicy JSON/GraphQL DTO/input with OPEN_ACTIVE_PROJECTS versus ASSIGNED_ONLY. Missing mode preserves legacy open-on-empty behavior and existing nonempty whitelists. Strict empty assignments deny work. Old clients omitting the field preserve the current mode.
- All entry create/update and week submission validate an actual same-tenant active project and task code/pair plus effective employee assignments, inside their write transaction. Assignment replacement validates employee/catalogue and serializes on the same per-employee lock. Share-lock catalogue rows so ordinary deactivation/deletion waits for an in-flight write; validate again after deactivation wins. Serialize policy mode changes with writer policy locks. Approved/historical rows retain stored codes and descriptions.

## Owned files

Leave: `src/services/comp_off.rs`, `comp_off_automatic.rs`, related tests, new focused `comp_off_earning_approval.rs`/tests if needed; `src/resolvers/{types.rs,mutation.rs,query.rs}` only comp-off sections; `Cargo.toml`; narrow d0078 entity field. Reuse existing utilization logic without editing root quantity/accrual modules.

Attendance: `src/services/timesheet_project_assignment_service.rs`, `timesheet_policy.rs`, new cohesive `timesheet_assignment_policy.rs`/tests; narrow transaction integration in `attendance_service.rs`, `timesheet_batch_service.rs`, catalogue row-lock guard only; `hrms_master_service.rs` policy type; `src/resolvers/{types.rs,query.rs,mutation.rs}` policy fields only. Existing project/task creation, names and generated codes are not recreated.

UI: admin `compOffPolicyForm.ts`, `components/{CompOffPolicyModal.tsx,CompOffPolicySection.tsx,AutoCompOffReviewSection.tsx}` and focused tests; Leave `compOffDocuments.ts`, `components/CompOffPanel.tsx`; existing timesheet settings page/documents and project-assignment help. Root owns generated documents; send exact schema additions early.

Tests: meaningful failing approval/non-spendability/manual-auto duplicate and strict empty/wrong-project task behaviors before implementation; focused Rust library/native tests and UI model/review tests. Create owned guarded acceptance modules using explicit manifest-only targets and random schemas. No fallback database URLs, shared fixture stops or cluster role writes.

## Execution

- [x] Establish RED for pending earnings not becoming spendable, manual evidence correction and strict-empty/wrong-project task enforcement; native acceptance covers stale evidence/version and manual/auto deduplication.
- [x] Implement mode policy/migration/DTO/UI, preserving legacy AUTO_CREDIT and assignment behavior.
- [x] Implement fresh-evidence HR earning decisions and pending/available UI distinction; retain correction review and utilization controls.
- [x] Implement transaction-scoped catalogue/assignment checks at every entry/submission boundary and strict-mode configuration UI.
- [x] Run coordinated focused RED/GREEN, guarded local PostgreSQL concurrency/rollback/replay/isolation checks and focused UI. Typed lint awaits root-generated schema/client exports; root performs combined checks.
- [x] Record exact files/contracts/commands/results and source-versus-deployment limits in `.superpowers/sdd/configurable-controls-20261217/attendance-approval-controls.md`; no staging/commit/deploy.

Runtime grants are root-integrated only after actual role binding/catalogue verification. Attendance uses existing master_data/assignment/entry/batch privileges plus employee/catalogue row-lock rights as required. Leave adds the earning mode column, source pending/rejection columns and authoritative evidence read/row-lock contract. Produce exact columns from final source rather than guessing a role or granting another service's role.
