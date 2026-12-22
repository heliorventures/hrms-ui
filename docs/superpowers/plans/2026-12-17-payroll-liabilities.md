# Payroll liabilities and settlement implementation plan

> **For agentic workers:** Use superpowers:executing-plans task by task. This child plan refines already approved Task6; no further design approval is required.

**Goal:** Pay approved actual claims once across direct, payroll and F&F routes, with evidenced tax decisions, signed late-LWP corrections and distinct salary prepayments/recoverable advances.

**Architecture:** A shared `kabipay-payables` crate owns tenant-transaction allocation, immutable source/payment evidence and typed local authority. Expense owns claim approval; Payroll commits source transfers and salary payables inside its existing financial transaction. Bank/F&F reuse the same journal, never an independent balance or a second earnings recognition.

**Tech stack:** Rust, SeaORM/PostgreSQL, integer minor units and Decimal conversion, GraphQL JSON documents, React.

**Spec:** `../specs/2026-12-17-configurable-payroll-employee-controls-design.md`, financial sections; main plan Task6; narrow claims/loans/F&F audit.

## Constraints and review focus

- Preserve all dirty work and accepted Task5 gates. No stage/commit/deploy/live operations, secrets/environment reads, Dart/Flutter, rtk, new branches/worktrees or subagents.
- No Cargo until root explicitly releases the coordinated slot. Native standalone arithmetic tests and owned PostgreSQL checks can proceed independently.
- Expense travel links identify approved actual claims; trip estimates never create liabilities. Unknown currency, tax treatment, evidence or recovery authority blocks review.
- Salary prepayments are cash settlement, recoverable advances remain typed modern loan accounts; no invented funding or ambiguous historical migration.
- Lock order is company-account-admin first, existing Loans/input locks, shared tenant payables lock, then cycle/review locks. Expense approval/direct settlement uses those authority/payables locks before claim mutations. Bank takes authority/payables locks before batch rows. Revalidate exact current tenant capabilities on retries.
- Five priority failures: competing routes exceed approved balance; expired reservation erases a committed transfer; PAID reopening creates cash twice; unresolved tax silently becomes exempt; late LWP or salary prepayment reduces gross or gets recovered twice. Pin these to native/domain tests below.

## Shared contract for root Task7/8

Create `hrms-svc/crates/kabipay-payables/{Cargo.toml,src/lib.rs,src/model.rs,src/authority.rs,src/arithmetic.rs,src/store.rs,src/allocation.rs,src/settlement.rs,src/expense.rs}` and migration `hrms-database/changelog/migrations/0152_payable_liabilities/payable_liabilities.xml`.

- `PayableAuthority::local(claims, tenant, Action)` creates an opaque authority after exact issuer/tenant/ALL checks. Every command calls `revalidate(tx)`. Typed actions: payroll prepare/generate, expense pay/tax review/tax configure, F&F recovery, bank prepare/reconcile. Organization transport fails closed until a verified dedicated proof exists.
- `lock(tx, tenant)` takes the common tenant advisory lock. All mutation APIs require the caller's `DatabaseTransaction`; none commits independently.
- `Owner { kind, id, revision }` binds draft/payment owner and revision. `reserve(tx, authority, owner, selections, key)` returns immutable allocation IDs and an exact payload hash. RESERVED expires within 24h; explicit release/renewal cannot affect TRANSFERRED or SETTLED rows. Retry with changed input conflicts.
- `verify_reservations(tx, tenant, owner, allocations)` proves current source versions, active lease and ownership. `commit_transfer(tx, authority, owner, allocations, generated_liability)` atomically consumes the source into the generated target, with no expiry. Generation creates no cash settlement.
- `create_generated(tx, authority, source, employee, face_minor, currency, evidence)` records Payroll/payslip or F&F output. `remaining(tx, tenant, employee, id)` returns face less committed transfers and net cash settlements; `available` also subtracts active reservations.
- `reserve_payment` uses BankPrepare (or typed direct/F&F route); `settle` requires BankReconcile or ExpensePay plus account/item external reference and evidence. Unknown bank outcomes retain reservations; only conclusive failure releases attempts. Reviewed reversal preserves the original immutable settlement and linked negative journal entry.
- Tables: `employee_liability`, `employee_liability_allocation`, `employee_liability_settlement`, `employee_liability_command`, immutable events/tax-policy/decision rows, reviewed LWP adjustments and salary prepayments. Source uniqueness includes tenant/kind/id/revision. Generated PAYROLL source ID is the payslip ID. Committed transfers never expire or reopen through legacy PAID fields.
- Root owns master include/runtime grants/catalogue/client generation. Exact bank capabilities accepted: `payroll:bank_prepare`, `payroll:bank_export`, `payroll:bank_reconcile`, `payroll:bank_configure`. New expense classification capabilities: `expense:tax_review`, `expense:tax_configure`.

## Task 1: Allocation arithmetic, journal and native invariants

- [ ] Write meaningful failing arithmetic tests for face100/transfer60/reserve15/available25; expired RESERVED release; non-expiring committed transfer; partial/reversal balance; checked overflow and no negative bank credit. Run standalone `rustc --test` before implementation, avoiding Cargo contention.
- [ ] Implement opaque typed authority, strict currency/minor arithmetic and caller-owned transactional registration/reservation/transfer/cash/reversal commands. Keep source factories authoritative rather than accepting browser-authored approval evidence.
- [ ] Add schema checks/unique keys/immutable evidence/controlled state transitions, and a native owned-fixture script validating manifest root/loopback/database/user/port before writes.
- [ ] Observe native concurrent direct/payroll/F&F over-allocation RED then GREEN; retry changed-payload conflicts; expiry recovery cannot release transfer; foreign tenant/employee source rejected; cash reference unique within account namespace; reversal preserves history.

## Task 2: Approved actual claims and evidenced classification

Modify narrow ranges in `kabipay-expense/src/services/expense_service.rs`, add `expense_liability.rs`, resolver commands/types/documents and small expense classification UI; add the shared crate dependency.

- [ ] Write failing direct-payment tests: empty reference rejected, transferred claim cannot be directly paid, PAID cannot reset, trip estimate cannot be registered, partial approval offers only approved amount.
- [ ] Register approved expense snapshots under the payables lock, retain workflow/webhook transaction and original claim evidence. Existing PAID records never become new payable balances automatically.
- [ ] Publish effective-dated category/jurisdiction/financial-year policies with legal review/evidence/limits; save append-only source-bound taxable+exempt decisions with exact sum, policy revision, reviewer, route and receipt evidence. Missing/changed decision blocks payroll selection. No universal exemption/rate is hardcoded.
- [ ] Route the legacy mark-paid command through actual allocation+settlement, requiring current `expense:pay` and immutable evidence. Reopening requires the dedicated reviewed reversal path. Taxable claims require payroll tax treatment rather than an unwithheld direct shortcut.

## Task 3: Payroll claim transfers, tax and cash projection

Add `kabipay-payroll/src/services/{employee_liability.rs,payroll_claims.rs,payroll_liability_math.rs}`; narrow hooks in draft/fingerprint/approval/finalization/imported persistence/register/loan validation; extend existing stored JSON types and review table.

- [ ] Fail claims changing salary gross/statutory wages, omission of taxable claims from withholding, duplicated cash after recalculation, stale sources/reservations and approvals.
- [ ] Select approved actual claims by employee/currency/route/cutoff; reserve exact source revisions in draft; include tax decisions and reservations in frozen evidence and fingerprint without self-invalidating reservation churn.
- [ ] Add taxable reimbursement to the current tax projection separately from salary/contribution wages; exempt cash adds no taxable income. Unsupported source/manual tax modes block for review.
- [ ] Reconcile salary earnings/deductions/net, reimbursement cash, signed adjustments, prior payments and final cash. Verify reservations at submit/approve/generate. Commit transfers to generated salary payable with all existing loan/payslip/outbox writes in the same transaction.
- [ ] Expose all source/policy/allocation IDs and complete controls in muster/slip UI/print/PDF; never mark claim cash-paid merely because it transferred into salary.

## Task 4: Signed late LWP and constrained recovery

Add `payroll_adjustments.rs`, adjustment policy/review API/UI and migration rows; reuse authoritative current approved dated leave against the frozen issued slip's original source and divisor.

- [ ] Fail late approval recovery and cancellation refund replay/double-allocation; insufficient salary over-recovers or produces negative bank cash.
- [ ] Derive signed difference against the latest approved/settled baseline; preserve original slip and source dates. Ambiguous changed date/valuation/tax treatment requires review. Different authorized approval or explicit audited single-operator policy is required.
- [ ] Configure effective cutoff, explicit statutory/tax treatment, protected pay, fraction/cap and LWP-versus-loan priority. Allocate only actual recoverable amount and carry residual against the source; no positive-only arrear substitution or second original LWP charge.

## Task 5: Salary prepayments, advance product and employee ledger

Add salary prepayment service/recording UI and ledger query/table; narrow typed product extension in modern Loans policy/terms only after coordination.

- [ ] Fail approval-only funding balance, duplicate external salary payment reference, same prepayment in two cycles, manual advance ambiguity, and opening+funding+interest-recovery-reversal != closing.
- [ ] Record actual salary prepayment evidence and consume once as cash settlement at salary generation. Require the manual already-paid amount to reconcile with its recorded source; excess becomes a reviewed receivable rather than negative cash.
- [ ] Keep recoverable advance as typed modern Loans product with its approved interest/recovery policy and actual disbursement ledger; do not reinterpret historical manual settlement as a loan.
- [ ] Provide employee ledger and frozen payslip opening/principal/interest/recovered/deferred/closing summaries from existing transaction IDs. Preserve account distinctions and self/HR scope.

## Verification and handoff

- [ ] Run coordinated focused shared/payroll/expense Rust suites and owned-fixture transactional checks, plus focused UI rendering/commands/lint. Root serially compiles source SDL and regenerates clients before type/build acceptance.
- [ ] Supply root exact public API/table/grant and bank/F&F usage contract before dependent integration; record evidence in `.superpowers/sdd/configurable-controls-20261217/payroll-liabilities.md`.
- [ ] Distinguish native journal acceptance from end-to-end financial/browser/legal deployment evidence. No completion claim while positive generation, transactional rollback, scoped authority or cross-route double-payment invariants regress.
