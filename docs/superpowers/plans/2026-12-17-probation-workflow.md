# Probation confirmation workflow

Goal: enforce versioned calendar-month eligibility and an auditable HOD then HR decision, with durable leave-release and outcome events.

1. Inspect the existing employee probation, shared workflow, authorization, import, onboarding, notification and leave-consumer boundaries. Identify all direct lifecycle writers and existing storage constraints.
2. Add focused failing tests for calendar month clamping, eligibility, revision changes, authorization, staged decisions and generic write bypasses. Preserve legacy ACTIVE and UNKNOWN records for explicit review.
3. Add migration `0146_probation_confirmation_workflow` for versioned policy, immutable case revisions and decisions, routing/delegation, release/outcome records and storage enforcement. Register the entity in the existing workflow infrastructure.
4. Implement locked case transitions and shared employee lifecycle boundary. Bind final HR confirmation, status, provenance and durable event in one transaction. Reject stale, unauthorized, self and early decisions; invalidate pending decisions on material changes.
5. Integrate existing idempotent leave processing, release review/retry state, secure task/outcome notifications and employee profile actions. Foreign-company routing requires verified mapping and grant.
6. Run focused native and UI validation against the approved isolated fixture, including concurrency and legacy scenarios; document actual evidence and remaining limits. Coordinate shared files and migration registration with the parent.

## Decisions and contracts to implement

- Permissions: `employee:probation_manage`, `employee:probation_hod`, `employee:probation_hr` and `employee:probation_waive`; scope must be resolved for the individual permission and subject. A department's current `head_employee_id` is not an effective-dated history, so lock and freeze the assignment and revalidate on each decision; missing or inactive assignments block routing.
- The case revision must bind tenant, employee, joining date, policy version, duration, baseline/current eligibility, HOD and workflow instance. Each extension or material fact/routing change supersedes the pending revision and requires reassessment. Decision input must carry case ID, revision and workflow step ID, assessment/recommendation or final outcome, effective date where applicable, and reason.
- Existing `changeEmployeeProbation` direct `CONFIRM` and bypass-capable `NO_PROBATION`/`PLAN` paths cannot remain a substitute for workflow completion. Preserve legacy historical review as a distinct action with its own authorization and evidence.
- Final HR decision checks subject is not actor, HOD and HR are distinct, capability/scope and HOD remain current, case revision and date are valid, then atomically records workflow action, confirmation/provenance, employee ACTIVE and a release/outcome event. The event's consumer uses existing leave period keys and reports PENDING, COMPLETED or REVIEW_REQUIRED; no cross-service atomicity claim.
- Storage guard tests expect SQLSTATE `PBP01` on unauthorized generic activation and forged confirmation. A trigger tied only to writable case rows or a caller-set GUC is insufficient to establish an unforgeable boundary. A separately granted transition boundary needs authenticated actor provenance and reviewed runtime ACLs; shared runtime-role identity alone does not authenticate an end user.
- Foreign-company routing requires verified identity mapping and current company grant; do not fabricate a local HOD or treat a follow-up flag as delivery. Explicit, time-limited delegation must preserve the delegator, delegate, scope and effective interval in decision evidence.

## Leave history and reconciliation follow-up

7. Reserve migration 0154 for immutable, per-leave-type effective policy snapshots, period-to-version evidence and immutable release reconciliation. Existing historical periods without sufficient authoritative version evidence remain in review; no automatic backfill guesses policy or expiry treatment. Freeze explicit standard carry/expiry versus confirmation-delayed protection on each applicable version.
8. Evaluate monthly periods using their effective versions and accumulate rounding chronologically. Process every closed year in order and snapshot earned, surviving, carried, expired and released amounts at the posting boundary under the existing employee/balance locks and idempotency keys. Preserve prior imported baseline and used/reserved protections. Corrections need linked reviewed forward evidence rather than mutating a posted snapshot.
9. Expose scoped reconciliation and policy configuration in the existing service/profile UI. Validate real November-to-February and multi-year examples, both expiry policies, revised policy effective dates, idempotent retries, and unmappable historical review using the owned full-chain fixture. Coordinate Leave's legacy exemption gate edit and migration master/grants with the parent.

## Catalogue and deliberate bootstrap

Migration 0156 publishes the four probation capabilities in the canonical EMPLOYEE module. It assigns no role permissions or scopes. A trusted tenant provisioner must explicitly grant the designated administrator each capability they are allowed to delegate; `role:manage` alone does not authorize creating new probation authority. Existing direct-grant ceilings and the company's EMPLOYEE entitlement apply when listing scope choices, saving roles and assigning recipients.

Configuration and legacy exemption use ALL scope. HOD assessment and HR decisions support TEAM, DEPARTMENT and ALL; self approval is rejected. An administrator with the corresponding current ALL grant can deliberately assign a narrower approval scope. The first direct grants require a reviewed provisioning action; the migration never chooses employees or role names for that action.

New ACTIVE hires keep their documented no-probation behavior. An explicitly PROBATION employee without a case appears to a probation manager as NOT_STARTED. The manager first configures a 3/6 month policy and a complete named HR-only or HOD-then-HR workflow in Company settings, then starts the employee's confirmation case. Starting pins the policy and routes tasks; no confirmation notification is asserted before a case exists.
