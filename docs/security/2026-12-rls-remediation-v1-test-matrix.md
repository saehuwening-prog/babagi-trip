# BABAGI RLS Remediation V1 — Test Matrix

Status: design and review draft. No production policy or trigger changes have been applied.

## Intended access model

| Role | Cross-trip access | Assigned-trip operational access | Global team assignment |
|---|---|---|---|
| Owner / legacy admin | Yes | Yes | Yes |
| Trip Manager | Yes | Yes | Yes |
| Operator Trip | No | Yes, according to existing operational permissions | No |
| Trip Leader | No | Read / operational actions allowed by existing permissions | No |
| Teman Perjalanan | No | Read / operational actions allowed by existing permissions | No |
| Editor Konten | No trip/booking access unless separately authorized | No | No |
| Anonymous visitor | Published public trip content only | No | No |

Trip Manager is identified by an active profile whose primary CMS role key is trip_manager. Owner/legacy admin continues to use current_user_is_owner().

## Test fixtures required in an isolated database

Create or identify:
- Trip A and Trip B, both with at least one booking.
- Operator A assigned only to Trip A.
- Operator B assigned only to Trip B.
- Trip Manager M.
- Trip Leader L assigned only to Trip A.
- Travel Companion C assigned only to Trip A.
- Editor E.
- Anonymous client.
- One booking with participants, invoice, and at least one payment for each trip.

Do not use real participant or payment data in test fixtures.

## Positive tests

| Actor | Action | Expected |
|---|---|---|
| Operator A | Read Trip A bookings | Allowed |
| Operator A | Update Trip A booking status / internal notes / cancellation reason | Allowed, subject to booking trigger's column restrictions |
| Operator A | Read Trip A invoice, participants, payments | Allowed |
| Operator A | Read/update Trip A checklist | Allowed |
| Operator A | Read/update Trip A operational status | Allowed |
| Operator A | Insert own Trip A operational note | Allowed |
| Operator A | Create/update own Trip A post-trip report | Allowed |
| Trip Leader L | Read assigned Trip A booking/participants and operational workspace | Allowed only where current permissions permit |
| Travel Companion C | Read assigned Trip A participant and trip workspace | Allowed only where current permissions permit |
| Trip Manager M | Manage both trips, bookings, assignments, and related operational records | Allowed |
| Owner | Full CMS and trip access | Allowed |
| Anonymous | Read published trip schedules/products/destination links | Allowed |

## Negative tests (must pass)

| Actor | Action | Expected |
|---|---|---|
| Operator A | Read Trip B booking | No rows |
| Operator A | Read Trip B invoice / participant / payment | No rows |
| Operator A | Update Trip B booking | No rows / denied |
| Operator A | Change Trip A booking price, booker identity, schedule ID, payment totals, or other protected columns | Trigger rejects |
| Operator A | Update Trip B checklist / operations / notes / report | Denied |
| Operator A | Insert a note with another author's user ID | Denied |
| Operator A | Create or remove team assignments | Denied |
| Operator A | Edit trip product or trip schedule globally | Denied |
| Trip Leader L | Read Trip B data | No rows |
| Travel Companion C | Read Trip B data | No rows |
| Editor E | Read private booking/payment/participant data | No rows |
| Anonymous | Read draft or unpublished trip content | No rows |
| Non-verifier operator | Set payment verified_at / verified_by | Denied by RLS and verification trigger |

## Regression tests for existing BABAGI UI

- Owner can still create/edit/publish trip schedules and trip products.
- Trip Manager can still assign and remove team members.
- Operator can open only the trips assigned to that operator.
- Operator can update checklist completion and operational status for assigned trip.
- Operator can write operational notes and submit the post-trip report for assigned trip.
- Operator can view assigned booking, participant manifest, and payment summary.
- Operator cannot verify payment unless explicitly granted payments.verify in a separately approved role change.
- Public booking and invoice RPCs remain callable by anon/authenticated exactly as before.
- Invoice creation trigger and payment synchronization triggers continue to work.
- Public published-trip pages and translations remain readable.
- Content Editor publishing and journal workflows remain unchanged.

## Important implementation notes

1. The remediation SQL uses DROP POLICY / CREATE POLICY and CREATE OR REPLACE FUNCTION only. It creates no tables, columns, enums, indexes, or data.
2. The SQL file ends with ROLLBACK intentionally. It is a review/rehearsal draft, not a deployment script.
3. RLS policies are permissive by default and combine with OR. Verify there are no additional permissive policies on these tables that retain global operator access. The policy snapshot in the SQL draft is part of review.
4. Test actual PostgREST requests using each user's JWT. Do not rely only on SQL SET ROLE; Supabase auth.uid() and request claims must be representative.
5. Run the full public booking and invoice regression tests because trigger-driven booking/payment updates touch related tables.
6. Do not merge to main, remove the rollback, or apply policies to production until the isolated test matrix passes and the user explicitly approves deployment.

## Open validation points before production rollout

- Confirm the CMS UI routes operators into their assigned trip workspace without requiring global trip schedule/product editing.
- Confirm trip leader and travel companion permissions align with their actual workflow, not just current permission labels.
- Confirm payment verification remains owner-only unless a separately approved verifier role is introduced.
- Confirm any additional RLS policies not included in the initial policy snapshot are not granting broader access.

## Legacy policy cleanup verified during review

The isolated remediation script explicitly drops legacy permissive policies on bookings, participants, payments, trip schedules, and trip-to-destination links before creating the scoped replacements. This is required because permissive PostgreSQL policies combine with OR; an older broad policy would otherwise continue granting access even when a new restrictive-looking policy is added.

The cleanup remains inside the review transaction and is rolled back by the CI rehearsal. It has not been applied to production.
