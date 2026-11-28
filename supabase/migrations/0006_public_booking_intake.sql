-- BABAGI public booking intake
-- Public users can create a booking only through this validated RPC.
-- Personal booking, participant and payment rows remain private under existing RLS.

create or replace function public.create_public_booking(
  p_trip_schedule_id uuid,
  p_booker_name text,
  p_booker_phone text,
  p_participant_names text[]
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trip_schedules%rowtype;
  v_count integer;
  v_booked integer;
  v_booking_id uuid;
  v_booking_code text;
  v_total numeric(14,2);
  v_fee numeric(14,2);
  v_name text;
begin
  if coalesce(length(trim(p_booker_name)), 0) < 2 then
    raise exception 'Nama pemesan wajib diisi.';
  end if;
  if coalesce(length(regexp_replace(p_booker_phone, '[^0-9+]', '', 'g')), 0) < 8 then
    raise exception 'Nomor WhatsApp tidak valid.';
  end if;
  v_count := coalesce(array_length(p_participant_names, 1), 0);
  if v_count < 1 or v_count > 15 then
    raise exception 'Jumlah peserta harus antara 1 dan 15.';
  end if;
  if exists (
    select 1 from unnest(p_participant_names) n
    where length(trim(coalesce(n, ''))) < 2
  ) then
    raise exception 'Nama setiap peserta wajib diisi.';
  end if;

  select * into v_trip
  from public.trip_schedules
  where id = p_trip_schedule_id
  for update;

  if not found or v_trip.status <> 'published' then
    raise exception 'Jadwal perjalanan belum tersedia untuk booking.';
  end if;
  if v_trip.start_date is not null and v_trip.start_date < current_date then
    raise exception 'Periode booking untuk jadwal ini telah lewat.';
  end if;
  if v_trip.booking_open_at is not null and now() < v_trip.booking_open_at then
    raise exception 'Booking belum dibuka.';
  end if;
  if v_trip.booking_close_at is not null and now() > v_trip.booking_close_at then
    raise exception 'Periode booking sudah ditutup.';
  end if;

  select coalesce(sum(participant_count), 0)::integer into v_booked
  from public.bookings
  where trip_schedule_id = p_trip_schedule_id
    and booking_status not in ('cancelled');

  if v_booked + v_count > v_trip.quota then
    raise exception 'Kuota tidak mencukupi. Sisa kursi: %.', greatest(v_trip.quota - v_booked, 0);
  end if;

  v_total := v_trip.price_per_person * v_count;
  v_fee := v_trip.booking_fee_per_person * v_count;
  v_booking_code := 'BBG-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.bookings (
    booking_code, trip_schedule_id, booker_name, booker_phone,
    participant_count, unit_price_snapshot, booking_fee_snapshot,
    total_amount, booking_fee_amount, booking_status, payment_status
  ) values (
    v_booking_code, p_trip_schedule_id, trim(p_booker_name), trim(p_booker_phone),
    v_count, v_trip.price_per_person, v_trip.booking_fee_per_person,
    v_total, v_fee, 'awaiting_booking_fee', 'unpaid'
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
