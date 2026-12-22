# Frozen bank CSV implementation

Approved parent: configurable-controls Task7/P1. User explicitly deferred bank API and bank-specific certification; implement configurable CSV and payment tracking only. Same branch, no commit or production write.

## Contracts and ownership

Root owns new payroll `bank_csv.rs`, `bank_templates.rs`, `bank_batches.rs`, resolvers and matching UI/documents; migration0148. Task6 owns `kabipay-payables`/0152. Root must integrate0148 after0152 because bank reservations reference generated liabilities. No service-to-service double commit.

Capabilities are explicit ALL `payroll:bank_prepare`, `payroll:bank_export`, `payroll:bank_reconcile`, `payroll:bank_configure`, freshly verified under the account authority lock. No role-name or setup/manage fallback. Summary views mask bank accounts; full bytes require export authority.

- Template versions freeze field order, headings, delimiter, header/BOM choices, narration and optional debit-account snapshot. Generic export is labelled bank preparation, not a certified bank format.
- Prepare selects outstanding generated payroll liabilities for a period; legacy slips lacking reviewed liability opening are blocked, never substituted with full net salary. Validate one verified primary bank account per employee, account/IFSC/beneficiary name, INR and positive checked minor amounts. Freeze exact account source version, names and template with full control totals/checksum.
- One request ID identifies a complete preparation payload. Reserve non-expiring PAYMENT_HELD allocations in the same transaction as immutable batch/items. No rows can be skipped silently. Changed employee bank details cannot change an existing file.
- Mark exported before returning frozen bytes. Export/retry never marks salary cash-paid. Preserve holds after export/unknown/timeout; a changed-account replacement cannot spend the same remainder.
- Reconcile item cash or a conclusive failed residual through shared payables. Partial cash leaves the residual held. Unknown cannot release; NeverSubmitted only before export. Preserve references and immutable evidence. No live bank transfer.

## Validation sequence

1. Pure actual serializer RED then GREEN: leading-zero account preservation, fixed two decimals, configurable ordering/delimiter/quoting, duplicate/missing fields, unsafe formula text and nonpositive payment rejection.
2. Native actual service tests: stale bank source, duplicate prepare, zero remaining, immutable export, exported/unknown holds, partial settlement and conclusive release/retry, cross-tenant/authority matrix.
3. UI table/template/prepare/download/reconcile behavior; source SDL/client generation, targeted lint/typecheck, financial register/payable equality.
4. Independent source review and migration/runtime-grants acceptance. Static/unit evidence never substitutes for bank acceptance or deployed behavior.
