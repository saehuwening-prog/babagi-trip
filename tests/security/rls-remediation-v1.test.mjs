import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const sql = readFileSync("docs/security/2026-12-rls-remediation-v1-review.sql", "utf8");
const matrix = readFileSync("docs/security/2026-12-rls-remediation-v1-test-matrix.md", "utf8");

function policyBlock(name) {
  const marker = 'create policy "' + name + '"';
  const start = sql.toLowerCase().indexOf(marker.toLowerCase());
  assert.notEqual(start, -1, "Missing policy: " + name);
  const end = sql.indexOf(";", start);
  return sql.slice(start, end + 1);
}

test("repository keeps canonical baseline first and additive migrations versioned", () => {
  const migrations = readdirSync("supabase/migrations").filter((name) => name.endsWith(".sql"));
  assert.deepEqual(migrations, [
    "20261204000000_babagi_platform_baseline.sql",
    "20261207000000_public_invoice_access_tokens.sql"
  ]);
  assert.match(migrations[0], /^\d{14}_[a-z0-9_]+\.sql$/);
  const workflow = readFileSync(".github/workflows/security-ci.yml", "utf8");
  assert.doesNotMatch(workflow, /prepare_supabase_ci/);
});

test("live JWT integration suite covers isolated actors and cross-trip boundaries", () => {
  const live = readFileSync("tests/security/rls-live-access.test.mjs", "utf8");
  for (const phrase of [
    "Operator A reads Trip A but cannot see Trip B",
    "Operator A cannot update Trip B booking",
    "Editor cannot read private bookings",
    "Editor cannot read private payments",
    "Trip Manager can manage trip schedules globally",
    "Trip Manager can create team assignments",
    "Owner can read bookings and payments across both trips",
    "Owner can manage global trip schedule"
  ]) assert.ok(live.includes(phrase), "Missing live JWT scenario: " + phrase);
  const workflow = readFileSync(".github/workflows/security-ci.yml", "utf8");
  assert.match(workflow, /Test real Supabase Auth JWT access by role/);
});

test("review SQL is explicitly non-persistent and does not alter schema", () => {
  assert.match(sql.trimEnd(), /rollback;\s*$/i);
  assert.doesNotMatch(sql, /\b(create|alter)\s+table\b/i);
  assert.doesNotMatch(sql, /\b(create|drop)\s+index\b/i);
});

test("booking read and update require assignment, not trips.manage", () => {
  for (const name of ["Authorized users read assigned bookings", "Authorized users update assigned bookings"]) {
    const block = policyBlock(name);
    assert.match(block, /current_user_assigned_to_trip\(trip_schedule_id\)/i);
    assert.doesNotMatch(block, /current_user_has_permission\('trips\.manage'\)/i);
  }
});

test("invoice, participants and payments are scoped through parent booking", () => {
  for (const name of ["Authorized users read assigned invoices", "Authorized users read assigned participants", "Authorized users read assigned payments"]) {
    assert.match(policyBlock(name), /current_user_assigned_to_trip\(b\.trip_schedule_id\)/i);
  }
});

test("payment verification is separate and assignment-scoped", () => {
  const block = policyBlock("Authorized users verify payments");
  assert.match(block, /payments\.verify/i);
  assert.match(block, /current_user_assigned_to_trip\(b\.trip_schedule_id\)/i);
});

test("operational workspace updates require assignment", () => {
  for (const name of ["Trip checklist update scoped", "Trip operations manage scoped", "Trip notes insert scoped", "Trip reports write scoped"]) {
    assert.match(policyBlock(name), /current_user_assigned_to_trip\(trip_schedule_id\)/i);
  }
});

test("global trip catalog and assignment management are limited to owner/Trip Manager", () => {
  for (const name of ["Trip managers manage assignments", "Authorized users manage trips", "Authorized users manage trip products", "Authorized users manage trip destination links"]) {
    const block = policyBlock(name);
    assert.match(block, /r\.role_key = 'trip_manager'/i);
    assert.doesNotMatch(block, /current_user_has_permission\('trips\.manage'\)/i);
  }
});

test("anonymous published-content policies do not call authenticated helpers", () => {
  for (const name of ["Public reads published trips", "Public reads published trip products", "Public reads published trip destination links", "Public read translations for published trips"]) {
    const block = policyBlock(name);
    assert.match(block, /to anon/i);
    assert.doesNotMatch(block, /current_user_/i);
  }
});

test("booking trigger has no trips.manage global bypass", () => {
  const start = sql.indexOf("create or replace function public.guard_scoped_booking_update()");
  const end = sql.indexOf("$function$;", start);
  assert.ok(start >= 0 && end > start);
  const body = sql.slice(start, end);
  assert.match(body, /r\.role_key = 'trip_manager'/i);
  assert.doesNotMatch(body, /not public\.current_user_has_permission\('trips\.manage'\)/i);
});

test("test matrix covers cross-trip denial and booking/invoice regressions", () => {
  for (const phrase of ["Read Trip B booking", "Read Trip B invoice", "Create or remove team assignments", "Public booking and invoice RPCs", "payment synchronization triggers"]) {
    assert.ok(matrix.includes(phrase), "Missing case: " + phrase);
  }
});

test("isolated SQL rehearsal asserts no legacy policy survives and required scoped policies exist", () => {
  assert.match(sql, /Legacy permissive policies remain/i);
  assert.match(sql, /Required scoped policies missing/i);
  assert.match(sql, /from pg_policies/i);
});

test("legacy permissive policies are removed before scoped replacements", () => {
  for (const phrase of [
    'drop policy if exists "Admins and editors manage bookings" on public.bookings',
    'drop policy if exists "Admin and Operator read bookings" on public.bookings',
    'drop policy if exists "Operator updates booking workflow" on public.bookings',
    'drop policy if exists "Admins and editors manage participants" on public.participants',
    'drop policy if exists "Admins and editors manage payments" on public.payments',
    'drop policy if exists "Admin and Operator manage trips" on public.trip_schedules',
    'drop policy if exists "Admin and Operator manage trip destination links" on public.trip_schedule_destinations'
  ]) {
    assert.ok(sql.toLowerCase().includes(phrase.toLowerCase()), "Missing legacy policy removal: " + phrase);
  }
});
