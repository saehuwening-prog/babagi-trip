# BABAGI — Security Test Environment

Status: reference only. This document is not a task list for the BABAGI owner.

## Current approach

Security work is being handled through the connected GitHub repository and read-only Supabase catalog inspection wherever possible. The owner should not need to install Docker, Supabase CLI, or run terminal commands for routine review.

The hosted Supabase project `babagi-platform` is production. It remains unchanged during this review.

## Safety boundary

No production SQL writes, DDL, ACL changes, Edge Function deployments, secret changes, or data exports are authorized by this document.

Never copy production rows, Auth users, payment proof files, API keys, service-role/secret keys, database passwords, or customer personal data into a test environment.

## Automated checks

The repository CI workflow is intended to run:
- dependency installation (the checked-in npm lockfile currently needs reconciliation);
- frontend production build with `npm run build`;
- Deno type-check of `supabase/functions/admin-create-user/index.ts`.

These checks validate application compilation only. They do not prove database RLS, function ACL, trigger behavior, Edge Function runtime secrets, or end-to-end booking/payment behavior.

## Isolated database testing

A disposable local Supabase stack may be useful later for database ACL and trigger integration tests. It is an engineering fallback, not a prerequisite for the owner to perform manually.

Before creating such an environment, the engineering workflow must first establish whether the repository contains a complete and reproducible migration baseline. Do not invent a baseline, restore production user/customer data, or connect destructive local commands to the hosted production project.

If local database testing cannot be automated from the repository, report the exact blocker and offer the smallest possible owner approval/action only when genuinely necessary.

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
