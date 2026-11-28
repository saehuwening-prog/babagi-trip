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
