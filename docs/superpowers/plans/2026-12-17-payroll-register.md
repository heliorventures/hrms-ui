# Payroll register, review approval and canonical components

Approved scope: P2/P5/P6/P8 in `../specs/2026-12-17-configurable-payroll-employee-controls-design.md`.

## Ownership and contracts

- Payroll services: new `payroll_approval.rs`, `payroll_register.rs` and focused tests; narrow hooks in `payroll_draft.rs`, `payroll_finalize.rs`, `payroll_rules.rs`, `payslip_presentation.rs`, `imported_payroll.rs`, and `automatic_payroll.rs`.
- API: payroll resolver methods and JSON payloads; root owns schema export/client generation and common permission catalogue/grants.
- UI: `taxProjectionTypes.ts`, `hooks/usePayrollDraftActions.ts`, mounted draft review/runs/workspace props and new register/approval components; preserve unrelated dirty compensation source.
- Database: `0147_payroll_review_settlement` contains approval policy/review/event metadata only. Root serially includes migration and grants. Root later integrates claims/LWP/banks/F&F.
- Preserve existing ordered loan/input locks, source fingerprint, tax acknowledgment, existing-payslip guard and single finalization financial transaction. Approval alone writes no payslip, loan recovery or notification.

## Steps

- [x] Add meaningful failing pure-domain tests for required locked approval, exact revision/fingerprint, maker/checker, approval transition and export completeness/formula safety; run focused test filter before implementation.
- [x] Add tenant review policy and immutable revision/fingerprint review events with current actor authority, deterministic locks, explicit single-operator exception reason and optimistic transition checks.
- [x] Load review state into draft JSON; submitted/approved revisions reject recalculation/payment-date edits; rejection produces a new draft revision. Require approved record and current source fingerprint before all existing finalization writes and mark generated in that same transaction.
- [x] Project full stored draft into deterministic component/attendance/LWP/statutory/employer/loan/settlement/control rows, paged reads and complete revision-bound CSV with spreadsheet-safe text. Never export only a page.
- [x] Store canonical `STATUTORY_BONUS`, `PERFORMANCE_BONUS`, `INCENTIVE` earning rows at zero where absent; retain existing incentive economics exactly once and preserve tax/statutory calculations. Render all three consistently.
- [x] Mount explicit submit/approve/reject/generate actions and stored register table/download, separate capabilities, correction links and revision comparison.
- [ ] Finish serial generated-client/type validation after root integration. Coordinated Rust check and 115 library tests, 12 focused UI tests, six-file lint and native PostgreSQL metadata/CAS checks passed. Record source-only versus database/browser evidence separately in `.superpowers/sdd/configurable-controls-20261217/payroll-register.md`.

## Acceptance and handoff

Generation must reject missing/stale/unapproved reviews, same maker/checker by default and changed source fingerprint. Concurrent decisions serialize on cycle/draft locks and must not duplicate immutable events. Review/export includes every stored employee with matching totals, canonical zero rows and explicit blocked/excluded outcomes. Current tenant capabilities are checked at each command; organization automation may not bypass the review gate. Root must integrate permission strings `payroll:prepare`, `payroll:submit`, `payroll:approve`, `payroll:generate`, `payroll:register_export`, `payroll:review_configure`, intended runtime grants and schema/client artifacts before runtime acceptance. No live operations, secret/environment reads, staging, commits, branch/worktree changes or Dart/Flutter commands.

Source implementation and focused checks are handed off. Root serial schema/client generation, full migration/grants and positive approved financial transaction/browser acceptance remain required; see execution evidence for exact limits.
