-- BABAGI CMS Organization & Access Management v1.0
-- Dynamic roles, permission catalog, reporting hierarchy, and account approval.
-- Run after 0009_rbac_policies.sql.

create table if not exists public.cms_roles (
  id uuid primary key default gen_random_uuid(),
  role_key text not null unique,
  role_name text not null,
  description text,
  parent_role_id uuid references public.cms_roles(id) on delete set null,
  hierarchy_level integer not null default 0,
  is_system boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (role_key ~ '^[a-z][a-z0-9_]*$')
);

create table if not exists public.cms_permissions (
  id uuid primary key default gen_random_uuid(),
  permission_key text not null unique,
  module_key text not null,
  action_key text not null,
  description text,
  created_at timestamptz not null default now(),
  check (permission_key = module_key || '.' || action_key)
);

create table if not exists public.cms_role_permissions (
  role_id uuid not null references public.cms_roles(id) on delete cascade,
  permission_id uuid not null references public.cms_permissions(id) on delete cascade,
  allowed boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

alter table public.profiles
  add column if not exists account_status text not null default 'active',
  add column if not exists primary_role_id uuid references public.cms_roles(id) on delete set null,
  add column if not exists reports_to uuid references public.profiles(id) on delete set null,
  add column if not exists approved_by uuid references public.profiles(id) on delete set null,
  add column if not exists approved_at timestamptz,
  add column if not exists approval_notes text,
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_by uuid references public.profiles(id) on delete set null;

alter table public.profiles
  drop constraint if exists profiles_account_status_check;
alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('pending','active','rejected','suspended'));

create index if not exists profiles_account_status_idx on public.profiles(account_status);
create index if not exists profiles_primary_role_idx on public.profiles(primary_role_id);
create index if not exists profiles_reports_to_idx on public.profiles(reports_to);

-- Initial organizational roles. Parent links are intentionally configurable in CMS.
insert into public.cms_roles (role_key, role_name, description, hierarchy_level, is_system)
values
 ('owner','Owner','Pemegang kendali tertinggi BABAGI',100,true),
 ('trip_manager','Trip Manager','Mengelola operasional perjalanan dan tim trip',80,true),
 ('office_admin','Admin Office','Mengelola administrasi kantor dan pengguna sesuai izin',70,true),
 ('editor','Editor Konten','Mengelola konten website, program, dan Journal',50,true),
 ('operator_trip','Operator Trip','Mengelola jadwal, booking, peserta, dan transport',50,true),
 ('trip_leader','Trip Leader','Memimpin pelaksanaan trip yang ditugaskan',40,true),
 ('travel_companion','Teman Perjalanan','Mendukung pelaksanaan pengalaman peserta sesuai penugasan',30,true)
on conflict (role_key) do update set
 role_name = excluded.role_name,
 description = excluded.description;

-- Permission catalog; actual database RLS remains the enforcement boundary.
insert into public.cms_permissions (permission_key,module_key,action_key,description)
values
 ('users.read','users','read','Melihat daftar pengguna'),
 ('users.create','users','create','Membuat undangan atau akun pengguna'),
 ('users.approve','users','approve','Menyetujui atau menolak pendaftaran'),
 ('users.assign_role','users','assign_role','Menetapkan jabatan pengguna'),
 ('users.suspend','users','suspend','Menangguhkan akses pengguna'),
 ('roles.manage','roles','manage','Mengelola jabatan dan hirarki'),
 ('permissions.manage','permissions','manage','Mengatur izin per jabatan'),
 ('website.read','website','read','Melihat konten website'),
 ('website.manage','website','manage','Mengelola konten website'),
 ('programs.manage','programs','manage','Mengelola program'),
 ('journal.manage','journal','manage','Mengelola Journal'),
 ('trips.read_assigned','trips','read_assigned','Melihat trip yang ditugaskan'),
 ('trips.manage','trips','manage','Mengelola jadwal perjalanan'),
 ('bookings.read_assigned','bookings','read_assigned','Melihat booking pada trip yang ditugaskan'),
 ('bookings.manage','bookings','manage','Mengelola proses booking'),
 ('participants.read_assigned','participants','read_assigned','Melihat peserta pada trip yang ditugaskan'),
 ('transport.manage','transport','manage','Mengelola transportasi'),
 ('payments.read','payments','read','Melihat riwayat pembayaran'),
 ('payments.verify','payments','verify','Memverifikasi pembayaran'),
 ('audit.read','audit','read','Melihat riwayat aktivitas')
on conflict (permission_key) do nothing;

-- Seed baseline permission assignments. Owner is unrestricted at application/RLS layer.
insert into public.cms_role_permissions (role_id,permission_id,allowed)
select r.id,p.id,true
from public.cms_roles r
join public.cms_permissions p on
 (r.role_key='owner')
 or (r.role_key='trip_manager' and p.permission_key in
   ('users.read','trips.read_assigned','trips.manage','bookings.read_assigned','bookings.manage','participants.read_assigned','transport.manage','payments.read','audit.read'))
 or (r.role_key='office_admin' and p.permission_key in
   ('users.read','users.create','users.approve','users.assign_role','users.suspend','website.read','trips.read_assigned','bookings.read_assigned','payments.read'))
 or (r.role_key='editor' and p.permission_key in
   ('website.read','website.manage','programs.manage','journal.manage'))
 or (r.role_key='operator_trip' and p.permission_key in
   ('trips.read_assigned','trips.manage','bookings.read_assigned','bookings.manage','participants.read_assigned','transport.manage','payments.read'))
 or (r.role_key='trip_leader' and p.permission_key in
   ('trips.read_assigned','bookings.read_assigned','participants.read_assigned'))
 or (r.role_key='travel_companion' and p.permission_key in
   ('trips.read_assigned','participants.read_assigned'))
on conflict (role_id,permission_id) do update set allowed=true;

-- Attach the legacy profiles.role values to the new role catalog without changing
-- the existing enum column, preserving compatibility with the current CMS.
update public.profiles p
set primary_role_id = r.id
from public.cms_roles r
where p.primary_role_id is null
  and (
    (p.role::text = 'admin' and r.role_key = 'owner')
    or (p.role::text = 'editor' and r.role_key = 'editor')
    or (p.role::text = 'operator_trip' and r.role_key = 'operator_trip')
  );

-- Existing profiles are trusted and remain active. New registrations are pending.
create or replace function public.current_user_role()
returns text
language sql stable security definer
set search_path = public
as $$
  select role::text
  from public.profiles
  where id = auth.uid()
    and account_status = 'active'
$$;

create or replace function public.handle_new_cms_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, account_status)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, 'user'), '@', 1)),
    'editor'::public.app_role,
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_cms_profile on auth.users;
create trigger on_auth_user_created_cms_profile
after insert on auth.users
for each row execute function public.handle_new_cms_user();

-- Keep profile records private: users may read their own status; active Owner/Admin can list all.
drop policy if exists "Profiles read own or admin" on public.profiles;
create policy "Profiles read own or admin" on public.profiles
for select to authenticated
using (id = auth.uid() or public.current_user_is_admin());

-- Only active Admin can manage role catalog and permissions.
alter table public.cms_roles enable row level security;
alter table public.cms_permissions enable row level security;
alter table public.cms_role_permissions enable row level security;

drop policy if exists "Active users read role catalog" on public.cms_roles;
create policy "Active users read role catalog" on public.cms_roles
for select to authenticated
using (public.current_user_role() is not null);

drop policy if exists "Owner manages roles" on public.cms_roles;
create policy "Owner manages roles" on public.cms_roles
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

drop policy if exists "Active users read permission catalog" on public.cms_permissions;
create policy "Active users read permission catalog" on public.cms_permissions
for select to authenticated
using (public.current_user_role() is not null);

drop policy if exists "Owner manages permissions" on public.cms_permissions;
create policy "Owner manages permissions" on public.cms_permissions
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

drop policy if exists "Active users read role permissions" on public.cms_role_permissions;
create policy "Active users read role permissions" on public.cms_role_permissions
for select to authenticated
using (public.current_user_role() is not null);

drop policy if exists "Owner manages role permissions" on public.cms_role_permissions;
create policy "Owner manages role permissions" on public.cms_role_permissions
for all to authenticated
using (public.current_user_is_admin())
with check (public.current_user_is_admin());

grant select, insert, update, delete on public.cms_roles,
  public.cms_permissions, public.cms_role_permissions to authenticated;

-- Updated-at maintenance for role definitions.
drop trigger if exists cms_roles_updated_at on public.cms_roles;
create trigger cms_roles_updated_at before update on public.cms_roles
for each row execute function public.set_updated_at();
