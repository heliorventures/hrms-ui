# Joining-month leave proration implementation plan

> **For agentic workers:** Use superpowers:executing-plans; retain the current branch and leave changes unstaged and uncommitted.

**Goal:** Apply the user's selected proportional joining-month allowance when successful probation confirmation releases monthly leave.

**Architecture:** One date/Decimal calculator supplies period identities and amounts to preview, posting, reviewed opening enrollment, corrections, carry validation, and the existing policy entitlement helper. No schema or annual-entitlement change is required.

**Approved behavior:** The user selected proportional credit for a mid-month joiner. Calendar-day employment eligibility includes the joining date through that month's end; it excludes pre-employment days, rather than adding an attendance or absence qualification. Subsequent months retain the existing monthly rule. Use the existing database precision of four decimal places and half-up rounding once per period. At 1.5 days/month, June 15 earns 16/30 × 1.5 = 0.8 days; September confirmation releases 5.3 days once. This supersedes the earlier partial-month exclusion. No historical data write is authorized.

## Task: Shared calculation and all amount consumers

- [x] Add failing tests for June 15 confirmation, leap February, last-day and future joining, confirmation-date stability, and the existing policy helper.
- [x] Carry each calculated period amount through preview, baseline enrollment, ledger posting/retries, reviewed corrections and prior-year carry validation; preserve baseline and consumed-credit safeguards.
- [x] Run focused Rust unit checks and native confirmation/proration/carry scenarios against fresh owned migrated fixtures. Review preview/baseline/correction integration using actual period amounts.
- [x] Obtain a bounded independent review and update the implementation and validation reports. Do not rerun unrelated feature suites.
