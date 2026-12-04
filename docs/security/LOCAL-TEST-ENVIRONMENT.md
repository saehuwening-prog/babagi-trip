# BABAGI — Local Security Test Environment

Status: preparation guide only. No production changes are authorized by this document.

## Goal

Run database ACL and trigger tests against a local Supabase stack, not against the hosted production project `babagi-platform`.

The hosted project remains the source of truth. This local stack is disposable and must never be exposed to the public internet.

## Current repository observations

- Repository: `saehuwening-prog/babagi-trip`
- Working branch: `security-hardening/free-plan`
- The repository contains `supabase/functions/admin-create-user/index.ts`.
- At the time of review, `supabase/config.toml` was not present on the `main` branch.
- Do not assume a complete migration history exists until the repository's `supabase/migrations/` directory is inspected.
- The local environment must be created on the security branch, not on `main`.

## Safety rules

Do not run any of the following against the production project during this phase:

- `supabase db push`
- `supabase db reset --linked`
- `supabase migration up --linked` (if supported by installed CLI)
- `supabase functions deploy`
- `supabase secrets set`
- Any SQL write or DDL statement through the hosted SQL editor or MCP

Do not copy production rows, Auth users, payment proof files, API keys, service-role/secret keys, database passwords, or customer personal data into the local test environment.

Do not paste database passwords, access tokens, or secret keys into chat, GitHub files, screenshots, or committed shell history.

## Stage A — Install local prerequisites

1. Install Docker Desktop (or a Docker-compatible runtime) for the computer's operating system.
2. Start the runtime and confirm it is healthy.
3. Install the Supabase CLI using the official instructions:
   https://supabase.com/docs/guides/local-development/cli/getting-started
4. Confirm the tools are available:
   ```bash
   docker --version
   supabase --version
   ```

The Supabase CLI local stack uses Docker containers. The first startup downloads images and can take several minutes.

## Stage B — Prepare the repository

1. Clone the repository if it is not already present on the computer.
2. Check out the existing branch:
   ```bash
   git fetch origin
   git checkout security-hardening/free-plan
   git pull
   ```
3. Confirm the branch before continuing:
   ```bash
   git branch --show-current
   ```
   Expected: `security-hardening/free-plan`.

4. Inspect the existing Supabase directory before creating configuration:
   ```bash
   ls -la supabase
   ls -la supabase/migrations
   ```
   If `supabase/migrations` does not exist or is empty, stop. Do not create a fake baseline or run `supabase db reset` yet.

5. If there is no `supabase/config.toml`, initialize the local CLI configuration at the repository root:
   ```bash
   supabase init
   ```
   Review the generated configuration before committing it. Do not overwrite existing function source files.

## Stage C — Local stack only

Only after the repository has a verified, complete local schema baseline and the configuration has been reviewed:

```bash
supabase start
```

This starts the local stack. Use only the local URLs and local credentials printed by the CLI. Never substitute the hosted project URL or production keys.

A local reset is destructive to the local database only when run without `--linked`; nevertheless, do not run it until the migration baseline has been verified:

```bash
supabase db reset
```

To stop local services without resetting local data:

```bash
supabase stop
```

## Important: importing a schema baseline

The repository's complete migration history and any custom Auth/Storage objects must be checked before choosing an import strategy.

Supabase's `db dump` can export a remote schema, but it requires a linked project or a database connection string. It excludes Supabase-managed schemas such as Auth and Storage by default. Custom triggers/policies added to Auth or Storage need separate handling. A schema dump is not the same as a fully reproducible migration history.

Before exporting anything:
- inspect the migration directory;
- confirm whether the project already has migration history;
- determine which custom objects exist in `auth` and `storage`;
- use schema-only export, never data-only export;
- review the dump for production identifiers, secrets, and managed-role statements;
- do not restore production customer or user data locally.

Do not run `supabase link` or `supabase db dump` yet as part of this checklist. Those steps will be planned only after the repository migration state is confirmed. Linking stores a local project association; it does not create a safe development database by itself.

## Planned test matrix

After the local schema is reproducible, tests will cover:

| Actor | Expected access |
|---|---|
| Anonymous visitor | Public booking and invoice RPCs only |
| Authenticated user without CMS permission | No privileged CMS actions |
| Authenticated user with required permission | Only the matching permission scope |
| Active owner | Owner-authorized CMS operations |
| Suspended owner/admin | Denied, including account provisioning |
| Service role | Only server-side operational tasks |
| Trigger execution | Booking, invoice, payment, checklist, assignment and updated_at integrity preserved |

Tests must include public booking and invoice retrieval, RLS helper calls, CMS RPCs, payment verification, team assignment, booking updates, Auth user creation trigger, invoice issuance, checklist defaults, and updated_at triggers.

## Exit criteria before production deployment

- Local database baseline recreates successfully from version-controlled files.
- ACL remediation SQL runs in a transaction on local database.
- Expected grants are verified from catalog queries.
- Public booking and invoice flows pass.
- CMS permission/RLS tests pass for each actor class.
- Trigger side effects remain intact.
- Edge Function passes typecheck and local integration tests.
- A rollback rehearsal succeeds.
- Security review is updated with actual test results.

Only then should a separate production change plan be proposed. Production deployment requires an explicit user go-ahead.
