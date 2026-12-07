import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("../../supabase/migrations/20261207000000_public_invoice_access_tokens.sql", import.meta.url),
  "utf8",
);

const bookingLookup = migration.match(
  /create or replace function public\.get_public_invoice_by_booking\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";
const tokenLookup = migration.match(
  /create or replace function public\.get_public_invoice_by_token\([\s\S]*?\$function\$;/i,
)?.[0] ?? "";

assert.ok(bookingLookup, "booking-to-invoice token RPC must exist");
assert.ok(tokenLookup, "public-token invoice RPC must exist");

assert.match(migration, /public_token_hash bytea/i);
assert.match(migration, /public_token_expires_at timestamptz/i);
assert.match(bookingLookup, /security definer/i);
assert.match(bookingLookup, /set search_path = public, pg_temp/i);
assert.match(bookingLookup, /gen_random_bytes\(32\)/i);
assert.match(bookingLookup, /sha256\(convert_to\(v_token, 'UTF8'\)\)/i);
assert.match(bookingLookup, /interval '30 days'/i);
assert.match(bookingLookup, /lower\(b\.booker_email\) = lower\(trim\(p_booker_email\)\)/i);
assert.match(tokenLookup, /security definer/i);
assert.match(tokenLookup, /length\(p_public_token\) = 64/i);
assert.match(tokenLookup, /i\.public_token_hash = sha256\(convert_to\(p_public_token, 'UTF8'\)\)/i);
assert.match(tokenLookup, /i\.public_token_expires_at > now\(\)/i);
assert.match(migration, /revoke all on function public\.get_public_invoice_by_booking\(text, text\)\s+from public/i);
assert.match(migration, /grant execute on function public\.get_public_invoice_by_booking\(text, text\)\s+to anon, authenticated/i);
assert.match(migration, /grant execute on function public\.get_public_invoice_by_token\(text\)\s+to anon, authenticated/i);
assert.doesNotMatch(migration, /public_token\s+text\s*,/i, "raw public tokens must not be stored in invoice rows");

console.log("Public invoice token static security checks passed");
