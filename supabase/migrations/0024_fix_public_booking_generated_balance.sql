-- BABAGI migration 0024: fix public booking insert for generated balance_amount
-- balance_amount is GENERATED ALWAYS AS (total_amount - paid_amount); it must
-- never be supplied explicitly by INSERT. PostgreSQL calculates it automatically.

CREATE OR REPLACE FUNCTION public.create_public_booking(
  p_trip_schedule_id uuid,
  p_booker_name text,
  p_booker_email text,
  p_booker_phone text,
  p_participant_names text[]
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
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
BEGIN
  IF p_trip_schedule_id IS NULL THEN
    RAISE EXCEPTION 'Pilih jadwal perjalanan terlebih dahulu.';
  END IF;
  IF nullif(trim(p_booker_name), '') IS NULL THEN
    RAISE EXCEPTION 'Nama pemesan wajib diisi.';
  END IF;
  IF nullif(trim(p_booker_email), '') IS NULL
     OR trim(p_booker_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' THEN
    RAISE EXCEPTION 'Alamat email pemesan wajib diisi dengan format yang valid.';
  END IF;
  IF nullif(trim(p_booker_phone), '') IS NULL THEN
    RAISE EXCEPTION 'Nomor WhatsApp wajib diisi.';
  END IF;
  IF p_participant_names IS NULL THEN
    RAISE EXCEPTION 'Nama peserta wajib diisi.';
  END IF;

  SELECT count(*) INTO v_count
  FROM unnest(p_participant_names) n
  WHERE nullif(trim(n), '') IS NOT NULL;

  IF v_count < 1 OR v_count > 10
     OR v_count <> coalesce(array_length(p_participant_names, 1), 0) THEN
    RAISE EXCEPTION 'Masukkan 1 sampai 10 nama peserta yang valid.';
  END IF;

  -- Lock the departure row so concurrent booking requests cannot oversell quota.
  SELECT s.* INTO v_schedule
  FROM public.trip_schedules s
  JOIN public.trip_products p ON p.id = s.trip_product_id
  WHERE s.id = p_trip_schedule_id
    AND p.publication_status = 'published'
  FOR UPDATE OF s;

  IF NOT FOUND OR v_schedule.status <> 'published' THEN
    RAISE EXCEPTION 'Jadwal tidak tersedia untuk pendaftaran.';
  END IF;
  IF v_schedule.start_date IS NOT NULL AND v_schedule.start_date < current_date THEN
    RAISE EXCEPTION 'Pendaftaran untuk jadwal ini sudah ditutup.';
  END IF;
  IF v_schedule.booking_open_at IS NOT NULL AND now() < v_schedule.booking_open_at THEN
    RAISE EXCEPTION 'Pendaftaran belum dibuka.';
  END IF;
  IF v_schedule.booking_close_at IS NOT NULL AND now() > v_schedule.booking_close_at THEN
    RAISE EXCEPTION 'Pendaftaran untuk jadwal ini sudah ditutup.';
  END IF;
  IF v_schedule.quota < 1 THEN
    RAISE EXCEPTION 'Kuota belum tersedia untuk jadwal ini.';
  END IF;

  PERFORM public.expire_expired_booking_holds(v_schedule.id);

  SELECT coalesce(sum(b.participant_count), 0)::integer INTO v_reserved
  FROM public.bookings b
  WHERE b.trip_schedule_id = v_schedule.id
    AND b.booking_status <> 'cancelled'::public.booking_status;

  IF v_reserved + v_count > v_schedule.quota THEN
    RAISE EXCEPTION 'Sisa kuota tidak mencukupi. Sisa seat: %.',
      greatest(v_schedule.quota - v_reserved, 0);
  END IF;

  v_total := v_schedule.price_per_person * v_count;
  v_booking_fee := v_schedule.booking_fee_per_person * v_count;
  v_booking_code := 'BBG-' || to_char(now(), 'YYMMDD') || '-' ||
    upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 8));

  IF v_booking_fee > 0 THEN
    v_initial_status := 'awaiting_booking_fee'::public.booking_status;
    v_hold_expires_at := now() + interval '24 hours';
  ELSE
    v_initial_status := 'confirmed'::public.booking_status;
    v_hold_expires_at := NULL;
  END IF;

  -- balance_amount is a GENERATED ALWAYS column; omit it from the INSERT.
  INSERT INTO public.bookings (
    booking_code, trip_schedule_id, booker_name, booker_email, booker_phone,
    participant_count, unit_price_snapshot, booking_fee_snapshot,
    total_amount, booking_fee_amount, paid_amount,
    booking_status, payment_status, hold_expires_at
  ) VALUES (
    v_booking_code, v_schedule.id, trim(p_booker_name),
    lower(trim(p_booker_email)), trim(p_booker_phone),
    v_count, v_schedule.price_per_person, v_schedule.booking_fee_per_person,
    v_total, v_booking_fee, 0,
    v_initial_status, 'unpaid'::public.payment_status, v_hold_expires_at
  )
  RETURNING id INTO v_booking_id;

  FOREACH v_name IN ARRAY p_participant_names LOOP
    INSERT INTO public.participants (booking_id, full_name)
    VALUES (v_booking_id, trim(v_name));
  END LOOP;

  RETURN v_booking_code;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_public_booking(uuid, text, text, text, text[]) FROM public;
GRANT EXECUTE ON FUNCTION public.create_public_booking(uuid, text, text, text, text[]) TO anon, authenticated;
