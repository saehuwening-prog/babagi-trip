-- BABAGI Trip Operations Workspace v1
-- Run after 0014_trip_operations_directory.sql.

create table if not exists public.trip_operations (
  trip_schedule_id uuid primary key references public.trip_schedules(id) on delete cascade,
  operational_status text not null default 'persiapan'
    check (operational_status in ('persiapan','siap_berangkat','berlangsung','selesai')),
  readiness_notes text,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.trip_checklist_items (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete cascade,
  item_label text not null,
  category text not null default 'operasional',
  is_required boolean not null default true,
  is_completed boolean not null default false,
  completed_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(trip_schedule_id,item_label)
);

create table if not exists public.trip_leader_notes (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null references public.trip_schedules(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  note_type text not null default 'operasional'
    check(note_type in ('operasional','peserta','insiden','vendor','transportasi')),
  note_text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_post_reports (
  id uuid primary key default gen_random_uuid(),
  trip_schedule_id uuid not null unique references public.trip_schedules(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  actual_participant_count integer not null default 0 check(actual_participant_count>=0),
  summary text,
  highlights text,
  issues text,
  recommendations text,
  vendor_evaluation text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trip_checklist_trip_idx on public.trip_checklist_items(trip_schedule_id,sort_order);
create index if not exists trip_notes_trip_idx on public.trip_leader_notes(trip_schedule_id,created_at desc);

alter table public.trip_operations enable row level security;
alter table public.trip_checklist_items enable row level security;
alter table public.trip_leader_notes enable row level security;
alter table public.trip_post_reports enable row level security;

drop policy if exists "Trip operations read scoped" on public.trip_operations;
create policy "Trip operations read scoped" on public.trip_operations
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
drop policy if exists "Trip operations manage scoped" on public.trip_operations;
create policy "Trip operations manage scoped" on public.trip_operations
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
);

drop policy if exists "Trip checklist read scoped" on public.trip_checklist_items;
create policy "Trip checklist read scoped" on public.trip_checklist_items
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
drop policy if exists "Trip checklist update scoped" on public.trip_checklist_items;
create policy "Trip checklist update scoped" on public.trip_checklist_items
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or (public.current_user_assigned_to_trip(trip_schedule_id) and public.current_user_has_permission('trips.read_assigned'))
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or (public.current_user_assigned_to_trip(trip_schedule_id) and public.current_user_has_permission('trips.read_assigned'))
);

drop policy if exists "Trip notes read scoped" on public.trip_leader_notes;
create policy "Trip notes read scoped" on public.trip_leader_notes
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
drop policy if exists "Trip notes insert scoped" on public.trip_leader_notes;
create policy "Trip notes insert scoped" on public.trip_leader_notes
for insert to authenticated with check (
  author_id=auth.uid() and (
    public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
    or public.current_user_assigned_to_trip(trip_schedule_id)
  )
);
drop policy if exists "Trip notes delete scoped" on public.trip_leader_notes;
create policy "Trip notes delete scoped" on public.trip_leader_notes
for delete to authenticated using (
  public.current_user_is_owner() or (author_id=auth.uid() and public.current_user_has_permission('trips.manage'))
);

drop policy if exists "Trip reports read scoped" on public.trip_post_reports;
create policy "Trip reports read scoped" on public.trip_post_reports
for select to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or public.current_user_assigned_to_trip(trip_schedule_id)
);
drop policy if exists "Trip reports write scoped" on public.trip_post_reports;
create policy "Trip reports write scoped" on public.trip_post_reports
for all to authenticated using (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or (author_id=auth.uid() and public.current_user_assigned_to_trip(trip_schedule_id))
) with check (
  public.current_user_is_owner() or public.current_user_has_permission('trips.manage')
  or (author_id=auth.uid() and public.current_user_assigned_to_trip(trip_schedule_id))
);

grant select,insert,update,delete on public.trip_operations to authenticated;
grant select,insert,update,delete on public.trip_checklist_items to authenticated;
grant select,insert,delete on public.trip_leader_notes to authenticated;
grant select,insert,update,delete on public.trip_post_reports to authenticated;

-- Seed standard readiness checklist for each existing trip. Re-running is safe.
insert into public.trip_checklist_items(trip_schedule_id,item_label,category,sort_order) 
select t.id,x.item_label,x.category,x.sort_order
from public.trip_schedules t
cross join (values
 ('Konfirmasi vendor dan layanan','vendor',10),
 ('Transportasi dan titik kumpul terkonfirmasi','transportasi',20),
 ('Tim Trip Leader dan Teman Perjalanan ditugaskan','tim',30),
 ('Manifest peserta diperiksa','peserta',40),
 ('Pembayaran dan booking fee diperiksa','keuangan',50),
 ('Perlengkapan dan kebutuhan perjalanan siap','perlengkapan',60),
 ('Informasi keberangkatan dikirim ke peserta','komunikasi',70),
 ('Kontak darurat dan mitigasi risiko siap','keselamatan',80)
) as x(item_label,category,sort_order)
on conflict(trip_schedule_id,item_label) do nothing;

insert into public.trip_operations(trip_schedule_id)
select id from public.trip_schedules
on conflict(trip_schedule_id) do nothing;
