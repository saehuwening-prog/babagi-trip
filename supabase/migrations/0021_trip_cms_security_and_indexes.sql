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
