# BABAGI — Security Test Environment

Status: automated isolated CI environment is active on the security branch.

## Current approach

The repository now has one canonical Supabase baseline migration:
`supabase/migrations/20261204000000_babagi_platform_baseline.sql`.

It consolidates the previously separate migration history into a single ordered SQL file. The old 31 migration files and the CI-only migration renumbering script have been removed. GitHub Actions now copies the canonical migration directly into a disposable Supabase CLI workdir and applies it to a temporary PostgreSQL database.

No Docker, Supabase CLI, or terminal setup is required from the BABAGI owner.

## Safety boundary

The hosted Supabase project `babagi-platform` is production and remains untouched by this workflow. The CI stack is created on the GitHub-hosted runner and stopped after each run.

Never copy production rows, Auth users, payment proof files, API keys, service-role/secret keys, database passwords, or customer personal data into a test environment.

## Automated checks

The security workflow runs:
- frontend production build;
- canonical Supabase migration application on a disposable database;
- RLS Remediation V1 SQL validation inside a transaction that rolls back;
- RLS static policy/test-matrix checks;
- Deno type-check of `supabase/functions/admin-create-user/index.ts`.

A successful migration and rollback rehearsal validates schema construction and SQL application. It is not a substitute for authenticated PostgREST/JWT integration tests of every role and data-access path.

## Production safeguards

Do not run any of the following against the production project as part of this review:
- `supabase db push`
- `supabase db reset --linked`
- `supabase migration up --linked`
- `supabase functions deploy`
- `supabase secrets set`
- SQL writes or DDL through the hosted SQL editor or MCP

Any eventual production change requires:
1. a reviewed change set and rollback plan;
2. evidence from automated/isolated tests appropriate to the change;
3. an explicit go-ahead from the owner;
4. post-change verification of the exact affected controls.
