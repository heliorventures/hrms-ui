# Organization payroll controls implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore existing organization payroll preparation and generation with the exact new financial capabilities, fresh sealed authority, genuine foreign-principal attribution and safe maker/checker review.

**Architecture:** Use the existing signed organization command, current policy, membership and tenant installation fences. Draft requires payroll:prepare ALL; Finalize requires payroll:generate ALL. Derive Loans and Payables authority only from the verified operation-specific proof, with local account attribution or a tenant actor_ref principal, never fabricated ClientClaims or a fabricated local user. Follow the existing0115 dual actor pattern in a forward0155 migration and retain immutable financial evidence.

**Tech Stack:** Rust, SeaORM/PostgreSQL17, signed existing organization protocol, current React organization workspace and generated GraphQL clients.

**Spec:** Approved parent `2026-12-17-configurable-payroll-employee-controls-design.md`, capability/revalidation and approval requirements (lines55,76), plus parent-approved existing-branch organization payroll regression direction and0155 reservation.

## Global constraints

- Existing `feat/organization-cross-company-management`; preserve unrelated dirty work. No commits/staging, new branches/worktrees, RTK, Dart/Flutter, environment/secret inspection or production operations.
- No automatic financial role grants or legacy manage-only write authority. Existing read/history behavior remains explicitly read-scoped.
- Root owns shared schema/client generation, master changelog/runtime integration and independent review. Financial worker owns current local FnF modules; coordinate accessor changes before replacement.
- Single coordinated Cargo slot; no queued broad build. Focused RED before implementation, then GREEN. Native writes only to a verified parent-reserved real fullchain owned fixture, with restricted runtime grants and target/receipt checks.

## Review focus

- A Draft proof must never authorize generation or Loans posting; a Finalize proof must never prepare a new draft.
- Changed principal/link/grant/membership/tenant/capability/command/body/epoch or inactive installation must reject persisted retries and job execution.
- Foreign actor and local user UUID collision must not collapse actor identity or receipt ownership; immutable evidence records exactly one actor kind.
- Allocation, derived event, settlement, release and salary-prepayment application attribution must retain principal identity through invoker triggers.
- An independent current checker can review a foreign-prepared draft only after current identity distinctness is established; identity ambiguity fails closed. Single-operator exceptions retain existing explicit policy/reason/audit.

## Task1: Exact operation-specific signed authority

Files: `kabipay-organization-protocol/src/lib.rs`; `kabipay-organization/src/{policy,payroll_job_policy,workspace}.rs`; `kabipay-organization-tenant/src/{transport,jobs}.rs` plus cohesive `payroll_authority.rs`; `kabipay-loans/src/permissions.rs`; selected organization UI capability gates after narrow discovery.

- [ ] Add behavioral capability matrix tests: Draft→prepare ALL; Finalize→generate ALL; manage-only, wrong operation, non-ALL and replacement epochs rejected.
- [ ] Obtain short Cargo slot and observe actual RED in protocol/tenant/org/Loans filters, retaining raw logs.
- [ ] Replace hardcoded manage at all intent/signing/refresh/private-proof/catalogue/workspace boundaries with exact operation capability; include current catalog allowlist and ALL-scope filter.
- [ ] Add opaque owned VerifiedPayrollFence, constructible only from VerifiedPayrollAuthority (no Deserialize/public field construction), carrying original verified operation, command/body binding and policy/identity/install epochs. Revalidation reloads the current membership, exact local grant and actor installation under the same transaction fences.
- [ ] Map Loans organization preparation to PayrollPreparation and generation to PayrollRecovery. Preserve scope and current tenant entitlements.
- [ ] Run focused GREEN and record exact commands/results.

## Task2: Financial actor identity and migration0155

Files: new `hrms-database/changelog/migrations/0155_organization_payable_actor/organization_payable_actor.xml`; `kabipay-payables/src/{authority,store,allocation,settlement,salary,expense,tax}.rs` and cohesive actor helpers; `provisioning/runtime-grants/payables_columns.py` exact additions after financial coordination. Financial worker adapts only its `payables/src/fnf.rs` source factory and local FnF consumers.

- [ ] Add native behavioral RED on real fullchain: foreign principal source/allocation/receipt/generation fails current user-only actor constraints; same principal UUID must not be accepted as a local user; principal from another tenant rejected.
- [ ] Expose exact accessors: local_user()->Option<Uuid>, principal_id()->Option<Uuid>, require_local_user()->KabiPayResult<Uuid>. Remove infallible user()->Uuid after coordinating callers. `store::insert_source` retains arguments/order; final actor argument becomes &PayableAuthority rather than Uuid.
- [ ] PayableAuthority local construction remains current exact ALL local authority. Organization construction accepts only sealed payroll proof and only prepare/generate. Revalidate the corresponding current authority and lock before Loans/inputs/payables business locks; no arbitrary wire DTO or generic organization operation creates this authority.
- [ ] Add nullable local/principal pairs with XOR/FK checks to the core payable source/allocation/payment/settlement/receipt/event and salary application records actually reached by organization preparation/generation; retain local-only tax/policy/FnF review identities. Preserve immutable creator identity, update both updater fields together, and propagate principal through invoker event/settlement triggers.
- [ ] Bind immutable financial event/receipt context to the verified actor/command; retry hash includes actor kind and identity, so local/foreign UUID collisions do not share receipts. Existing local receipt compatibility is retained deliberately.
- [ ]0155 rollback refuses principal-attributed retained history; no destructive evidence rollback. Parent registers the forward migration and verifies actual fresh/repeat/upgrade chain.
- [ ] Native restricted-role GREEN covers source/assignment/derived event/settlement/receipt identity, wrong-tenant actor denial, trigger atomic rollback and local behavior compatibility.

## Task3: Payroll execution, review and lock compatibility

Files: `kabipay-payroll/src/services/{payroll_actor,payroll_draft,payroll_finalize,payroll_approval,payroll_review_command}.rs`, cohesive review-identity helper/tests; `organization_job_worker.rs`; accessor-only current local consumers in payroll liability/bank/expense modules after coordination. Parent/financial retain business rules in those modules.

- [ ] Add behavioral RED: foreign prepared draft cannot currently get Payables authority; prepare/generate proofs rejected by local-only review gate; foreign preparer always blocked from independent local review.
- [ ] Populate PayrollActor Payables and operation-specific Loans from the sealed proof. Keep foreign local_user=None and principal=Some; same-company delegated authority retains its actual authority kind rather than being reinterpreted as local RBAC.
- [ ] Change payroll execution authority check to verify exact action and current sealed/local authority, returning no invented local user. Existing approved revision/fingerprint/policy/acknowledgement and current local approver checks remain required for generation.
- [ ] Establish current maker/checker identity distinctness using an owning-Payroll authenticated narrow control-plane comparison, or an explicitly approved existing control-plane identity read. Parent decides this transport/storage integration before implementation; never trust a stale target-user snapshot. Fail closed on unresolved mapping; preserve explicit single-operator policy/reason evidence.
- [ ] Reconcile durable-job lock ordering: current membership fence first, account-authority fence before Loans/input/payables locks, exact local installation locks retained through business commit. Recheck claimed immutable body/hash, lease and resource revision before terminal commit; preserve bounded retry/failure behavior.
- [ ] Native actual preparation→local submission/independent review→foreign generation workflow, with prepayment/Loans/payable attribution and stale/revoked/mismatched proofs denied. No real money movement, notifications or production commands.

## Task4: Focused integration handoff

- [ ] Run coordinated filtered Rust checks and real fullchain restricted-login native acceptance; retain runtime vs compile timing and raw evidence separately.
- [ ] Root exports/generates changed source clients; verify only affected organization UI permission gates and authored calls. Do not repeat unrelated acceptance.
- [ ] Record owned files, migration/runtime columns, observed RED/GREEN, current identity/lock contracts and remaining deployment limitations in `.superpowers/sdd/configurable-controls-20261217/organization-payroll-controls.md`.
- [ ] Request parent independent review with a finite concrete handoff. No commit, staging, deployment or automatic role assignment.
