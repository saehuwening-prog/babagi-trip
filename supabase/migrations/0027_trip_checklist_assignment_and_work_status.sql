alter table public.trip_checklist_items
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null,
  add column if not exists work_status text not null default 'belum_dimulai',
  add column if not exists started_at timestamptz,
  add column if not exists updated_by uuid references public.profiles(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter table public.trip_checklist_items
  drop constraint if exists trip_checklist_items_work_status_check;
alter table public.trip_checklist_items
  add constraint trip_checklist_items_work_status_check
  check (work_status in ('belum_dimulai','sedang_dikerjakan','selesai'));

update public.trip_checklist_items
set work_status = case when is_completed then 'selesai' else 'belum_dimulai' end,
    completed_at = case when is_completed then completed_at else null end;

create or replace function public.sync_trip_checklist_work_status()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.is_completed then
      new.work_status := 'selesai';
      new.completed_at := coalesce(new.completed_at, now());
      new.completed_by := coalesce(new.completed_by, auth.uid());
    else
      new.work_status := coalesce(new.work_status, 'belum_dimulai');
    end if;
  elsif new.work_status is distinct from old.work_status then
    if new.work_status = 'selesai' then
      new.is_completed := true;
      new.completed_at := coalesce(new.completed_at, now());
      new.completed_by := auth.uid();
    else
      new.is_completed := false;
      new.completed_at := null;
      new.completed_by := null;
    end if;
    if new.work_status = 'sedang_dikerjakan' then
      new.started_at := coalesce(new.started_at, now());
    end if;
  elsif new.is_completed is distinct from old.is_completed then
    new.work_status := case when new.is_completed then 'selesai' else 'belum_dimulai' end;
    new.completed_at := case when new.is_completed then coalesce(new.completed_at, now()) else null end;
    new.completed_by := case when new.is_completed then auth.uid() else null end;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_sync_trip_checklist_work_status on public.trip_checklist_items;
create trigger trg_sync_trip_checklist_work_status
before insert or update on public.trip_checklist_items
for each row execute function public.sync_trip_checklist_work_status();

create index if not exists idx_trip_checklist_assigned_to
  on public.trip_checklist_items(assigned_to)
  where assigned_to is not null;
