-- BABAGI CMS V1.0 — Migration 0023
-- Booking & Payment Integrity
--
-- Scope:
--   * 24-hour booking-fee seat hold.
--   * Booking snapshot/balance initialization.
--   * Verified payment ledger and positive-value refunds.
--   * Trusted payment recording RPC; verification remains permission-gated.
--   * Scheduled expiry and quota-safe public booking creation.
--
-- This migration intentionally does not alter migrations 0020–0022 or RBAC roles.

begin;

-- ---------------------------------------------------------------------------
-- 1. Booking hold and balance integrity
-- ---------------------------------------------------------------------------

-- Keep the existing schedule-level configuration aligned with the locked
-- global policy. The booking RPC enforces this as a fixed 24-hour duration.
alter table public.trip_schedules
  alter column booking_hold_minutes set default 1440;
update public.trip_schedules
set booking_hold_minutes = 1440
where booking_hold_minutes is distinct from 1440;
comment on column public.trip_schedules.booking_hold_minutes is
  'Compatibility setting aligned to the BABAGI booking hold policy: 1440 minutes (24 hours).';

alter table public.bookings
  add column if not exists hold_expires_at timestamptz;

create or replace function public.guard_scoped_booking_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  -- Trusted migration/maintenance sessions run as the postgres session role.
  -- Browser/API callers use the authenticator session and remain permission-scoped.
  if session_user = 'postgres' then
    return new;
  end if;

  if not public.current_user_is_owner()
     and not public.current_user_has_permission('trips.manage') then

    if pg_trigger_depth() > 1 then
      if (to_jsonb(new)-array[
        'booking_status',
        'internal_notes',
        'updated_at',
        'paid_amount',
        'balance_amount',
        'payment_status',
        'hold_expires_at',
        'cancellation_reason',
        'participant_count',
        'total_amount',
        'booking_fee_amount'
      ]) is distinct from (to_jsonb(old)-array[
        'booking_status',
        'internal_notes',
        'updated_at',
        'paid_amount',
        'balance_amount',
        'payment_status',
        'hold_expires_at',
        'cancellation_reason',
        'participant_count',
        'total_amount',
        'booking_fee_amount'
      ]) then
        raise exception 'Perubahan internal booking hanya boleh berasal dari trigger database yang terotorisasi.';
      end if;
    else
      if (to_jsonb(new)-array['booking_status','internal_notes','cancellation_reason','updated_at'])
        is distinct from (to_jsonb(old)-array['booking_status','internal_notes','cancellation_reason','updated_at']) then
        raise exception 'Anggota tim hanya boleh mengubah status booking dan catatan internal.';
      end if;
      if new.trip_schedule_id is distinct from old.trip_schedule_id then
        raise exception 'Trip pada booking tidak dapat diubah.';
      end if;
    end if;
  end if;

  return new;
end;
$function$;

-- Existing unpaid booking records receive a one-time 24-hour grace period
-- from their original creation time. The expiry worker will release holds
-- that have already elapsed; no booking rows are deleted.
update public.bookings
set hold_expires_at = created_at + interval '24 hours'
where booking_status in ('pending', 'awaiting_booking_fee')
  and hold_expires_at is null;

update public.bookings
set balance_amount = greatest(total_amount - paid_amount, 0)
where balance_amount is null
   or balance_amount is distinct from greatest(total_amount - paid_amount, 0);

comment on column public.bookings.hold_expires_at is
  'Deadline for booking-fee verification. Unpaid booking holds expire 24 hours after creation.';



-- All booking creation paths receive a valid balance and hold deadline, not
-- only the public intake function.
create or replace function public.set_booking_integrity_defaults()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  new.paid_amount := coalesce(new.paid_amount, 0);
  new.balance_amount := greatest(new.total_amount - new.paid_amount, 0);

  if new.booking_status in (
       'pending'::public.booking_status,
       'awaiting_booking_fee'::public.booking_status
     ) and new.hold_expires_at is null then
    new.hold_expires_at := coalesce(new.created_at, now()) + interval '24 hours';
  end if;

  return new;
end;
$function$;

drop trigger if exists bookings_set_integrity_defaults on public.bookings;
create trigger bookings_set_integrity_defaults
before insert on public.bookings
for each row execute function public.set_booking_integrity_defaults();

alter table public.bookings
  alter column balance_amount set not null;

-- Snapshots are historical facts. Do not let ordinary booking edits rewrite
-- the per-person prices that were captured when the booking was created.
create or replace function public.guard_booking_price_snapshots()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if new.unit_price_snapshot is distinct from old.unit_price_snapshot
     or new.booking_fee_snapshot is distinct from old.booking_fee_snapshot then
    raise exception 'Snapshot harga booking tidak dapat diubah.';
  end if;

  if new.participant_count is not distinct from old.participant_count
     and (new.total_amount is distinct from old.total_amount
          or new.booking_fee_amount is distinct from old.booking_fee_amount) then
    raise exception 'Total booking dan booking fee hanya boleh berubah mengikuti jumlah peserta dan snapshot harga.';
  end if;

  if new.participant_count is distinct from old.participant_count then
    new.total_amount := new.unit_price_snapshot * new.participant_count;
    new.booking_fee_amount := new.booking_fee_snapshot * new.participant_count;

    if new.paid_amount > new.total_amount then
      raise exception 'Jumlah peserta tidak dapat dikurangi di bawah nominal pembayaran bersih yang sudah diterima.';
    end if;

    new.balance_amount := greatest(new.total_amount - new.paid_amount, 0);
  end if;

  return new;
end;
$function$;

drop trigger if exists bookings_guard_price_snapshots on public.bookings;
create trigger bookings_guard_price_snapshots
before update on public.bookings
for each row execute function public.guard_booking_price_snapshots();

-- Keep participant_count synchronized with the actual participant rows.
-- Deleting the final participant or reducing a paid booking below its paid
-- amount fails atomically and leaves the previous booking intact.
create or replace function public.sync_booking_participant_count()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_old_booking_id uuid;
  v_new_booking_id uuid;
begin
  if tg_op <> 'INSERT' then
    v_old_booking_id := old.booking_id;
  end if;
  if tg_op <> 'DELETE' then
    v_new_booking_id := new.booking_id;
  end if;

  if v_old_booking_id is not null then
    update public.bookings b
    set participant_count = (
      select count(*)::integer
      from public.participants p
      where p.booking_id = v_old_booking_id
    )
    where b.id = v_old_booking_id;
  end if;

  if v_new_booking_id is not null
     and v_new_booking_id is distinct from v_old_booking_id then
    update public.bookings b
    set participant_count = (
      select count(*)::integer
      from public.participants p
      where p.booking_id = v_new_booking_id
    )
    where b.id = v_new_booking_id;
  end if;

  return null;
end;
$function$;

drop trigger if exists participants_sync_booking_count on public.participants;
create trigger participants_sync_booking_count
after insert or delete or update of booking_id on public.participants
for each row execute function public.sync_booking_participant_count();

-- Existing scoped-update guard must distinguish direct CMS edits from trusted
-- nested database-trigger updates. Without this allowance, a payments.verify
-- user (who is not trips.manage) could verify a payment but the ledger trigger
-- would be blocked from updating derived booking totals.


-- ---------------------------------------------------------------------------
-- 2. Payment ledger: verified payments minus verified refunds
-- ---------------------------------------------------------------------------

create index if not exists payments_verified_by_idx
  on public.payments(verified_by);

create or replace function public.recalculate_booking_payment_totals(
  p_booking_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_total numeric(14,2);
  v_gross numeric(14,2);
  v_refunds numeric(14,2);
  v_net numeric(14,2);
  v_booking_fee numeric(14,2);
  v_booking_status public.booking_status;
begin
  select b.total_amount, b.booking_fee_amount, b.booking_status
    into v_total, v_booking_fee, v_booking_status
  from public.bookings b
  where b.id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking tidak ditemukan.';
  end if;

  select
    coalesce(sum(p.amount) filter (
      where p.payment_type <> 'refund'::public.payment_type
        and p.verified_at is not null
    ), 0),
    coalesce(sum(p.amount) filter (
      where p.payment_type = 'refund'::public.payment_type
        and p.verified_at is not null
    ), 0)
  into v_gross, v_refunds
  from public.payments p
  where p.booking_id = p_booking_id;

  if v_refunds > v_gross then
    raise exception 'Total refund terverifikasi tidak boleh melebihi pembayaran terverifikasi.';
  end if;

  v_net := v_gross - v_refunds;

  if v_net > v_total then
    raise exception 'Pembayaran bersih tidak boleh melebihi total booking.';
  end if;

  update public.bookings b
  set
    paid_amount = v_net,
    balance_amount = greatest(b.total_amount - v_net, 0),
    payment_status = case
      when v_gross > 0 and v_net = 0 then 'refunded'::public.payment_status
      when v_net = 0 then 'unpaid'::public.payment_status
      when v_net >= b.total_amount then 'paid'::public.payment_status
      else 'partial'::public.payment_status
    end,
    booking_status = case
      when v_booking_status in ('pending'::public.booking_status,
                                'awaiting_booking_fee'::public.booking_status)
       and coalesce((
         select sum(p.amount)
         from public.payments p
         where p.booking_id = p_booking_id
           and p.payment_type = 'booking_fee'::public.payment_type
           and p.verified_at is not null
       ), 0) >= v_booking_fee
      then 'confirmed'::public.booking_status
      else b.booking_status
    end,
    hold_expires_at = case
      when v_booking_status in ('pending'::public.booking_status,
                                'awaiting_booking_fee'::public.booking_status)
       and coalesce((
         select sum(p.amount)
         from public.payments p
         where p.booking_id = p_booking_id
           and p.payment_type = 'booking_fee'::public.payment_type
           and p.verified_at is not null
       ), 0) >= v_booking_fee
      then null
      else b.hold_expires_at
    end,
    updated_at = now()
  where b.id = p_booking_id;
end;
$function$;

create or replace function public.sync_booking_payment_ledger()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  perform public.recalculate_booking_payment_totals(new.booking_id);
  return new;
end;
$function$;

drop trigger if exists payments_sync_booking_ledger on public.payments;
create trigger payments_sync_booking_ledger
after insert or update on public.payments
for each row execute function public.sync_booking_payment_ledger();

-- A payment is an append-only financial event. Verification metadata may
-- change once; amount/type/booking/reference/proof are never overwritten.
create or replace function public.guard_payment_transaction_integrity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if new.booking_id is distinct from old.booking_id
     or new.payment_type is distinct from old.payment_type
     or new.payment_method is distinct from old.payment_method
     or new.amount is distinct from old.amount
     or new.paid_at is distinct from old.paid_at
     or new.reference_number is distinct from old.reference_number
     or new.proof_url is distinct from old.proof_url then
    raise exception 'Detail transaksi pembayaran tidak dapat diubah. Catat transaksi koreksi secara terpisah.';
  end if;

  if old.verified_at is not null
     and new.verified_at is distinct from old.verified_at then
    raise exception 'Verifikasi pembayaran yang sudah final tidak dapat dibatalkan.';
  end if;

  if (new.verified_at is null) is distinct from (new.verified_by is null) then
    raise exception 'verified_at dan verified_by harus diisi atau dikosongkan bersama.';
  end if;

  return new;
end;
$function$;

drop trigger if exists payments_guard_transaction_integrity on public.payments;
create trigger payments_guard_transaction_integrity
before update on public.payments
for each row execute function public.guard_payment_transaction_integrity();

create or replace function public.reject_payment_transaction_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  raise exception 'Transaksi pembayaran tidak dapat dihapus. Gunakan transaksi refund atau koreksi.';
end;
$function$;

drop trigger if exists payments_reject_delete on public.payments;
create trigger payments_reject_delete
before delete on public.payments
for each row execute function public.reject_payment_transaction_delete();

revoke delete on public.payments from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Trusted payment recording
-- ---------------------------------------------------------------------------

create or replace function public.record_booking_payment(
  p_booking_id uuid,
  p_payment_type public.payment_type,
  p_payment_method public.payment_method,
  p_amount numeric,
  p_paid_at timestamptz default now(),
  p_reference_number text default null,
  p_proof_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_booking public.bookings%rowtype;
  v_payment_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Login diperlukan untuk mencatat transaksi.';
  end if;

  if p_booking_id is null or p_amount is null or p_amount <= 0 then
    raise exception 'Booking dan nominal pembayaran yang valid wajib diisi.';
  end if;

  if p_payment_type = 'refund'::public.payment_type then
    if not public.current_user_is_owner() then
      raise exception 'Hanya Owner yang dapat mencatat refund.';
    end if;
  elsif not (
    public.current_user_is_owner()
    or public.current_user_has_permission('bookings.manage')
  ) then
    raise exception 'Anda tidak memiliki izin mencatat pembayaran booking.';
  end if;

  select *
    into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking tidak ditemukan.';
  end if;

  if v_booking.booking_status = 'cancelled'::public.booking_status
     and p_payment_type <> 'refund'::public.payment_type then
    raise exception 'Booking yang dibatalkan tidak dapat menerima pembayaran baru.';
  end if;

  if p_payment_type = 'balance'::public.payment_type then
    if not exists (
      select 1
      from public.trip_schedules s
      where s.id = v_booking.trip_schedule_id
        and s.departure_status = 'confirmed'
    ) then
      raise exception 'Pelunasan hanya dapat dicatat setelah keberangkatan dikonfirmasi.';
    end if;
  end if;

  insert into public.payments (
    booking_id, payment_type, payment_method, amount, paid_at,
    reference_number, proof_url
  ) values (
    p_booking_id, p_payment_type, p_payment_method, p_amount,
    coalesce(p_paid_at, now()), nullif(trim(p_reference_number), ''),
    nullif(trim(p_proof_url), '')
  )
  returning id into v_payment_id;

  return v_payment_id;
end;
$function$;

revoke all on function public.record_booking_payment(
  uuid, public.payment_type, public.payment_method, numeric,
  timestamptz, text, text
) from public, anon;

grant execute on function public.record_booking_payment(
  uuid, public.payment_type, public.payment_method, numeric,
  timestamptz, text, text
) to authenticated;

revoke all on function public.set_booking_integrity_defaults() from public, anon, authenticated;
revoke all on function public.guard_booking_price_snapshots() from public, anon, authenticated;
revoke all on function public.sync_booking_participant_count() from public, anon, authenticated;
revoke all on function public.recalculate_booking_payment_totals(uuid) from public, anon, authenticated;
revoke all on function public.sync_booking_payment_ledger() from public, anon, authenticated;
revoke all on function public.guard_payment_transaction_integrity() from public, anon, authenticated;
revoke all on function public.reject_payment_transaction_delete() from public, anon, authenticated;

-- Keep direct payment INSERT unavailable. Payment creation must use the
-- permission-checked RPC above; verification remains governed by existing RLS
-- and guard_payment_verification_update().
revoke insert on public.payments from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. 24-hour seat-hold expiry
-- ---------------------------------------------------------------------------

create or replace function public.expire_expired_booking_holds(
  p_trip_schedule_id uuid default null
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_expired_count integer;
begin
  update public.bookings b
  set
    booking_status = 'cancelled'::public.booking_status,
    cancellation_reason = coalesce(
      b.cancellation_reason,
      'Booking fee tidak diverifikasi dalam batas waktu 24 jam.'
    ),
    updated_at = now()
  where b.booking_status in (
      'pending'::public.booking_status,
      'awaiting_booking_fee'::public.booking_status
    )
    and b.hold_expires_at is not null
    and b.hold_expires_at <= now()
    and (p_trip_schedule_id is null or b.trip_schedule_id = p_trip_schedule_id);

  get diagnostics v_expired_count = row_count;
  return v_expired_count;
end;
$function$;

revoke all on function public.expire_expired_booking_holds(uuid)
  from public, anon, authenticated;
grant execute on function public.expire_expired_booking_holds(uuid)
  to service_role;

-- Install pg_cron only after confirming that this managed extension is available.
create extension if not exists pg_cron with schema pg_catalog;

do $schedule$
declare
  v_job_id bigint;
begin
  for v_job_id in
    select jobid
    from cron.job
    where jobname = 'babagi_expire_booking_holds'
  loop
    perform cron.unschedule(v_job_id);
  end loop;

  perform cron.schedule(
    'babagi_expire_booking_holds',
    '* * * * *',
    'select public.expire_expired_booking_holds();'
  );
end;
$schedule$;

-- ---------------------------------------------------------------------------
-- 5. Public booking: validate published parent, expire holds, reserve atomically
-- ---------------------------------------------------------------------------

create or replace function public.create_public_booking(
  p_trip_schedule_id uuid,
  p_booker_name text,
  p_booker_email text,
  p_booker_phone text,
  p_participant_names text[]
)
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $function$
declare
  v_schedule public.trip_schedules%rowtype;
  v_count integer;
  v_reserved integer;
  v_total numeric(14,2);
  v_booking_fee numeric(14,2);
  v_booking_id uuid;
  v_booking_code text;
  v_name text;
  v_initial_status public.booking_status;
  v_hold_expires_at timestamptz;
begin
  if p_trip_schedule_id is null then
    raise exception 'Pilih jadwal perjalanan terlebih dahulu.';
  end if;
  if nullif(trim(p_booker_name), '') is null then
    raise exception 'Nama pemesan wajib diisi.';
  end if;
  if nullif(trim(p_booker_email), '') is null
     or trim(p_booker_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'Alamat email pemesan wajib diisi dengan format yang valid.';
  end if;
  if nullif(trim(p_booker_phone), '') is null then
    raise exception 'Nomor WhatsApp wajib diisi.';
  end if;
  if p_participant_names is null then
    raise exception 'Nama peserta wajib diisi.';
  end if;

  select count(*) into v_count
  from unnest(p_participant_names) n
  where nullif(trim(n), '') is not null;

  if v_count < 1 or v_count > 10
     or v_count <> coalesce(array_length(p_participant_names, 1), 0) then
    raise exception 'Masukkan 1 sampai 10 nama peserta yang valid.';
  end if;

  -- Lock the departure row so concurrent booking requests cannot oversell quota.
  select s.*
    into v_schedule
  from public.trip_schedules s
  join public.trip_products p on p.id = s.trip_product_id
  where s.id = p_trip_schedule_id
    and p.publication_status = 'published'
  for update of s;

  if not found or v_schedule.status <> 'published' then
    raise exception 'Jadwal tidak tersedia untuk pendaftaran.';
  end if;
  if v_schedule.start_date is not null
     and v_schedule.start_date < current_date then
    raise exception 'Pendaftaran untuk jadwal ini sudah ditutup.';
  end if;
  if v_schedule.booking_open_at is not null
     and now() < v_schedule.booking_open_at then
    raise exception 'Pendaftaran belum dibuka.';
  end if;
  if v_schedule.booking_close_at is not null
     and now() > v_schedule.booking_close_at then
    raise exception 'Pendaftaran untuk jadwal ini sudah ditutup.';
  end if;
  if v_schedule.quota < 1 then
    raise exception 'Kuota belum tersedia untuk jadwal ini.';
  end if;

  -- Release expired holds before calculating available seats. This also
  -- protects quota correctness if the scheduled worker is momentarily delayed.
  perform public.expire_expired_booking_holds(v_schedule.id);

  select coalesce(sum(b.participant_count), 0)::integer
    into v_reserved
  from public.bookings b
  where b.trip_schedule_id = v_schedule.id
    and b.booking_status <> 'cancelled'::public.booking_status;

  if v_reserved + v_count > v_schedule.quota then
    raise exception 'Sisa kuota tidak mencukupi. Sisa seat: %.',
      greatest(v_schedule.quota - v_reserved, 0);
  end if;

  v_total := v_schedule.price_per_person * v_count;
  v_booking_fee := v_schedule.booking_fee_per_person * v_count;
  v_booking_code := 'BBG-' || to_char(now(), 'YYMMDD') || '-' ||
    upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 8));

  if v_booking_fee > 0 then
    v_initial_status := 'awaiting_booking_fee'::public.booking_status;
    v_hold_expires_at := now() + interval '24 hours';
  else
    v_initial_status := 'confirmed'::public.booking_status;
    v_hold_expires_at := null;
  end if;

  insert into public.bookings (
    booking_code, trip_schedule_id, booker_name, booker_email, booker_phone,
    participant_count, unit_price_snapshot, booking_fee_snapshot,
    total_amount, booking_fee_amount, paid_amount, balance_amount,
    booking_status, payment_status, hold_expires_at
  ) values (
    v_booking_code, v_schedule.id, trim(p_booker_name),
    lower(trim(p_booker_email)), trim(p_booker_phone),
    v_count, v_schedule.price_per_person, v_schedule.booking_fee_per_person,
    v_total, v_booking_fee, 0, v_total,
    v_initial_status, 'unpaid'::public.payment_status, v_hold_expires_at
  )
  returning id into v_booking_id;

  foreach v_name in array p_participant_names loop
    insert into public.participants (booking_id, full_name)
    values (v_booking_id, trim(v_name));
  end loop;

  return v_booking_code;
end;
$function$;

revoke all on function public.create_public_booking(
  uuid, text, text, text, text[]
) from public;

grant execute on function public.create_public_booking(
  uuid, text, text, text, text[]
) to anon, authenticated;

commit;

-- Verification queries (run manually after applying):
-- 1. SELECT count(*) FROM public.bookings
--    WHERE booking_status IN ('pending','awaiting_booking_fee')
--      AND hold_expires_at IS NULL;
-- 2. Compare bookings.paid_amount with verified non-refund payments
--    minus verified refunds.
-- 3. SELECT jobname, schedule, active FROM cron.job
--    WHERE jobname = 'babagi_expire_booking_holds';
