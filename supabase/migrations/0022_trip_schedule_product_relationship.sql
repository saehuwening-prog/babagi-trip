-- BABAGI CMS V1.0 — enforce Product Trip -> Schedule relationship.
-- Data backfill was completed and verified before this migration:
--   orphan schedules = 0
--   program/product mismatches = 0
--   all existing bookings still reference their original schedules.
--
-- trip_schedules.program_id is intentionally retained as a deprecated
-- compatibility column for the public website until its consumers are migrated.
-- It is no longer written by the New Trip CMS.

begin;

do $$
declare
  orphan_count bigint;
  mismatch_count bigint;
begin
  select count(*)
    into orphan_count
  from public.trip_schedules
  where trip_product_id is null;

  if orphan_count > 0 then
    raise exception
      'Migration 0022 aborted: % trip_schedules rows have no trip_product_id.',
      orphan_count;
  end if;

  select count(*)
    into mismatch_count
  from public.trip_schedules s
  join public.trip_products p
    on p.id = s.trip_product_id
  where s.program_id is distinct from p.program_id;

  if mismatch_count > 0 then
    raise exception
      'Migration 0022 aborted: % schedules have a program/product mismatch.',
      mismatch_count;
  end if;
end;
$$;

-- The Product Trip is now mandatory for every departure schedule.
alter table public.trip_schedules
  alter column trip_product_id set not null;

-- Keep this column temporarily for legacy public-site compatibility only.
comment on column public.trip_schedules.program_id is
  'DEPRECATED in BABAGI CMS V1.0. Source of truth is trip_products.program_id via trip_schedules.trip_product_id. Retain until all public-site consumers are migrated.';

create index if not exists trip_schedules_product_idx
  on public.trip_schedules (trip_product_id, start_date);

commit;
