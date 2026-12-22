# Department Creation Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline. Complete the already approved scope; do not commit.

**Goal:** Authorized company administrators can create real departments from Company settings.

**Architecture:** Add Employee service management query and creation mutation, backed by existing department storage and private transactional audits. Add a lazy settings tab with paginated search and optional parent search.

**Tech Stack:** Rust, async-graphql, SeaORM/PostgreSQL, React/TypeScript, GraphQL Code Generator.

**Spec:** ../specs/2026-12-08-departments-design.md

## Global Constraints

- No commits, staging, deployments, live database changes, or Dart/Flutter commands.
- Preserve unrelated maintenance-service changes and Cargo.lock.
- Tests/lint/typechecks/builds require separate delegation; prepare targeted checks if not granted.
- Use native executables and existing small-file patterns.

## Review Focus

- Concurrent or differently cased duplicate codes, including legacy/deleted records.
- Invalid, deleted, or cross-company parents and audit rollback.
- Missing or non-ALL permission scopes and missing/mismatched entitlements.
- Large lists, literal search wildcards, parent selection across pages.
- Tenant/authorization changes and late query or mutation responses.

### Task 1: Backend contract and transactional create

Files: new department validation, repository, resolver types/tests; existing query/mutation roots and module registration.

Interfaces: `companyDepartments(page: PageInput, search: String): CompanyDepartmentPage!`; `createDepartment(input: CreateDepartmentInput!): Department!`. Input: name, code, optional parentDepartmentId. Page contains existing Department DTO nodes and PageInfo.

- [x] Add validation and access regression tests before implementation.
- [x] Implement normalized inputs, scoped pagination, transaction lock, parent check, duplicate check, insert and private audit.
- [x] Register roots; add disposable PostgreSQL round-trip, concurrency and rollback coverage.

### Task 2: Settings UI and generated API

Files: department GraphQL documents/schema/client generation, focused Departments components/hooks/tests; settings tabs, permission capability and navigation keywords.

- [x] Add UI tests for permission boundaries, creation payload, success/error, pagination, and identity change.
- [x] Generate typed documents from local contract; provide authoritative service-SDL verification.
- [x] Implement list/search/retry, create form, searchable paginated optional parent selection, and success feedback.
- [x] Add settings route permission and tab without granting administration/email access.

### Task 3: Verification and review

- [x] Run only delegated checks; otherwise provide exact native commands. Backend 5/5, PostgreSQL 7/7, policy 11/11, focused lint, production typecheck and actual-SDL code generation passed. DOM workers timed out before initialization; this remains an explicit validation limitation.
- [x] Inspect whitespace, changed files and unrelated-change preservation.
- [x] Review every approved requirement and security boundary, fix confirmed issues, document remaining runtime proof.

## Execution notes

Scope and implementation cost approved in chat. No additional design permission gate is needed. Focused checks subsequently authorized. GPT 6.1 sol summary and independent Astra review completed. Both P2 findings (legacy Unicode whitespace normalization and importer/management race) are addressed with PostgreSQL-owned canonicalization and a normalized unique index in migration 0135. The fixture loads actual migration SQL. Employee runtime SELECT/INSERT and parent-row lock rights were added to the provisioning contract. No live migration or grants were applied.

