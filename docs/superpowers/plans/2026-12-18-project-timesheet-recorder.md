# Project and timesheet recorder implementation plan

> **For agentic workers:** Use superpowers:executing-plans inline, task by task. Preserve the existing branch and dirty work; no delegation or commits.

**Goal:** Add concrete source-bound recording scenarios for the approved project/task/employee allocation/time-entry/independent review chain.

**Architecture:** Keep the existing nine stories and their request verifier intact. New scenarios use an explicit typed write capture and operation-specific result/read-back checks because catalogue mutations return codes while allocation and rejection return booleans. Eight small stories share only confirmed, checkpointed identities; navigation and preparation never establish business success.

**Tech stack:** Existing standalone Node ESM recorder, Playwright API, TypeScript AST discovery, Node pure tests; no added dependencies.

**Spec:** Parent Task10 in `2026-12-17-configurable-controls.md`, training contracts in `2026-12-17-training-guides.md`, and `tools/demo-recorder/AGENT.md`. Parent accepted only the first project/timesheet wave on 2026-12-18; the other seven proposed groups remain unimplemented.

## Global constraints

- No recording, browser/network/business runs, publishing, deployments or media-registry completion changes in this implementation slice. Root owns those later steps.
- Keep origin/API allowlists, local credential handling, current CAPTCHA approval, one-minute outcome-preserving export and no automatic write retry rules.
- No RTK, Dart/Flutter, commits, branch/worktree changes or credential-file reads/edits. Use native commands. Respect root's global heavy queue.
- No product/source-auth changes, policy changes or permission assignment. Configuration names demo actors/data; actual permissions and current workflow eligibility remain enforced by the app.
- Blank names, invalid dates/hours/UUIDs, ambiguous rows, missing dependency receipts, mismatched request identity and uncertain writes stop the story.

## Source and story boundaries

Exact source owners are `admin/timesheetCatalog/{TimesheetCatalogue,TimesheetCatalogueContent,useTimesheetCatalogue}.tsx/.ts`, `hr/HrTimesheetProjectAssignmentsPage.tsx`, `attendance/components/TimesheetEntryForm.tsx`, `timesheet/TimesheetPage.tsx` and its controls/calendar, `hr/HrTimesheetsPage.tsx`, and `api/documents/{clientOperations,hrWorkspace}.graphql` under `src/modules`/`src` as appropriate.

1. `project-catalogue`: create project, retain generated code, edit that exact row's name, show persisted table result.
2. `project-task`: select that project, create task, retain generated code, edit that exact task name, show its table result.
3. `project-allocation`: select the configured exact employee, verify the configured expected existing project codes, preserve them while adding the created project, and read back the exact saved set.
4. `timesheet-entry`: actual employee creates and edits one entry using the confirmed project/task. Store entry ID, work date, project/task and run marker only after confirmed responses.
5. `timesheet-submit`: verify the configured Monday/week/employee and only the run's intended entries, submit that week, retain its exact batch/workflow identity and show current status.
6. `timesheet-approve`: an independent eligible approver locates that exact batch and current pending step. Bind both ID and expectedWorkflowStepId before transmission; distinguish intermediate PENDING from final APPROVED.
7. `timesheet-rejection-submit`: create a separate run-marked entry and submit a distinct configured editable week. Never reuse the approved batch for rejection.
8. `timesheet-reject`: independently reject only that second batch/current step with the configured reason, then read back REJECTED because the mutation itself returns only Boolean.

Each story keeps its own complete action/outcome scenes within the existing <=60 second exporter contract. A story that exceeds it remains blocked for a later split; its outcome is never cut.

## Review focus

- Code/name and Boolean results must not be interpreted as missing `.id`, nor as sufficient proof without the exact operation-specific read-back.
- Names and display labels can collide; saved server codes/IDs and exact mutation-variable guards remain authoritative.
- Employee project allocation must not silently discard existing assignments or reinterpret an empty assignment set without explicit configured preconditions.
- Week submission covers all entries in that week; refuse unrelated existing entries or locked/ineligible dates before submission.
- Approval and rejection require distinct batches and current pending-step identity. A stale step, own submission or intermediate approval must never be presented as final success.

## Task 1: Configuration and pure result contracts

**Files:** Create `tools/demo-recorder/src/scenarios/project-contracts.mjs` and `test/project-workflow.test.mjs`; extend `src/config.mjs` and `demo.example.json` only for these eight stories.

**Interfaces:** `validateProjectStory(id, config)` validates explicit names, employee UUID/label, expected assignment codes, two real dates in distinct Monday weeks, decimal hours and rejection reason. Pure validators consume a captured operation response plus explicit expected variables and return only confirmed code/ID/status facts.

- [x] Write and observe pure RED for invalid/blank configuration; false Boolean, GraphQL errors, wrong code/name/employee/week/entry/current step, ambiguous read-back and intermediate PENDING.
- [x] Implement the validators using the current GraphQL return shapes. Generated codes are outputs, never invented inputs.
- [x] Run focused pure tests GREEN; no live config or credential loading.

## Task 2: Confirmed write capture with explicit binding

**Files:** Create `tools/demo-recorder/src/workflow-capture.mjs`; extend the pure workflow test.

**Interfaces:** `captureWorkflowWrite(ctx, {field, expectedVariables, click, verify})` blocks a different field target or nested variable payload before transmission, checkpoints not-submitted/uncertain/confirmed states, invokes an operation-specific verifier, and returns its confirmed result. Read-back helpers observe exact source GraphQL fields and reject duplicate or absent target rows. Existing `captureMutation` stays unchanged.

- [x] Observe RED for another employee/entry/batch/step being sent, rejected/uncertain response and repeated write attempt after uncertainty.
- [x] Implement with the existing request route guard/checkpoint conventions. Do not retry mutations.
- [x] Observe pure GREEN with request/response doubles that assert no wrong-target action is forwarded and no uncertain write is replayed.

## Task 3: Project, task and allocation stories

**Files:** Create `tools/demo-recorder/src/scenarios/projects.mjs`; extend the source-contract test in Task5.

**Interfaces:** Export `recordProjectCatalogue`, `recordProjectTask`, `recordProjectAllocation`; resources retain confirmed `code`, `name`, `employeeId`, assigned codes and run identity.

- [x] Implement source selectors: catalogue anchors `timesheet-settings.project-catalog` and `.task-catalog`, exact form labels `New project name`/`New task name`/`Edit name`, table row generated code, `Edit name`/`Save name`, and assignment anchor `hr-timesheet-assignments.editor` with exact Employee and project-code checkbox.
- [x] Capture `createTimesheetProject`, `renameTimesheetProject`, `saveTimesheetTask` and `setEmployeeTimesheetProjects`; validate exact catalogue and assignment read-backs before recording outcome scenes.
- [x] Keep each story blocked when its confirmed dependency is absent. Do not choose the first project, task, employee or row as fallback.

## Task 4: Entry, submission and independent review stories

**Files:** Create `tools/demo-recorder/src/scenarios/timesheets.mjs`; extend the pure workflow test.

**Interfaces:** Export `recordTimesheetEntry`, `recordTimesheetSubmit`, `recordTimesheetApprove`, `recordTimesheetRejectionSubmit`, `recordTimesheetReject`. Store separate confirmed approval/rejection entry and batch resources, including employee/week and current workflow step.

- [x] Use exact `Work Date`, `Hours`, `Project`, `Task Type`, `Submit Entry`, `Save Changes` and current source anchors for entry/week/HR actions. Retain the run marker in notes.
- [x] Capture create/update entry and submit week with exact date/project/entry/week guards. Confirm the selected week contains only intended demo entries before sending its submit mutation.
- [x] Read the exact HR batch and current pending step; require eligible independent review. Guard both request variables, and confirm approval status or rejection read-back for the same batch.
- [x] Observe pure RED/GREEN for distinct-week/batch requirement, own submission, stale step, wrong batch and PENDING intermediate caption behavior.

## Task 5: Shared discovery/registry integration and finite handoff

**Files:** Modify `tools/demo-recorder/src/scenarios/index.mjs`, `src/discover.mjs`, `README.md`; create `test/project-source-contracts.test.mjs`.

**Interfaces:** Eight new story definitions declare exact task metadata, role/session configuration and dependency resource keys. Discovery includes only the selected component/operation sources above. Source baselines change only after reviewing those exact files; adding scenarios never creates a recorded media version.

- [x] Observe RED when any first-wave runner, source operation/selector or required dependency is absent, and when a planned scenario is treated as a completed clip.
- [x] Register the concrete runners and narrow reviewed source files without changing existing nine story IDs or their sample/live disclosures.
- [x] Run focused pure tests and syntax checks under the parent queue. Report source implementation, test outcomes and unrecorded/deployment gaps separately.
- [x] Leave actual captures, outcome-frame/video/caption inspection, content hashes, publishing and LMS task/media integration to root. No commit.

## Execution ledger — 2026-12-19

Source implementation complete; all eight first-wave stories remain **UNRECORDED**.

- Ruling: retain the original nine default stories and require explicit selection for the eight new runners. This prevents a normal regeneration from silently starting newly introduced business workflows.
- Ruling: use operation-specific code/Boolean/entry/batch contracts. Do not manufacture `.id` for catalogue or Boolean mutations.
- Ruling: current identity/read-backs use only fixed source-defined read queries at the existing allowlisted gateway with current UI authorization and exact tenant headers held in memory. A changed session/tenant, redirects or malformed/partial/cap-sized responses fail closed. No headers enter evidence.
- Ruling: the week-only submit API has no atomic entry-set precondition. Verify the complete intended set before and after; any concurrent change leaves an uncertain write and blocks the chain. This is a capture limitation, not an API change.
- Observed functional RED: six initially unimplemented positive contracts; absent concrete registry runners; valid parameterized mutation parsing; transport redirect/retry policy; unchanged edit configuration; missing submitted-entry contract; malformed GraphQL error shape. These then passed the focused offline checks.
- Final verification: `node --test --experimental-test-isolation=none test/*.test.mjs` — **36/36 GREEN**, including **17 first-wave cases**. Retained actual TAP: `.superpowers/sdd/configurable-controls-20261217/project-recorder-pure-green.log` in the parent workspace.
- `node --check` — all **11 owned modules GREEN**. Scoped `git diff --check` passed. The source baseline adds only 16 reviewed files; all 41 previous source hashes are preserved.
- Implemented files: `src/scenarios/{project-contracts,project-reads,project-ui,projects,timesheets}.mjs`, `src/workflow-capture.mjs`, the three focused test files, and narrow registry/config/runner/CLI/discovery/example/README integration.
- Confirmed-write evidence retains returned identity even if a later UI outcome fails. Uncertain writes survive resume and prohibit subsequent writes. Existing assignments are preserved as an exact guarded union; empty assignment semantics require explicit configuration.
- Not executed: browser, network, real demo reads/writes, capture/export, frame/caption QA, publishing, deployment or media-registry updates. Existing source hashes were not refreshed to conceal unrelated drift. Root owns those boundaries and source/deployment review before capture.
- Remaining feature tutorial groups are proposal-only. No commit or credential-file access.
