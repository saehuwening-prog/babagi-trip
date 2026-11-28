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
