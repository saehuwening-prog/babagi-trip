# BABAGI Release Control

Status snapshot: 2026-12-07 (Asia/Jakarta)

## Source of truth

- Repository: `saehuwening-prog/babagi-trip`
- Production branch: `main`
- Active development branch: `security-hardening/free-plan`
- Production deployment source: Vercel project `babagi-trip`
- Supabase project: `babagi-platform`

Git commit SHAs are the immutable record of code history. This file is a release checkpoint, not a replacement for Git history.

## Last known production release

- Production branch: `main`
- Production commit: `807e9d06f4377c20a4f233e309806fa89f090e8b`
- Production deployment: `dpl_5S1GVhqPR2qgm8FgdcKnhcYYoJzq`
- Production URL: `https://babagi-trip-crwzly8vl-saehuwening-prog.vercel.app`
- Deployment state: `READY`

## Current release candidate

- Branch: `security-hardening/free-plan`
- Last recorded candidate commit: `21dc207f98914d4f02ad70d48d8af14b3e3cbcd5`
- Previous candidate commit: `003009580c00a5e2f476438c1ff5c722a14905f7`
- Preview deployment for previous candidate: `dpl_GiyKfaUgtY6kufL5MJv2qHkdPVAm` (`READY`)
- Preview for current candidate: deployment `dpl_3cda1u2dPvKmYJcnc7nsuxTiGPpj` was observed building; verify final state before release.
- GitHub Actions run for current candidate: `47747659264`; frontend build, Edge Function type check, and static RLS tests passed; isolated Supabase migration/RLS integration job was still running at checkpoint time.

## Migration compatibility checkpoint

Live Supabase migration history last inspected:

- `20261130061140` — `0020_new_trip_cms_foundation`
- `20261130061153` — `0021_trip_cms_security_and_indexes`
- `20261130111128` — `0022_trip_schedule_product_contract`
- `20261130112710` — `0023_booking_payment_integrity`
- `20261201113941` — `fix_public_booking_generated_balance`
- `20261201114644` — `babagi_invoice_payment_traceability`
- `20261201115012` — `0026_public_invoice_access_api`
- `20261202033241` — `0026_auto_seed_trip_checklist_defaults`
- `20261202115959` — `0027_trip_checklist_assignment_and_work_status`

The candidate branch consolidates the historical schema into `20261204000000_babagi_platform_baseline.sql`. Do not apply that baseline to the existing production database as a normal pending migration. First compare the complete baseline with the live schema and prepare an explicit migration-history reconciliation plan. No production migration repair or schema write is authorized by this document.

The candidate's `20261207000000_public_invoice_access_tokens.sql` now drops the legacy UUID RPC signatures before creating the text-token API, because PostgreSQL cannot change a function return type with `CREATE OR REPLACE`, and keeping the UUID overload would risk ambiguous RPC resolution.

## Release gate

A candidate may be merged only after all of the following are recorded as passed:

1. Incremental code review from the last production SHA to the candidate SHA.
2. Frontend build and static tests.
3. Fresh-database migration test.
4. Live-schema compatibility review and an approved, non-destructive migration-history plan.
5. Preview verification of the user-facing flows affected by the release.
6. Explicit approval for production merge/deploy.

## Incremental audit rule

For each release, compare the candidate branch against the last production commit SHA recorded above. Review only commits and files changed since that SHA, plus any cross-cutting dependencies touched by those changes. Do not restart a full historical audit for every release. Update this checkpoint after every production release with the merged SHA, deployment ID, and verification result.
