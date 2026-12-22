# Client Session Families Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preserve tenant client login for a configurable five-day absolute session, with short access tokens, atomic refresh rotation, bounded retry, and cross-tab logout.

**Architecture:** Tenant policy is snapshotted into a session family at successful login. Separate hash-only refresh-token history is rotated under a family row lock in the same database transaction as replacement issuance; a 30-second retry of the immediately replaced token deterministically reproduces its still-active replacement through a domain-separated HMAC. Browser refreshes are serialized with Web Locks where available, with bounded server retry semantics covering other tabs and lost responses.

**Tech Stack:** Rust, Axum, SeaORM/PostgreSQL, HMAC-SHA256, Liquibase XML; React/TypeScript, localStorage and Web Locks, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-17-configurable-payroll-employee-controls-design.md`, section "Day values, money and sessions"; evidence: `docs/superpowers/audits/2026-12-17-session-training-precision-audit.md`.

## Global Constraints

- Five-day absolute persisted session starts at successful login; rotation never resets family creation or absolute expiry.
- Optional idle limit cannot exceed the absolute duration; keep short access tokens and cap every access/refresh expiry at the family boundary.
- Refresh reloads current user and authorization; inactive/deleted users cannot refresh. Logout revokes the family.
- Already-issued stateless access tokens remain valid only until their capped short expiry; no immediate-revocation claim.
- Retain tenant-keyed JS-readable refresh storage and independent operator policy. Cookie/CSRF transport hardening is separately sized.
- Native PowerShell executables only; no RTK, Dart/Flutter, environment/secret reads, live operations, commits, deploys or branch/worktree changes. Preserve unrelated dirty work.
- Root owns shared master changelog/runtime grants/generated entities and integration. This worker owns only the files below and waits for root go before product edits.
- Focused checks are authorized; Cargo execution must be coordinated with root. Disposable PostgreSQL checks require an explicit dedicated test URL and expected database/schema safeguards.

## Review Focus

- Exact cutoff and clock precision: `now >= absolute_expires_at` rejects refresh and no issued access JWT crosses that boundary.
- Lost replacement response and concurrent tabs: same consumed token recovers the same live replacement for at most 30 seconds; a second rotation or later retry rejects it.
- Failure after consumption: authorization/token creation/database failure rolls back both consumption and replacement, leaving the old token usable.
- Tenant switch/logout while refresh is in flight: late responses cannot restore a cleared session or write a different tenant's tokens.
- Browser bootstrap/resume network failure: retain refresh credentials, retry without falsely reporting expiry, and stop at the known absolute cutoff.

---

## File ownership and schema contract

Create `hrms-database/changelog/migrations/0144_client_session_families/client_session_families.xml` and actual-service acceptance `hrms-svc/crates/kabipay-auth/tests/client_session_postgres.rs`.

New tenant tables (no changes to the generated `user_session` entity):

- `client_session_policy`: `tenant_id UUID PRIMARY KEY`, `version BIGINT NOT NULL DEFAULT 1`, `absolute_ttl_seconds INTEGER NOT NULL DEFAULT 432000`, `idle_ttl_seconds INTEGER NULL`, `access_ttl_seconds INTEGER NOT NULL DEFAULT 3600`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`. Constraints: version > 0, absolute duration 60..432000, idle NULL or 60..absolute, access 1..3600 and <= absolute. Missing row uses the same defaults. Configuration is managed by the authorized policy API and Company settings Sessions tab described below; new sessions snapshot its effective version.
- `client_session_family`: UUID `id` primary key; tenant/user UUIDs; fixed `created_at`, `absolute_expires_at`; `last_refreshed_at`; optional snapshotted `idle_ttl_seconds`; `access_ttl_seconds`; `policy_version`; nullable `revoked_at`. Add a non-destructive unique index on existing `user(tenant_id,id)` to support a composite user FK binding `(tenant_id,user_id)` to tenant user. Constraints enforce positive duration <= five days, idle bounds, short access cap, and timestamp ordering.
- `client_session_token`: UUID `id` primary key; `family_id` FK with cascade; unique `token_hash VARCHAR(64)`; `created_at`, `expires_at`, nullable `consumed_at`, nullable `replacement_token_id` self FK. One unconsumed token per family via a partial unique index; consumed rows retain hashed lineage until family expiry for authenticated family logout. No raw replacement token is persisted.

Use explicit parameterized SQL and `FromQueryResult` DTOs in the owned auth modules; no generated entity/client additions are required. Root adds the migration include and verified Auth runtime grants. Required additions are policy SELECT/column-limited INSERT/UPDATE; revision SELECT/INSERT; family/token SELECT/column-limited INSERT/UPDATE, plus employee UPDATE(id) solely for authority FOR SHARE locking. Existing user/RBAC/employee/session reads and password/legacy-session writes remain a separately verified baseline. Session DELETE and audit UPDATE/DELETE are unnecessary. Actual deployed Auth binding/grant acceptance remains a root integration boundary.

Legacy `user_session` refresh is adopted once under row lock into the new family/token tables, preserving recorded `created_at` and capping expiry at `min(existing expires_at, recorded created_at + current policy absolute duration)`; expired legacy sessions reject. Delete the old row only within the successful adoption transaction. Password change revokes new families as well as deleting legacy sessions.

### Task 1: Policy, cutoff and deterministic rotation contract

**Files:** Create `hrms-svc/crates/kabipay-auth/src/client_sessions/{mod.rs,policy.rs,policy_tests.rs,rotation.rs,rotation_tests.rs}`. Modify auth `src/lib.rs`, `src/jwt.rs`, `src/tokens.rs`, `Cargo.toml` (`hmac.workspace = true`, already present in workspace).

**Interfaces:** `SessionPolicy::default()` is 432000 seconds absolute, no idle limit, max 3600 seconds access; `validate()` rejects unsafe values. `SessionWindow::access_expiry(now)` returns `min(now + access_ttl, absolute_expiry, idle_expiry)` or unauthorized. `retry_refresh_token(secret, previous_raw, family_id, replacement_id)` returns a tenant-prefixed opaque HMAC token. `JwtConfig::issue_client_access_until(..., issued_at, expires_at)` uses supplied capped times; preserve the existing issuer wrapper for other callers.

- [ ] Write failing behavioral tests for five-day default; fixed expiry over rotations; exact/after cutoff; idle expiry; access capped near expiry; invalid/overflowing policy; HMAC retry reproducibility and domain separation.
- [ ] Coordinate and run `cargo test -p kabipay-auth --lib client_sessions` and the focused JWT cutoff test, observing expected failures before implementation.
- [ ] Implement the policy/window and HMAC contract, using checked time arithmetic, hash-only persistence and no token logging. Clamp runtime access TTL to the snapshotted policy cap.
- [ ] Re-run focused Rust tests; existing operator JWT round trip remains green.

### Task 2: Atomic persisted families and refresh/logout handlers

**Files:** Create auth `src/client_sessions/{repository.rs,service.rs}` and `tests/client_session_postgres.rs`; migration/test files above. Modify auth `src/handlers.rs`, `src/main.rs` as needed to expose the library session module; no shared generated entity edits.

**Interfaces:** `start_client_session(db, tenant_id, user, jwt) -> TokenPair`; `rotate_client_session(db, tenant_id, raw, jwt) -> TokenPair`; `revoke_client_family(db, tenant_id, raw) -> Result<()>`; `revoke_user_families(db, tenant_id, user_id) -> Result<()>`. TokenPair adds optional `sessionExpiresAt` epoch seconds for client sessions; operator response remains compatible. Existing authorization loader already accepts `ConnectionTrait`, so it runs inside the transaction.

- [ ] Write failing repository/service tests for fixed lineage and hash-only storage; concurrent rotation returning one replacement; replacement failure rollback; active/deleted/foreign-tenant user rejection; authorization reloaded on refresh; old-token retry at 29 seconds versus 30 seconds and after replacement consumption; logout using any recorded family token; password-change family revocation; bounded legacy adoption.
- [ ] Run focused failures with root's Cargo slot. Write a guarded disposable PostgreSQL migration test for constraints, partial uniqueness, locked concurrent consume/issue, rollback, tenant FK and legacy adoption SQL; no live target discovery or fallback URL.
- [ ] Implement family row locking and one transaction encompassing current-user read, authorization read, access issuance, token consumption/insertion, and last-refresh update. Duplicate retry requires the consumed row's replacement to remain unconsumed and time strictly below `consumed_at + 30 seconds`; it does not extend idle time. Persist immutable family expiry and cap replacement expiry to family/idle boundary.
- [ ] Route login/refresh/logout/password change through the session service. Validate user tenancy and current activity explicitly; inactive users cannot refresh. Keep operator handlers separate.
- [ ] Run focused Rust checks and the guarded database test only when root supplies/approves the dedicated fixture target. Record skips honestly.

### Task 3: Coordinated browser refresh, expiry metadata and cross-tab logout

**Files:** Create `hrms-ui/src/auth/clientRefreshCoordinator.ts`, `.test.ts`; `hrms-ui/src/contexts/useClientSessionRefresh.ts`, `.test.tsx` if extraction is needed for lint limits. Modify `src/auth/{authClient.ts,tokenStore.ts,tokenStore.test.ts}`, `src/contexts/{AuthContext.tsx,AuthContext.test.tsx}`. Preserve existing token getter/setter interfaces, accepting a versioned refresh envelope and legacy raw strings.

**Interfaces:** TokenPair has optional `sessionExpiresAt: number`. `getClientSessionExpiresAtMs(tenantId)` reads the envelope. `coordinateClientRefresh(tenantId, action)` runs under tenant-named Web Lock where supported and otherwise single-flights within the tab; reads the current refresh token only after lock acquisition. Successful response is applied only while current stored token equals the attempted token or returned replacement and the provider still belongs to that tenant/session generation.

- [ ] Write failing tests for simultaneous independent coordinators; stale-token retry returning same replacement; storage removal logout; same-tenant logout or tenant switch during a delayed refresh; restart envelope/legacy restore; transient bootstrap/resume failure retention/retry; known absolute expiry clears only the client tenant session.
- [ ] Run `npm test -- src/auth/clientRefreshCoordinator.test.ts src/auth/tokenStore.test.ts src/contexts/AuthContext.test.tsx` (plus extracted hook tests when present), confirm behavioral failures.
- [ ] Implement coordination, versioned refresh metadata, cancellation/session-generation guard, and storage logout listener. Refresh updates must not trigger refresh loops across signed-in tabs. Transient failures retain credentials and schedule bounded retries; only actual 401/403/current cutoff clears the session. In-memory access tokens remain unpersisted.
- [ ] Re-run focused tests, then targeted ESLint for owned TypeScript files and `npx tsc -p tsconfig.build.json --noEmit` when coordinated with root. Root owns full application build/integration.

### Task 4: Focused verification and handoff

**Files:** `.superpowers/sdd/configurable-controls-20261217/sessions.md`.

- [ ] Review the final diff against the spec and all five Review Focus cases; include exact cutoff, concurrency, rollback, tenant/auth refresh, logout, deactivation and transient failure evidence.
- [ ] Record commands, expected failing outcomes, final passing counts, unrun database/browser/deployed-setting boundaries, changed files and root integration requirements.
- [ ] Run `git diff --check` in each changed repository and report owned changes to root. No staging/commit.

## Acceptance limits

Focused automated tests establish source behavior only. Browser restart/multi-tab behavior on deployed origins, configured production TTLs, deployed grants, and cookie/CSRF hardening require separate acceptance. Stateless access issued before logout/deactivation remains valid for at most its capped short lifetime, never past absolute session expiry.

## Approved extension: administrator policy configuration

Root authorized this extension after the core family handoff. This section replaces the earlier proposed read/manage integration gap; use only exact `session_policy:configure` with explicit ALL scope. Root owns common/UI permission constants, settings route gate, master includes and final generation/integration. No role-label grant is created.

**Owned backend:** `kabipay-auth/src/session_policy/{mod.rs,model.rs,authority.rs,repository.rs,service.rs,handlers.rs,handlers/tests.rs}`, library export and client-plane main route; `tests/session_policy_postgres.rs` and shared guarded `tests/support/mod.rs` (also used by the existing core acceptance).

**Owned UI:** `src/auth/sessionPolicyClient.ts`; `src/modules/admin/session-policy/{sessionPolicyModel.ts,sessionPolicyModel.test.ts,useSessionPolicy.ts,SessionPolicyPanel.tsx,SessionPolicyPanel.test.tsx}`; `src/modules/admin/AdminSettingsPage.tsx` Sessions tab.

**Schema/docs:** extend only 0144 with `client_session_policy_revision` and canonical EMPLOYEE-module permission seed; no role assignments. New `hrms-database/provisioning/client-sessions/{README.md,auth-runtime-grants.template.sql}` is a generic, unexecuted, rollback-only integration contract. Do not assume the Auth DB username or bypass the established grant runner.

- [x] Observe actual UI RED for duration/reason controls, save version/request identity, lost-response retry and conflict recovery; implement the form and ALL-only tab/panel.
- [x] Observe actual Rust RED accepting permission without ALL scope; implement the exact permission/scope predicate and fresh transaction authority reload.
- [x] Implement GET/PUT `/auth/client/session-policy`: verified bound client bearer, current active tenant/account/employment, exact ALL permission. Tenant/user come only from the bearer. GET returns effective version/durations, DEFAULT/TENANT source and latest 20 revisions. Defaults are virtual version 1, 432000 absolute, no idle limit, 3600 access.
- [x] Share `company-account-admin:{tenant}` transaction advisory lock with current RBAC/account writers; lock current account and linked employment, reload permissions from DB, compare expected version. First explicit override stores version 2. Validate nonnil UUID request ID, reason trimmed to 1..1000 plain-text characters, absolute 60..432000 seconds, idle NULL or 60..absolute, access 1..min(3600,absolute). Check version arithmetic.
- [x] Write policy and immutable revision in one transaction. Unique tenant/version and tenant/request ID; tenant-bound actor FK; database trigger rejects audit UPDATE/DELETE. Stale expected version returns `409 CLIENT_SESSION_POLICY_VERSION_CONFLICT`; changed actor/payload under a reused ID returns `409 CLIENT_SESSION_POLICY_REQUEST_CONFLICT`. Identical retry rechecks live authority, returns current readback plus its original `acceptedRevision` receipt, and does not reapply old values or insert another revision.
- [x] UI validates durations/reason, preserves edits on conflict, requires explicit reload, retains the same request ID for unchanged network-failed retries, and explains existing families retain their saved policy/absolute expiry. Existing family revocation remains a separate operation.
- [x] Run focused Auth policy library tests plus guarded native acceptance after the coordinated Cargo slot. Verify current authority, foreign tenant, expected-version competition, replay, audit rollback/immutability and old/new family snapshots.
- [x] Rerun focused UI tests/targeted lint and tracked whitespace/XML checks. Record raw logs, limits and exact ownership in sessions evidence.

Deployment Auth-role binding/current_user, exact catalogue/grant acceptance and real-origin browser acceptance remain unverified; source and owned local fixture results must not be represented as deployment evidence. Legacy adoption preserves the stored session timestamp, which may be the last rotation, and cannot recover original login time.