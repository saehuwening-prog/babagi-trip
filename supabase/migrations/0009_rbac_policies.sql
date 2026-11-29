-- BABAGI CMS RBAC policies and role-aware access controls.
-- IMPORTANT: run only after 0008_rbac_roles_and_policies.sql has committed successfully.
-- BABAGI CMS RBAC v1
-- Roles: admin, editor, operator_trip.
-- Replaces broad admin/editor policies with role-scoped permissions.



create or replace function public.current_user_role()
returns text
language sql stable security definer
set search_path = public
as $$
  select role::text from public.profiles where id = auth.uid()
$$;

create or replace function public.current_user_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.current_user_can_edit_content()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() in ('admin', 'editor'), false);
$$;

create or replace function public.current_user_can_operate_trips()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.current_user_role() in ('admin', 'operator_trip'), false);
$$;

-- Remove existing policies from the protected tables so old broad policies
-- cannot remain permissive alongside the new role rules.
do $$
declare p record;
begin
  for p in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any(array[
        'profiles','programs','destinations','trip_schedules',
        'trip_schedule_destinations','articles','bookings',
        'participants','payments','site_settings','site_content',
        'rent_vehicles'
      ])
  loop
    execute format('drop policy if exists %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- Profiles: users can read themselves; only Admin can list/change roles.
create policy "Profiles read own or admin" on public.profiles
for select to authenticated
using (id = auth.uid() or public.current_user_is_admin());

create policy "Admin manages profiles" on public.profiles
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Public-facing catalog: published records remain public.
create policy "Public reads published programs" on public.programs
for select to anon, authenticated
using (status = 'published' or public.current_user_can_edit_content() or public.current_user_can_operate_trips());

create policy "Admin and Editor manage programs" on public.programs
for all to authenticated
using (public.current_user_can_edit_content())
with check (public.current_user_can_edit_content());

create policy "Public reads active destinations" on public.destinations
for select to anon, authenticated
using (is_active = true or public.current_user_can_edit_content() or public.current_user_can_operate_trips());

create policy "Admin and Editor manage destinations" on public.destinations
for all to authenticated
using (public.current_user_can_edit_content())
with check (public.current_user_can_edit_content());

create policy "Public reads published trips" on public.trip_schedules
for select to anon, authenticated
using (status = 'published' or public.current_user_can_edit_content() or public.current_user_can_operate_trips());

create policy "Admin and Operator manage trips" on public.trip_schedules
for all to authenticated
using (public.current_user_can_operate_trips())
with check (public.current_user_can_operate_trips());

create policy "Public reads published trip destination links" on public.trip_schedule_destinations
for select to anon, authenticated
using (
  exists (select 1 from public.trip_schedules t where t.id = trip_schedule_id and t.status = 'published')
  or public.current_user_can_edit_content()
  or public.current_user_can_operate_trips()
);

create policy "Admin and Operator manage trip destination links" on public.trip_schedule_destinations
for all to authenticated
using (public.current_user_can_operate_trips())
with check (public.current_user_can_operate_trips());

create policy "Public reads published articles" on public.articles
for select to anon, authenticated
using (status = 'published' or public.current_user_can_edit_content());

create policy "Admin and Editor manage articles" on public.articles
for all to authenticated
using (public.current_user_can_edit_content())
with check (public.current_user_can_edit_content());

-- Booking and participant personal data: Admin and Operator can read.
-- Operator can update booking workflow fields only (enforced by trigger below).
create policy "Admin and Operator read bookings" on public.bookings
for select to authenticated
using (public.current_user_can_operate_trips());

create policy "Admin manages bookings" on public.bookings
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

create policy "Operator updates booking workflow" on public.bookings
for update to authenticated
using (public.current_user_role() = 'operator_trip')
with check (public.current_user_role() = 'operator_trip'::public.app_role);

create or replace function public.guard_operator_booking_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.current_user_role() = 'operator_trip'::public.app_role then
    if (to_jsonb(new) - array['booking_status','internal_notes','updated_at'])
       is distinct from
       (to_jsonb(old) - array['booking_status','internal_notes','updated_at']) then
      raise exception 'Operator Trip hanya boleh mengubah status booking dan catatan internal.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_operator_booking_update on public.bookings;
create trigger guard_operator_booking_update
before update on public.bookings
for each row execute function public.guard_operator_booking_update();

create policy "Admin and Operator read participants" on public.participants
for select to authenticated
using (public.current_user_can_operate_trips());

create policy "Admin manages participants" on public.participants
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Payment records are visible to Admin and Operator, but only Admin can
-- insert, update, delete, verify, or refund. A dedicated audited RPC can
-- be added later if Operator payment verification is required.
create policy "Admin and Operator read payments" on public.payments
for select to authenticated
using (public.current_user_can_operate_trips());

create policy "Admin manages payments" on public.payments
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Website content: Admin and Editor only.
create policy "Public reads published site content" on public.site_content
for select to anon, authenticated
using (status = 'published' or public.current_user_can_edit_content());

create policy "Admin and Editor manage site content" on public.site_content
for all to authenticated
using (public.current_user_can_edit_content())
with check (public.current_user_can_edit_content());

-- System settings remain Admin-only for writes.
create policy "Public reads public settings" on public.site_settings
for select to anon, authenticated
using (key like 'public.%' or public.current_user_is_admin());

create policy "Admin manages settings" on public.site_settings
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

-- Transport table may be installed by a separate schema migration.
do $$
begin
  if to_regclass('public.rent_vehicles') is not null then
    execute 'alter table public.rent_vehicles enable row level security';
    execute 'create policy "Admin and Operator read transport" on public.rent_vehicles for select to authenticated using (public.current_user_can_operate_trips())';
    execute 'create policy "Admin and Operator manage transport" on public.rent_vehicles for all to authenticated using (public.current_user_can_operate_trips()) with check (public.current_user_can_operate_trips())';
  end if;
end $$;

grant select on public.profiles to authenticated;
grant insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.programs, public.destinations,
  public.trip_schedules, public.trip_schedule_destinations, public.articles,
  public.bookings, public.participants, public.payments, public.site_content,
  public.site_settings to authenticated;

-- Storage: grant uploads only to the role-owned folders.
-- Existing public-read behavior for the bucket is intentionally unchanged.
drop policy if exists "Operator uploads trip media" on storage.objects;
create policy "Operator uploads trip media" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'babagi-media'
  and (storage.foldername(name))[1] = 'trip-covers'
  and public.current_user_role() = 'operator_trip'
);

drop policy if exists "Operator updates trip media" on storage.objects;
create policy "Operator updates trip media" on storage.objects
for update to authenticated
using (
  bucket_id = 'babagi-media'
  and (storage.foldername(name))[1] = 'trip-covers'
  and public.current_user_role() = 'operator_trip'
)
with check (
  bucket_id = 'babagi-media'
  and (storage.foldername(name))[1] = 'trip-covers'
  and public.current_user_role() = 'operator_trip'
);

drop policy if exists "Operator deletes trip media" on storage.objects;
create policy "Operator deletes trip media" on storage.objects
for delete to authenticated
using (
  bucket_id = 'babagi-media'
  and (storage.foldername(name))[1] = 'trip-covers'
  and public.current_user_role() = 'operator_trip'
);

-- Automatically create a least-privilege CMS profile for newly-created Auth users.
-- Admin can later assign Editor Konten or Operator Trip from the CMS team screen.
create or replace function public.handle_new_cms_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, 'user'), '@', 1)),
    'editor'::public.app_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_cms_profile on auth.users;
create trigger on_auth_user_created_cms_profile
after insert on auth.users
for each row execute function public.handle_new_cms_user();
