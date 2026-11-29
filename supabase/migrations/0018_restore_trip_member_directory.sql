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
