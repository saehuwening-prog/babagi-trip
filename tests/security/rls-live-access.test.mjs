import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const API_URL = process.env.API_URL;
const ANON_KEY = process.env.ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SERVICE_ROLE_KEY;
const DB_URL = process.env.DB_URL;

for (const [name, value] of Object.entries({ API_URL, ANON_KEY, SERVICE_ROLE_KEY, DB_URL })) {
  assert.ok(value, `Missing required environment variable: ${name}`);
}

const suffix = Date.now().toString();
const password = `Babagi-CI-${suffix}-Strong!`;
const actors = {};
const checks = [];

async function request(path, { method = "GET", token = ANON_KEY, body, prefer } = {}) {
  const headers = {
    apikey: token === SERVICE_ROLE_KEY ? SERVICE_ROLE_KEY : ANON_KEY,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  return { status: response.status, ok: response.ok, data, raw };
}

async function createActor(key, roleKey) {
  const email = `${key}-${suffix}@babagi-ci.invalid`;
  const created = await request("/auth/v1/admin/users", {
    method: "POST",
    token: SERVICE_ROLE_KEY,
    body: { email, password, email_confirm: true },
  });
  assert.ok(created.ok, `Auth user creation failed for ${key}: ${created.raw}`);
  const id = created.data.id;
  const role = roleKey === "owner" ? "admin" : "editor";
  actors[key] = { id, email, roleKey };
  return { id, email, role };
}

async function signIn(actor) {
  const result = await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email: actor.email, password },
  });
  assert.ok(result.ok && result.data?.access_token, `JWT sign-in failed for ${actor.email}: ${result.raw}`);
  return result.data.access_token;
}

function sqlLiteral(value) {
  return "'" + String(value).replaceAll("'", "''") + "'";
}

function runSql(sql) {
  execFileSync("psql", [DB_URL, "-v", "ON_ERROR_STOP=1", "-X", "-q", "-c", sql], { stdio: "inherit" });
}

function record(name, fn) {
  checks.push({ name, fn });
}

const roleRows = [];
for (const [key, roleKey] of [
  ["operatorA", "operator_trip"],
  ["operatorB", "operator_trip"],
  ["tripLeader", "trip_leader"],
  ["editor", "editor"],
  ["owner", "owner"],
  ["manager", "trip_manager"],
]) roleRows.push({ key, roleKey, ...(await createActor(key, roleKey)) });

const values = roleRows.map((a) =>
  `(${sqlLiteral(a.id)}::uuid,${sqlLiteral("CI " + a.key)},${sqlLiteral(a.role)},${sqlLiteral(a.roleKey)})`
).join(",\n");

const tripA = "a1000000-0000-4000-8000-000000000001";
const tripB = "b1000000-0000-4000-8000-000000000002";
const program = "c1000000-0000-4000-8000-000000000003";
const bookingA = "d1000000-0000-4000-8000-000000000004";
const bookingB = "e1000000-0000-4000-8000-000000000005";
const participantA = "f1000000-0000-4000-8000-000000000006";
const paymentA = "a2000000-0000-4000-8000-000000000007";
const paymentB = "b2000000-0000-4000-8000-000000000008";

runSql(`
insert into public.profiles (id, full_name, role, account_status, primary_role_id)
select x.id, x.full_name, x.legacy_role::public.app_role, 'active', r.id
from (values ${values}) as x(id,full_name,legacy_role,role_key)
join public.cms_roles r on r.role_key=x.role_key
on conflict (id) do update set
  full_name=excluded.full_name, role=excluded.role,
  account_status='active', primary_role_id=excluded.primary_role_id;

insert into public.programs (id,slug,name,program_type,status)
values (${sqlLiteral(program)}::uuid,'ci-security-${suffix}','CI Security Fixture','test','draft');

insert into public.trip_products (id,program_id,title,slug,publication_status)
values ('90000000-0000-4000-8000-000000000009'::uuid,${sqlLiteral(program)}::uuid,'CI Security Product','ci-security-product-${suffix}','draft');

insert into public.trip_schedules (id,program_id,trip_product_id,slug,title,status,price_per_person,booking_fee_per_person,quota)
values
 (${sqlLiteral(tripA)}::uuid,${sqlLiteral(program)}::uuid,'90000000-0000-4000-8000-000000000009'::uuid,'ci-trip-a-${suffix}','CI Trip A','draft',100000,20000,10),
 (${sqlLiteral(tripB)}::uuid,${sqlLiteral(program)}::uuid,'90000000-0000-4000-8000-000000000009'::uuid,'ci-trip-b-${suffix}','CI Trip B','draft',100000,20000,10);

insert into public.cms_trip_assignments (trip_schedule_id,profile_id,assignment_role,assigned_by)
values
 (${sqlLiteral(tripA)}::uuid,${sqlLiteral(actors.operatorA.id)}::uuid,'operator_trip',${sqlLiteral(actors.manager.id)}::uuid),
 (${sqlLiteral(tripB)}::uuid,${sqlLiteral(actors.operatorB.id)}::uuid,'operator_trip',${sqlLiteral(actors.manager.id)}::uuid);

insert into public.bookings
 (id,booking_code,trip_schedule_id,booker_name,booker_phone,participant_count,
  unit_price_snapshot,booking_fee_snapshot,total_amount,booking_fee_amount)
values
 (${sqlLiteral(bookingA)}::uuid,'CI-A-${suffix}',${sqlLiteral(tripA)}::uuid,'CI Booker A','080000000001',1,100000,20000,100000,20000),
 (${sqlLiteral(bookingB)}::uuid,'CI-B-${suffix}',${sqlLiteral(tripB)}::uuid,'CI Booker B','080000000002',1,100000,20000,100000,20000);

insert into public.participants (id,booking_id,full_name)
values (${sqlLiteral(participantA)}::uuid,${sqlLiteral(bookingA)}::uuid,'CI Participant A');

insert into public.payments (id,booking_id,payment_type,payment_method,amount)
values
 (${sqlLiteral(paymentA)}::uuid,${sqlLiteral(bookingA)}::uuid,'booking_fee','cash',20000),
 (${sqlLiteral(paymentB)}::uuid,${sqlLiteral(bookingB)}::uuid,'booking_fee','cash',20000);
`);

const tokens = {};
for (const key of Object.keys(actors)) tokens[key] = await signIn(actors[key]);

async function get(actorKey, table, query) {
  return request(`/rest/v1/${table}?${query}`, { token: tokens[actorKey] });
}
async function patch(actorKey, table, query, body) {
  return request(`/rest/v1/${table}?${query}`, {
    method: "PATCH", token: tokens[actorKey], body, prefer: "return=representation",
  });
}
async function post(actorKey, table, body) {
  return request(`/rest/v1/${table}`, {
    method: "POST", token: tokens[actorKey], body, prefer: "return=representation",
  });
}
function check(name, fn) { record(name, fn); }

check("Operator A reads Trip A but cannot see Trip B", async () => {
  const r = await get("operatorA", "trip_schedules", "select=id&id=in.(" + tripA + "," + tripB + ")");
  assert.ok(r.ok, r.raw);
  assert.deepEqual(r.data.map(x => x.id), [tripA]);
});
check("Operator A reads only Trip A bookings", async () => {
  const r = await get("operatorA", "bookings", "select=id,trip_schedule_id&id=in.(" + bookingA + "," + bookingB + ")");
  assert.ok(r.ok, r.raw);
  assert.deepEqual(r.data.map(x => x.id), [bookingA]);
});
check("Operator A reads only Trip A payment", async () => {
  const r = await get("operatorA", "payments", "select=id,booking_id&id=in.(" + paymentA + "," + paymentB + ")");
  assert.ok(r.ok, r.raw);
  assert.deepEqual(r.data.map(x => x.id), [paymentA]);
});
check("Operator A can update assigned Trip A booking workflow", async () => {
  const r = await patch("operatorA", "bookings", "id=eq." + bookingA, { booking_status: "confirmed", internal_notes: "CI assigned-trip update" });
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 1, "Expected exactly one updated Trip A booking");
});
check("Operator A cannot update Trip B booking", async () => {
  const r = await patch("operatorA", "bookings", "id=eq." + bookingB, { booking_status: "confirmed" });
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 0, "Trip B booking must remain invisible and unchanged");
});
check("Operator A cannot create global team assignments", async () => {
  const r = await post("operatorA", "cms_trip_assignments", {
    trip_schedule_id: tripB, profile_id: actors.operatorA.id, assignment_role: "operator_trip",
  });
  assert.ok(!r.ok, "Operator A unexpectedly created a team assignment");
});
check("Editor cannot read private bookings", async () => {
  const r = await get("editor", "bookings", "select=id&id=in.(" + bookingA + "," + bookingB + ")");
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 0);
});
check("Editor cannot read private payments", async () => {
  const r = await get("editor", "payments", "select=id&id=in.(" + paymentA + "," + paymentB + ")");
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 0);
});
check("Editor cannot read private participants", async () => {
  const r = await get("editor", "participants", "select=id&id=eq." + participantA);
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 0);
});
check("Trip Manager can read bookings across both trips", async () => {
  const r = await get("manager", "bookings", "select=id&id=in.(" + bookingA + "," + bookingB + ")");
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 2);
});
check("Trip Manager can manage trip schedules globally", async () => {
  const r = await patch("manager", "trip_schedules", "id=eq." + tripB, { title: "CI Trip B managed by Trip Manager" });
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 1);
});
check("Trip Manager can create team assignments", async () => {
  const r = await post("manager", "cms_trip_assignments", {
    trip_schedule_id: tripB, profile_id: actors.tripLeader.id, assignment_role: "trip_leader",
  });
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 1);
});
check("Owner can read bookings and payments across both trips", async () => {
  const b = await get("owner", "bookings", "select=id&id=in.(" + bookingA + "," + bookingB + ")");
  const p = await get("owner", "payments", "select=id&id=in.(" + paymentA + "," + paymentB + ")");
  assert.ok(b.ok, b.raw); assert.ok(p.ok, p.raw);
  assert.equal(b.data.length, 2); assert.equal(p.data.length, 2);
});
check("Owner can manage global trip schedule", async () => {
  const r = await patch("owner", "trip_schedules", "id=eq." + tripA, { title: "CI Trip A managed by Owner" });
  assert.ok(r.ok, r.raw);
  assert.equal(r.data.length, 1);
});

let failures = 0;
for (const item of checks) {
  try {
    await item.fn();
    console.log("PASS " + item.name);
  } catch (error) {
    failures++;
    console.error("FAIL " + item.name + ": " + error.message);
  }
}
console.log(`RLS live JWT tests: ${checks.length - failures}/${checks.length} passed`);
assert.equal(failures, 0, "RLS live JWT access tests failed");
