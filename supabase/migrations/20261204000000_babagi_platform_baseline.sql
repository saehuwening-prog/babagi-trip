

-- ============================================================================
-- SOURCE: 0001_initial_schema.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI Platform V2.0
-- Initial relational schema for Supabase PostgreSQL.
-- Personal data is private by default. Public booking writes will be handled by a trusted server/Edge Function.

create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'editor');
create type public.program_status as enum ('draft', 'published', 'archived');
create type public.trip_status as enum ('draft', 'published', 'full', 'closed', 'cancelled', 'completed');
create type public.booking_status as enum ('pending', 'awaiting_booking_fee', 'confirmed', 'cancelled', 'completed');
create type public.payment_status as enum ('unpaid', 'partial', 'paid', 'refunded');
create type public.payment_type as enum ('booking_fee', 'balance', 'refund', 'other');
create type public.payment_method as enum ('bank_transfer', 'cash', 'qris', 'other');
create type public.article_status as enum ('draft', 'published', 'archived');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.app_role not null default 'editor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text,
  description text,
  program_type text not null,
  is_flagship boolean not null default false,
  status public.program_status not null default 'draft',
  cover_image_url text,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index programs_single_flagship_idx on public.programs (is_flagship) where is_flagship = true;

create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  region text,
  country text not null default 'Indonesia',
  description text,
  latitude numeric(10,7),
  longitude numeric(10,7),
  cover_image_url text,
  gallery jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trip_schedules (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete restrict,
  slug text not null unique,
  title text not null,
  start_date date,
  end_date date,
  booking_open_at timestamptz,
  booking_close_at timestamptz,
  meeting_point text,
  duration_label text,
  price_per_person numeric(14,2) not null default 0 check (price_per_person >= 0),
  booking_fee_per_person numeric(14,2) not null default 0 check (booking_fee_per_person >= 0),
  quota integer not null default 0 check (quota >= 0),
  status public.trip_status not null default 'draft',
  short_description text,
  itinerary jsonb not null default '[]'::jsonb,
  inclusions jsonb not null default '[]'::jsonb,
  exclusions jsonb not null default '[]'::jsonb,
  cover_image_url text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date),
  check (booking_fee_per_person <= price_per_person)
);

create index trip_schedules_public_idx on public.trip_schedules(status, start_date);

create table public.trip_schedule_destinations (
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete cascade,
  destination_id uuid not null references public.destinations(id) on delete restrict,
  display_order integer not null default 0,
  primary key (trip_schedule_id, destination_id)
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  body_markdown text not null default '',
  cover_image_url text,
  category text,
  tags text[] not null default '{}',
  status public.article_status not null default 'draft',
  author_id uuid references public.profiles(id) on delete set null,
  seo_title text,
  seo_description text,
  canonical_url text,
  og_image_url text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index articles_published_idx on public.articles(status, published_at desc);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete restrict,
  booker_name text not null,
  booker_email text,
  booker_phone text not null,
  participant_count integer not null check (participant_count > 0),
  unit_price_snapshot numeric(14,2) not null check (unit_price_snapshot >= 0),
  booking_fee_snapshot numeric(14,2) not null check (booking_fee_snapshot >= 0),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  booking_fee_amount numeric(14,2) not null check (booking_fee_amount >= 0),
  paid_amount numeric(14,2) not null default 0 check (paid_amount >= 0),
  balance_amount numeric(14,2) generated always as (greatest(total_amount - paid_amount, 0)) stored,
  booking_status public.booking_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  internal_notes text,
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (booking_fee_amount <= total_amount),
  check (paid_amount <= total_amount)
);

create index bookings_trip_idx on public.bookings(trip_schedule_id, created_at desc);
create index bookings_status_idx on public.bookings(booking_status, payment_status);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  full_name text not null,
  phone text,
  email text,
  emergency_contact_name text,
  emergency_contact_phone text,
  participant_notes text,
  created_at timestamptz not null default now()
);

create index participants_booking_idx on public.participants(booking_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  payment_type public.payment_type not null,
  payment_method public.payment_method not null default 'bank_transfer',
  amount numeric(14,2) not null check (amount > 0),
  paid_at timestamptz,
  reference_number text,
  proof_url text,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  verification_notes text,
  created_at timestamptz not null default now()
);

create index payments_booking_idx on public.payments(booking_id, created_at desc);

create table public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger programs_updated_at before update on public.programs for each row execute function public.set_updated_at();
create trigger destinations_updated_at before update on public.destinations for each row execute function public.set_updated_at();
create trigger trip_schedules_updated_at before update on public.trip_schedules for each row execute function public.set_updated_at();
create trigger articles_updated_at before update on public.articles for each row execute function public.set_updated_at();
create trigger bookings_updated_at before update on public.bookings for each row execute function public.set_updated_at();
create trigger site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.current_user_can_edit_content()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'editor')
  );
$$;

alter table public.profiles enable row level security;
alter table public.programs enable row level security;
alter table public.destinations enable row level security;
alter table public.trip_schedules enable row level security;
alter table public.trip_schedule_destinations enable row level security;
alter table public.articles enable row level security;
alter table public.bookings enable row level security;
alter table public.participants enable row level security;
alter table public.payments enable row level security;
alter table public.site_settings enable row level security;

create policy "Users read own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.current_user_is_admin());
create policy "Admins manage profiles" on public.profiles for all to authenticated using (public.current_user_is_admin()) with check (public.current_user_is_admin());

create policy "Public read published programs" on public.programs for select to anon, authenticated using (status = 'published' or public.current_user_can_edit_content());
create policy "Editors manage programs" on public.programs for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

create policy "Public read active destinations" on public.destinations for select to anon, authenticated using (is_active = true or public.current_user_can_edit_content());
create policy "Editors manage destinations" on public.destinations for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

create policy "Public read published trips" on public.trip_schedules for select to anon, authenticated using (status = 'published' or public.current_user_can_edit_content());
create policy "Editors manage trips" on public.trip_schedules for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

create policy "Public read trip destination links" on public.trip_schedule_destinations for select to anon, authenticated using (
  exists (select 1 from public.trip_schedules t where t.id = trip_schedule_id and t.status = 'published')
  or public.current_user_can_edit_content()
);
create policy "Editors manage trip destination links" on public.trip_schedule_destinations for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

create policy "Public read published articles" on public.articles for select to anon, authenticated using (status = 'published' or public.current_user_can_edit_content());
create policy "Editors manage articles" on public.articles for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

-- No public SELECT/INSERT policies for bookings, participants or payments.
-- Public booking submissions must go through a server-side Edge Function with validation,
-- anti-spam controls, and atomic quota checks. Admin/editor access is granted below.
create policy "Admins and editors read bookings" on public.bookings for select to authenticated using (public.current_user_can_edit_content());
create policy "Admins and editors manage bookings" on public.bookings for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());
create policy "Admins and editors manage participants" on public.participants for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());
create policy "Admins and editors manage payments" on public.payments for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

create policy "Public read public site settings" on public.site_settings for select to anon, authenticated using (key like 'public.%' or public.current_user_is_admin());
create policy "Admins manage site settings" on public.site_settings for all to authenticated using (public.current_user_is_admin()) with check (public.current_user_is_admin());

-- Initial public-facing settings. Sensitive settings must never be stored under public.*.
insert into public.site_settings (key, value) values
  ('public.brand', '{"name":"BABAGI","descriptor":"Mindful Trip","flagship_program":"Full Moon Escape"}'::jsonb),
  ('public.booking_policy', '{"booking_fee_policy":"Nominal booking fee is set per trip schedule; booking fee is non-refundable when participant cancels.","balance_policy":"Remaining balance is collected after departure is confirmed."}'::jsonb)
on conflict (key) do nothing;


-- ============================================================================
-- SOURCE: 0002_bilingual_content.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI V2.0 — bilingual content layer (Indonesian + English)
-- Keep brand/program names such as Full Moon Escape, SABA Laut, and SABA Lembur unchanged.
-- Public SEO pages should use locale-specific slugs and canonical URLs.

create table public.program_translations (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  locale text not null check (locale in ('id','en')),
  name text not null,
  tagline text,
  description text,
  seo_title text,
  seo_description text,
  unique(program_id, locale)
);

create table public.destination_translations (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references public.destinations(id) on delete cascade,
  locale text not null check (locale in ('id','en')),
  name text not null,
  description text,
  seo_title text,
  seo_description text,
  unique(destination_id, locale)
);

create table public.trip_schedule_translations (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete cascade,
  locale text not null check (locale in ('id','en')),
  title text not null,
  short_description text,
  itinerary jsonb not null default '[]'::jsonb,
  inclusions jsonb not null default '[]'::jsonb,
  exclusions jsonb not null default '[]'::jsonb,
  seo_title text,
  seo_description text,
  unique(trip_schedule_id, locale)
);

create table public.article_translations (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  locale text not null check (locale in ('id','en')),
  slug text not null,
  title text not null,
  excerpt text,
  body_markdown text not null default '',
  seo_title text,
  seo_description text,
  canonical_url text,
  og_image_url text,
  published_at timestamptz,
  unique(article_id, locale),
  unique(locale, slug)
);

create index article_translations_locale_slug_idx on public.article_translations(locale, slug);

alter table public.program_translations enable row level security;
alter table public.destination_translations enable row level security;
alter table public.trip_schedule_translations enable row level security;
alter table public.article_translations enable row level security;

create policy "Public read translations for published programs" on public.program_translations
for select to anon, authenticated using (
  exists (select 1 from public.programs p where p.id = program_id and p.status = 'published')
  or public.current_user_can_edit_content()
);
create policy "Editors manage program translations" on public.program_translations
for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

create policy "Public read translations for active destinations" on public.destination_translations
for select to anon, authenticated using (
  exists (select 1 from public.destinations d where d.id = destination_id and d.is_active = true)
  or public.current_user_can_edit_content()
);
create policy "Editors manage destination translations" on public.destination_translations
for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

create policy "Public read translations for published trips" on public.trip_schedule_translations
for select to anon, authenticated using (
  exists (select 1 from public.trip_schedules t where t.id = trip_schedule_id and t.status = 'published')
  or public.current_user_can_edit_content()
);
create policy "Editors manage trip translations" on public.trip_schedule_translations
for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

create policy "Public read published article translations" on public.article_translations
for select to anon, authenticated using (
  exists (select 1 from public.articles a where a.id = article_id and a.status = 'published')
  or public.current_user_can_edit_content()
);
create policy "Editors manage article translations" on public.article_translations
for all to authenticated using (public.current_user_can_edit_content()) with check (public.current_user_can_edit_content());

-- Translation records are independently authored. Never machine-translate or rename
-- protected brand/program names: Full Moon Escape, SABA Laut, SABA Gunung, SABA Lembur.


-- ============================================================================
-- SOURCE: 0003_api_role_grants.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI Platform V2.0 — API privileges for Supabase roles
-- RLS policies remain the row-level security boundary. These grants only allow
-- the roles to reach the tables; RLS still decides which rows/actions are allowed.

grant usage on schema public to anon, authenticated;

-- Public website reads only; existing RLS policies restrict these to published/active rows.
grant select on table
  public.programs,
  public.destinations,
  public.trip_schedules,
  public.trip_schedule_destinations,
  public.articles,
  public.program_translations,
  public.destination_translations,
  public.trip_schedule_translations,
  public.article_translations
to anon;

-- Signed-in CMS users need SQL privileges. Existing RLS policies restrict
-- content editing to admin/editor and keep booking data private to admin/editor.
grant select, insert, update, delete on table
  public.profiles,
  public.programs,
  public.destinations,
  public.trip_schedules,
  public.trip_schedule_destinations,
  public.articles,
  public.bookings,
  public.participants,
  public.payments,
  public.site_settings,
  public.program_translations,
  public.destination_translations,
  public.trip_schedule_translations,
  public.article_translations
to authenticated;


-- ============================================================================
-- SOURCE: 0003_public_booking_intake.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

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


-- ============================================================================
-- SOURCE: 0004_booking_email.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI V2.2 — require booker email for booking communications.
-- Replace the previous public intake signature so every new booking captures email.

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
    booking_code, trip_schedule_id, booker_name, booker_email, booker_phone,
    participant_count, unit_price_snapshot, booking_fee_snapshot,
    total_amount, booking_fee_amount, booking_status, payment_status
  ) values (
    v_booking_code, v_schedule.id, trim(p_booker_name), lower(trim(p_booker_email)), trim(p_booker_phone),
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
revoke all on function public.create_public_booking(uuid, text, text, text, text[]) from public;
drop function if exists public.create_public_booking(uuid, text, text, text[]);
grant execute on function public.create_public_booking(uuid, text, text, text, text[]) to anon, authenticated;


-- ============================================================================
-- SOURCE: 0004_initial_program_catalogue.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI V2.0 — initial program catalogue
-- Idempotent: existing program rows and translations are left untouched.
-- All programs remain draft until BABAGI reviews and publishes them.

insert into public.programs
  (slug, name, tagline, description, program_type, is_flagship, status)
values
  ('full-moon-escape', 'Full Moon Escape',
   'Satu perjalanan mindful setiap bulan',
   'Program utama BABAGI: satu perjalanan setiap bulan mengikuti momentum bulan purnama, dengan pilihan lanskap yang menyesuaikan musim dan kondisi perjalanan.',
   'flagship', true, 'draft'),
  ('saba-laut', 'SABA Laut',
   'Pengalaman perjalanan pesisir dan kepulauan',
   'Pengalaman perjalanan di kawasan pesisir dan pulau, dengan ritme yang disesuaikan kondisi alam dan laut.',
   'experience_family', false, 'draft'),
  ('saba-gunung', 'SABA Gunung',
   'Pengalaman perjalanan pegunungan',
   'Pengalaman menjelajah lanskap pegunungan dengan ruang untuk berjalan, berhenti, mengamati, dan menikmati alam tanpa terburu-buru.',
   'experience_family', false, 'draft'),
  ('saba-lembur', 'SABA Lembur',
   'Pengalaman lokal dan komunitas',
   'Perjalanan untuk mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal.',
   'experience_family', false, 'draft')
on conflict (slug) do nothing;

insert into public.program_translations
  (program_id, locale, name, tagline, description)
select p.id, t.locale, t.name, t.tagline, t.description
from public.programs p
join (values
  ('full-moon-escape','id','Full Moon Escape','Satu perjalanan mindful setiap bulan','Program utama BABAGI yang mengikuti momentum bulan purnama. Pilihan lanskap menyesuaikan musim dan kondisi perjalanan.'),
  ('full-moon-escape','en','Full Moon Escape','One mindful journey each month','BABAGI’s flagship experience, guided by the full moon. The landscape is selected according to season and travel conditions.'),
  ('saba-laut','id','SABA Laut','Pengalaman perjalanan pesisir dan kepulauan','Pengalaman perjalanan di kawasan pesisir dan pulau, dengan ritme yang menyesuaikan kondisi alam dan laut.'),
  ('saba-laut','en','SABA Laut','Coastal and island experiences','Coastal and island journeys paced around the natural conditions of the sea.'),
  ('saba-gunung','id','SABA Gunung','Pengalaman perjalanan pegunungan','Menjelajah lanskap pegunungan dengan ruang untuk berjalan, berhenti, mengamati, dan menikmati alam tanpa terburu-buru.'),
  ('saba-gunung','en','SABA Gunung','Mountain experiences','Explore mountain landscapes with time to walk, pause, observe, and enjoy nature without rushing.'),
  ('saba-lembur','id','SABA Lembur','Pengalaman lokal dan komunitas','Mengenal tempat melalui cerita, budaya, dan kehidupan masyarakat lokal.'),
  ('saba-lembur','en','SABA Lembur','Local and community experiences','Get to know a place through local stories, culture, and everyday community life.')
) as t(slug,locale,name,tagline,description) on p.slug=t.slug
on conflict (program_id, locale) do nothing;


-- ============================================================================
-- SOURCE: 0005_babagi_media_storage.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS media storage
-- Run once in Supabase SQL Editor. Creates a public image bucket for trip/article covers.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('babagi-media', 'babagi-media', true, 8388608, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view BABAGI media" on storage.objects;
create policy "Public can view BABAGI media"
on storage.objects for select
using (bucket_id = 'babagi-media');

drop policy if exists "CMS editors upload BABAGI media" on storage.objects;
create policy "CMS editors upload BABAGI media"
on storage.objects for insert to authenticated
with check (bucket_id = 'babagi-media' and public.current_user_can_edit_content());

drop policy if exists "CMS editors update BABAGI media" on storage.objects;
create policy "CMS editors update BABAGI media"
on storage.objects for update to authenticated
using (bucket_id = 'babagi-media' and public.current_user_can_edit_content())
with check (bucket_id = 'babagi-media' and public.current_user_can_edit_content());

drop policy if exists "CMS editors delete BABAGI media" on storage.objects;
create policy "CMS editors delete BABAGI media"
on storage.objects for delete to authenticated
using (bucket_id = 'babagi-media' and public.current_user_can_edit_content());


-- ============================================================================
-- SOURCE: 0005_babagi_rent.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI Rent vehicle catalog and editable regional rates
create table if not exists public.rent_vehicles (
 id uuid primary key default gen_random_uuid(),
 region text not null,
 vehicle_name text not null,
 capacity integer not null check (capacity > 0),
 price_per_day numeric(14,2) not null check (price_per_day >= 0),
 min_days integer not null default 1 check (min_days > 0),
 inclusions text not null default '',
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists rent_vehicles_region_active_idx on public.rent_vehicles(region,is_active,vehicle_name);
alter table public.rent_vehicles enable row level security;

-- Allow the public website (Supabase anon role) to read active vehicle catalog rows.
grant select on table public.rent_vehicles to anon, authenticated;
drop policy if exists "Public can read active BABAGI Rent vehicles" on public.rent_vehicles;
create policy "Public can read active BABAGI Rent vehicles" on public.rent_vehicles for select using (is_active = true);
drop policy if exists "Editors manage BABAGI Rent vehicles" on public.rent_vehicles;
create policy "Editors manage BABAGI Rent vehicles" on public.rent_vehicles for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

insert into public.rent_vehicles(region,vehicle_name,capacity,price_per_day,min_days,inclusions,is_active) values
('Bandung','Brio',4,750000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Avanza',7,800000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Innova Reborn',7,950000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Innova Zenix G Hybrid',7,1150000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Innova Zenix Q Hybrid',6,1350000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Fortuner',7,1500000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Alphard Hybrid',6,3750000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Hiace Commuter',14,1300000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Hiace Premio',14,1500000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Bandung','Elf Long',19,1800000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Sumedang - Garut','Brio',4,850000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Avanza',7,900000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Innova Reborn',7,1050000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Innova Zenix G Hybrid',7,1250000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Innova Zenix Q Hybrid',6,1450000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Fortuner',7,1600000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Alphard Hybrid',6,3900000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Hiace Commuter',14,1400000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Hiace Premio',14,1600000,1,'Mobil, driver, BBM, dan parkir',true),
('Sumedang - Garut','Elf Long',19,1900000,1,'Mobil, driver, BBM, dan parkir',true),
('Tasik - Pangandaran','Brio',4,950000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Avanza',7,1000000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Innova Reborn',7,1150000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Innova Zenix G Hybrid',7,1350000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Innova Zenix Q Hybrid',6,1550000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Fortuner',7,1700000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Alphard Hybrid',6,4050000,2,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Hiace Commuter',14,1500000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Hiace Premio',14,1700000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Tasik - Pangandaran','Elf Long',19,2000000,1,'Mobil, driver, BBM, parkir, dan tol dalam kota',true),
('Majalengka - Cirebon','Brio',4,1100000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Avanza',7,1200000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Innova Reborn',7,1300000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Innova Zenix G Hybrid',7,1500000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Innova Zenix Q Hybrid',6,1700000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Fortuner',7,1850000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Alphard Hybrid',6,4200000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Hiace Commuter',14,1600000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Hiace Premio',14,1800000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Majalengka - Cirebon','Elf Long',19,2100000,1,'Mobil, driver, BBM, parkir, dan tol',true),
('Jakarta - Banten','Brio',4,1250000,1,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Avanza',7,1350000,1,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Innova Reborn',7,1450000,1,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Innova Zenix G Hybrid',7,1650000,1,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Innova Zenix Q Hybrid',6,1850000,1,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Fortuner',7,1000000,2,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Alphard Hybrid',6,4350000,2,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Hiace Commuter',14,1800000,1,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Hiace Premio',14,2000000,1,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jakarta - Banten','Elf Long',19,2300000,1,'Mobil, driver, BBM, parkir, dan tol; khusus Banten minimal 2 hari',true),
('Jawa Tengah','Brio',4,1050000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Avanza',7,1150000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Innova Reborn',7,1250000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Innova Zenix G Hybrid',7,1450000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Innova Zenix Q Hybrid',6,1650000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Fortuner',7,1800000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Alphard Hybrid',6,4150000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Hiace Commuter',14,1600000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Hiace Premio',14,1800000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Tengah','Elf Long',19,2100000,3,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Brio',4,1050000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Avanza',7,1150000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Innova Reborn',7,1250000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Innova Zenix G Hybrid',7,1450000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Innova Zenix Q Hybrid',6,1650000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Fortuner',7,1800000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Alphard Hybrid',6,4150000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Hiace Commuter',14,1600000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Hiace Premio',14,1800000,5,'Mobil, driver, BBM, dan parkir',true),
('Jawa Timur','Elf Long',19,2100000,5,'Mobil, driver, BBM, dan parkir',true);


-- ============================================================================
-- SOURCE: 0006_public_booking_intake.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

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


-- ============================================================================
-- SOURCE: 0006_site_content.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS: editable website content
create table if not exists public.site_content (
  id uuid primary key default gen_random_uuid(),
  page text not null default 'home',
  content_key text not null,
  label text not null,
  content text not null default '',
  image_url text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page, content_key)
);
alter table public.site_content enable row level security;
drop policy if exists "Public can read published site content" on public.site_content;
create policy "Public can read published site content"
  on public.site_content for select to anon, authenticated
  using (status = 'published');
drop policy if exists "CMS editors manage site content" on public.site_content;
create policy "CMS editors manage site content"
  on public.site_content for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor')))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor')));
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;


-- ============================================================================
-- SOURCE: 0007_trip_media_fields.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- Separate trip card thumbnail and detail hero images.
alter table public.trip_schedules
  add column if not exists thumbnail_image_url text,
  add column if not exists hero_image_url text;

-- Backfill existing cover image so current published trips remain visually intact.
update public.trip_schedules
set thumbnail_image_url = coalesce(nullif(thumbnail_image_url,''), cover_image_url),
    hero_image_url = coalesce(nullif(hero_image_url,''), cover_image_url)
where cover_image_url is not null;


-- ============================================================================
-- SOURCE: 0008_rbac_roles_and_policies.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI RBAC: add Operator Trip role enum value.
-- Run this migration by itself, then run 0009 in a separate SQL Editor execution.
alter type public.app_role add value if not exists 'operator_trip';


-- ============================================================================
-- SOURCE: 0009_rbac_policies.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS RBAC policies and role-aware access controls.
-- IMPORTANT: run only after 0008_rbac_roles_and_policies.sql has committed successfully.
-- BABAGI CMS RBAC v1
-- Roles: admin, editor, operator_trip.
-- Replaces broad admin/editor policies with role-scoped permissions.



create or replace function public.current_user_role()
returns text
language sql stable security definer
set search_path = public
as $$
  select role::text from public.profiles where id = auth.uid()
$$;

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.current_user_can_edit_content()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() in ('admin', 'editor'), false);
$$;

create or replace function public.current_user_can_operate_trips()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() in ('admin', 'operator_trip'), false);
$$;

-- Remove existing policies from the protected tables so old broad policies
-- cannot remain permissive alongside the new role rules.
do $$
declare p record;
begin
  for p in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any(array[
        'profiles','programs','destinations','trip_schedules',
        'trip_schedule_destinations','articles','bookings',
        'participants','payments','site_settings','site_content',
        'rent_vehicles'
      ])
  loop
    execute format('drop policy if exists %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- Profiles: users can read themselves; only Admin can list/change roles.
create policy "Profiles read own or admin" on public.profiles
for select to authenticated
using (id = auth.uid() or public.current_user_is_admin());

create policy "Admin manages profiles" on public.profiles
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Public-facing catalog: published records remain public.
create policy "Public reads published programs" on public.programs
for select to anon, authenticated
using (status = 'published' or public.current_user_can_edit_content() or public.current_user_can_operate_trips());

create policy "Admin and Editor manage programs" on public.programs
for all to authenticated
using (public.current_user_can_edit_content())
with check (public.current_user_can_edit_content());

create policy "Public reads active destinations" on public.destinations
for select to anon, authenticated
using (is_active = true or public.current_user_can_edit_content() or public.current_user_can_operate_trips());

create policy "Admin and Editor manage destinations" on public.destinations
for all to authenticated
using (public.current_user_can_edit_content())
with check (public.current_user_can_edit_content());

create policy "Public reads published trips" on public.trip_schedules
for select to anon, authenticated
using (status = 'published' or public.current_user_can_edit_content() or public.current_user_can_operate_trips());

create policy "Admin and Operator manage trips" on public.trip_schedules
for all to authenticated
using (public.current_user_can_operate_trips())
with check (public.current_user_can_operate_trips());

create policy "Public reads published trip destination links" on public.trip_schedule_destinations
for select to anon, authenticated
using (
  exists (select 1 from public.trip_schedules t where t.id = trip_schedule_id and t.status = 'published')
  or public.current_user_can_edit_content()
  or public.current_user_can_operate_trips()
);

create policy "Admin and Operator manage trip destination links" on public.trip_schedule_destinations
for all to authenticated
using (public.current_user_can_operate_trips())
with check (public.current_user_can_operate_trips());

create policy "Public reads published articles" on public.articles
for select to anon, authenticated
using (status = 'published' or public.current_user_can_edit_content());

create policy "Admin and Editor manage articles" on public.articles
for all to authenticated
using (public.current_user_can_edit_content())
with check (public.current_user_can_edit_content());

-- Booking and participant personal data: Admin and Operator can read.
-- Operator can update booking workflow fields only (enforced by trigger below).
create policy "Admin and Operator read bookings" on public.bookings
for select to authenticated
using (public.current_user_can_operate_trips());

create policy "Admin manages bookings" on public.bookings
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

create policy "Operator updates booking workflow" on public.bookings
for update to authenticated
using (public.current_user_role() = 'operator_trip')
with check (public.current_user_role() = 'operator_trip');

create or replace function public.guard_operator_booking_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.current_user_role() = 'operator_trip' then
    if (to_jsonb(new) - array['booking_status','internal_notes','updated_at'])
       is distinct from
       (to_jsonb(old) - array['booking_status','internal_notes','updated_at']) then
      raise exception 'Operator Trip hanya boleh mengubah status booking dan catatan internal.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_operator_booking_update on public.bookings;
create trigger guard_operator_booking_update
before update on public.bookings
for each row execute function public.guard_operator_booking_update();

create policy "Admin and Operator read participants" on public.participants
for select to authenticated
using (public.current_user_can_operate_trips());

create policy "Admin manages participants" on public.participants
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Payment records are visible to Admin and Operator, but only Admin can
-- insert, update, delete, verify, or refund. A dedicated audited RPC can
-- be added later if Operator payment verification is required.
create policy "Admin and Operator read payments" on public.payments
for select to authenticated
using (public.current_user_can_operate_trips());

create policy "Admin manages payments" on public.payments
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Website content: Admin and Editor only.
create policy "Public reads published site content" on public.site_content
for select to anon, authenticated
using (status = 'published' or public.current_user_can_edit_content());

create policy "Admin and Editor manage site content" on public.site_content
for all to authenticated
using (public.current_user_can_edit_content())
with check (public.current_user_can_edit_content());

-- System settings remain Admin-only for writes.
create policy "Public reads public settings" on public.site_settings
for select to anon, authenticated
using (key like 'public.%' or public.current_user_is_admin());

create policy "Admin manages settings" on public.site_settings
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Transport table may be installed by a separate schema migration.
do $$
begin
  if to_regclass('public.rent_vehicles') is not null then
    execute 'alter table public.rent_vehicles enable row level security';
    execute 'create policy "Admin and Operator read transport" on public.rent_vehicles for select to authenticated using (public.current_user_can_operate_trips())';
    execute 'create policy "Admin and Operator manage transport" on public.rent_vehicles for all to authenticated using (public.current_user_can_operate_trips()) with check (public.current_user_can_operate_trips())';
  end if;
end $$;

grant select on public.profiles to authenticated;
grant insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.programs, public.destinations,
  public.trip_schedules, public.trip_schedule_destinations, public.articles,
  public.bookings, public.participants, public.payments, public.site_content,
  public.site_settings to authenticated;

-- Storage: grant uploads only to the role-owned folders.
-- Existing public-read behavior for the bucket is intentionally unchanged.
drop policy if exists "Operator uploads trip media" on storage.objects;
create policy "Operator uploads trip media" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'babagi-media'
  and (storage.foldername(name))[1] = 'trip-covers'
  and public.current_user_role() = 'operator_trip'
);

drop policy if exists "Operator updates trip media" on storage.objects;
create policy "Operator updates trip media" on storage.objects
for update to authenticated
using (
  bucket_id = 'babagi-media'
  and (storage.foldername(name))[1] = 'trip-covers'
  and public.current_user_role() = 'operator_trip'
)
with check (
  bucket_id = 'babagi-media'
  and (storage.foldername(name))[1] = 'trip-covers'
  and public.current_user_role() = 'operator_trip'
);

drop policy if exists "Operator deletes trip media" on storage.objects;
create policy "Operator deletes trip media" on storage.objects
for delete to authenticated
using (
  bucket_id = 'babagi-media'
  and (storage.foldername(name))[1] = 'trip-covers'
  and public.current_user_role() = 'operator_trip'
);

-- Automatically create a least-privilege CMS profile for newly-created Auth users.
-- Admin can later assign Editor Konten or Operator Trip from the CMS team screen.
create or replace function public.handle_new_cms_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, 'user'), '@', 1)),
    'editor'::public.app_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_cms_profile on auth.users;
create trigger on_auth_user_created_cms_profile
after insert on auth.users
for each row execute function public.handle_new_cms_user();


-- ============================================================================
-- SOURCE: 0010_organization_access_management.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS Organization & Access Management v1.0
-- Dynamic roles, permission catalog, reporting hierarchy, and account approval.
-- Run after 0009_rbac_policies.sql.

create table if not exists public.cms_roles (
  id uuid primary key default gen_random_uuid(),
  role_key text not null unique,
  role_name text not null,
  description text,
  parent_role_id uuid references public.cms_roles(id) on delete set null,
  hierarchy_level integer not null default 0,
  is_system boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (role_key ~ '^[a-z][a-z0-9_]*$')
);

create table if not exists public.cms_permissions (
  id uuid primary key default gen_random_uuid(),
  permission_key text not null unique,
  module_key text not null,
  action_key text not null,
  description text,
  created_at timestamptz not null default now(),
  check (permission_key = module_key || '.' || action_key)
);

create table if not exists public.cms_role_permissions (
  role_id uuid not null references public.cms_roles(id) on delete cascade,
  permission_id uuid not null references public.cms_permissions(id) on delete cascade,
  allowed boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

alter table public.profiles
  add column if not exists account_status text not null default 'active',
  add column if not exists primary_role_id uuid references public.cms_roles(id) on delete set null,
  add column if not exists reports_to uuid references public.profiles(id) on delete set null,
  add column if not exists approved_by uuid references public.profiles(id) on delete set null,
  add column if not exists approved_at timestamptz,
  add column if not exists approval_notes text,
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_by uuid references public.profiles(id) on delete set null;

alter table public.profiles
  drop constraint if exists profiles_account_status_check;
alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('pending','active','rejected','suspended'));

create index if not exists profiles_account_status_idx on public.profiles(account_status);
create index if not exists profiles_primary_role_idx on public.profiles(primary_role_id);
create index if not exists profiles_reports_to_idx on public.profiles(reports_to);

-- Initial organizational roles. Parent links are intentionally configurable in CMS.
insert into public.cms_roles (role_key, role_name, description, hierarchy_level, is_system)
values
 ('owner','Owner','Pemegang kendali tertinggi BABAGI',100,true),
 ('trip_manager','Trip Manager','Mengelola operasional perjalanan dan tim trip',80,true),
 ('office_admin','Admin Office','Mengelola administrasi kantor dan pengguna sesuai izin',70,true),
 ('editor','Editor Konten','Mengelola konten website, program, dan Journal',50,true),
 ('operator_trip','Operator Trip','Mengelola jadwal, booking, peserta, dan transport',50,true),
 ('trip_leader','Trip Leader','Memimpin pelaksanaan trip yang ditugaskan',40,true),
 ('travel_companion','Teman Perjalanan','Mendukung pelaksanaan pengalaman peserta sesuai penugasan',30,true)
on conflict (role_key) do update set
 role_name = excluded.role_name,
 description = excluded.description;

-- Permission catalog; actual database RLS remains the enforcement boundary.
insert into public.cms_permissions (permission_key,module_key,action_key,description)
values
 ('users.read','users','read','Melihat daftar pengguna'),
 ('users.create','users','create','Membuat undangan atau akun pengguna'),
 ('users.approve','users','approve','Menyetujui atau menolak pendaftaran'),
 ('users.assign_role','users','assign_role','Menetapkan jabatan pengguna'),
 ('users.suspend','users','suspend','Menangguhkan akses pengguna'),
 ('roles.manage','roles','manage','Mengelola jabatan dan hirarki'),
 ('permissions.manage','permissions','manage','Mengatur izin per jabatan'),
 ('website.read','website','read','Melihat konten website'),
 ('website.manage','website','manage','Mengelola konten website'),
 ('programs.manage','programs','manage','Mengelola program'),
 ('journal.manage','journal','manage','Mengelola Journal'),
 ('trips.read_assigned','trips','read_assigned','Melihat trip yang ditugaskan'),
 ('trips.manage','trips','manage','Mengelola jadwal perjalanan'),
 ('bookings.read_assigned','bookings','read_assigned','Melihat booking pada trip yang ditugaskan'),
 ('bookings.manage','bookings','manage','Mengelola proses booking'),
 ('participants.read_assigned','participants','read_assigned','Melihat peserta pada trip yang ditugaskan'),
 ('transport.manage','transport','manage','Mengelola transportasi'),
 ('payments.read','payments','read','Melihat riwayat pembayaran'),
 ('payments.verify','payments','verify','Memverifikasi pembayaran'),
 ('audit.read','audit','read','Melihat riwayat aktivitas')
on conflict (permission_key) do nothing;

-- Seed baseline permission assignments. Owner is unrestricted at application/RLS layer.
insert into public.cms_role_permissions (role_id,permission_id,allowed)
select r.id,p.id,true
from public.cms_roles r
join public.cms_permissions p on
 (r.role_key='owner')
 or (r.role_key='trip_manager' and p.permission_key in
   ('users.read','trips.read_assigned','trips.manage','bookings.read_assigned','bookings.manage','participants.read_assigned','transport.manage','payments.read','audit.read'))
 or (r.role_key='office_admin' and p.permission_key in
   ('users.read','users.create','users.approve','users.assign_role','users.suspend','website.read','trips.read_assigned','bookings.read_assigned','payments.read'))
 or (r.role_key='editor' and p.permission_key in
   ('website.read','website.manage','programs.manage','journal.manage'))
 or (r.role_key='operator_trip' and p.permission_key in
   ('trips.read_assigned','trips.manage','bookings.read_assigned','bookings.manage','participants.read_assigned','transport.manage','payments.read'))
 or (r.role_key='trip_leader' and p.permission_key in
   ('trips.read_assigned','bookings.read_assigned','participants.read_assigned'))
 or (r.role_key='travel_companion' and p.permission_key in
   ('trips.read_assigned','participants.read_assigned'))
on conflict (role_id,permission_id) do update set allowed=true;

-- Attach the legacy profiles.role values to the new role catalog without changing
-- the existing enum column, preserving compatibility with the current CMS.
update public.profiles p
set primary_role_id = r.id
from public.cms_roles r
where p.primary_role_id is null
  and (
    (p.role::text = 'admin' and r.role_key = 'owner')
    or (p.role::text = 'editor' and r.role_key = 'editor')
    or (p.role::text = 'operator_trip' and r.role_key = 'operator_trip')
  );

-- Existing profiles are trusted and remain active. New registrations are pending.
create or replace function public.current_user_role()
returns text
language sql stable security definer
set search_path = public
as $$
  select role::text
  from public.profiles
  where id = auth.uid()
    and account_status = 'active'
$$;

create or replace function public.handle_new_cms_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, account_status)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, 'user'), '@', 1)),
    'editor'::public.app_role,
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_cms_profile on auth.users;
create trigger on_auth_user_created_cms_profile
after insert on auth.users
for each row execute function public.handle_new_cms_user();

-- Keep profile records private: users may read their own status; active Owner/Admin can list all.
drop policy if exists "Profiles read own or admin" on public.profiles;
create policy "Profiles read own or admin" on public.profiles
for select to authenticated
using (id = auth.uid() or public.current_user_is_admin());

-- Only active Admin can manage role catalog and permissions.
alter table public.cms_roles enable row level security;
alter table public.cms_permissions enable row level security;
alter table public.cms_role_permissions enable row level security;

drop policy if exists "Active users read role catalog" on public.cms_roles;
create policy "Active users read role catalog" on public.cms_roles
for select to authenticated
using (public.current_user_role() is not null);

drop policy if exists "Owner manages roles" on public.cms_roles;
create policy "Owner manages roles" on public.cms_roles
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

drop policy if exists "Active users read permission catalog" on public.cms_permissions;
create policy "Active users read permission catalog" on public.cms_permissions
for select to authenticated
using (public.current_user_role() is not null);

drop policy if exists "Owner manages permissions" on public.cms_permissions;
create policy "Owner manages permissions" on public.cms_permissions
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

drop policy if exists "Active users read role permissions" on public.cms_role_permissions;
create policy "Active users read role permissions" on public.cms_role_permissions
for select to authenticated
using (public.current_user_role() is not null);

drop policy if exists "Owner manages role permissions" on public.cms_role_permissions;
create policy "Owner manages role permissions" on public.cms_role_permissions
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

grant select, insert, update, delete on public.cms_roles,
  public.cms_permissions, public.cms_role_permissions to authenticated;

-- Updated-at maintenance for role definitions.
drop trigger if exists cms_roles_updated_at on public.cms_roles;
create trigger cms_roles_updated_at before update on public.cms_roles
for each row execute function public.set_updated_at();


-- ============================================================================
-- SOURCE: 0011_account_approval_and_audit.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS account approval and audit trail v1.0
-- Run after 0010_organization_access_management.sql.

create table if not exists public.cms_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  action_key text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists cms_audit_log_created_idx on public.cms_audit_log(created_at desc);
create index if not exists cms_audit_log_target_idx on public.cms_audit_log(target_user_id);
alter table public.cms_audit_log enable row level security;
drop policy if exists "Owner reads CMS audit log" on public.cms_audit_log;
create policy "Owner reads CMS audit log" on public.cms_audit_log
for select to authenticated using (public.current_user_is_admin());
grant select on public.cms_audit_log to authenticated;

create or replace function public.review_cms_registration(
  p_user_id uuid,
  p_decision text,
  p_role_key text default 'editor',
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.app_role;
  v_role_id uuid;
  v_old_status text;
begin
  if not public.current_user_is_admin() then
    raise exception 'Hanya Owner/Admin yang dapat meninjau pendaftaran saat ini.';
  end if;
  if p_decision not in ('approve','reject') then
    raise exception 'Keputusan tidak valid.';
  end if;
  if p_role_key not in ('owner','editor','operator_trip') then
    raise exception 'Role ini belum didukung oleh kebijakan akses CMS aktif.';
  end if;
  select account_status into v_old_status
  from public.profiles where id = p_user_id for update;
  if not found then raise exception 'Profil pengguna tidak ditemukan.'; end if;
  if v_old_status <> 'pending' then raise exception 'Akun ini bukan pendaftaran yang menunggu persetujuan.'; end if;

  if p_decision = 'approve' then
    v_role := case p_role_key
      when 'owner' then 'admin'::public.app_role
      when 'editor' then 'editor'::public.app_role
      when 'operator_trip' then 'operator_trip'::public.app_role
    end;
    select id into v_role_id from public.cms_roles where role_key = p_role_key and is_active = true;
    update public.profiles
      set account_status='active', role=v_role, primary_role_id=v_role_id,
          approved_by=auth.uid(), approved_at=now(), approval_notes=p_notes
      where id=p_user_id;
  else
    update public.profiles
      set account_status='rejected', approved_by=auth.uid(),
          approved_at=now(), approval_notes=p_notes
      where id=p_user_id;
  end if;

  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'registration.'||p_decision,
    jsonb_build_object('role_key',case when p_decision='approve' then p_role_key else null end,'notes',p_notes));
end;
$$;
revoke all on function public.review_cms_registration(uuid,text,text,text) from public;
grant execute on function public.review_cms_registration(uuid,text,text,text) to authenticated;

create or replace function public.set_cms_account_status(
  p_user_id uuid,
  p_status text,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_old text;
begin
  if not public.current_user_is_admin() then raise exception 'Hanya Owner/Admin yang dapat mengubah status akun.'; end if;
  if p_status not in ('active','suspended') then raise exception 'Status akun tidak valid.'; end if;
  select account_status into v_old from public.profiles where id=p_user_id for update;
  if not found then raise exception 'Profil pengguna tidak ditemukan.'; end if;
  if p_user_id = auth.uid() and p_status='suspended' then raise exception 'Anda tidak dapat menonaktifkan akun sendiri.'; end if;
  update public.profiles set account_status=p_status,
    suspended_at=case when p_status='suspended' then now() else null end,
    suspended_by=case when p_status='suspended' then auth.uid() else null end,
    approval_notes=coalesce(p_notes,approval_notes)
    where id=p_user_id;
  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'account.'||p_status,jsonb_build_object('previous_status',v_old,'notes',p_notes));
end;
$$;
revoke all on function public.set_cms_account_status(uuid,text,text) from public;
grant execute on function public.set_cms_account_status(uuid,text,text) to authenticated;


-- ============================================================================
-- SOURCE: 0012_permission_enforcement_and_trip_assignments.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS permission enforcement v1.0
-- Run after migrations 0010 and 0011.
-- This migration makes permission records enforceable and adds trip-level assignments.

create table if not exists public.cms_trip_assignments (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  assignment_role text not null check (assignment_role in ('trip_leader','travel_companion','operator_trip','trip_manager')),
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  notes text,
  unique (trip_schedule_id, profile_id)
);
create index if not exists cms_trip_assignments_profile_idx on public.cms_trip_assignments(profile_id,trip_schedule_id);
create index if not exists cms_trip_assignments_trip_idx on public.cms_trip_assignments(trip_schedule_id);
alter table public.cms_trip_assignments enable row level security;

create or replace function public.current_user_is_owner()
returns boolean language sql stable security definer set search_path=public as $$
  select exists (
    select 1 from public.profiles p
    left join public.cms_roles r on r.id=p.primary_role_id
    where p.id=auth.uid() and p.account_status='active'
      and (r.role_key='owner' or p.role::text='admin')
  );
$$;

create or replace function public.current_user_has_permission(p_permission text)
returns boolean language sql stable security definer set search_path=public as $$
  select case when public.current_user_is_owner() then true else exists (
    select 1
    from public.profiles p
    join public.cms_role_permissions rp on rp.role_id=p.primary_role_id and rp.allowed=true
    join public.cms_permissions cp on cp.id=rp.permission_id
    where p.id=auth.uid() and p.account_status='active'
      and cp.permission_key=p_permission
  ) end;
$$;

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path=public as $$
  select public.current_user_is_owner();
$$;

create or replace function public.current_user_can_edit_content()
returns boolean language sql stable security definer set search_path=public as $$
  select public.current_user_has_permission('website.manage')
    or public.current_user_has_permission('programs.manage')
    or public.current_user_has_permission('journal.manage');
$$;

create or replace function public.current_user_can_operate_trips()
returns boolean language sql stable security definer set search_path=public as $$
  select public.current_user_has_permission('trips.manage');
$$;

create or replace function public.current_user_assigned_to_trip(p_trip_id uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists (
    select 1 from public.cms_trip_assignments a
    join public.profiles p on p.id=a.profile_id and p.account_status='active'
    where a.profile_id=auth.uid() and a.trip_schedule_id=p_trip_id
  );
$$;

-- Only Owner manages the permission catalog itself. Role assignment and user review
-- are delegated through explicit permission keys, never by trusting the browser.
drop policy if exists "Owner manages roles" on public.cms_roles;
drop policy if exists "Owner manages permissions" on public.cms_permissions;
drop policy if exists "Owner manages role permissions" on public.cms_role_permissions;
create policy "Permission managers manage roles" on public.cms_roles
for all to authenticated using (public.current_user_has_permission('roles.manage'))
with check (public.current_user_has_permission('roles.manage'));
create policy "Owner manages permission catalog" on public.cms_permissions
for all to authenticated using (public.current_user_is_owner())
with check (public.current_user_is_owner());
create policy "Permission managers manage role permissions" on public.cms_role_permissions
for all to authenticated using (public.current_user_has_permission('permissions.manage'))
with check (public.current_user_has_permission('permissions.manage'));

-- Profile listing and mutation is delegated separately. Users can always read their own status.
drop policy if exists "Profiles read own or admin" on public.profiles;
drop policy if exists "Admin manages profiles" on public.profiles;
create policy "Users read own profile or authorized directory" on public.profiles
for select to authenticated
using (id=auth.uid() or public.current_user_has_permission('users.read'));
create policy "Authorized managers update profiles" on public.profiles
for update to authenticated
using (public.current_user_has_permission('users.assign_role'))
with check (public.current_user_has_permission('users.assign_role'));

-- Account review now supports delegated Admin Office permission. A delegated reviewer
-- cannot create or promote another Owner or assign a role at/above their own hierarchy.
create or replace function public.review_cms_registration(
  p_user_id uuid,p_decision text,p_role_key text default 'editor',p_notes text default null
)
returns void language plpgsql security definer set search_path=public as $$
declare
  v_role public.app_role;
  v_role_id uuid;
  v_actor_level integer;
  v_target_level integer;
  v_old_status text;
begin
  if not (public.current_user_is_owner() or public.current_user_has_permission('users.approve')) then
    raise exception 'Anda tidak memiliki izin menyetujui pendaftaran.';
  end if;
  if p_decision not in ('approve','reject') then raise exception 'Keputusan tidak valid.'; end if;
  select account_status into v_old_status from public.profiles where id=p_user_id for update;
  if not found or v_old_status <> 'pending' then raise exception 'Pendaftaran tidak ditemukan atau sudah diproses.'; end if;

  if p_decision='approve' then
    select hierarchy_level into v_target_level from public.cms_roles
      where role_key=p_role_key and is_active=true;
    if v_target_level is null then raise exception 'Jabatan tidak ditemukan atau tidak aktif.'; end if;
    if p_role_key='owner' and not public.current_user_is_owner() then raise exception 'Hanya Owner yang dapat menetapkan jabatan Owner.'; end if;
    if not public.current_user_is_owner() then
      select coalesce(r.hierarchy_level,0) into v_actor_level
      from public.profiles p left join public.cms_roles r on r.id=p.primary_role_id
      where p.id=auth.uid();
      if v_target_level >= coalesce(v_actor_level,0) then raise exception 'Anda hanya dapat menetapkan jabatan di bawah tingkat kewenangan Anda.'; end if;
    end if;
    v_role := case p_role_key
      when 'owner' then 'admin'::public.app_role
      when 'editor' then 'editor'::public.app_role
      when 'operator_trip' then 'operator_trip'::public.app_role
      else 'editor'::public.app_role end;
    select id into v_role_id from public.cms_roles where role_key=p_role_key;
    update public.profiles set account_status='active',role=v_role,primary_role_id=v_role_id,
      approved_by=auth.uid(),approved_at=now(),approval_notes=p_notes where id=p_user_id;
  else
    update public.profiles set account_status='rejected',approved_by=auth.uid(),
      approved_at=now(),approval_notes=p_notes where id=p_user_id;
  end if;
  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'registration.'||p_decision,
    jsonb_build_object('role_key',case when p_decision='approve' then p_role_key else null end,'notes',p_notes));
end;
$$;
revoke all on function public.review_cms_registration(uuid,text,text,text) from public;
grant execute on function public.review_cms_registration(uuid,text,text,text) to authenticated;

create or replace function public.set_cms_account_status(p_user_id uuid,p_status text,p_notes text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_old text;
begin
  if not (public.current_user_is_owner() or public.current_user_has_permission('users.suspend')) then
    raise exception 'Anda tidak memiliki izin mengubah status akun.';
  end if;
  if p_status not in ('active','suspended') then raise exception 'Status akun tidak valid.'; end if;
  if p_user_id=auth.uid() and p_status='suspended' then raise exception 'Anda tidak dapat menonaktifkan akun sendiri.'; end if;
  select account_status into v_old from public.profiles where id=p_user_id for update;
  if not found then raise exception 'Profil tidak ditemukan.'; end if;
  if not public.current_user_is_owner() and exists (
    select 1 from public.profiles t join public.cms_roles tr on tr.id=t.primary_role_id
    join public.profiles a on a.id=auth.uid() join public.cms_roles ar on ar.id=a.primary_role_id
    where t.id=p_user_id and tr.hierarchy_level>=ar.hierarchy_level
  ) then raise exception 'Anda tidak dapat mengubah akun dengan tingkat jabatan setara atau lebih tinggi.'; end if;
  update public.profiles set account_status=p_status,
    suspended_at=case when p_status='suspended' then now() else null end,
    suspended_by=case when p_status='suspended' then auth.uid() else null end,
    approval_notes=coalesce(p_notes,approval_notes) where id=p_user_id;
  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'account.'||p_status,jsonb_build_object('previous_status',v_old,'notes',p_notes));
end;
$$;
revoke all on function public.set_cms_account_status(uuid,text,text) from public;
grant execute on function public.set_cms_account_status(uuid,text,text) to authenticated;

-- Assignment management: Trip Manager/Operator with trips.manage can assign team members.
drop policy if exists "Authorized users read trip assignments" on public.cms_trip_assignments;
create policy "Authorized users read trip assignments" on public.cms_trip_assignments
for select to authenticated using (
  public.current_user_is_owner()
  or public.current_user_has_permission('trips.manage')
  or profile_id=auth.uid()
);
drop policy if exists "Trip managers manage assignments" on public.cms_trip_assignments;
create policy "Trip managers manage assignments" on public.cms_trip_assignments
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
);
grant select,insert,update,delete on public.cms_trip_assignments to authenticated;

-- Rebuild operational policies without permissive legacy role-wide access.
drop policy if exists "Admin and Operator manage trips" on public.trip_schedules;
drop policy if exists "Public reads published trips" on public.trip_schedules;
create policy "Public reads published trips" on public.trip_schedules
for select to anon,authenticated using (
  status='published' or public.current_user_is_owner()
  or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(id)
);
create policy "Authorized users manage trips" on public.trip_schedules
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
);

drop policy if exists "Admin and Operator manage trip destination links" on public.trip_schedule_destinations;
drop policy if exists "Public reads published trip destination links" on public.trip_schedule_destinations;
create policy "Public reads published trip destination links" on public.trip_schedule_destinations
for select to anon,authenticated using (
  exists(select 1 from public.trip_schedules t where t.id=trip_schedule_id and t.status='published')
  or public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
create policy "Authorized users manage trip destination links" on public.trip_schedule_destinations
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
);

-- Booking visibility is restricted to trips assigned to the current member unless
-- their role explicitly grants global bookings.read/manage through trip operations.
drop policy if exists "Admin and Operator read bookings" on public.bookings;
drop policy if exists "Admin manages bookings" on public.bookings;
drop policy if exists "Operator updates booking workflow" on public.bookings;
create policy "Authorized users read assigned bookings" on public.bookings
for select to authenticated using (
  public.current_user_is_owner()
  or (public.current_user_has_permission('bookings.read_assigned') and public.current_user_assigned_to_trip(trip_schedule_id))
  or (public.current_user_has_permission('bookings.manage') and public.current_user_has_permission('trips.manage'))
);
create policy "Authorized users update assigned bookings" on public.bookings
for update to authenticated using (
  public.current_user_is_owner()
  or (public.current_user_has_permission('bookings.manage') and (
    public.current_user_has_permission('trips.manage') or public.current_user_assigned_to_trip(trip_schedule_id)
  ))
) with check (
  public.current_user_is_owner()
  or (public.current_user_has_permission('bookings.manage') and (
    public.current_user_has_permission('trips.manage') or public.current_user_assigned_to_trip(trip_schedule_id)
  ))
);
create policy "Authorized users insert bookings" on public.bookings
for insert to authenticated with check (public.current_user_is_owner() or public.current_user_has_permission('bookings.manage') and public.current_user_has_permission('trips.manage'));
create or replace function public.guard_scoped_booking_update()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not public.current_user_is_owner()
     and not public.current_user_has_permission('trips.manage') then
    if (to_jsonb(new)-array['booking_status','internal_notes','updated_at'])
      is distinct from (to_jsonb(old)-array['booking_status','internal_notes','updated_at']) then
      raise exception 'Anggota tim hanya boleh mengubah status booking dan catatan internal.';
    end if;
    if new.trip_schedule_id is distinct from old.trip_schedule_id then
      raise exception 'Trip pada booking tidak dapat diubah.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_operator_booking_update on public.bookings;
drop trigger if exists guard_scoped_booking_update on public.bookings;
create trigger guard_scoped_booking_update before update on public.bookings
for each row execute function public.guard_scoped_booking_update();

-- Participant access inherits the booking's trip scope.
drop policy if exists "Admin and Operator read participants" on public.participants;
drop policy if exists "Admin manages participants" on public.participants;
create policy "Authorized users read assigned participants" on public.participants
for select to authenticated using (
  public.current_user_is_owner() or exists (
    select 1 from public.bookings b where b.id=booking_id and (
      public.current_user_assigned_to_trip(b.trip_schedule_id)
      or (public.current_user_has_permission('trips.manage') and public.current_user_has_permission('participants.read_assigned'))
    )
  )
);
create policy "Authorized users manage assigned participants" on public.participants
for all to authenticated using (
  public.current_user_is_owner() or exists (
    select 1 from public.bookings b where b.id=booking_id and
    (public.current_user_has_permission('trips.manage') or public.current_user_assigned_to_trip(b.trip_schedule_id))
    and public.current_user_has_permission('participants.read_assigned')
  )
) with check (
  public.current_user_is_owner() or exists (
    select 1 from public.bookings b where b.id=booking_id and
    (public.current_user_has_permission('trips.manage') or public.current_user_assigned_to_trip(b.trip_schedule_id))
    and public.current_user_has_permission('participants.read_assigned')
  )
);

-- Payments: read permission is scoped; verification requires explicit payments.verify.
drop policy if exists "Admin and Operator read payments" on public.payments;
drop policy if exists "Admin manages payments" on public.payments;
create policy "Authorized users read assigned payments" on public.payments
for select to authenticated using (
  public.current_user_is_owner() or (
    public.current_user_has_permission('payments.read') and exists (
      select 1 from public.bookings b where b.id=booking_id and (
        public.current_user_assigned_to_trip(b.trip_schedule_id)
        or public.current_user_has_permission('trips.manage')
      )
    )
  )
);
create policy "Authorized users verify payments" on public.payments
for update to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('payments.verify')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('payments.verify')
);

-- Website, programs and journal remain permission-based rather than role-name based.
drop policy if exists "Admin and Editor manage site content" on public.site_content;
create policy "Authorized users manage site content" on public.site_content
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('website.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('website.manage')
);
drop policy if exists "Admin and Editor manage programs" on public.programs;
create policy "Authorized users manage programs" on public.programs
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('programs.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('programs.manage')
);
drop policy if exists "Admin and Editor manage articles" on public.articles;
create policy "Authorized users manage articles" on public.articles
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('journal.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('journal.manage')
);

-- Audit log can be read only by roles with audit.read (Owner always has full access).
drop policy if exists "Owner reads CMS audit log" on public.cms_audit_log;
create policy "Authorized users read CMS audit log" on public.cms_audit_log
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('audit.read')
);

grant execute on function public.current_user_is_owner() to authenticated;
grant execute on function public.current_user_has_permission(text) to authenticated;
grant execute on function public.current_user_assigned_to_trip(uuid) to authenticated;




-- ============================================================================
-- SOURCE: 0013_rls_hardening_followup.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS RLS hardening follow-up v1.0
-- Run after 0012. Removes broad profile writes and narrows participant/payment mutations.

-- Never allow browser clients to update arbitrary profile columns through a table policy.
-- Profile status, role, approval and hierarchy changes must go through audited SECURITY DEFINER RPCs.
drop policy if exists "Authorized managers update profiles" on public.profiles;
revoke update on public.profiles from authenticated;

-- Trip Leaders and Companions receive read-only participant access for assigned trips.
drop policy if exists "Authorized users manage assigned participants" on public.participants;
create policy "Trip operations manage participants" on public.participants
for all to authenticated using (
  public.current_user_is_owner()
  or (public.current_user_has_permission('trips.manage') and public.current_user_has_permission('participants.read_assigned'))
) with check (
  public.current_user_is_owner()
  or (public.current_user_has_permission('trips.manage') and public.current_user_has_permission('participants.read_assigned'))
);

-- Payment updates are limited to verification metadata; amount, booking, type and proof cannot be altered.
create or replace function public.guard_payment_verification_update()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not public.current_user_is_owner() then
    if not public.current_user_has_permission('payments.verify') then
      raise exception 'Anda tidak memiliki izin verifikasi pembayaran.';
    end if;
    if (to_jsonb(new)-array['verified_by','verified_at','verification_notes'])
      is distinct from (to_jsonb(old)-array['verified_by','verified_at','verification_notes']) then
      raise exception 'Akun verifikator hanya boleh mengubah metadata verifikasi pembayaran.';
    end if;
    if new.verified_by is distinct from auth.uid() then
      raise exception 'verified_by harus sesuai dengan pengguna yang sedang masuk.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_payment_verification_update on public.payments;
create trigger guard_payment_verification_update before update on public.payments
for each row execute function public.guard_payment_verification_update();

-- Prevent assignment records for inactive users or mismatched organizational roles.
create or replace function public.guard_cms_trip_assignment()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_role_key text; v_status text;
begin
  select r.role_key,p.account_status into v_role_key,v_status
  from public.profiles p left join public.cms_roles r on r.id=p.primary_role_id
  where p.id=new.profile_id;
  if not found or v_status <> 'active' then
    raise exception 'Hanya anggota aktif yang dapat ditugaskan ke trip.';
  end if;
  if v_role_key is distinct from new.assignment_role then
    raise exception 'Jabatan anggota tidak sesuai dengan jenis penugasan.';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_cms_trip_assignment on public.cms_trip_assignments;
create trigger guard_cms_trip_assignment before insert or update on public.cms_trip_assignments
for each row execute function public.guard_cms_trip_assignment();

-- Prevent deleting the last active Owner account through account-status RPC.
create or replace function public.set_cms_account_status(p_user_id uuid,p_status text,p_notes text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_old text; v_owner_count integer;
begin
  if not (public.current_user_is_owner() or public.current_user_has_permission('users.suspend')) then
    raise exception 'Anda tidak memiliki izin mengubah status akun.';
  end if;
  if p_status not in ('active','suspended') then raise exception 'Status akun tidak valid.'; end if;
  if p_user_id=auth.uid() and p_status='suspended' then raise exception 'Anda tidak dapat menonaktifkan akun sendiri.'; end if;
  select account_status into v_old from public.profiles where id=p_user_id for update;
  if not found then raise exception 'Profil tidak ditemukan.'; end if;
  if not public.current_user_is_owner() and exists (
    select 1 from public.profiles t join public.cms_roles tr on tr.id=t.primary_role_id
    join public.profiles a on a.id=auth.uid() join public.cms_roles ar on ar.id=a.primary_role_id
    where t.id=p_user_id and tr.hierarchy_level>=ar.hierarchy_level
  ) then raise exception 'Anda tidak dapat mengubah akun dengan tingkat jabatan setara atau lebih tinggi.'; end if;
  if p_status='suspended' and exists (
    select 1 from public.profiles t join public.cms_roles r on r.id=t.primary_role_id
    where t.id=p_user_id and r.role_key='owner'
  ) then
    select count(*) into v_owner_count from public.profiles t join public.cms_roles r on r.id=t.primary_role_id
      where r.role_key='owner' and t.account_status='active' and t.id<>p_user_id;
    if v_owner_count=0 then raise exception 'Tidak dapat menonaktifkan Owner aktif terakhir.'; end if;
  end if;
  update public.profiles set account_status=p_status,
    suspended_at=case when p_status='suspended' then now() else null end,
    suspended_by=case when p_status='suspended' then auth.uid() else null end,
    approval_notes=coalesce(p_notes,approval_notes) where id=p_user_id;
  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'account.'||p_status,jsonb_build_object('previous_status',v_old,'notes',p_notes));
end;
$$;
revoke all on function public.set_cms_account_status(uuid,text,text) from public;
grant execute on function public.set_cms_account_status(uuid,text,text) to authenticated;


-- ============================================================================
-- SOURCE: 0014_trip_operations_directory.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS Trip Operations v1.0
-- Exposes only the minimum active team directory needed for trip assignment.
-- Run after 0013_rls_hardening_followup.sql.

create or replace function public.list_trip_assignable_members()
returns table (
  profile_id uuid,
  full_name text,
  role_key text,
  role_name text
)
language plpgsql
stable
security definer
set search_path=public
as $$
begin
  if not (public.current_user_is_owner() or public.current_user_has_permission('trips.manage')) then
    raise exception 'Anda tidak memiliki izin mengelola penugasan trip.';
  end if;

  return query
  select p.id, p.full_name, r.role_key, r.role_name
  from public.profiles p
  join public.cms_roles r on r.id=p.primary_role_id
  where p.account_status='active'
    and r.is_active=true
    and r.role_key in ('trip_leader','travel_companion','operator_trip','trip_manager')
  order by r.hierarchy_level desc, p.full_name asc;
end;
$$;

revoke all on function public.list_trip_assignable_members() from public;
grant execute on function public.list_trip_assignable_members() to authenticated;

comment on function public.list_trip_assignable_members() is
'Returns the minimum active team directory required to assign BABAGI trip operations. Requires Owner or trips.manage.';


-- ============================================================================
-- SOURCE: 0015_trip_operations_workspace.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI Trip Operations Workspace v1
-- Run after 0014_trip_operations_directory.sql.

create table if not exists public.trip_operations (
  trip_schedule_id uuid primary key references public.trip_schedules(id) on delete cascade,
  operational_status text not null default 'persiapan'
    check (operational_status in ('persiapan','siap_berangkat','berlangsung','selesai')),
  readiness_notes text,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.trip_checklist_items (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete cascade,
  item_label text not null,
  category text not null default 'operasional',
  is_required boolean not null default true,
  is_completed boolean not null default false,
  completed_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(trip_schedule_id,item_label)
);

create table if not exists public.trip_leader_notes (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  note_type text not null default 'operasional'
    check(note_type in ('operasional','peserta','insiden','vendor','transportasi')),
  note_text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_post_reports (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null unique references public.trip_schedules(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  actual_participant_count integer not null default 0 check(actual_participant_count>=0),
  summary text,
  highlights text,
  issues text,
  recommendations text,
  vendor_evaluation text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trip_checklist_trip_idx on public.trip_checklist_items(trip_schedule_id,sort_order);
create index if not exists trip_notes_trip_idx on public.trip_leader_notes(trip_schedule_id,created_at desc);

alter table public.trip_operations enable row level security;
alter table public.trip_checklist_items enable row level security;
alter table public.trip_leader_notes enable row level security;
alter table public.trip_post_reports enable row level security;

drop policy if exists "Trip operations read scoped" on public.trip_operations;
create policy "Trip operations read scoped" on public.trip_operations
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
drop policy if exists "Trip operations manage scoped" on public.trip_operations;
create policy "Trip operations manage scoped" on public.trip_operations
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
);

drop policy if exists "Trip checklist read scoped" on public.trip_checklist_items;
create policy "Trip checklist read scoped" on public.trip_checklist_items
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
drop policy if exists "Trip checklist update scoped" on public.trip_checklist_items;
create policy "Trip checklist update scoped" on public.trip_checklist_items
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or (public.current_user_assigned_to_trip(trip_schedule_id) and public.current_user_has_permission('trips.read_assigned'))
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or (public.current_user_assigned_to_trip(trip_schedule_id) and public.current_user_has_permission('trips.read_assigned'))
);

drop policy if exists "Trip notes read scoped" on public.trip_leader_notes;
create policy "Trip notes read scoped" on public.trip_leader_notes
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
drop policy if exists "Trip notes insert scoped" on public.trip_leader_notes;
create policy "Trip notes insert scoped" on public.trip_leader_notes
for insert to authenticated with check (
  author_id=auth.uid() and (
    public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
    or public.current_user_assigned_to_trip(trip_schedule_id)
  )
);
drop policy if exists "Trip notes delete scoped" on public.trip_leader_notes;
create policy "Trip notes delete scoped" on public.trip_leader_notes
for delete to authenticated using (
  public.current_user_is_owner() or (author_id=auth.uid() and public.current_user_has_permission('trips.manage'))
);

drop policy if exists "Trip reports read scoped" on public.trip_post_reports;
create policy "Trip reports read scoped" on public.trip_post_reports
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
drop policy if exists "Trip reports write scoped" on public.trip_post_reports;
create policy "Trip reports write scoped" on public.trip_post_reports
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or (author_id=auth.uid() and public.current_user_assigned_to_trip(trip_schedule_id))
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or (author_id=auth.uid() and public.current_user_assigned_to_trip(trip_schedule_id))
);

grant select,insert,update,delete on public.trip_operations to authenticated;
grant select,insert,update,delete on public.trip_checklist_items to authenticated;
grant select,insert,delete on public.trip_leader_notes to authenticated;
grant select,insert,update,delete on public.trip_post_reports to authenticated;

-- Seed standard readiness checklist for each existing trip. Re-running is safe.
insert into public.trip_checklist_items(trip_schedule_id,item_label,category,sort_order) 
select t.id,x.item_label,x.category,x.sort_order
from public.trip_schedules t
cross join (values
 ('Konfirmasi vendor dan layanan','vendor',10),
 ('Transportasi dan titik kumpul terkonfirmasi','transportasi',20),
 ('Tim Trip Leader dan Teman Perjalanan ditugaskan','tim',30),
 ('Manifest peserta diperiksa','peserta',40),
 ('Pembayaran dan booking fee diperiksa','keuangan',50),
 ('Perlengkapan dan kebutuhan perjalanan siap','perlengkapan',60),
 ('Informasi keberangkatan dikirim ke peserta','komunikasi',70),
 ('Kontak darurat dan mitigasi risiko siap','keselamatan',80)
) as x(item_label,category,sort_order)
on conflict(trip_schedule_id,item_label) do nothing;

insert into public.trip_operations(trip_schedule_id)
select id from public.trip_schedules
on conflict(trip_schedule_id) do nothing;


-- ============================================================================
-- SOURCE: 0016_trip_assignable_members_compatibility.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS: robust trip assignable member directory
-- Run after migration 0014. Supports legacy profile roles when primary_role_id
-- was not populated, while keeping the directory restricted to active operational accounts.

create or replace function public.list_trip_assignable_members()
returns table (
  profile_id uuid,
  full_name text,
  role_key text,
  role_name text
)
language plpgsql
stable
security definer
set search_path=public
as $$
begin
  if not (public.current_user_is_owner() or public.current_user_has_permission('trips.manage')) then
    raise exception 'Anda tidak memiliki izin mengelola penugasan trip.';
  end if;

  return query
  select
    p.id,
    coalesce(nullif(trim(p.full_name), ''), 'Nama belum diisi')::text,
    coalesce(r.role_key, case p.role::text
      when 'operator_trip' then 'operator_trip'
      else null
    end)::text,
    coalesce(r.role_name, case p.role::text
      when 'operator_trip' then 'Operator Trip'
      else null
    end)::text
  from public.profiles p
  left join public.cms_roles r on r.id=p.primary_role_id
  where p.account_status='active'
    and (
      r.role_key in ('trip_leader','travel_companion','operator_trip','trip_manager')
      or (p.primary_role_id is null and p.role::text='operator_trip')
    )
    and coalesce(r.is_active,true)=true
  order by coalesce(r.hierarchy_level,50) desc, p.full_name asc;
end;
$$;

revoke all on function public.list_trip_assignable_members() from public;
grant execute on function public.list_trip_assignable_members() to authenticated;

comment on function public.list_trip_assignable_members() is
'Returns active operational BABAGI members for trip assignment, including legacy Operator Trip profiles without primary_role_id. Requires Owner or trips.manage.';


-- ============================================================================
-- SOURCE: 0017_active_user_role_assignment.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- Refresh the operational team directory so the CMS can list active trip roles.
create or replace function public.list_trip_assignable_members()
returns table (
  profile_id uuid,
  full_name text,
  role_key text,
  role_name text
)
language plpgsql
stable
security definer
set search_path=public
as $$
begin
  if not (
    public.current_user_is_owner()
    or public.current_user_has_permission('trips.manage')
  ) then
    raise exception 'Anda tidak memiliki izin mengelola penugasan trip.';
  end if;

  return query
  select
    p.id,
    coalesce(nullif(trim(p.full_name), ''), 'Nama belum diisi')::text,
    r.role_key::text,
    r.role_name::text
  from public.profiles p
  join public.cms_roles r on r.id=p.primary_role_id
  where p.account_status='active'
    and r.role_key in ('trip_leader','travel_companion','operator_trip','trip_manager')
    and r.is_active=true
  order by r.hierarchy_level desc, p.full_name asc;
end;
$$;

revoke all on function public.list_trip_assignable_members() from public;
grant execute on function public.list_trip_assignable_members() to authenticated;

-- BABAGI CMS: allow authorized admins to change roles for active accounts.
-- Run after 0016_trip_assignable_members_compatibility.sql.

create or replace function public.assign_cms_user_role(
  p_user_id uuid,
  p_role_key text,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  v_target_level integer;
  v_actor_level integer;
  v_role_id uuid;
  v_legacy_role public.app_role;
  v_old_role_key text;
begin
  if not (
    public.current_user_is_owner()
    or public.current_user_has_permission('users.assign_role')
  ) then
    raise exception 'Anda tidak memiliki izin menetapkan jabatan pengguna.';
  end if;

  select id, hierarchy_level into v_role_id, v_target_level
  from public.cms_roles
  where role_key=p_role_key and is_active=true;

  if v_role_id is null then
    raise exception 'Jabatan tidak ditemukan atau tidak aktif.';
  end if;

  if p_role_key='owner' and not public.current_user_is_owner() then
    raise exception 'Hanya Owner yang dapat menetapkan jabatan Owner.';
  end if;

  if not public.current_user_is_owner() then
    select coalesce(r.hierarchy_level,0) into v_actor_level
    from public.profiles p
    left join public.cms_roles r on r.id=p.primary_role_id
    where p.id=auth.uid() and p.account_status='active';

    if v_target_level >= coalesce(v_actor_level,0) then
      raise exception 'Anda hanya dapat menetapkan jabatan di bawah tingkat kewenangan Anda.';
    end if;
  end if;

  select r.role_key into v_old_role_key
  from public.profiles p
  left join public.cms_roles r on r.id=p.primary_role_id
  where p.id=p_user_id and p.account_status='active'
  for update of p;

  if not found then
    raise exception 'Akun aktif tidak ditemukan.';
  end if;

  v_legacy_role := case
    when p_role_key='owner' then 'admin'::public.app_role
    when p_role_key='operator_trip' then 'operator_trip'::public.app_role
    else 'editor'::public.app_role
  end;

  update public.profiles
  set primary_role_id=v_role_id,
      role=v_legacy_role
  where id=p_user_id;

  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(
    auth.uid(),
    p_user_id,
    'user.role_assigned',
    jsonb_build_object(
      'previous_role_key',v_old_role_key,
      'new_role_key',p_role_key,
      'notes',p_notes
    )
  );
end;
$$;

revoke all on function public.assign_cms_user_role(uuid,text,text) from public;
grant execute on function public.assign_cms_user_role(uuid,text,text) to authenticated;

comment on function public.assign_cms_user_role(uuid,text,text) is
'Allows Owner or authorized users.assign_role managers to change the role of an active CMS account, respecting role hierarchy and writing an audit record.';


-- ============================================================================
-- SOURCE: 0018_restore_trip_member_directory.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS: restore legacy-compatible trip member directory.
-- Migration 0017 recreated this function with an INNER JOIN, which hides active
-- legacy profiles that have no primary_role_id. Keep the role assignment RPC
-- from 0017; only restore the directory's LEFT JOIN compatibility.

create or replace function public.list_trip_assignable_members()
returns table (
  profile_id uuid,
  full_name text,
  role_key text,
  role_name text
)
language plpgsql
stable
security definer
set search_path=public
as $$
begin
  if not (
    public.current_user_is_owner()
    or public.current_user_has_permission('trips.manage')
  ) then
    raise exception 'Anda tidak memiliki izin mengelola penugasan trip.';
  end if;

  return query
  select
    p.id,
    coalesce(nullif(trim(p.full_name), ''), 'Nama belum diisi')::text,
    coalesce(r.role_key, case p.role::text
      when 'operator_trip' then 'operator_trip'
      else null
    end)::text,
    coalesce(r.role_name, case p.role::text
      when 'operator_trip' then 'Operator Trip'
      else null
    end)::text
  from public.profiles p
  left join public.cms_roles r on r.id=p.primary_role_id
  where p.account_status='active'
    and (
      r.role_key in ('trip_leader','travel_companion','operator_trip','trip_manager')
      or (p.primary_role_id is null and p.role::text='operator_trip')
    )
    and coalesce(r.is_active,true)=true
  order by coalesce(r.hierarchy_level,50) desc, p.full_name asc;
end;
$$;

revoke all on function public.list_trip_assignable_members() from public;
grant execute on function public.list_trip_assignable_members() to authenticated;

comment on function public.list_trip_assignable_members() is
'Returns active operational BABAGI members, including legacy Operator Trip profiles without primary_role_id. Requires Owner or trips.manage.';


-- ============================================================================
-- SOURCE: 0019_edge_function_service_role_grants.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI: explicit table privileges for server-side Edge Functions.
-- service_role bypasses RLS, but still requires SQL table privileges.
-- Keep browser roles and existing RLS policies unchanged.

grant usage on schema public to service_role;

grant select, insert, update
on table public.profiles
to service_role;

grant select
on table public.cms_roles
to service_role;

grant insert
on table public.cms_audit_log
to service_role;


-- ============================================================================
-- SOURCE: 0020_new_trip_cms_foundation.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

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


-- ============================================================================
-- SOURCE: 0021_trip_cms_security_and_indexes.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- Tighten execution exposure for trigger-only functions and set fixed search paths.
alter function public.stamp_trip_product_actor() set search_path = public, pg_temp;
alter function public.reject_trip_product_version_mutation() set search_path = public, pg_temp;
alter function public.reject_trip_product_change_log_mutation() set search_path = public, pg_temp;

revoke all on function public.audit_trip_product_row() from public, anon, authenticated;
grant execute on function public.audit_trip_product_row() to service_role;

-- Cover the new foreign keys to avoid table scans when referenced rows are updated/deleted.
create index if not exists trip_products_created_by_idx on public.trip_products(created_by);
create index if not exists trip_products_updated_by_idx on public.trip_products(updated_by);
create index if not exists trip_products_published_version_idx on public.trip_products(published_version_id);
create index if not exists trip_products_working_version_idx on public.trip_products(working_version_id);
create index if not exists trip_schedules_program_id_idx on public.trip_schedules(program_id);
create index if not exists trip_schedules_booking_reopened_by_idx on public.trip_schedules(booking_reopened_by);
create index if not exists trip_schedules_departure_status_updated_by_idx on public.trip_schedules(departure_status_updated_by);


-- ============================================================================
-- SOURCE: 0022_trip_schedule_product_relationship.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- BABAGI CMS V1.0 — canonical Product Trip -> Schedule relationship.
-- Migration 0022 was applied to Supabase project babagi-platform.
--
-- Canonical relationship:
--   programs -> trip_products -> trip_schedules
-- Booking remains schedule-level through bookings.trip_schedule_id.
--
-- trip_schedules.program_id is retained as a deprecated compatibility field.
-- It is derived from trip_schedules.trip_product_id and must not be treated
-- as the canonical schedule-to-program relationship.

DO $preflight$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.trip_schedules s
    LEFT JOIN public.trip_products p ON p.id = s.trip_product_id
    WHERE s.trip_product_id IS NULL OR p.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Migration 0022 blocked: trip_schedules contains a missing or invalid trip_product_id';
  END IF;
END
$preflight$;

-- Product is the source of truth. Align the legacy compatibility field
-- before enforcing the canonical relationship.
UPDATE public.trip_schedules s
SET program_id = p.program_id
FROM public.trip_products p
WHERE p.id = s.trip_product_id
  AND s.program_id IS DISTINCT FROM p.program_id;

ALTER TABLE public.trip_schedules
  ALTER COLUMN trip_product_id SET NOT NULL;

-- Keep program_id temporarily for compatibility with older readers,
-- but always derive it from trip_product_id on schedule writes.
CREATE OR REPLACE FUNCTION public.sync_trip_schedule_program_compat()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF NEW.trip_product_id IS NULL THEN
    RAISE EXCEPTION 'trip_product_id is required for every trip schedule'
      USING ERRCODE = '23502';
  END IF;

  SELECT p.program_id
    INTO NEW.program_id
  FROM public.trip_products p
  WHERE p.id = NEW.trip_product_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'trip_product_id % does not reference an existing trip product', NEW.trip_product_id
      USING ERRCODE = '23503';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trip_schedules_sync_program_compat
  ON public.trip_schedules;

CREATE TRIGGER trip_schedules_sync_program_compat
BEFORE INSERT OR UPDATE ON public.trip_schedules
FOR EACH ROW
EXECUTE FUNCTION public.sync_trip_schedule_program_compat();

-- If a product is reassigned to another program, keep legacy schedule reads
-- synchronized in the same transaction.
CREATE OR REPLACE FUNCTION public.sync_trip_schedules_program_compat_from_product()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF NEW.program_id IS DISTINCT FROM OLD.program_id THEN
    UPDATE public.trip_schedules
    SET program_id = NEW.program_id
    WHERE trip_product_id = NEW.id
      AND program_id IS DISTINCT FROM NEW.program_id;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trip_products_sync_schedule_program_compat
  ON public.trip_products;

CREATE TRIGGER trip_products_sync_schedule_program_compat
AFTER UPDATE OF program_id ON public.trip_products
FOR EACH ROW
EXECUTE FUNCTION public.sync_trip_schedules_program_compat_from_product();

-- Enforce that the compatibility program_id belongs to the selected product.
-- Deferred validation allows the product-update trigger above to synchronize
-- its schedules before transaction commit.
ALTER TABLE public.trip_products
  ADD CONSTRAINT trip_products_id_program_id_key UNIQUE (id, program_id);

ALTER TABLE public.trip_schedules
  ADD CONSTRAINT trip_schedules_product_program_match_fkey
  FOREIGN KEY (trip_product_id, program_id)
  REFERENCES public.trip_products (id, program_id)
  ON DELETE RESTRICT
  DEFERRABLE INITIALLY DEFERRED;

COMMENT ON COLUMN public.trip_schedules.trip_product_id IS
  'Required canonical relationship to trip_products; source of truth for schedule product.';

COMMENT ON COLUMN public.trip_schedules.program_id IS
  'Legacy compatibility field. Automatically derived from trip_product_id; do not use as the canonical schedule relationship.';


-- ============================================================================
-- SOURCE: 0023_booking_payment_integrity.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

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


-- ============================================================================
-- SOURCE: 0024_fix_public_booking_generated_balance.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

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


-- ============================================================================
-- SOURCE: 0025_babagi_invoice_payment_traceability.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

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


-- ============================================================================
-- SOURCE: 0026_auto_seed_trip_checklist_defaults.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

-- Seed the standard BABAGI operational checklist for every new trip schedule.
create or replace function public.seed_trip_checklist_defaults()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.trip_checklist_items(trip_schedule_id,item_label,category,sort_order)
  values
    (new.id,'Konfirmasi vendor dan layanan','vendor',10),
    (new.id,'Transportasi dan titik kumpul terkonfirmasi','transportasi',20),
    (new.id,'Tim Trip Leader dan Teman Perjalanan ditugaskan','tim',30),
    (new.id,'Manifest peserta diperiksa','peserta',40),
    (new.id,'Pembayaran dan booking fee diperiksa','keuangan',50),
    (new.id,'Perlengkapan dan kebutuhan perjalanan siap','perlengkapan',60),
    (new.id,'Informasi keberangkatan dikirim ke peserta','komunikasi',70),
    (new.id,'Kontak darurat dan mitigasi risiko siap','keselamatan',80)
  on conflict (trip_schedule_id,item_label) do nothing;
  return new;
end;
$$;

drop trigger if exists trip_schedule_seed_checklist on public.trip_schedules;
create trigger trip_schedule_seed_checklist
after insert on public.trip_schedules
for each row execute function public.seed_trip_checklist_defaults();

-- Backfill any schedules created before this trigger was installed.
insert into public.trip_checklist_items(trip_schedule_id,item_label,category,sort_order)
select t.id,x.item_label,x.category,x.sort_order
from public.trip_schedules t
cross join (values
 ('Konfirmasi vendor dan layanan','vendor',10),
 ('Transportasi dan titik kumpul terkonfirmasi','transportasi',20),
 ('Tim Trip Leader dan Teman Perjalanan ditugaskan','tim',30),
 ('Manifest peserta diperiksa','peserta',40),
 ('Pembayaran dan booking fee diperiksa','keuangan',50),
 ('Perlengkapan dan kebutuhan perjalanan siap','perlengkapan',60),
 ('Informasi keberangkatan dikirim ke peserta','komunikasi',70),
 ('Kontak darurat dan mitigasi risiko siap','keselamatan',80)
) as x(item_label,category,sort_order)
on conflict (trip_schedule_id,item_label) do nothing;


-- ============================================================================
-- SOURCE: 0027_trip_checklist_assignment_and_work_status.sql
-- Consolidated into BABAGI canonical baseline.
-- ============================================================================

alter table public.trip_checklist_items
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null,
  add column if not exists work_status text not null default 'belum_dimulai',
  add column if not exists started_at timestamptz,
  add column if not exists updated_by uuid references public.profiles(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.trip_checklist_items
  drop constraint if exists trip_checklist_items_work_status_check;
alter table public.trip_checklist_items
  add constraint trip_checklist_items_work_status_check
  check (work_status in ('belum_dimulai','sedang_dikerjakan','selesai'));

update public.trip_checklist_items
set work_status = case when is_completed then 'selesai' else 'belum_dimulai' end,
    completed_at = case when is_completed then completed_at else null end;

create or replace function public.sync_trip_checklist_work_status()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.is_completed then
      new.work_status := 'selesai';
      new.completed_at := coalesce(new.completed_at, now());
      new.completed_by := coalesce(new.completed_by, auth.uid());
    else
      new.work_status := coalesce(new.work_status, 'belum_dimulai');
    end if;
  elsif new.work_status is distinct from old.work_status then
    if new.work_status = 'selesai' then
      new.is_completed := true;
      new.completed_at := coalesce(new.completed_at, now());
      new.completed_by := auth.uid();
    else
      new.is_completed := false;
      new.completed_at := null;
      new.completed_by := null;
    end if;
    if new.work_status = 'sedang_dikerjakan' then
      new.started_at := coalesce(new.started_at, now());
    end if;
  elsif new.is_completed is distinct from old.is_completed then
    new.work_status := case when new.is_completed then 'selesai' else 'belum_dimulai' end;
    new.completed_at := case when new.is_completed then coalesce(new.completed_at, now()) else null end;
    new.completed_by := case when new.is_completed then auth.uid() else null end;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_sync_trip_checklist_work_status on public.trip_checklist_items;
create trigger trg_sync_trip_checklist_work_status
before insert or update on public.trip_checklist_items
for each row execute function public.sync_trip_checklist_work_status();

create index if not exists idx_trip_checklist_assigned_to
  on public.trip_checklist_items(assigned_to)
  where assigned_to is not null;
