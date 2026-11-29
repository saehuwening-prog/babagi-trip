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
