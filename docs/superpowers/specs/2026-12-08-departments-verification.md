# Department workflow verification and rollout

Use Company settings > Departments (`/admin/settings?tab=departments`), then Create department. Employee write/manage with ALL scope is required. Other settings tabs retain their own permissions.

## Rollout order

1. Apply tenant migration 0135 through the existing migration workflow. Existing normalized-code or trimmed case-insensitive name collisions, including retired departments, halt migration and require a reviewed data decision; this change does not rename or merge departments.
2. Prepare/review/apply the existing runtime-grants workflow with the new `department_columns.py` Employee contract: department ORM SELECT/INSERT plus UPDATE(id) for the parent shared-row lock.
3. Deploy Employee service, refresh/recompose the gateway schema, then deploy UI. The Employee subgraph exports the new query and mutation; no gateway code change is needed.
4. Verify creation with/without a parent, duplicate feedback, scoped denial, and employee selection in the deployed application.

The employee create and edit forms use searchable, paginated department references under their existing employee-read authorization. The importer continues to resolve one department by name.

No deployment or live database changes were performed.

## Recorded checks

Follow-up review fixes: 8 isolated PostgreSQL regression tests passed, including duplicate names through the create service and a direct writer; the employee-reference authorization test passed; 22 GraphQL message tests passed; production TypeScript, the new selector's ESLint, and the GraphQL callers check passed. The selector DOM test could not start its Vitest worker, so it and browser acceptance remain unverified.

- Backend validation/authorization unit tests: 5 passed.
- PostgreSQL integration tests: 7 passed, including create/audit/reference round trip, duplicates, concurrent/direct-writer races, parent ownership, audit rollback, and paginated literal search.
- Runtime-grant policy tests: 11 passed (2 department requirements, 9 existing policy cases).
- Production TypeScript check and focused ESLint: passed.
- GraphQL callers check: no handwritten operations in 1,094 production TypeScript files.
- Typed department client: regenerated successfully against the Employee service's exported SDL.
- Migration XML parsed; actual index SQL passed a rolled-back PostgreSQL 17 smoke test covering Unicode whitespace, deleted-code reservation, and tenant separation.
- Independent Astra source review completed after a GPT 6.1 sol summary; both findings were addressed with database-enforced canonical uniqueness.
- DOM tests could not initialize their jsdom workers within Vitest's startup deadline (both threads and process workers). The permission/error-message files completed 52 assertions in the combined run, but that combined run failed on DOM-worker startup. Browser/UI behavior remains unverified.

The PostgreSQL integration regression run caught a real query-builder tokenizer issue in the initial search expression. The corrected filter uses an explicit `!` LIKE escape and separate bound name/code patterns; the fixture covers name-only/code-only searches and literal wildcard/escape characters.

## Focused native commands

From `D:\work\heliorventures\hrms-ui`:

```powershell
node node_modules/vitest/vitest.mjs run src/modules/admin/departments/DepartmentsPanel.test.tsx src/auth/permissionService.test.ts src/utils/graphqlUserMessage.test.ts src/modules/admin/email/EmailSettingsPanel.test.tsx --maxWorkers=1
node node_modules/eslint/bin/eslint.js src/modules/admin/departments src/modules/admin/AdminSettingsPage.tsx src/auth/permissionCapability.ts --ext ts,tsx --max-warnings 0
node node_modules/typescript/bin/tsc -p tsconfig.build.json --noEmit --incremental false
```

From `D:\work\heliorventures\hrms-svc`:

```powershell
cargo test --offline -p kabipay-employee --lib department -- --nocapture
./scripts/test-departments.ps1 -PostgresBin 'C:/Program Files/PostgreSQL/17/bin'
# Or omit -PostgresBin to use the existing postgres:16-alpine Docker image.
cargo run --offline --quiet -p kabipay-employee --example export_schema | Set-Content -Encoding utf8 ../hrms-ui/employee-departments.graphql
```

Validate/regenerate against the authoritative local SDL from `hrms-ui`:

```powershell
npm run codegen:departments -- --schema-path employee-departments.graphql
```

From `D:\work\heliorventures\hrms-database`:

```powershell
py -3 -m unittest discover -s provisioning/runtime-grants/tests -p test_department_requirements.py
```

The PostgreSQL fixture uses synthetic identities, an owned loopback cluster/database, actual migration index SQL, and guarded cleanup. It never loads repository environment files or connects to application databases.
