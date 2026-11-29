-- Refresh the operational team directory so the CMS can list active trip roles.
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
    r.role_key::text,
    r.role_name::text
  from public.profiles p
  join public.cms_roles r on r.id=p.primary_role_id
  where p.account_status='active'
    and r.role_key in ('trip_leader','travel_companion','operator_trip','trip_manager')
    and r.is_active=true
  order by r.hierarchy_level desc, p.full_name asc;
end;
$$;

revoke all on function public.list_trip_assignable_members() from public;
grant execute on function public.list_trip_assignable_members() to authenticated;

-- BABAGI CMS: allow authorized admins to change roles for active accounts.
-- Run after 0016_trip_assignable_members_compatibility.sql.

create or replace function public.assign_cms_user_role(
  p_user_id uuid,
  p_role_key text,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  v_target_level integer;
  v_actor_level integer;
  v_role_id uuid;
  v_legacy_role public.app_role;
  v_old_role_key text;
begin
  if not (
    public.current_user_is_owner()
    or public.current_user_has_permission('users.assign_role')
  ) then
    raise exception 'Anda tidak memiliki izin menetapkan jabatan pengguna.';
  end if;

  select id, hierarchy_level into v_role_id, v_target_level
  from public.cms_roles
  where role_key=p_role_key and is_active=true;

  if v_role_id is null then
    raise exception 'Jabatan tidak ditemukan atau tidak aktif.';
  end if;

  if p_role_key='owner' and not public.current_user_is_owner() then
    raise exception 'Hanya Owner yang dapat menetapkan jabatan Owner.';
  end if;

  if not public.current_user_is_owner() then
    select coalesce(r.hierarchy_level,0) into v_actor_level
    from public.profiles p
    left join public.cms_roles r on r.id=p.primary_role_id
    where p.id=auth.uid() and p.account_status='active';

    if v_target_level >= coalesce(v_actor_level,0) then
      raise exception 'Anda hanya dapat menetapkan jabatan di bawah tingkat kewenangan Anda.';
    end if;
  end if;

  select r.role_key into v_old_role_key
  from public.profiles p
  left join public.cms_roles r on r.id=p.primary_role_id
  where p.id=p_user_id and p.account_status='active'
  for update of p;

  if not found then
    raise exception 'Akun aktif tidak ditemukan.';
  end if;

  v_legacy_role := case
    when p_role_key='owner' then 'admin'::public.app_role
    when p_role_key='operator_trip' then 'operator_trip'::public.app_role
    else 'editor'::public.app_role
  end;

  update public.profiles
  set primary_role_id=v_role_id,
      role=v_legacy_role
  where id=p_user_id;

  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(
    auth.uid(),
    p_user_id,
    'user.role_assigned',
    jsonb_build_object(
      'previous_role_key',v_old_role_key,
      'new_role_key',p_role_key,
      'notes',p_notes
    )
  );
end;
$$;

revoke all on function public.assign_cms_user_role(uuid,text,text) from public;
grant execute on function public.assign_cms_user_role(uuid,text,text) to authenticated;

comment on function public.assign_cms_user_role(uuid,text,text) is
'Allows Owner or authorized users.assign_role managers to change the role of an active CMS account, respecting role hierarchy and writing an audit record.';
