# Remaining tutorial groups — proposal only

Parent Task10 requires actual feature coverage. This is a bounded grouping proposal for review, not authorization to implement or run another group. Root owns demo capture approval, deployment/source matching, real media QA, publication and LMS media integration. No browser/network/business actions or new recorder runners were used to prepare this proposal.

## Verified inventory and boundary

The current embedded registry at `hrms-svc/crates/kabipay-lms/data/training-media.json` contains **257 tasks, 9 tasks with media and 248 without media**. **230 tasks still require access review**. `scripts/video-guides/task-registry.mjs` deliberately exposes unmapped tour tasks as `learning:manage ALL` inventory; that fallback is not a reviewed learner audience or permission grant.

The first wave implements eight opt-in project/task/timesheet runners, all **unrecorded**, against existing task IDs. Its four route families contain 17 inventory tasks; the eight runners do not complete all 17. Editing/locking policies, deletion and export remain separate gaps. No registry/media version was created by the first wave.

The seven groups below partition the other **240 inventory tasks** by source route. Counts identify backlog ownership, not recorded clips or reviewed business actions. Each group's first increment is capped below; subsequent increments need a finite source/action contract before implementation. An overview, filter, navigation tab or opened dialog cannot establish a completed mutation workflow.

| Group | Existing inventory tasks | First increment cap |
| --- | ---: | ---: |
| People, organization identity and authority | 54 | 6 stories |
| Attendance, leave and calendars | 42 (3 with existing media) | 5 stories |
| Payroll, bank, loans, expenses and final settlement | 44 (4 with existing media) | 8 stories |
| Asset lifecycle | 5 | 3 stories |
| Learning and versioned training | 3 | 4 stories |
| Workplace employee processes | 48 | 4 stories |
| Company operations and self service | 44 (2 with existing media) | 3 stories |

Every story remains <=60 seconds with complete action and persisted outcome scenes. Split longer work; retain its outcome. Existing nine recordings stay intact, with their actual sample/live disclosures.

## 1. People, organization identity and authority

Existing explicit IDs: `employee-next-code`, `employee-export`, `probation-case`, `probation-hod`, `probation-hr`, `probation-legacy`, `tenant-roles`, `session-policy`. Relevant existing tour IDs include `organization-workspace-organization-workspace-sections` and `organization-documents-organization-company-document-upload`; the workspace overview cannot stand in for a cross-company command.

Routes: `/admin/employees`, `/organization/employees` and its exact employee route, `/hr/access`, `/admin/settings`, organization access/settings/workspace/documents/org-chart/profile-review routes, `/hr`, `/hr/people`, `/admin/access`, `/profile/settings`.

First candidate stories: create a synthetic employee using the returned next code; download a scoped export and inspect its actual headers/row identity; start/extend one exact probation case; independent HOD assessment; exact HR confirmation and displayed leave-release evidence; change the isolated demo session policy using its current version and read back the new policy. Role lifecycle and document workflows follow in separate increments.

Source anchors: `CreateEmployeeModal.tsx`, `EmployeeExportButton.tsx`, `ProbationManagement.tsx`, `ProbationDecisionForms.tsx` (`Submit assessment`, `Submit HR decision`), and `admin/session-policy/SessionPolicyPanel.tsx` (`Absolute duration (hours)`, `Idle duration (minutes)`, `Access duration (minutes)`, `Change reason`, `Save session policy`). `TenantRoleLifecycle.tsx` names `Role name`, `Role change reason`, `Archive role`; do not include a role assignment as silent setup.

Config: isolated employee/user UUID and exact label, actual next-code response, joining/probation dates, current case/event revisions, genuine independent HOD/HR actors, reasons, expected released quantities, expected export columns, current session-policy revision and explicitly approved demo durations. Never use invented actor claims, stale identity snapshots or grants created merely to make a clip run. Linked documents need a harmless fixture and approved MIME/size/category.

Success: exact returned employee/case/version plus read-back; export artifact identity/columns; independent decision and release evidence. A toast or employee profile opening is insufficient.

## 2. Attendance, leave and calendars

Existing IDs: `leave-half-day-transition`, `admin-leave-settings-leave-settings-comp-off`, `admin-leave-settings-leave-settings-holidays`, `admin-leave-settings-leave-settings-policies`, `hr-leaves-hr-leaves-comp-off`, `leave-leave-comp-off-request`, `admin-attendance-policy-attendance-policy-boundary`, `admin-attendance-policy-attendance-policy-weekly-offs`, `hr-attendance-hr-attendance-adjust-segment`. Keep `leave-apply`, `leave-approve` and `attendance` linked to their existing actual recordings rather than silently substituting a newer workflow.

First candidate stories: request manual comp-off; independent exact-request approve/reject on separate requests; review and approve one genuine automatic earning; create/edit a future weekly-off or holiday mapping; review a half-day historical transition through its explicit preview/activation boundary. Attendance corrections and accrual/policy maintenance follow later.

Source forms/actions: `leave/components/CompOffPanel.tsx` (`Date worked`, `Work completed / reason`, `Send request`); `CompOffApprovalPanel.tsx` (`Comp-off credit approvals`, `Approve`, rejection reason); `admin/components/AutoCompOffReviewSection.tsx` (`Attendance and policy evidence`, exact source/version/snapshot, `Approve earning`, `Reject earning`, `Retain reviewed credit`). Calendar/transition forms must be selected from their owning components in the child plan; tour prose alone is not a selector contract.

Config: employee and independent reviewer, actual worked date and source evidence, expected source UUID/version/snapshot, work calendar/timezone, existing policy versions, explicit target location/calendar IDs, future effective date, quantity and reason. Scheduled changes remain described as scheduled. Historical policy activation requires its actual reviewed fixture/data, never a fictional preview. Never change a production calendar or weaken current-actor/current-grant checks for capture.

Success: genuine request/source status and immutable credit evidence or exact scheduled calendar revision, with unchanged unrelated history. A balance panel, pending preview or tour text cannot establish a posted credit.

## 3. Payroll, bank, loans, expenses and final settlement

Existing explicit IDs: `payroll-review`, `payroll-approve`, `payroll-generate`, `bank-template`, `bank-prepare`, `bank-export`, `bank-reconcile`, `fnf-review`. Existing loan IDs include `loans-admin-loan-admin-requests`, `loans-admin-loan-admin-payments`, `loans-admin-loan-admin-accounts`, `loans-my-my-loans-balances`. Expense setup IDs include `admin-expense-categories-expense-category-create` and `admin-expense-categories-expense-policy-matching`; original expense/travel submission/approval clips remain separate.

First candidate stories: calculate/review/submit an exact payroll revision; independently approve its fingerprint; generate the locked register; configure a synthetic bank template; prepare/freeze the exact payment batch; download its immutable CSV and inspect its rows/digest; reconcile a configured exact line as paid/failed/unknown in separate examples; preview/propose an actual FNF valuation for independent approval. Loan request/approve/disburse/payroll recovery, source corrections, tax-aware expense flows and complete settlement issuance need later bounded increments.

Source actions: `payroll/components/PayrollReviewControls.tsx` (`Recalculate`, `Submit for approval`, `Approve and lock revision`, `Reject for correction`, `Generate payslips`); `bank/BankTemplateEditor.tsx`, `BankBatchPrepare.tsx`, `BankBatchDetails.tsx`, `BankReconcileForm.tsx` (`Record bank outcome`, `Record outcome`); `fnf/FnfValuationForm.tsx` (`Preview actual basis`, `Propose for independent approval`); `loans/FnfFinanceReview.tsx`. Do not infer that `fnf-review` currently covers every valuation/payment business action; propose separate action task IDs when the child plan is reviewed.

Config: explicitly authorized synthetic tenant, payroll cycle/period/revision/fingerprint, genuine independent maker/checker, employee bank fixtures, approved template columns and reference lengths, exact batch/line IDs and digests, payment date and actual source IDs, separate amounts/references for each outcome, separation ID/current calculation revision, actual valuation basis and configured statutory/company inputs. Use the genuine current business month when demonstrating recurring loan recovery. No submission to a bank and no fabricated paid evidence. Live banking/legal inputs remain external prerequisites where needed.

Success: correct immutable register/payslip or batch/file evidence; each reconciliation reads back its exact line and cumulative evidence; FNF proposal is described as proposed until independently approved/issued/settled. Existing sample payroll footage is not proof of a real financial calculation.

## 4. Asset lifecycle

Existing IDs: `workplace-assets-assets-management`, `workplace-assets-assets-assignment`, `workplace-assets-assets-my-assignments`, `workplace-assets-assets-categories`. `workplace-assets-assets-sections` is navigation inventory only.

Three candidate stories: create/edit/clear configuration details on an exact asset; allocate it to an exact employee; that actual employee accepts the exact active allocation and the inventory viewer then records return in a later split if needed. Add a dedicated acceptance action task ID during review; a read-only “Review assigned assets” task does not by itself document acceptance.

Source: `workplace/assets/AssetModal.tsx` (`Asset Name`, `Asset Tag`, `Serial Number`, `Purchase Value`, `Purchase Date`, `Location`, `Configuration details`, `Save Asset`); `AssetAllocationsSection.tsx` (`Assign Asset`, `Accept`, `Record return`); `AssetAssignmentModal.tsx`, `AssetReturnModal.tsx`, `useAssetsWorkspace.ts`.

Config: exact category/asset/allocation/employee IDs, unique tag, harmless multiline configuration within 4000 Unicode code points, expected return date and actual employee/inventory sessions. Preserve the first acceptance timestamp/actor; repeated acceptance must show the same evidence. A subsequent allocation is a new identity, never a reset of the old acknowledgement. Price remains absent from employee-only footage.

Success: persisted configuration including explicit clearing; current allocation; actual employee acknowledgement; returned historical allocation remains immutable. Opening My assets is not acknowledgement evidence.

## 5. Learning and versioned training

Existing IDs only cover catalogue tasks: `workplace-learning-learning-course-management`, `workplace-learning-learning-skill-management`, `workplace-learning-learning-sections`. Programme publication, assignment, actual playback/acknowledgement, independent facilitator verification and reports require new reviewed action IDs; do not reuse the browsing task as completion evidence.

Four candidate stories: publish an immutable programme version with genuine playable content; assign/arrange it for exact employees; actual learner playback and acknowledgement; independent required facilitator verification and version-specific report. Course/skill create/edit follows as a separate catalogue increment.

Source: `workplace/training/TrainingProgrammeEditor.tsx` (`Programme title`, `Delivery and completion`, `Publication reason`, `Publish immutable version`); `TrainingAssignmentEditor.tsx`; `TrainingArrangementFields.tsx` (`Due date`, local planned start/end, facilitator picker); `TrainingCompletion.tsx` (`I have reviewed and understood this step`, acknowledge/verify documents); `TrainingMediaPlayback.tsx`, `TrainingReport.tsx`.

Config: actual existing recorded task/content hash and playable caption asset, programme revision, employee/assignment IDs, due/planned dates/timezone, genuine eligible facilitator distinct from learners, reason and completion mode. First-wave project clips cannot be assigned as playable content until actually captured and integrated. No automatic enrolment/message/invitation run as setup.

Success: exact immutable programme version, assignment arrangement, genuine content-version acknowledgement/verification and report row. Rendering a player or receiving an assignment alone is not completion.

## 6. Workplace employee processes

Existing IDs include `workplace-surveys-survey-manage`, `workplace-surveys-survey-lifecycle`, `workplace-surveys-survey-respond`, `workplace-surveys-survey-results`, `workplace-onboarding-onboarding-checklist`, `workplace-onboarding-onboarding-exit-request`, `workplace-onboarding-onboarding-separation-management`. The same group retains all performance, benefits, compensation, grievance, recruitment, prejoining, succession and workflow route tasks as explicit backlog, including `workplace-grievance-grievance-file-case`, `workplace-recruitment-recruitment-job-actions`, `workplace-benefits-benefit-enrollment`, `workplace-compensation-compensation-setup`, `workplace-succession-succession-setup`, `workplace-workflows-workflow-create`.

First four candidates: create/save a synthetic survey draft; publish it to an exact synthetic audience; actual assigned employee submits that exact survey version; update one exact onboarding checklist item or submit a separate synthetic exit request. Do not combine exit approval, clearance and financial settlement into one apparent success scene.

Reviewed source entry points: `workplace/SurveyEditor.tsx` (`Add section`, `Add question`, `Save draft`), `SurveyResponsePanel.tsx` (`Submit survey`), `SurveyQuestionEditor.tsx`, `SurveyAudienceEditor.tsx`; `OnboardingPage.tsx` invokes checklist, separation submit/approve/reject, offboarding and clearance documents. The other workplace forms remain **unreviewed for recorder action binding**; selecting their source owners and response shapes is required before implementation.

Config: exact survey/version/audience/employee, harmless questions/answers, current lifecycle transition/revision, independent reviewer where required, exact onboarding item or separation ID, dates and reason. No real grievance/private appraisal data or company separation is selected automatically. Publishing/sending invitations or messages needs its own operational authorization.

Success: exact published version/response ID and permitted result, or exact persisted checklist/separation state. A tab switch, survey availability notice or separation preview is insufficient.

## 7. Company operations and self service

Existing IDs include `admin-company-locations-company-locations-add`, `admin-company-locations-company-locations-find`, `admin-notifications-admin-notifications-announcements`, `admin-notifications-admin-notifications-direct`, `admin-notifications-admin-notifications-automation`. This group also retains report/insight, module-health, appearance, login/dashboard, notifications and My work route tasks. The original login/punch media are preserved.

First increment cap: add/edit one unused demo company location; download/read one exact permitted report or insight with an expected dataset and artifact shape; explain a current My work/notification item with an actual read-back. The last two are **read workflows**, labelled accordingly, and cannot satisfy mutation task IDs. Direct notification/announcement/greeting sends are excluded pending explicit message authorization and exact recipients/content review.

Concrete location source: `admin/AdminCompanyLocationsPage.tsx` (`company-locations.add`, `Add Location`, `Search locations`), `CompanyLocationDialogs.tsx` (`Add Location`, `Edit Location`, `Save Location`, `Retire Location`), `useCompanyLocationsWorkspace.ts` and `companyLocationDocuments.ts`. Retirement refuses references from employees, calendars and weekly-off overrides; do not remove those references merely to film a successful retirement. Report/insight/work-item owning sources and fixed read contracts must be reviewed in the child plan; tour titles do not establish them.

Config: unused demo location UUID/current version/name/address fields, expected exact report filters/columns/permitted row identity, actual work-item ID/current status. Read-only overviews may be useful clips but stay linked only to their own read/navigation task IDs.

## Review and execution sequence

1. Root chooses a finite next group/increment. Select only its owning forms/hooks and GraphQL operations; review current audience/permissions/scopes instead of treating the 230 inventory fallbacks as complete.
2. Write meaningful pure RED for wrong actor/resource/version/step, malformed or partial reads, uncertain writes and intermediate outcomes. Reuse the first-wave guard for UI-driven mutations and fixed authenticated reads; add typed result contracts rather than fake IDs.
3. Implement only that reviewed increment, retain old stories and opt-in defaults, run finite pure GREEN/syntax checks. Record which existing exact task IDs it covers and which new action IDs require root integration. Never create a media version from source/test success.
4. Prepare a concrete demo-data manifest with existing current actors, exact synthetic resources/permissions and permitted inputs; identify deployment mismatches and missing real inputs. Root owns capture approval and any message/publication boundary.
5. Run only approved capture. Inspect actual responses, outcome frames, captions, duration, playback and artifact/content hashes. Root integrates only those verified media versions, keeping blocked tasks explicit.

No additional group has an implemented runner or recorded clip from this proposal. The registry remains at nine actual media tasks until verified recordings are integrated.
