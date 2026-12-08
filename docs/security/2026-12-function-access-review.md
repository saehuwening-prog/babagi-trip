# BABAGI Security Hardening — Phase 1 Review

Status: review prepared; no production database or Edge Function changes applied.

Project: `babagi-platform`  
Supabase project ref: `ziuwgvywkkrpowqbzmzp`  
Repository: `saehuwening-prog/babagi-trip`  
Base branch: `main`  
Working branch: `security-hardening/free-plan`

## Guardrails

- Keep the Supabase Free Plan for the initial development phase.
- Do not change database schema or the locked RBAC model (one primary role; additional access through permissions).
- Do not apply SQL to production until the complete function inventory, dependent frontend calls, and rollback plan have been reviewed.
- Do not revoke all SECURITY DEFINER execution grants globally.
- Public booking and invoice lookup are intentional public workflows and must remain functional.

## Phase 1A — Function access classification

### Public API functions — retain anon only after hardening and end-to-end tests

- `public.create_public_booking(uuid,text,text,text,text[])`
  - Public booking entry point. Retain anonymous execution.
  - Follow-up: validate maximum lengths for name/email/phone/participant names, normalize inputs, test quota concurrency, and assess abuse/rate limiting.
  - Do not change the existing 24-hour hold or booking policy in this security-only phase.

- `public.get_public_invoice_by_booking(text,text)`
  - Public invoice recovery entry point. Retain anonymous execution only if the UI still uses it.
  - Follow-up: assess booking-code/email enumeration resistance and avoid returning sensitive token material unnecessarily.

- `public.get_public_invoice_by_token(uuid)`
  - Public bearer-token invoice view. Retain anonymous execution.
  - Follow-up: verify token entropy, token exposure in logs/referrers, response field minimization, and access tests.

### Authenticated helper/RPC functions — remove anonymous execution, retain authenticated where used

- `public.current_user_assigned_to_trip(uuid)`
- `public.current_user_can_edit_content()`
- `public.current_user_can_operate_trips()`
- `public.current_user_has_permission(text)`
- `public.current_user_is_admin()`
- `public.current_user_is_owner()`
- `public.current_user_role()`

These helpers are used for CMS authorization and/or policies. Keep authenticated access pending dependency confirmation; anonymous callers should not invoke them directly.

### Trigger-only functions — revoke direct API execution, preserve trigger behavior

Confirmed trigger attachments from the live catalog:

- `public.guard_cms_trip_assignment()`
- `public.guard_payment_verification_update()`
- `public.guard_scoped_booking_update()`
- `public.handle_new_cms_user()` (trigger on auth.users)
- `public.issue_booking_invoice()`
- `public.seed_trip_checklist_defaults()`
- `public.sync_invoice_payment_state()`

Also confirmed trigger-only functions without anonymous execution in the advisor list:
- `public.audit_trip_product_row()`
- `public.guard_booking_price_snapshots()`
- `public.guard_payment_transaction_integrity()`
- `public.reject_payment_transaction_delete()`
- `public.set_booking_integrity_defaults()`
- `public.sync_booking_participant_count()`
- `public.sync_booking_payment_ledger()`

PostgreSQL does not require the invoking API role to have EXECUTE on a trigger function at row-trigger runtime; the trigger binding is established when the trigger is created. Before revoking, verify each function is only attached to triggers and not called by application SQL/RPC. Preserve any explicit service-role grants needed by maintenance paths.

### Authenticated privileged operations — retain authenticated access with internal authorization checks

- `public.assign_cms_user_role(uuid,text,text)`
- `public.review_cms_registration(uuid,text,text,text)`
- `public.set_cms_account_status(uuid,text,text)`

These functions contain owner/permission checks. Keep those checks and add tests for active status, hierarchy, owner-only role assignment, and audit logging.

### Additional function needing classification

- `public.guard_operator_booking_update()` is SECURITY DEFINER but is not attached to a trigger in the inspected catalog. Do not revoke until all frontend/RPC references and its body are reviewed.

## Phase 1B — search_path

- `public.set_updated_at()` currently has no fixed search_path.
- The function body only assigns `NEW.updated_at := now()`; it has no unqualified table references.
- Proposed hardening: set a safe fixed search_path (for example `pg_catalog, public`) or schema-qualify built-ins and set `pg_catalog` only. Confirm trigger tests on every attached table before applying.

Other SECURITY DEFINER functions inspected already have a configured search_path. Continue checking every function definition for unsafe unqualified object references, especially functions with `pg_temp` in the path.

## Phase 1C — Edge Function admin-create-user

Current issue confirmed in version 4:
- The function validates the actor account status only when the actor is not considered an owner.
- Legacy `profiles.role = 'admin'` is treated as owner, so a suspended legacy admin can bypass the account-status check.

Proposed code change:
1. Reject the request if profile lookup fails.
2. Require `actor.account_status === 'active'` for every actor before any owner bypass.
3. If `primary_role_id` exists but role lookup errors, fail closed.
4. Determine owner only after the active-account check.
5. Preserve the current allowed created roles (`editor`, `operator_trip`) and permission key (`users.create`).
6. Add request size/input bounds and audit-log error handling.
7. Do not change CORS origins until the actual production and preview domains are verified.

## Phase 1D — manual verification required

Before applying:
- Confirm frontend references to all RPC functions.
- Confirm the public booking, invoice recovery, and token invoice flows.
- Confirm trigger attachment list and any SQL-to-SQL function calls.
- Prepare rollback SQL for every grant/search_path change.
- Run Supabase Security Advisor after each applied batch.
- Test as anon, authenticated without permission, authenticated with permission, owner, suspended user, and service_role where relevant.

## Explicitly not included in this phase

- No schema/RBAC changes.
- No change to payment business rules or booking hold duration.
- No private storage bucket migration yet.
- No Auth password protection setting change yet; this is a dashboard-level follow-up after confirming the project's Auth settings.
- No production SQL or Edge Function deployment.



## Phase 2 — Frontend dependency audit (main branch)

Files inspected:
- `src/main.jsx`
- `src/Admin.jsx`
- `src/lib/supabase.js`

### Public website RPC dependencies

`src/main.jsx` calls:
- `create_public_booking` during public registration.
- `get_public_invoice_by_booking` after booking creation to obtain the invoice token.
- `get_public_invoice_by_token` on the invoice page.

Consequence: do not remove anonymous execution from these three public functions without first replacing the public flow and testing registration-to-invoice end-to-end.

### CMS RPC dependencies

`src/Admin.jsx` calls:
- `list_trip_assignable_members` when loading/assigning trip teams.
- `record_booking_payment` when recording payments.
- `review_cms_registration` when approving/rejecting CMS registration.
- `assign_cms_user_role` when changing a user's primary role.
- `set_cms_account_status` when suspending/reactivating accounts.

Consequence: preserve authenticated execution and existing permission checks for these functions. `list_trip_assignable_members` is SECURITY DEFINER and checks owner or `trips.manage` inside the function; retain authenticated execution, deny anon execution, and test unauthorized authenticated calls.

### Direct table access used by CMS

The frontend also directly reads/writes:
- `profiles`
- `cms_roles`, `cms_permissions`, `cms_role_permissions`
- `cms_trip_assignments`
- `bookings`, `participants`, `payments`
- `trip_schedules`, `programs`, `articles`

Current inspected RLS policies for these tables use authenticated role scoping and helper predicates for permission/ownership/assignment checks. Do not replace these policies wholesale. The frontend's direct table access means that any permission-helper grant changes must be tested against these RLS policies, not only against RPC endpoints.

### Additional function classification

- `public.list_trip_assignable_members()`: SECURITY DEFINER, authenticated CMS RPC; internal owner/`trips.manage` authorization check. Keep authenticated execution, remove anon if any grant exists, test both allowed and denied roles.
- `public.guard_operator_booking_update()`: returns trigger but no trigger attachment was found in the inspected catalog. Its body restricts operator edits to booking status/internal notes if used. Treat as orphan/unattached pending broader schema search; do not rely on it as an active guard until a trigger binding is confirmed. Review whether it should be attached or removed in a separately approved cleanup; no schema change in this phase.

### Frontend/RLS risk requiring dedicated test

- CMS payment verification uses direct `payments.update(... verified_at, verified_by ...)`; RLS policy allows owner or `payments.verify`. Trigger `guard_payment_verification_update` must remain attached and be tested with both authorized and unauthorized users.
- CMS team assignment uses direct insert/delete on `cms_trip_assignments`; RLS permits owner or `trips.manage`. Trigger `guard_cms_trip_assignment` must remain attached and be tested.
- Booking status update is direct `bookings.update`; RLS and `guard_scoped_booking_update` must be tested for assigned operator versus unassigned operator.
- CMS dashboard counts and data lists rely on RLS filtering; UI hiding is not an authorization boundary.

## Updated implementation order

1. Finish cataloging function grants and trigger bindings.
2. Prepare least-privilege SQL only for confirmed direct API exposure; retain function calls required by the frontend and RLS policies.
3. Prepare Edge Function fix for actor account status and fail-closed role lookup.
4. Run tests for public booking/invoice and CMS workflows before applying to production.
5. Run Security Advisor and re-check the exact affected grants after any approved application.


## Phase 3 — Exact ACL inventory and remediation draft

A live ACL inventory was collected from `pg_proc.proacl` and effective privileges were checked with `has_function_privilege`.

Important confirmed states:
- The three public booking/invoice RPCs have explicit `anon` and `authenticated` EXECUTE grants. They do not need PUBLIC execution.
- `current_user_assigned_to_trip`, `current_user_has_permission`, and `current_user_is_owner` already have explicit authenticated grants.
- `current_user_can_edit_content`, `current_user_can_operate_trips`, `current_user_is_admin`, and `current_user_role` currently rely on PUBLIC execution. The proposed ACL script explicitly grants these to authenticated before removing PUBLIC/anon.
- Trigger-only functions with PUBLIC grants were identified and listed individually; the proposed script removes direct API execution without dropping trigger bindings.
- `expire_expired_booking_holds(uuid)` is service_role-only in the inspected ACL.
- The public-schema default function ACLs show separate owners. The project has a `postgres` default function ACL limited to postgres, while `supabase_admin` defaults are managed separately. Do not alter Supabase-managed role defaults as part of this change.
- `set_updated_at()` is SECURITY INVOKER, attached to triggers, and its body only assigns `NEW.updated_at := now()`. A narrow `search_path=pg_catalog` setting is drafted.

Prepared files:
- `docs/security/2026-12-function-access-remediation.sql`
- `docs/security/2026-12-function-access-rollback.sql`

Both are review-only drafts. The remediation script contains an explicit verification query and requires manual COMMIT only after expected ACL results and application tests. No SQL was executed against production.

Caution:
- The trigger-only classification is based on the inspected catalog. Before application, re-run the trigger attachment and ACL inventory in the same session/window.
- The SQL draft must be validated against the exact live function signatures and tested on a non-production database or an isolated clone before production application.
- Do not change default privileges globally or alter Supabase-managed `supabase_admin` defaults.


## Phase 4 — Edge Function hardening draft

Updated branch copy:
- `supabase/functions/admin-create-user/index.ts`

Changes prepared on the security branch:
1. Require `actor.account_status === 'active'` for every actor before evaluating owner/legacy-admin bypass.
2. Fail closed if an actor has a `primary_role_id` but its CMS role lookup errors.
3. Validate request body shape and reject declared content length above 16 KiB.
4. Bound full name (2–100 chars), email (max 254 chars), and password (8–128 chars).
5. Require the audit-log insert to succeed; if it fails, delete the newly created Auth user and return an error rather than reporting a successful unaudited creation.
6. Keep the allowed new roles limited to `editor` and `operator_trip`.
7. Keep current CORS wildcard unchanged pending verification of actual production and preview origins. Do not guess allowed domains.

Verification performed:
- Re-fetched the branch file after commit.
- Confirmed active-account check appears before owner bypass.
- Confirmed fail-closed role lookup, input bounds, and audit failure handling are present.
- Corrected and re-checked email regex escaping.

Not yet performed:
- No Deno typecheck or Edge Function deploy.
- No integration test with active/suspended owner/admin and permissioned/non-permissioned users.
- No rate limiting; this requires a separately reviewed approach.
- No production Edge Function update.

This is a code draft only and must be tested before deployment.


## Phase 5 — Trigger and helper-function dependency review

Read-only catalog inspection reconfirmed:
- `guard_cms_trip_assignment()` is attached to BEFORE INSERT/UPDATE on `public.cms_trip_assignments`.
- `guard_payment_verification_update()` is attached to BEFORE UPDATE on `public.payments`.
- `guard_scoped_booking_update()` is attached to BEFORE UPDATE on `public.bookings`.
- `handle_new_cms_user()` is attached to AFTER INSERT on `auth.users`.
- `issue_booking_invoice()` is attached to AFTER INSERT on `public.bookings`.
- `seed_trip_checklist_defaults()` is attached to AFTER INSERT on `public.trip_schedules`.
- `sync_invoice_payment_state()` is attached to the payment INSERT/DELETE/selected UPDATE trigger.
- `set_updated_at()` is attached to 9 tables: articles, bookings, cms_roles, destinations, profiles, programs, site_settings, trip_products, trip_schedules.
- `guard_operator_booking_update()` has no trigger attachment in the current catalog. Its body is a trigger function restricting operator updates to booking status/internal notes, but no active trigger enforces it. Do not count this function as an active control or create a trigger without a separate policy review.

Helper body review:
- `current_user_assigned_to_trip(uuid)` checks the current authenticated UID against active profile assignment and returns boolean.
- `current_user_has_permission(text)` checks active profile permission rows and owner status; returns boolean.
- `current_user_is_owner()` and `current_user_is_admin()` return boolean for the current active user.
- `current_user_role()` returns the current active user's role text, filtered by `auth.uid()`; it does not take an arbitrary user ID.
- `current_user_can_edit_content()` and `current_user_can_operate_trips()` are permission-helper wrappers returning boolean.
- These helper bodies do not expose arbitrary profile rows or accept a target user's ID. Their anonymous execution should still be removed to minimize callable surface; authenticated execution must be explicitly preserved for RLS/CMS.

Search-path note:
- `set_updated_at()` is SECURITY INVOKER, only sets `NEW.updated_at := now()`, and is attached to the 9 tables above. `pg_catalog` contains `now()`; the proposed fixed path `pg_catalog` avoids resolving untrusted objects in writable schemas.

Test boundary decision:
- Only one hosted Supabase project exists: `babagi-platform`. It is production.
- No production SQL or Edge Function deployment will be used for testing.
- Before applying ACL changes, run a local/isolated test environment and validate public booking/invoice, authenticated RLS helpers, CMS RPCs, payment verification, team assignment, booking updates, auth-user trigger, invoice trigger, checklist trigger, and updated_at triggers.


## Phase 6 — Live production recheck (read-only)

Read-only inspection of the connected production project reconfirmed the following:

- The active `admin-create-user` Edge Function is still version 4 with `verify_jwt=false` and contains the previous owner/account-status ordering. The corrected branch source has not been deployed. Treat this as an outstanding production exposure until the fixed function is separately tested and explicitly approved for deployment.
- The three public booking/invoice functions have explicit `anon` and `authenticated` grants; the ACL remediation draft correctly preserves these grants while removing inherited PUBLIC execution.
- The helper functions `current_user_assigned_to_trip`, `current_user_can_edit_content`, `current_user_can_operate_trips`, `current_user_has_permission`, `current_user_is_admin`, `current_user_is_owner`, and `current_user_role` currently inherit execution from PUBLIC in the live catalog. The draft explicitly grants authenticated before revoking PUBLIC/anon.
- CMS RPCs `assign_cms_user_role`, `list_trip_assignable_members`, `record_booking_payment`, `review_cms_registration`, and `set_cms_account_status` are authenticated-only in the live catalog. `expire_expired_booking_holds` is service_role-only.
- The live trigger catalog confirms the listed booking, payment, assignment, Auth profile, invoice, checklist, participant-count, trip-product audit, and updated_at triggers remain attached. It also confirms `guard_operator_booking_update()` is unattached.
- `set_updated_at()` remains SECURITY INVOKER, has no fixed search_path, and is attached to 9 public tables. Its body only assigns `NEW.updated_at := now()`; `pg_catalog` is sufficient for the referenced built-in.

No production writes were performed. No ACL or search_path changes were applied. The remediation and rollback SQL remain review-only drafts.

### Outstanding verification

- CI has not yet run; the workflow must pass before treating source checks as complete.
- CI compilation is not a substitute for isolated database integration tests.
- The public invoice RPC returns booking/contact/participant details to a holder of its UUID token; review token entropy, exposure in URLs/logs, and response minimization before considering this public API fully hardened.
- The public invoice-by-booking RPC matches booking code and email; assess enumeration/rate-limiting protections separately.
- The public booking RPC invokes `expire_expired_booking_holds` under its SECURITY DEFINER owner context. Confirm its owner and function body remain trusted before changing its execution ACL.


## Phase 7 — Public invoice and booking RPC review (read-only)

The connected production catalog was rechecked without writes:

- `create_public_booking(uuid,text,text,text,text[])`, `get_public_invoice_by_booking(text,text)`, and `get_public_invoice_by_token(uuid)` each have explicit EXECUTE grants to `anon` and `authenticated`. These grants are intentional for the public booking/invoice experience and must be preserved until the frontend flow is deliberately redesigned.
- `expire_expired_booking_holds(uuid)` is SECURITY DEFINER, owned by `postgres`, and executable only by `service_role` in the API ACL. The public booking function calls it inside its own SECURITY DEFINER execution context; do not grant it to anon.
- Booking codes are generated with 4 random bytes (8 hexadecimal characters) appended to a date prefix. This is 32 bits of random suffix. The invoice recovery RPC accepts booking code plus booker email and returns the invoice public token. No dedicated rate-limit/attempt table was found in the public schema during this check.
- The token-based invoice RPC uses a UUID public token and returns booking contact fields and participant names to its bearer. This is a bearer-link design; the UUID format is consistent with a high-entropy random token, but URL/referrer/log exposure and data minimization still need frontend and operational review.
- The invoice recovery route is a higher-priority abuse/enumeration concern than the token lookup itself because it converts a booking code plus email into the bearer token and no database-backed attempt counter was found. Do not remove this route without replacing the user-facing invoice recovery flow.

### Recommended next engineering change (not applied)

Design a narrowly scoped abuse-control layer for invoice recovery, ideally at an edge/API boundary with bounded attempts and generic responses. Validate the real frontend call path and deployment configuration before choosing the enforcement point. Do not introduce a new production table or schema migration until the approach is tested in an isolated database and explicitly approved.

### CI result

GitHub Actions run `47264502004` completed successfully: frontend production build passed and Deno type-check of `admin-create-user` passed. The workflow currently uses `npm install --no-audit --no-fund` because the checked-in lockfile root metadata does not include the current `@supabase/supabase-js` dependency; npm reconciles dependencies in the runner before building. This proves the current branch builds, but lockfile reproducibility still needs a dedicated cleanup.

No production SQL writes, ACL changes, schema changes, or Edge Function deployments were performed.


## Phase 8 — Public invoice token flow and referrer hardening

### Verified frontend call path
- `src/main.jsx` calls `get_public_invoice_by_booking(p_booking_code, p_booker_email)` immediately after `create_public_booking` succeeds. It is not currently a separate customer-facing invoice-recovery form.
- The returned token is placed in the same-origin path `/invoice/<token>`; `PublicInvoicePage` then calls `get_public_invoice_by_token`.
- Therefore, this lookup is part of the live registration handoff. Do not add rate limiting or change its response semantics in a way that can break a successful booking without a replacement flow and isolated tests.
- Current invoice page renders booker name, email, phone, participant names, trip details, and payment summary. Treat the URL token as a bearer credential and avoid logging or sharing it.

### Token generation
- Read-only catalog inspection confirms `invoices.public_token` is NOT NULL with default `gen_random_uuid()`.
- This is materially stronger than the 32-bit booking-code suffix and is the token used to access invoice details. The booking-code + email lookup still exposes whether a matching pair exists through token/null behavior; avoid treating the booking code as a secret.
- No public invoice-recovery UI was found in `src/main.jsx`; current flow obtains the token directly after booking creation.

### Implemented frontend mitigation
- Added `<meta name="referrer" content="no-referrer" />` to `index.html` so the invoice URL (including bearer token) is not sent as a Referer header on subsequent navigations/resource requests supported by browser policy.
- This does NOT protect against browser history, screenshots, copied links, hosting/access logs, browser extensions, or token disclosure by the user. It is defense-in-depth, not a substitute for token expiry/revocation or access logging controls.
- No production Supabase SQL, grants, schema, or Edge Function deployment was changed.

### Required verification / next design gate
- CI must pass after this commit.
- Test in an isolated environment: successful booking returns a valid invoice token; wrong booking code/email returns no token; invoice token returns only the intended invoice; malformed/unknown token returns generic not-found; token is not written to application logs; browser navigation from invoice page sends no Referer header.
- Any DB-backed attempt limiter, token rotation/expiry, or public RPC contract change requires a migration design, isolated integration tests, and explicit approval before production rollout.


## Phase 9 — Live RLS and trigger scope review (read-only)

### High-priority finding: operational roles currently receive broad cross-trip access

The live role-permission rows and RLS policies were inspected together. The current `operator_trip` role has these relevant permissions:
- `bookings.manage`
- `bookings.read_assigned`
- `participants.read_assigned`
- `payments.read`
- `trips.manage`
- `trips.read_assigned`

Because the policies use global permission checks as an alternative to assignment checks, these permissions currently broaden access beyond assigned trips:

1. **Bookings SELECT:** the policy allows a user with both `bookings.manage` and `trips.manage` to read any booking, without requiring assignment to that booking's trip.
2. **Bookings UPDATE:** the same global permission combination bypasses the trip-assignment predicate. The `guard_scoped_booking_update` trigger still restricts the columns an ordinary non-owner/non-`trips.manage` user may change, but an operator who has `trips.manage` bypasses that trigger's scoped-column restriction. The trigger does not restore trip-level scoping.
3. **Invoices:** the SELECT policy's `bookings.manage AND trips.manage` alternative is global. The separate ALL policy allows any user with `bookings.manage` to manage invoice rows; the current operator role has this permission.
4. **Participants:** the SELECT policy's `trips.manage AND participants.read_assigned` alternative is global. The ALL policy uses the same global pair, so the current operator role can manage participant rows across trips.
5. **Payments SELECT:** the SELECT policy's `current_user_assigned_to_trip(...) OR current_user_has_permission('trips.manage')` condition means an operator with `trips.manage` can read payments for bookings outside their assignments, provided they also have `payments.read`.
6. **Trip schedules and trip products:** their ALL policies allow any authenticated user with `trips.manage` to manage all rows. The current operator role has this permission.
7. **Trip assignments:** the ALL policy allows any user with `trips.manage` to manage assignments across trips. The current operator role has this permission.

This is not a UI-only concern: these are live database RLS predicates. A client-side filter cannot constrain direct Data API access.

### Trigger controls confirmed

- `guard_payment_verification_update()` allows owner or `payments.verify`; non-owner verifiers may change only `verified_by`, `verified_at`, and `verification_notes`, and `verified_by` must equal `auth.uid()`. The current `operator_trip` role does not have `payments.verify`, so it cannot use the direct payment UPDATE policy to verify payments.
- `guard_cms_trip_assignment()` validates that the assigned profile is active and that its primary CMS role key matches `assignment_role`. It does not itself check whether the caller is authorized for that trip; the RLS policy is the relevant caller authorization boundary.
- `guard_scoped_booking_update()` has a broader bypass for anyone with `trips.manage`; therefore its intended assigned-trip restriction does not apply to the current operator role.
- The trigger functions remain attached; this review did not modify them.

### Risk and recommended design

**Priority: high — cross-trip confidentiality and operational integrity.**

The live role map treats `trips.manage` and `bookings.manage` as global powers, while the product workflow expects operational staff to work on trips they are assigned to. The current RLS policies therefore do not enforce that expectation for `operator_trip`.

Recommended remediation design (not applied):
- Separate global management permissions (owner/trip manager) from assigned-trip operational permissions.
- For operator-trip actions, require `current_user_assigned_to_trip(parent_trip_id)` in both USING and WITH CHECK where appropriate.
- Scope child tables (bookings, invoices, participants, payments, notes, reports, checklist, transport) through their parent trip schedule.
- Restrict trip schedule/product and assignment management to owner or designated trip manager; allow an operator only the operational actions intended for an assigned trip.
- Preserve payment verification as a separate permission and keep the existing verification trigger restrictions.
- Test positive and negative cases with at least: owner, trip manager, assigned operator, unassigned operator, trip leader, travel companion, editor, and anonymous visitor.

Do not simply remove permissions from the role without testing CMS flows: the current UI calls direct table reads/writes and relies on these permissions. No production ACL, role permission, RLS policy, trigger, schema, or data changes were made during this review.


## Phase 10 — RLS Remediation V1 prepared (review-only)

Created two review artifacts on the security branch:
- `docs/security/2026-12-rls-remediation-v1-review.sql`
- `docs/security/2026-12-rls-remediation-v1-test-matrix.md`

### Remediation design
- Preserve existing database tables, columns, enums, indexes, data, public booking RPCs, invoice RPCs, and trigger attachments.
- Replace permissive cross-trip alternatives with owner / active Trip Manager global access or assignment-scoped operational access.
- Operator Trip can read and perform operational updates only for assigned trips.
- Booking updates remain column-limited for non-owner/non-Trip-Manager callers; the trigger no longer treats the broad `trips.manage` permission alone as a global bypass.
- Assigned operators retain access to assigned trip checklist, operational status, notes, report, booking, manifest, invoice, and payment summary reads.
- Invoice direct mutation and participant direct mutation are reserved for owner / Trip Manager in V1; public invoice RPCs and trigger-based invoice/payment processing are unchanged.
- Payment verification remains separate from payment read access and remains controlled by the existing verification trigger plus `payments.verify` permission.
- Team assignment create/delete is restricted to owner / Trip Manager; assigned members can read their own/assigned team context.
- Trip schedule/product editing and trip-to-destination management are restricted to owner / Trip Manager; public published content remains public, and assigned users can read their assigned schedule.
- Existing content editor policies are not modified.

### Safety and validation status
- The SQL review file contains only policy replacements and `CREATE OR REPLACE FUNCTION` for the existing booking trigger function. It creates no tables, columns, enums, indexes, or data.
- The SQL file ends with `ROLLBACK` intentionally; it is a rehearsal draft and cannot persist changes as written.
- The test matrix includes positive, negative, role-boundary, public-flow, and CMS regression scenarios.
- No SQL has been executed against production. No RLS policy, role permission, trigger, schema, or data has been changed.
- The draft still requires syntax/application testing on an isolated database with representative authenticated JWTs. A static policy review is not proof that all frontend workflows pass.

### Important open validation
- Confirm the CMS route for Operator Trip can open assigned trip workspaces without relying on global trip schedule/product editing or team assignment mutation.
- Confirm Trip Leader and Travel Companion read/write capabilities against actual operating procedures before production rollout.
- Confirm no additional permissive policies on the affected tables preserve cross-trip access; re-run a complete policy inventory immediately before any deployment.
- CI build and type-check do not execute SQL or prove RLS behavior. Production rollout remains blocked pending isolated integration tests and explicit approval.


## Phase 11 — RLS V1 static CI validation

- Added `tests/security/rls-remediation-v1.test.mjs` with 8 Node built-in test cases covering review-only rollback/schema invariants, booking assignment scoping, child-table scoping through parent bookings, separate payment verification permission, operational workspace scoping, manager-only global management, anonymous published-content policy separation, booking-trigger privilege boundary, and required negative/regression matrix entries.
- Added a dedicated `rls-remediation-static-tests` job to `.github/workflows/security-ci.yml`.
- GitHub Actions run `47267117304`: RLS Remediation V1 static policy tests passed; Edge Function type check passed. Frontend build was still running at the time of this audit update.
- This is static source validation, not execution of RLS policies by PostgreSQL and not an authenticated PostgREST/JWT integration test. The repository does not currently contain `supabase/config.toml`; a reproducible isolated Supabase stack/test fixture still needs to be built before claiming end-to-end RLS verification.
- A specific compatibility safeguard was added to the SQL review draft: public `anon` read policies for schedules, products, destinations, and translations no longer call authenticated helper functions. This prevents anonymous public reads from depending on helper EXECUTE grants if the separate function ACL hardening is later applied.
- No production database writes, migrations, role-permission edits, policy changes, or Edge Function deployments were performed.


## Phase 12 — Canonical migration consolidation and isolated CI

- Consolidated the 31 historical SQL migration files into one canonical baseline: `supabase/migrations/20261204000000_babagi_platform_baseline.sql`.
- The consolidation preserves the previously CI-validated filename execution order and SQL contents, including the later booking, invoice, checklist, CMS/RBAC, and trip-operations changes.
- Removed the 31 original migration files and deleted `scripts/security/prepare_supabase_ci.py`; CI no longer renumbers migration files or creates a temporary normalized migration history.
- Updated `.github/workflows/security-ci.yml` to copy the single canonical migration directly into a disposable Supabase CLI workdir.
- The branch remains isolated; no production database, Auth users, production data, production schema, RLS policies, or Edge Functions were changed.
- Previous validation before consolidation: GitHub Actions run `47267421157` passed all four jobs, including full application of the 31-file migration history and RLS Remediation V1 SQL rollback validation.
- Required next validation: rerun all CI jobs against the new single-file baseline. Do not treat the pre-consolidation CI pass as proof that the consolidated file passes until the new run completes.
