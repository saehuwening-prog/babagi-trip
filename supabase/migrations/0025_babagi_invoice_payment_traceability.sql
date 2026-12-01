-- 0025: BABAGI invoice and payment traceability foundation
-- One invoice per booking. Every payment attempt is linked to both booking and invoice.
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  invoice_number text not null unique,
  currency char(3) not null default 'IDR',
  total_amount numeric(14,2) not null check (total_amount >= 0),
  status text not null default 'issued'
    check (status in ('issued','partially_paid','paid','expired','void')),
  issued_at timestamptz not null default now(),
  due_at timestamptz,
  paid_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.payments
  add column if not exists invoice_id uuid references public.invoices(id) on delete restrict,
  add column if not exists gateway_provider text,
  add column if not exists gateway_transaction_id text,
  add column if not exists gateway_order_id text,
  add column if not exists gateway_status text,
  add column if not exists idempotency_key text,
  add column if not exists payment_purpose text not null default 'booking_fee'
    check (payment_purpose in ('booking_fee','full_payment','balance','refund','other')),
  add column if not exists gateway_payload jsonb not null default '{}'::jsonb;

create unique index if not exists payments_gateway_transaction_unique
  on public.payments(gateway_provider, gateway_transaction_id)
  where gateway_transaction_id is not null;
create unique index if not exists payments_idempotency_key_unique
  on public.payments(idempotency_key)
  where idempotency_key is not null;
create index if not exists payments_invoice_id_idx on public.payments(invoice_id);
create index if not exists invoices_booking_id_idx on public.invoices(booking_id);

-- Keep invoice state synchronized with verified payments only.
create or replace function public.sync_invoice_payment_state()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_invoice_id uuid;
  v_total numeric(14,2);
  v_paid numeric(14,2);
begin
  v_invoice_id := coalesce(new.invoice_id, old.invoice_id);
  if v_invoice_id is null then return coalesce(new, old); end if;

  select i.total_amount into v_total from public.invoices i where i.id = v_invoice_id;
  if not found then return coalesce(new, old); end if;

  select coalesce(sum(p.amount) filter (where p.verified_at is not null and p.payment_type <> 'refund'::public.payment_type),0)
       - coalesce(sum(p.amount) filter (where p.verified_at is not null and p.payment_type = 'refund'::public.payment_type),0)
    into v_paid
  from public.payments p where p.invoice_id = v_invoice_id;

  update public.invoices
     set status = case when v_paid >= v_total then 'paid'
                       when v_paid > 0 then 'partially_paid'
                       else 'issued' end,
         paid_at = case when v_paid >= v_total then coalesce(paid_at, now()) else null end,
         updated_at = now()
   where id = v_invoice_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists payments_sync_invoice_state on public.payments;
create trigger payments_sync_invoice_state
after insert or update of verified_at, amount, payment_type, invoice_id or delete
on public.payments
for each row execute function public.sync_invoice_payment_state();

-- Automatically issue an invoice when a booking is created.
create or replace function public.issue_booking_invoice()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.invoices (booking_id, invoice_number, total_amount, due_at)
  values (
    new.id,
    'BBG-INV-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(new.id::text,'-',''),1,8)),
    new.total_amount,
    new.hold_expires_at
  )
  on conflict (booking_id) do nothing;
  return new;
end;
$$;

drop trigger if exists bookings_issue_invoice on public.bookings;
create trigger bookings_issue_invoice
after insert on public.bookings
for each row execute function public.issue_booking_invoice();

-- Backfill invoices for any existing bookings without creating duplicates.
insert into public.invoices (booking_id, invoice_number, total_amount, due_at)
select b.id,
       'BBG-INV-' || to_char(b.created_at, 'YYMMDD') || '-' || upper(substr(replace(b.id::text,'-',''),1,8)),
       b.total_amount,
       b.hold_expires_at
from public.bookings b
on conflict (booking_id) do nothing;

-- Backfill payment invoice links.
update public.payments p
set invoice_id = i.id
from public.invoices i
where i.booking_id = p.booking_id and p.invoice_id is null;

alter table public.invoices enable row level security;
drop policy if exists "Authorized users read assigned invoices" on public.invoices;
create policy "Authorized users read assigned invoices" on public.invoices
for select to authenticated
using (
  public.current_user_is_owner()
  or exists (
    select 1 from public.bookings b
    where b.id = invoices.booking_id
      and (
        (public.current_user_has_permission('bookings.read_assigned') and public.current_user_assigned_to_trip(b.trip_schedule_id))
        or (public.current_user_has_permission('bookings.manage') and public.current_user_has_permission('trips.manage'))
      )
  )
);

drop policy if exists "Authorized users manage invoices" on public.invoices;
create policy "Authorized users manage invoices" on public.invoices
for all to authenticated
using (public.current_user_is_owner() or public.current_user_has_permission('bookings.manage'))
with check (public.current_user_is_owner() or public.current_user_has_permission('bookings.manage'));

grant select on public.invoices to authenticated;
grant select, insert, update on public.invoices to service_role;
grant select, insert, update on public.payments to service_role;
