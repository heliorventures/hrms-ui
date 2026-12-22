# Asset recorder increment — three opt-in stories

**Status: source increment implemented, independently reviewed and registered opt-in; unrecorded.** Root approved the exact three stories and fixed-registry read extraction, received an independent call-chain review without important defects, then released exact index registration. This child plan adds recorder source only. Root owns actual demo execution, source/deployment matching, capture QA and media integration. Recorder source and the four FNF/organization files are frozen for final handoff.

## Goal and exclusions

Implement exactly three <=60-second stories on one newly created, run-marked asset:

1. Create it with multiline configuration details, edit those details, then explicitly clear them and show the persisted blank configuration.
2. Allocate that exact asset to one configured active employee.
3. In the actual assignee's authenticated session, accept that exact active allocation and retain the first acknowledgement evidence across subsequent read-back/reload.

Return, retirement, reallocation, category creation, unrelated inventory editing and other tutorial groups stay backlog. No product/auth/schema/RBAC changes, credential files, installed dependencies, browser/network/database execution, messages, media versions or publication. Node pure checks are allowed; typed lint/Vitest/build need root's queue. Source/test success is not a recorded clip.

## Reviewed source and actual permissions

UI owners: `src/modules/workplace/AssetsPage.tsx`; `assets/{useAssetsWorkspace,assetTypes,assetValidation,AssetsWorkspaceSections,AssetModal,AssetInventorySection,AssetAssignmentModal,AssetAllocationsSection,AssetOptionPicker,AssetSectionToolbar,AssetPager}.tsx/.ts`. Tab routing is defined by `src/hooks/usePageTabs.ts`: `?tab=inventory` and `?tab=assignments`, validated against available tabs. The page route is `/workplace/assets`.

GraphQL: `src/api/documents/assets.graphql`. Source permission checks were read in `hrms-svc/crates/kabipay-assets/src/resolvers/{query,mutation}.rs`, `kabipay-common/src/context.rs` and the exact acceptance service function. No backend changes are proposed.

- Inventory create/update and employee options require **explicit `assets:manage ALL`**. Registry read accepts explicit `assets:read ALL` or manage ALL; narrowed reads follow the actual employee filter and redact purchase value.
- Acceptance requires **`assets:self SELF`**, a current resolvable linked employee, and a tenant-owned allocation to that employee. The service requires an active allocation and assigned asset; it retains the first accepted timestamp/employee on repeats.
- `assetAllocationsPage(... selfOnly:true)` explicitly selects SELF authority even when that actor also has inventory permissions. Setting `employeeId` to the configured employee is constrained by the actual server-resolved viewer scope. This proves the assignee binding without adding `employee:read`, inventing a local user or decoding claims.
- UI acceptance is shown in the self view. Use the `My Assets` selection when the actor also sees inventory; otherwise its assignments tab is already self-only. Check the emitted read variables and the fixed SELF read-back, rather than assuming the tab label establishes scope. Purchase value must be null/absent in this view and must not enter learner captions/evidence.

No actor receives a role or permission as capture setup. Missing access blocks the story. Current actor/tenant headers remain bound by the already reviewed transport guard.

## Exact story and existing task mapping

New runner/story IDs may be `asset-configuration`, `asset-allocation`, `asset-acceptance`. These are recorder IDs, **not newly invented registry action task IDs**. Map only existing inventory IDs:

| Story | Existing task IDs | Required confirmed resource |
| --- | --- | --- |
| Configuration create/edit/clear | `workplace-assets-assets-management` | None; create a new run-marked asset only |
| Allocation | `workplace-assets-assets-assignment` | Confirmed created asset UUID/current snapshot |
| Acceptance | `workplace-assets-assets-my-assignments` | Confirmed allocation UUID + asset/employee/date binding |

`workplace-assets-assets-sections` remains a navigation task. Category and return tasks remain unimplemented by this increment. Root reviews learner access and exact task-to-media semantics before integrating any eventual clip. None of these existing task IDs gets a media version from this source work.

The implemented `asset-stories.mjs` export was registered only after root's explicit review release. The three asset stories remain opt-in; the default nine are unchanged. No current media registry was changed by this increment.

## Configuration and fail-closed preconditions

Use an `assets` configuration object with:

- Existing active category UUID and exact displayed `name (code)`; optional existing location UUID/label.
- Short asset name/tag prefixes; actual name/tag include the run marker. Optional serial number includes a run marker. A filtered inventory read must establish no matching existing tag before creation.
- Two distinct nonblank configuration strings, each <=4000 Unicode code points, using short multiline demo text for capture. The final clear is an explicit empty UI textarea that must produce GraphQL **`configurationDetails:null`**, never omission. Optional purchase value/date default to explicit null to keep unrelated financial data out of the exercise.
- Exact employee UUID, employee code/full name and the UI picker label `${employeeCode} · ${fullName}`; actual ACTIVE employee option response must match all of them. Existing HR and employee role sessions are configured externally through the current tool; no new credential mechanism.
- Real allocation date, optional return date not earlier than allocation, and optional short condition text.

Reject invalid UUID/date/decimal values, blank or unchanged configuration edits, repeated IDs, ambiguous picker/row matches, inactive category/employee, missing resource receipts, mismatched tenant/actor, partial GraphQL results, inconsistent page metadata, excessive pagination, stale snapshots or any uncertain prior write. Never select the first option/row as a fallback.

Use only the newly created asset, while it is AVAILABLE. The upsert API has no expected-version input: read and compare its `updatedAt` and all preserved fields before editing, and verify the complete returned/read-back snapshot afterward. Do not infer an atomic compare-and-swap guarantee. Concurrent editing of the same demo asset blocks/requires reconciliation; no other existing asset may be substituted or overwritten.

## Typed write and fixed read contracts

Reuse `captureWorkflowWrite` unchanged: exact complete variables, one mutation root, same current page/session/tenant, no redirection or transport retry, durable not-submitted/uncertain/confirmed evidence and no replay after uncertainty. Generated asset/allocation IDs come only from verified server results.

Add a fixed asset read registry matching the existing source documents. Reuse the reviewed authenticated read transport; extract its fixed-registry factory only after root releases the relevant first-wave source, preserving existing project read behavior/tests. No caller/config-supplied GraphQL. Forward only current Authorization and exact tenant headers in memory, same allowlisted gateway, `maxRedirects:0`; never log or checkpoint header/request objects.

Read operations:

- `AssetCategoriesPage`: active category, exact configured UUID/name/code.
- `AssetEmployeeOptionsPage`: actual ACTIVE employee, exact configured UUID/code/name.
- `AssetInventoryPage`: unique run tag/category/status; exact asset fields including null configuration and unchanged optional fields.
- `AssetAllocationsPage`: manager read for exact new asset/employee ACTIVE allocation; assignee read explicitly `selfOnly:true` and exact configured employee. Bind asset, employee, allocation dates/status and acceptance pair. No unrelated allocations enter retained resources.
- `AssetLocationOptions` only when a nonblank location is configured; do not accept a cap-sized option list as complete.

Paged results must validate `currentPage`, `perPage`, count/total-pages consistency, has-next progression and duplicate row IDs, with a finite page cap. A filtered search that is absent or ambiguous stops the story. The private read transport does not create business writes.

Mutation contracts:

1. `upsertAsset(input)` — create has `id:null`; both edits bind the returned UUID. Guard every source-owned input field exactly. Validate returned UUID/category/name/tag/serial/configuration/purchase/date/location/status and one exact inventory read-back. Clear must return/read `configurationDetails:null`. Preserve all fields except the intended configuration change.
2. `assignAssetToEmployee(input)` — bind exact asset UUID, employee UUID, allocated date, nullable expected-return date and nullable condition. Result confirms a generated allocation UUID and the same asset/employee/status ACTIVE. Read-back must match dates/condition, null acceptance and no return; inventory now ASSIGNED.
3. `acceptAssetAllocation(allocationId)` — the mutation returns only `id`, `acceptedAt`, `acceptedByEmployeeId`. Require exact allocation UUID, real timestamp, and actual configured assignee UUID. Both the before and after SELF allocation reads must bind asset/employee/ACTIVE status. Persist that first acknowledgement pair in the run resource and re-read/reload to require the same pair. A matching toast or a Boolean is not sufficient.

Do not resend the acceptance mutation to demonstrate idempotence: the UI removes Accept after acknowledgement, and the generic guard disallows duplicate writes. The clip demonstrates persisted first evidence across reads; the existing service/native tests separately cover repeat-call immutability. An already acknowledged allocation without this run's confirmed evidence is a reconciliation boundary, not a fresh acceptance story.

## Source-bound action scenes

Configuration: `/workplace/assets?tab=inventory`, `assets.inventory-action` / `New Asset`, exact `New Asset` and `Edit Asset` dialogs, category picker group/region (`Category`, `Category options`, `Search category`), `Asset Name`, `Asset Tag`, `Configuration details`, `Save Asset`; exact table UUID/read-back plus run-tag cell and `Edit`. Show persisted configuration after create, after edit, then the cleared Configuration cell. Keep strings short enough for the hard duration budget; validate long Unicode limits offline rather than typing 4000 characters in a clip.

Allocation: `/workplace/assets?tab=assignments`, `assets.assignment-action` / `Assign Asset`; exact dialog, `Find Available Asset` + `Search`, `Available Asset` select by server UUID; employee picker `Employee`, `Employee options`, `Search employee`, exact `${code} · ${name}` option; `Allocated On`, optional `Expected Return On` / `Condition at Allocation`, `Assign Asset`. Show exact active assignment after read-back.

Acceptance: same assignments route in the actual assignee context, explicit SELF variables and exact newly allocated row, `Accept`; show the persisted `Acceptance` cell (`Accepted ...`) only after both mutation and exact SELF read-back. Reload and require retained timestamp/employee; show no inventory price. Navigation/preparation outside action scenes does not claim a completed allocation/acceptance.

## Finite implementation tasks after review

1. Add `scenarios/asset-contracts.mjs` plus pure tests. Observe meaningful RED for invalid config; wrong asset/employee/allocation; malformed or changed acknowledgement pair; null-vs-omitted clearing; inactive/returned/retired state; inconsistent/ambiguous pages; Unicode limit. Implement typed positive contracts and observe GREEN.
2. Add fixed `asset-reads.mjs` and the reviewed transport reuse/extraction. Prove same gateway/current context and no redirects/credential evidence. Re-run existing project capture/read pure tests to show the common guard remains intact. No code or fixture may mint claims/permissions.
3. Implement exactly `recordAssetConfiguration`, `recordAssetAllocation`, `recordAssetAcceptance` in cohesive scenario modules plus `asset-stories.mjs`. Reuse confirmed resource dependencies; save generated identities before outcome presentation; single write attempt only.
4. Add source-contract tests for the exact owning forms, GraphQL documents, permission facts and existing task IDs. Extend only these selected discovery sources/baselines after review. Keep asset stories opt-in and unrecorded. First-wave index registration waits for root's source release; no media/catalogue updates.
5. Run finite pure Node tests and module syntax checks. Send root exact source/test handoff and any hard live-capture preconditions. Root separately approves actual demo execution and checks deployment, outcome frames, captions, playback, <=60-second export, artifacts and media hashes before integration.

## Execution ledger — 2026-12-19

- Root approved this exact three-story increment and the cohesive fixed-registry read extraction. `captureWorkflowWrite` remains unchanged. After the bounded independent review found no important defect, root released `scenarios/index.mjs` for the exact asset import/spread. A functional missing-registration RED was followed by the four source/registration tests passing. The exact index SHA256 is `548677efeff4e94f7cdfdfaf88d3185cf8772b5ec54d2c880477b1b4b31a9396`; the UI discovery baseline has no recorder-index entry and was not blanket regenerated.
- Implemented `scenarios/{asset-contracts,asset-reads,asset-ui,assets,asset-stories}.mjs`. The three actual runners create/edit/clear one run-marked asset, allocate that exact asset, and accept its exact active allocation in the actual assignee SELF view. All are opt-in and explicitly unrecorded; existing task IDs are used.
- Observed functional RED for the initial five positive asset contracts, the two fixed/paged reads, and the missing three-runner export; their focused checks then passed. A separate scenario-entry regression demonstrated missing asset configuration being accepted before validation was wired; the corrected entry and optional-field checks passed.
- Extracted only the fixed authenticated transport into `src/workflow-reads.mjs`; existing project read queries, limits and capture guard remain intact. Existing 17 project/capture tests passed after extraction.
- Added blank identity/date asset configuration, source-bound form/query/permission tests and 14 selected asset discovery entries. The existing 57 baseline entries were preserved; the resulting 71 comprise 41 unchanged HEAD baselines and 30 current matching additions across both recorder increments. No blanket baseline refresh was performed.
- Final pure suite: **52/52 GREEN**, exit 0, including root's four publishing-selection regressions, retained at `.superpowers/sdd/configurable-controls-20261217/asset-recorder-pure-green.log` in the parent workspace. All three mapped IDs exist in the actual `kabipay-lms/data/training-media.json` task inventory: `workplace-assets-assets-management`, `workplace-assets-assets-assignment`, `workplace-assets-assets-my-assignments`. Thirteen owned module/test syntax checks and the scoped tracked-file whitespace check passed. A pure CLI `record --list` read lists 20 total stories, including these three; the same nine default IDs are asserted by test. These are source/test checks, without browser/network/database execution.

**Remaining live boundaries:** exact authorized demo roles/data and source/deployment matching; actual UI mutation/read-back success; assignee identity and retained first acknowledgement outcome frames; captions, playback and <=60-second export QA; artifact hashes and root-owned media integration. No asset clip was recorded or published. Return, reallocation, retirement, category creation and other tutorial groups remain backlog.
