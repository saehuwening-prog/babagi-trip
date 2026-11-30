-- BABAGI New Trip CMS foundation
-- Add a parent trip entity while preserving existing trip_schedules and bookings.
-- Existing schedule rows remain valid legacy records; new CMS records link schedules to a trip.

create table if not exists public.trip_products (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete restrict,
  trip_type text not null default 'open_trip'
    check (trip_type in ('open_trip','private_trip')),
  title text not null,
  slug text not null unique,
  meeting_point text,
  short_description text,
  description text,
  thumbnail_image_url text,
  hero_image_url text,
  gallery jsonb not null default '[]'::jsonb,
  itinerary jsonb not null default '[]'::jsonb,
  highlights jsonb not null default '[]'::jsonb,
  inclusions jsonb not null default '[]'::jsonb,
  exclusions jsonb not null default '[]'::jsonb,
  seo_title text,
  seo_description text,
  publication_status text not null default 'draft'
    check (publication_status in ('draft','published','archived')),
  published_version_id uuid,
  working_version_id uuid,
  source_request_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trip_products_gallery_is_array check (jsonb_typeof(gallery) = 'array'),
  constraint trip_products_itinerary_is_array check (jsonb_typeof(itinerary) = 'array'),
  constraint trip_products_highlights_is_array check (jsonb_typeof(highlights) = 'array'),
  constraint trip_products_inclusions_is_array check (jsonb_typeof(inclusions) = 'array'),
  constraint trip_products_exclusions_is_array check (jsonb_typeof(exclusions) = 'array'),
  constraint trip_products_slug_format check (slug = lower(slug) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create index if not exists trip_products_public_idx
  on public.trip_products(publication_status, updated_at desc);
create index if not exists trip_products_program_idx
  on public.trip_products(program_id);

drop trigger if exists trip_products_updated_at on public.trip_products;
create trigger trip_products_updated_at before update on public.trip_products
for each row execute function public.set_updated_at();

-- Stamp actor fields from the authenticated session; editors cannot impersonate another creator.
create or replace function public.stamp_trip_product_actor()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  else
    new.created_by := old.created_by;
  end if;
  new.updated_by := auth.uid();
  return new;
end;
$$;
drop trigger if exists trip_products_actor_stamp on public.trip_products;
create trigger trip_products_actor_stamp
before insert or update on public.trip_products
for each row execute function public.stamp_trip_product_actor();

-- A product can have multiple independently priced and capacity-managed departures.
alter table public.trip_schedules
  add column if not exists trip_product_id uuid references public.trip_products(id) on delete restrict,
  add column if not exists departure_status text not null default 'not_confirmed'
    check (departure_status in ('not_confirmed','confirmed','cancelled')),
  add column if not exists price_unit text not null default 'per_person'
    check (price_unit in ('per_person','per_group')),
  add column if not exists booking_hold_minutes integer not null default 120
    check (booking_hold_minutes > 0 and booking_hold_minutes <= 10080),
  add column if not exists booking_cutoff_days integer not null default 1
    check (booking_cutoff_days >= 0 and booking_cutoff_days <= 30),
  add column if not exists booking_cutoff_time time,
  add column if not exists booking_reopened_at timestamptz,
  add column if not exists booking_reopened_by uuid references public.profiles(id) on delete set null,
  add column if not exists departure_status_updated_at timestamptz,
  add column if not exists departure_status_updated_by uuid references public.profiles(id) on delete set null;

create index if not exists trip_schedules_product_idx
  on public.trip_schedules(trip_product_id, start_date);

-- Immutable snapshots support published vs working versions and explicit restore workflows.
create table if not exists public.trip_product_versions (
  id uuid primary key default gen_random_uuid(),
  trip_product_id uuid not null references public.trip_products(id) on delete restrict,
  version_number integer not null check (version_number > 0),
  version_kind text not null check (version_kind in ('working','published','restored')),
  snapshot jsonb not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (trip_product_id, version_number)
);
create index if not exists trip_product_versions_trip_idx
  on public.trip_product_versions(trip_product_id, version_number desc);

alter table public.trip_products
  drop constraint if exists trip_products_published_version_fk,
  drop constraint if exists trip_products_working_version_fk;
alter table public.trip_products
  add constraint trip_products_published_version_fk
    foreign key (published_version_id) references public.trip_product_versions(id) on delete set null,
  add constraint trip_products_working_version_fk
    foreign key (working_version_id) references public.trip_product_versions(id) on delete set null;

-- Append-only audit log. Product row changes are captured automatically by a database trigger.
create table if not exists public.trip_product_change_log (
  id bigint generated always as identity primary key,
  trip_product_id uuid not null references public.trip_products(id) on delete restrict,
  actor_id uuid references public.profiles(id) on delete set null,
  action_key text not null,
  section_key text,
  field_key text,
  old_value jsonb,
  new_value jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists trip_product_change_log_trip_idx
  on public.trip_product_change_log(trip_product_id, created_at desc);

-- Version snapshots are immutable after insertion.
create or replace function public.reject_trip_product_version_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'Snapshot versi trip bersifat permanen dan tidak dapat diubah atau dihapus.';
end;
$$;
drop trigger if exists trip_product_versions_immutable on public.trip_product_versions;
create trigger trip_product_versions_immutable
before update or delete on public.trip_product_versions
for each row execute function public.reject_trip_product_version_mutation();

-- Automatically capture product creation and edits; actor attribution comes from the
-- authenticated database session, never from a client-supplied actor_id.
create or replace function public.audit_trip_product_row()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.trip_product_change_log
      (trip_product_id, actor_id, action_key, section_key, old_value, new_value)
    values
      (new.id, auth.uid(), 'trip.created', 'identitas', null, to_jsonb(new));
    return new;
  end if;

  if to_jsonb(new) is distinct from to_jsonb(old) then
    insert into public.trip_product_change_log
      (trip_product_id, actor_id, action_key, section_key, old_value, new_value)
    values
      (new.id, auth.uid(),
       case
         when old.publication_status is distinct from new.publication_status
           then 'trip.publication_status_changed'
         else 'trip.updated'
       end,
       null, to_jsonb(old), to_jsonb(new));
  end if;
  return new;
end;
$$;
drop trigger if exists trip_products_audit_row on public.trip_products;
create trigger trip_products_audit_row
after insert or update on public.trip_products
for each row execute function public.audit_trip_product_row();


create or replace function public.reject_trip_product_change_log_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'Riwayat perubahan trip bersifat permanen dan tidak dapat diubah atau dihapus.';
end;
$$;
drop trigger if exists trip_product_change_log_immutable on public.trip_product_change_log;
create trigger trip_product_change_log_immutable
before update or delete on public.trip_product_change_log
for each row execute function public.reject_trip_product_change_log_mutation();

alter table public.trip_products enable row level security;
alter table public.trip_product_versions enable row level security;
alter table public.trip_product_change_log enable row level security;

drop policy if exists "Public reads published trip products" on public.trip_products;
create policy "Public reads published trip products" on public.trip_products
for select to anon, authenticated
using (
  publication_status = 'published'
  or public.current_user_is_owner()
  or public.current_user_has_permission('trips.manage')
);

drop policy if exists "Authorized users manage trip products" on public.trip_products;
create policy "Authorized users manage trip products" on public.trip_products
for all to authenticated
using (public.current_user_is_owner() or public.current_user_has_permission('trips.manage'))
with check (public.current_user_is_owner() or public.current_user_has_permission('trips.manage'));

drop policy if exists "Authorized users read trip product versions" on public.trip_product_versions;
create policy "Authorized users read trip product versions" on public.trip_product_versions
for select to authenticated
using (public.current_user_is_owner() or public.current_user_has_permission('trips.manage'));

drop policy if exists "Authorized users create trip product versions" on public.trip_product_versions;
create policy "Authorized users create trip product versions" on public.trip_product_versions
for insert to authenticated
with check (
  (public.current_user_is_owner() or public.current_user_has_permission('trips.manage'))
  and created_by = auth.uid()
);

drop policy if exists "Authorized users read trip product change log" on public.trip_product_change_log;
create policy "Authorized users read trip product change log" on public.trip_product_change_log
for select to authenticated
using (public.current_user_is_owner() or public.current_user_has_permission('trips.manage'));

drop policy if exists "Authorized users append trip product change log" on public.trip_product_change_log;
create policy "Authorized users append trip product change log" on public.trip_product_change_log
for insert to authenticated
with check (
  (public.current_user_is_owner() or public.current_user_has_permission('trips.manage'))
  and actor_id = auth.uid()
);

revoke update, delete on public.trip_product_versions from authenticated, anon;
revoke update, delete on public.trip_product_change_log from authenticated, anon;
grant select, insert on public.trip_product_versions to authenticated;
grant select, insert on public.trip_product_change_log to authenticated;
grant select on public.trip_products to anon, authenticated;
grant insert, update, delete on public.trip_products to authenticated;

-- Edge Functions use service_role and still require explicit SQL privileges.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.trip_products to service_role;
grant select, insert on public.trip_product_versions to service_role;
grant select, insert on public.trip_product_change_log to service_role;
grant usage, select on sequence public.trip_product_change_log_id_seq to service_role;

-- Schedule-level seat holds, booking cutoff enforcement, and operational audit RPCs
-- are intentionally deferred to the booking/operations foundation migration.
