-- BABAGI public invoice access tokens.
-- The raw token is returned only to the booking submitter and is never stored.
-- Public invoice data is exposed only through the narrowly scoped SECURITY DEFINER RPC.

-- Upgrade compatibility: the live project previously exposed UUID-based invoice tokens.
-- PostgreSQL cannot change a function return type with CREATE OR REPLACE. Remove the
-- legacy UUID lookup too, so PostgREST has only one public token RPC signature.
drop function if exists public.get_public_invoice_by_booking(text, text);
drop function if exists public.get_public_invoice_by_token(uuid);

alter table public.invoices
  add column if not exists public_token_hash bytea,
  add column if not exists public_token_expires_at timestamptz;

create index if not exists invoices_public_token_hash_idx
  on public.invoices(public_token_hash)
  where public_token_hash is not null;

create or replace function public.get_public_invoice_by_booking(
  p_booking_code text,
  p_booker_email text
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_token text;
  v_invoice_id uuid;
begin
  if nullif(trim(p_booking_code), '') is null
     or nullif(trim(p_booker_email), '') is null then
    return null;
  end if;

  select i.id
    into v_invoice_id
  from public.invoices i
  join public.bookings b on b.id = i.booking_id
  where upper(b.booking_code) = upper(trim(p_booking_code))
    and lower(b.booker_email) = lower(trim(p_booker_email))
  limit 1;

  if v_invoice_id is null then
    return null;
  end if;

  v_token := encode(gen_random_bytes(32), 'hex');

  update public.invoices
     set public_token_hash = sha256(convert_to(v_token, 'UTF8')),
         public_token_expires_at = now() + interval '30 days',
         updated_at = now()
   where id = v_invoice_id;

  return v_token;
end;
$function$;

create or replace function public.get_public_invoice_by_token(
  p_public_token text
)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select jsonb_build_object(
    'invoice_number', i.invoice_number,
    'invoice_status', i.status,
    'issued_at', i.issued_at,
    'currency', i.currency,
    'booking_code', b.booking_code,
    'trip_title', coalesce(tp.title, ts.title),
    'start_date', ts.start_date,
    'end_date', ts.end_date,
    'booker_name', b.booker_name,
    'booker_email', b.booker_email,
    'booker_phone', b.booker_phone,
    'participant_count', b.participant_count,
    'participants', coalesce((
      select jsonb_agg(
        jsonb_build_object('full_name', p.full_name)
        order by p.created_at, p.id
      )
      from public.participants p
      where p.booking_id = b.id
    ), '[]'::jsonb),
    'unit_price', b.unit_price_snapshot,
    'booking_fee_amount', b.booking_fee_amount,
    'total_amount', i.total_amount,
    'paid_amount', b.paid_amount
  )
  from public.invoices i
  join public.bookings b on b.id = i.booking_id
  left join public.trip_schedules ts on ts.id = b.trip_schedule_id
  left join public.trip_products tp on tp.id = ts.trip_product_id
  where p_public_token is not null
    and length(p_public_token) = 64
    and i.public_token_hash = sha256(convert_to(p_public_token, 'UTF8'))
    and i.public_token_expires_at > now()
  limit 1;
$function$;

revoke all on function public.get_public_invoice_by_booking(text, text)
  from public;
revoke all on function public.get_public_invoice_by_token(text)
  from public;

grant execute on function public.get_public_invoice_by_booking(text, text)
  to anon, authenticated;
grant execute on function public.get_public_invoice_by_token(text)
  to anon, authenticated;

comment on column public.invoices.public_token_hash is
  'SHA-256 hash of the current public invoice access token; raw token is never stored.';
comment on column public.invoices.public_token_expires_at is
  'Expiry timestamp for the current public invoice access token.';
