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
