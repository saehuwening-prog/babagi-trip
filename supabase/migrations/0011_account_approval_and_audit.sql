-- BABAGI CMS account approval and audit trail v1.0
-- Run after 0010_organization_access_management.sql.

create table if not exists public.cms_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  action_key text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists cms_audit_log_created_idx on public.cms_audit_log(created_at desc);
create index if not exists cms_audit_log_target_idx on public.cms_audit_log(target_user_id);
alter table public.cms_audit_log enable row level security;
drop policy if exists "Owner reads CMS audit log" on public.cms_audit_log;
create policy "Owner reads CMS audit log" on public.cms_audit_log
for select to authenticated using (public.current_user_is_admin());
grant select on public.cms_audit_log to authenticated;

create or replace function public.review_cms_registration(
  p_user_id uuid,
  p_decision text,
  p_role_key text default 'editor',
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.app_role;
  v_role_id uuid;
  v_old_status text;
begin
  if not public.current_user_is_admin() then
    raise exception 'Hanya Owner/Admin yang dapat meninjau pendaftaran saat ini.';
  end if;
  if p_decision not in ('approve','reject') then
    raise exception 'Keputusan tidak valid.';
  end if;
  if p_role_key not in ('owner','editor','operator_trip') then
    raise exception 'Role ini belum didukung oleh kebijakan akses CMS aktif.';
  end if;
  select account_status into v_old_status
  from public.profiles where id = p_user_id for update;
  if not found then raise exception 'Profil pengguna tidak ditemukan.'; end if;
  if v_old_status <> 'pending' then raise exception 'Akun ini bukan pendaftaran yang menunggu persetujuan.'; end if;

  if p_decision = 'approve' then
    v_role := case p_role_key
      when 'owner' then 'admin'::public.app_role
      when 'editor' then 'editor'::public.app_role
      when 'operator_trip' then 'operator_trip'::public.app_role
    end;
    select id into v_role_id from public.cms_roles where role_key = p_role_key and is_active = true;
    update public.profiles
      set account_status='active', role=v_role, primary_role_id=v_role_id,
          approved_by=auth.uid(), approved_at=now(), approval_notes=p_notes
      where id=p_user_id;
  else
    update public.profiles
      set account_status='rejected', approved_by=auth.uid(),
          approved_at=now(), approval_notes=p_notes
      where id=p_user_id;
  end if;

  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'registration.'||p_decision,
    jsonb_build_object('role_key',case when p_decision='approve' then p_role_key else null end,'notes',p_notes));
end;
$$;
revoke all on function public.review_cms_registration(uuid,text,text,text) from public;
grant execute on function public.review_cms_registration(uuid,text,text,text) to authenticated;

create or replace function public.set_cms_account_status(
  p_user_id uuid,
  p_status text,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_old text;
begin
  if not public.current_user_is_admin() then raise exception 'Hanya Owner/Admin yang dapat mengubah status akun.'; end if;
  if p_status not in ('active','suspended') then raise exception 'Status akun tidak valid.'; end if;
  select account_status into v_old from public.profiles where id=p_user_id for update;
  if not found then raise exception 'Profil pengguna tidak ditemukan.'; end if;
  if p_user_id = auth.uid() and p_status='suspended' then raise exception 'Anda tidak dapat menonaktifkan akun sendiri.'; end if;
  update public.profiles set account_status=p_status,
    suspended_at=case when p_status='suspended' then now() else null end,
    suspended_by=case when p_status='suspended' then auth.uid() else null end,
    approval_notes=coalesce(p_notes,approval_notes)
    where id=p_user_id;
  insert into public.cms_audit_log(actor_id,target_user_id,action_key,details)
  values(auth.uid(),p_user_id,'account.'||p_status,jsonb_build_object('previous_status',v_old,'notes',p_notes));
end;
$$;
revoke all on function public.set_cms_account_status(uuid,text,text) from public;
grant execute on function public.set_cms_account_status(uuid,text,text) to authenticated;
