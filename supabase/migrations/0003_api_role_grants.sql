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
