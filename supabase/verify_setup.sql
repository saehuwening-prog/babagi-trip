-- BABAGI Platform V2.0 — read-only database setup verification
-- Safe to run in Supabase SQL Editor. This script does not create, alter, or delete data.

with required_tables(table_name, migration) as (
  values
    ('profiles', '0001_initial_schema.sql'),
    ('programs', '0001_initial_schema.sql'),
    ('destinations', '0001_initial_schema.sql'),
    ('trip_schedules', '0001_initial_schema.sql'),
    ('trip_schedule_destinations', '0001_initial_schema.sql'),
    ('articles', '0001_initial_schema.sql'),
    ('bookings', '0001_initial_schema.sql'),
    ('participants', '0001_initial_schema.sql'),
    ('payments', '0001_initial_schema.sql'),
    ('site_settings', '0001_initial_schema.sql'),
    ('program_translations', '0002_bilingual_content.sql'),
    ('destination_translations', '0002_bilingual_content.sql'),
    ('trip_schedule_translations', '0002_bilingual_content.sql'),
    ('article_translations', '0002_bilingual_content.sql')
)
select
  required_tables.migration,
  required_tables.table_name,
  (to_regclass(format('public.%I', required_tables.table_name)) is not null) as exists
from required_tables
order by required_tables.migration, required_tables.table_name;

-- Check the public program seed records separately.
select slug, name, program_type, is_flagship, status
from public.programs
where slug in ('full-moon-escape', 'saba-laut', 'saba-gunung', 'saba-lembur')
order by is_flagship desc, name;
