-- Separate trip card thumbnail and detail hero images.
alter table public.trip_schedules
  add column if not exists thumbnail_image_url text,
  add column if not exists hero_image_url text;

-- Backfill existing cover image so current published trips remain visually intact.
update public.trip_schedules
set thumbnail_image_url = coalesce(nullif(thumbnail_image_url,''), cover_image_url),
    hero_image_url = coalesce(nullif(hero_image_url,''), cover_image_url)
where cover_image_url is not null;
