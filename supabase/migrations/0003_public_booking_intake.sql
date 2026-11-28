-- BABAGI V2.1 — secure public booking intake
-- Public users can create a booking only through this SECURITY DEFINER function.
-- Schedule row locking makes seat/quota validation atomic.

create or replace function public.create_public_booking(
  p_trip_schedule_id uuid,
  p_booker_name text,
  p_booker_phone text,
  p_participant_names text[]
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_schedule public.trip_schedules%rowtype;
  v_count integer;
  v_reserved integer;
  v_total numeric(14,2);
  v_booking_fee numeric(14,2);
  v_booking_id uuid;
  v_booking_code text;
  v_name text;
begin
  if p_trip_schedule_id is null then
    raise exception 'Pilih jadwal perjalanan terlebih dahulu.';
  end if;
  if nullif(trim(p_booker_name), '') is null then
    raise exception 'Nama pemesan wajib diisi.';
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

  if v_count < 1 or v_count > 10 or v_count <> coalesce(array_length(p_participant_names, 1), 0) then
    raise exception 'Masukkan 1 sampai 10 nama peserta yang valid.';
  end if;

  select * into v_schedule
  from public.trip_schedules
  where id = p_trip_schedule_id
  for update;

  if not found or v_schedule.status <> 'published' then
    raise exception 'Jadwal tidak tersedia untuk pendaftaran.';
  end if;
  if v_schedule.start_date is not null and v_schedule.start_date < current_date then
    raise exception 'Pendaftaran untuk jadwal ini sudah ditutup.';
  end if;
  if v_schedule.booking_open_at is not null and now() < v_schedule.booking_open_at then
    raise exception 'Pendaftaran belum dibuka.';
  end if;
  if v_schedule.booking_close_at is not null and now() > v_schedule.booking_close_at then
    raise exception 'Pendaftaran untuk jadwal ini sudah ditutup.';
  end if;
  if v_schedule.quota < 1 then
    raise exception 'Kuota belum tersedia untuk jadwal ini.';
  end if;

  select coalesce(sum(participant_count), 0)::integer into v_reserved
  from public.bookings
  where trip_schedule_id = v_schedule.id
    and booking_status <> 'cancelled';

  if v_reserved + v_count > v_schedule.quota then
    raise exception 'Sisa kuota tidak mencukupi. Sisa seat: %.', greatest(v_schedule.quota - v_reserved, 0);
  end if;

  v_total := v_schedule.price_per_person * v_count;
  v_booking_fee := v_schedule.booking_fee_per_person * v_count;
  v_booking_code := 'BBG-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 8));

  insert into public.bookings (
    booking_code, trip_schedule_id, booker_name, booker_phone,
    participant_count, unit_price_snapshot, booking_fee_snapshot,
    total_amount, booking_fee_amount, booking_status, payment_status
  ) values (
    v_booking_code, v_schedule.id, trim(p_booker_name), trim(p_booker_phone),
    v_count, v_schedule.price_per_person, v_schedule.booking_fee_per_person,
    v_total, v_booking_fee, 'pending', 'unpaid'
  ) returning id into v_booking_id;

  foreach v_name in array p_participant_names loop
    insert into public.participants (booking_id, full_name)
    values (v_booking_id, trim(v_name));
  end loop;

  return v_booking_code;
end;
$$;

revoke all on function public.create_public_booking(uuid, text, text, text[]) from public;
grant execute on function public.create_public_booking(uuid, text, text, text[]) to anon, authenticated;
