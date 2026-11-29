-- BABAGI CMS permission enforcement v1.0
-- Run after migrations 0010 and 0011.
-- This migration makes permission records enforceable and adds trip-level assignments.

create table if not exists public.cms_trip_assignments (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  assignment_role text not null check (assignment_role in ('trip_leader','travel_companion','operator_trip','trip_manager')),
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  notes text,
  unique (trip_schedule_id, profile_id)
);
create index if not exists cms_trip_assignments_profile_idx on public.cms_trip_assignments(profile_id,trip_schedule_id);
create index if not exists cms_trip_assignments_trip_idx on public.cms_trip_assignments(trip_schedule_id);
alter table public.cms_trip_assignments enable row level security;

create or replace function public.current_user_is_owner()
returns boolean language sql stable security definer set search_path=public as $$
  select exists (
    select 1 from public.profiles p
    left join public.cms_roles r on r.id=p.primary_role_id
    where p.id=auth.uid() and p.account_status='active'
      and (r.role_key='owner' or p.role::text='admin')
  );
$$;

create or replace function public.current_user_has_permission(p_permission text)
returns boolean language sql stable security definer set search_path=public as $$
  select case when public.current_user_is_owner() then true else exists (
    select 1
    from public.profiles p
    join public.cms_role_permissions rp on rp.role_id=p.primary_role_id and rp.allowed=true
    join public.cms_permissions cp on cp.id=rp.permission_id
    where p.id=auth.uid() and p.account_status='active'
      and cp.permission_key=p_permission
  ) end;
$$;

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path=public as $$
  select public.current_user_is_owner();
$$;

create or replace function public.current_user_can_edit_content()
returns boolean language sql stable security definer set search_path=public as $$
  select public.current_user_has_permission('website.manage')
    or public.current_user_has_permission('programs.manage')
    or public.current_user_has_permission('journal.manage');
$$;

create or replace function public.current_user_can_operate_trips()
returns boolean language sql stable security definer set search_path=public as $$
  select public.current_user_has_permission('trips.manage');
$$;

create or replace function public.current_user_assigned_to_trip(p_trip_id uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists (
    select 1 from public.cms_trip_assignments a
    join public.profiles p on p.id=a.profile_id and p.account_status='active'
    where a.profile_id=auth.uid() and a.trip_schedule_id=p_trip_id
  );
$$;

-- Only Owner manages the permission catalog itself. Role assignment and user review
-- are delegated through explicit permission keys, never by trusting the browser.
drop policy if exists "Owner manages roles" on public.cms_roles;
drop policy if exists "Owner manages permissions" on public.cms_permissions;
drop policy if exists "Owner manages role permissions" on public.cms_role_permissions;
create policy "Permission managers manage roles" on public.cms_roles
for all to authenticated using (public.current_user_has_permission('roles.manage'))
with check (public.current_user_has_permission('roles.manage'));
create policy "Owner manages permission catalog" on public.cms_permissions
for all to authenticated using (public.current_user_is_owner())
with check (public.current_user_is_owner());
create policy "Permission managers manage role permissions" on public.cms_role_permissions
for all to authenticated using (public.current_user_has_permission('permissions.manage'))
with check (public.current_user_has_permission('permissions.manage'));

-- Profile listing and mutation is delegated separately. Users can always read their own status.
drop policy if exists "Profiles read own or admin" on public.profiles;
drop policy if exists "Admin manages profiles" on public.profiles;
create policy "Users read own profile or authorized directory" on public.profiles
for select to authenticated
using (id=auth.uid() or public.current_user_has_permission('users.read'));
create policy "Authorized managers update profiles" on public.profiles
for update to authenticated
using (public.current_user_has_permission('users.assign_role'))
with check (public.current_user_has_permission('users.assign_role'));

-- Account review now supports delegated Admin Office permission. A delegated reviewer
-- cannot create or promote another Owner or assign a role at/above their own hierarchy.
create or replace function public.review_cms_registration(
  p_user_id uuid,p_decision text,p_role_key text default 'editor',p_notes text default null
)
returns void language plpgsql security definer set search_path=public as $$
declare
  v_role public.app_role;
  v_role_id uuid;
  v_actor_level integer;
  v_target_level integer;
  v_old_status text;
begin
  if not (public.current_user_is_owner() or public.current_user_has_permission('users.approve')) then
    raise exception 'Anda tidak memiliki izin menyetujui pendaftaran.';
  end if;
  if p_decision not in ('approve','reject') then raise exception 'Keputusan tidak valid.'; end if;
  select account_status into v_old_status from public.profiles where id=p_user_id for update;
  if not found or v_old_status <> 'pending' then raise exception 'Pendaftaran tidak ditemukan atau sudah diproses.'; end if;

  if p_decision='approve' then
    select hierarchy_level into v_target_level from public.cms_roles
      where role_key=p_role_key and is_active=true;
    if v_target_level is null then raise exception 'Jabatan tidak ditemukan atau tidak aktif.'; end if;
    if p_role_key='owner' and not public.current_user_is_owner() then raise exception 'Hanya Owner yang dapat menetapkan jabatan Owner.'; end if;
    if not public.current_user_is_owner() then
      select coalesce(r.hierarchy_level,0) into v_actor_level
      from public.profiles p left join public.cms_roles r on r.id=p.primary_role_id
      where p.id=auth.uid();
      if v_target_level >= coalesce(v_actor_level,0) then raise exception 'Anda hanya dapat menetapkan jabatan di bawah tingkat kewenangan Anda.'; end if;
    end if;
    v_role := case p_role_key
      when 'owner' then 'admin'::public.app_role
      when 'editor' then 'editor'::public.app_role
      when 'operator_trip' then 'operator_trip'::public.app_role
      else 'editor'::public.app_role end;
    select id into v_role_id from public.cms_roles where role_key=p_role_key;
    update public.profiles set account_status='active',role=v_role,primary_role_id=v_role_id,
      approved_by=auth.uid(),approved_at=now(),approval_notes=p_notes where id=p_user_id;
  else
    update public.profiles set account_status='rejected',approved_by=auth.uid(),
      approved_at=now(),approval_notes=p_notes where id=p_user_id;
  end if;
  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'registration.'||p_decision,
    jsonb_build_object('role_key',case when p_decision='approve' then p_role_key else null end,'notes',p_notes));
end;
$$;
revoke all on function public.review_cms_registration(uuid,text,text,text) from public;
grant execute on function public.review_cms_registration(uuid,text,text,text) to authenticated;

create or replace function public.set_cms_account_status(p_user_id uuid,p_status text,p_notes text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_old text;
begin
  if not (public.current_user_is_owner() or public.current_user_has_permission('users.suspend')) then
    raise exception 'Anda tidak memiliki izin mengubah status akun.';
  end if;
  if p_status not in ('active','suspended') then raise exception 'Status akun tidak valid.'; end if;
  if p_user_id=auth.uid() and p_status='suspended' then raise exception 'Anda tidak dapat menonaktifkan akun sendiri.'; end if;
  select account_status into v_old from public.profiles where id=p_user_id for update;
  if not found then raise exception 'Profil tidak ditemukan.'; end if;
  if not public.current_user_is_owner() and exists (
    select 1 from public.profiles t join public.cms_roles tr on tr.id=t.primary_role_id
    join public.profiles a on a.id=auth.uid() join public.cms_roles ar on ar.id=a.primary_role_id
    where t.id=p_user_id and tr.hierarchy_level>=ar.hierarchy_level
  ) then raise exception 'Anda tidak dapat mengubah akun dengan tingkat jabatan setara atau lebih tinggi.'; end if;
  update public.profiles set account_status=p_status,
    suspended_at=case when p_status='suspended' then now() else null end,
    suspended_by=case when p_status='suspended' then auth.uid() else null end,
    approval_notes=coalesce(p_notes,approval_notes) where id=p_user_id;
  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'account.'||p_status,jsonb_build_object('previous_status',v_old,'notes',p_notes));
end;
$$;
revoke all on function public.set_cms_account_status(uuid,text,text) from public;
grant execute on function public.set_cms_account_status(uuid,text,text) to authenticated;

-- Assignment management: Trip Manager/Operator with trips.manage can assign team members.
drop policy if exists "Authorized users read trip assignments" on public.cms_trip_assignments;
create policy "Authorized users read trip assignments" on public.cms_trip_assignments
for select to authenticated using (
  public.current_user_is_owner()
  or public.current_user_has_permission('trips.manage')
  or profile_id=auth.uid()
);
drop policy if exists "Trip managers manage assignments" on public.cms_trip_assignments;
create policy "Trip managers manage assignments" on public.cms_trip_assignments
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
);
grant select,insert,update,delete on public.cms_trip_assignments to authenticated;

-- Rebuild operational policies without permissive legacy role-wide access.
drop policy if exists "Admin and Operator manage trips" on public.trip_schedules;
drop policy if exists "Public reads published trips" on public.trip_schedules;
create policy "Public reads published trips" on public.trip_schedules
for select to anon,authenticated using (
  status='published' or public.current_user_is_owner()
  or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(id)
);
create policy "Authorized users manage trips" on public.trip_schedules
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
);

drop policy if exists "Admin and Operator manage trip destination links" on public.trip_schedule_destinations;
drop policy if exists "Public reads published trip destination links" on public.trip_schedule_destinations;
create policy "Public reads published trip destination links" on public.trip_schedule_destinations
for select to anon,authenticated using (
  exists(select 1 from public.trip_schedules t where t.id=trip_schedule_id and t.status='published')
  or public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
create policy "Authorized users manage trip destination links" on public.trip_schedule_destinations
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
);

-- Booking visibility is restricted to trips assigned to the current member unless
-- their role explicitly grants global bookings.read/manage through trip operations.
drop policy if exists "Admin and Operator read bookings" on public.bookings;
drop policy if exists "Admin manages bookings" on public.bookings;
drop policy if exists "Operator updates booking workflow" on public.bookings;
create policy "Authorized users read assigned bookings" on public.bookings
for select to authenticated using (
  public.current_user_is_owner()
  or (public.current_user_has_permission('bookings.read_assigned') and public.current_user_assigned_to_trip(trip_schedule_id))
  or (public.current_user_has_permission('bookings.manage') and public.current_user_has_permission('trips.manage'))
);
create policy "Authorized users update assigned bookings" on public.bookings
for update to authenticated using (
  public.current_user_is_owner()
  or (public.current_user_has_permission('bookings.manage') and (
    public.current_user_has_permission('trips.manage') or public.current_user_assigned_to_trip(trip_schedule_id)
  ))
) with check (
  public.current_user_is_owner()
  or (public.current_user_has_permission('bookings.manage') and (
    public.current_user_has_permission('trips.manage') or public.current_user_assigned_to_trip(trip_schedule_id)
  ))
);
create policy "Authorized users insert bookings" on public.bookings
for insert to authenticated with check (public.current_user_is_owner() or public.current_user_has_permission('bookings.manage') and public.current_user_has_permission('trips.manage'));
create or replace function public.guard_scoped_booking_update()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not public.current_user_is_owner()
     and not public.current_user_has_permission('trips.manage') then
    if (to_jsonb(new)-array['booking_status','internal_notes','updated_at'])
      is distinct from (to_jsonb(old)-array['booking_status','internal_notes','updated_at']) then
      raise exception 'Anggota tim hanya boleh mengubah status booking dan catatan internal.';
    end if;
    if new.trip_schedule_id is distinct from old.trip_schedule_id then
      raise exception 'Trip pada booking tidak dapat diubah.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_operator_booking_update on public.bookings;
drop trigger if exists guard_scoped_booking_update on public.bookings;
create trigger guard_scoped_booking_update before update on public.bookings
for each row execute function public.guard_scoped_booking_update();

-- Participant access inherits the booking's trip scope.
drop policy if exists "Admin and Operator read participants" on public.participants;
drop policy if exists "Admin manages participants" on public.participants;
create policy "Authorized users read assigned participants" on public.participants
for select to authenticated using (
  public.current_user_is_owner() or exists (
    select 1 from public.bookings b where b.id=booking_id and (
      public.current_user_assigned_to_trip(b.trip_schedule_id)
      or (public.current_user_has_permission('trips.manage') and public.current_user_has_permission('participants.read_assigned'))
    )
  )
);
create policy "Authorized users manage assigned participants" on public.participants
for all to authenticated using (
  public.current_user_is_owner() or exists (
    select 1 from public.bookings b where b.id=booking_id and
    (public.current_user_has_permission('trips.manage') or public.current_user_assigned_to_trip(b.trip_schedule_id))
    and public.current_user_has_permission('participants.read_assigned')
  )
) with check (
  public.current_user_is_owner() or exists (
    select 1 from public.bookings b where b.id=booking_id and
    (public.current_user_has_permission('trips.manage') or public.current_user_assigned_to_trip(b.trip_schedule_id))
    and public.current_user_has_permission('participants.read_assigned')
  )
);

-- Payments: read permission is scoped; verification requires explicit payments.verify.
drop policy if exists "Admin and Operator read payments" on public.payments;
drop policy if exists "Admin manages payments" on public.payments;
create policy "Authorized users read assigned payments" on public.payments
for select to authenticated using (
  public.current_user_is_owner() or (
    public.current_user_has_permission('payments.read') and exists (
      select 1 from public.bookings b where b.id=booking_id and (
        public.current_user_assigned_to_trip(b.trip_schedule_id)
        or public.current_user_has_permission('trips.manage')
      )
    )
  )
);
create policy "Authorized users verify payments" on public.payments
for update to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('payments.verify')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('payments.verify')
);

-- Website, programs and journal remain permission-based rather than role-name based.
drop policy if exists "Admin and Editor manage site content" on public.site_content;
create policy "Authorized users manage site content" on public.site_content
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('website.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('website.manage')
);
drop policy if exists "Admin and Editor manage programs" on public.programs;
create policy "Authorized users manage programs" on public.programs
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('programs.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('programs.manage')
);
drop policy if exists "Admin and Editor manage articles" on public.articles;
create policy "Authorized users manage articles" on public.articles
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('journal.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('journal.manage')
);

-- Audit log can be read only by roles with audit.read (Owner always has full access).
drop policy if exists "Owner reads CMS audit log" on public.cms_audit_log;
create policy "Authorized users read CMS audit log" on public.cms_audit_log
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('audit.read')
);

grant execute on function public.current_user_is_owner() to authenticated;
grant execute on function public.current_user_has_permission(text) to authenticated;
grant execute on function public.current_user_assigned_to_trip(uuid) to authenticated;
