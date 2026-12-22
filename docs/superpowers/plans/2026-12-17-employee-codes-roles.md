# E5/E6 employee codes, DOJ directory and tenant roles implementation plan

> Required execution: the assigned worker implements this focused plan inline, with no subagents or commits. Root controls shared file integration and Cargo scheduling.

**Goal:** Preserve existing employee identifiers and allocate tenant-scoped next codes transactionally; order directory pages by DOJ; support safe custom tenant-role lifecycle and delegated access editing.

**Spec:** ../specs/2026-12-17-configurable-payroll-employee-controls-design.md (Employee codes, roles, projects and comp-off; shared authority; E5/E6 acceptance).

**Global constraints:** Existing feat/organization-cross-company-management and dirty work stay intact. Native commands only. No Dart/Flutter, environment/secret reads, live writes, commits, staging, deployment, branch/worktree changes or generated-client edits. Root owns shared changelog/runtime grants/generated clients. Reserve migration 0145_employee_codes_roles. Existing codes, including deleted records, are immutable. DOJ never determines allocation. No client-only paging sort. Capability and scope, never role labels, determine access.

## Ownership and interfaces

- New service modules: hrms-svc/crates/kabipay-employee/src/services/{employee_code_service,employee_create,tenant_role_lifecycle,tenant_role_delegation}.rs.
- New resolver modules: hrms-svc/crates/kabipay-employee/src/resolvers/{directory_order,employee_controls,tenant_roles}.rs.
- Shared hooks: services/mod.rs and resolvers/mod.rs registrations; resolver query.rs directory cursor/query hooks and permission catalogue; mutation.rs createEmployee and tenant-role field hooks; types.rs CreateEmployeeInput and tenant directory role fields.
- Existing service files: rbac_admin_service.rs and rbac_access_configuration.rs for revision/audit/delegation hooks; employee_service.rs only immutable code enforcement and coordinated transaction hook. Root/other worker owns probation.rs and generic status/DOJ lifecycle.
- New migration: hrms-database/changelog/migrations/0145_employee_codes_roles/employee_codes_roles.xml. Root integrates master changelog and required runtime grants.
- GraphQL source: hrms-ui/src/api/documents/{employeeControls,tenantRoles}.graphql; hrms-ui/src/api/schema-extensions/employee-controls.graphql; existing organizationEmployee.graphql directory sort argument. Root regenerates clients/schema.
- UI: hrms-ui/src/modules/hr/{HrAccessManagementPage,components/TenantRoleLifecycle,useTenantRoleLifecycle}.tsx (hook .ts); src/modules/admin/components/{CreateEmployeeModal,EditEmployeeModal}.tsx; src/modules/organization/employee-directory/{useEmployeeDirectory,EmployeeDirectoryBrowser}.tsx (hook .ts), directory sort helper as needed.
- Evidence: D:/work/heliorventures/.superpowers/sdd/configurable-controls-20261217/employee-codes-roles.md.

## Review focus

1. A backdated create and a concurrent create allocate distinct NEXT codes; retries bind tenant/actor/request payload and return the same employee.
2. Soft-deleted mixed-format codes stay reserved; bootstrap halts for reviewed configuration instead of guessing a format.
3. Manual create overrides need employee:code_override ALL, reason and normalized collision check; same-family overrides advance high-water; subsequent edits cannot renumber.
4. Directory cursors bind version and direction and include nullable DOJ, employee code and UUID; null DOJ stays last in both directions.
5. A custom-role manager cannot grant an unentitled permission or exceed current direct scope, self-escalate, alter built-in identity or remove the last effective administrator.

### Task 1: migration and pure code/cursor boundaries

Files: create migration0145 XML; create employee_code_service.rs and directory_order.rs with inline focused tests; register modules.

- Write failing tests for normalized format parsing, padding/exhaustion, mixed bootstrap rejection, override high-water and version/direction cursor rejection before implementing helpers.
- Run coordinated cargo test -p kabipay-employee employee_code and directory_order filters, recording RED.
- Implement EmployeeCodeFormat with validated ASCII prefix, padding 1..=18, positive bounded high-water and checked increment. Bootstrap scans all tenant codes once under the counter lock; mixed/ambiguous codes require explicit reviewed starting high-water.
- Migration adds policy/counter, idempotent create receipts, append-only code/role audit and role revision; normalized uniqueness includes soft-deleted employee codes and fails on pre-existing collision. Protect code updates at storage boundary and add nulls-last DOJ indexes. Do not renumber or rewrite existing employee rows.
- Implement version 1 cursor encode/decode with DateOfJoiningAsc/Desc and all tie-breakers; build aligned keyset predicate/order; reject legacy cursor.
- Verify focused helper tests GREEN and XML parse/offline migration assertions. No database installation claim.

### Task 2: transactional employee creation

Files: employee_create.rs, employee_code_service.rs; coordinated mutation.rs/types.rs; immutable code guard only in employee_service.rs; employee_controls.rs for policy read/configure.

Interfaces: create_for_actor(db, tenant_id, actor_id, data: NewEmployee, login: Option<NewLoginAccount>, command: EmployeeCreateCommand) -> KabiPayResult<employee::Model>. Command includes request UUID, optional override/reason, normalized nonsecret payload fingerprint and explicit override authority. configure policy uses expected revision and audited actor.

- Add failing tests: missing override authority/reason rejected before writes, payload-changed retry conflict, completed receipt replay, deleted-code collision, separate tenant counter and transaction rollback.
- Create transaction obtains per-tenant allocation lock; validates current actor authority, policy revision/bootstrap, locks counter, binds receipt and allocates code; existing employee/login write occurs in that same transaction; save receipt and audit then commit. Never store password/hash in receipt/audit fingerprint.
- Keep legacy/import supplied identifiers explicit at their existing internal interfaces and enforce normalized history uniqueness. Ordinary create blank code means automatic allocation; explicit supplied code means authorized override.
- Add policy query/configure for prefix/padding/high-water and reviewed mixed-format bootstrap, with a displayed nonreserving preview.
- Run focused tests GREEN; root owns coordinated package compilation.

### Task 3: custom role lifecycle and delegation

Files: tenant_role_lifecycle.rs, tenant_role_delegation.rs, tenant_roles.rs; rbac_admin_service.rs, rbac_access_configuration.rs, query.rs/types.rs integration.

Interfaces: role lifecycle commands require current direct role:manage ALL under existing tenant authority lock, expected revision, reason; return role ID/revision. All access transports call one validated replacement. Role lifecycle audit snapshots have operation, actor, tenant, revision and prior/new state.

- Add failing tests for normalized name validation, built-in rename/archive, stale revision, cross-tenant target, active login orphaning, revoked direct actor, absent entitlement, invalid scope and scope ceiling.
- Create empty custom role; rename presentation only; archive soft-deletes only a custom role and preserves audit. Refuse archive while any active account would lose its final active role; preserve serialized self/last-effective-admin guard and revoke sessions/version authorization on changed assignments.
- Resolve assignable catalogue from module entitlements and effective current direct actor grants. Allow only supported scopes at/below actor scope and require direct grants rather than organization capabilities. Prevent changes to a role assigned to actor if they gain an effective capability/scope.
- Add revision compare-and-swap, audit and current authority checks to existing atomic replacement; compatibility endpoints remain protected and increment revisions. Keep built-in identity protected and current permission UI reusable.
- Focused role/delegation tests GREEN, with explicit remaining PostgreSQL concurrency validation limits.

### Task 4: source contracts and UI

Files: documents/extensions listed above; TenantRoleLifecycle.tsx/useTenantRoleLifecycle.ts and tests; CreateEmployeeModal.tsx/test, EditEmployeeModal.tsx/test; directory hooks/browser/tests.

- Add failing tests proving create defaults to server allocation with stable per-submission request key, unauthorized users cannot override, override reason is required, API error preserves request key, code edit is read-only, role lifecycle reloads role list and system identities are protected, directory sort restarts pages with selected server direction.
- UI shows Automatic code and nonreserving preview; authorized override and reviewed policy configuration are explicit forms. New employee submit includes requestId and reason only for override; retain retry UUID until success/reset.
- Add create/rename/archive custom-role controls within existing HR access management. Require reason, show role revision, refresh after changes and retain safe errors.
- Default DOJ oldest first, allow newest first; pass direction to server and reset cursor/cache when changed. Existing loaded rows keep server ordering.
- Root regenerates clients after schema handoff; then run exact Vitest files and selected ESLint/typecheck only under root coordination.

### Task 5: focused validation and handoff

- Run authorized focused commands only; coordinate all Cargo with root. Record command, exit code, test counts, known baseline failures and unexecuted runtime checks.
- Review diff by owned exact paths; verify no unrelated dirty changes removed and no secrets/generated clients touched.
- Report root schema additions, runtime table/function grants, migration include and remaining live acceptance: installed schema/trigger behavior, concurrent create+retry+bootstrap, two-tenant isolation, custom-role effective revocation and stable multi-page DOJ ties.

