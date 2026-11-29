-- BABAGI CMS RLS hardening follow-up v1.0
-- Run after 0012. Removes broad profile writes and narrows participant/payment mutations.

-- Never allow browser clients to update arbitrary profile columns through a table policy.
-- Profile status, role, approval and hierarchy changes must go through audited SECURITY DEFINER RPCs.
drop policy if exists "Authorized managers update profiles" on public.profiles;
revoke update on public.profiles from authenticated;

-- Trip Leaders and Companions receive read-only participant access for assigned trips.
drop policy if exists "Authorized users manage assigned participants" on public.participants;
create policy "Trip operations manage participants" on public.participants
for all to authenticated using (
  public.current_user_is_owner()
  or (public.current_user_has_permission('trips.manage') and public.current_user_has_permission('participants.read_assigned'))
) with check (
  public.current_user_is_owner()
  or (public.current_user_has_permission('trips.manage') and public.current_user_has_permission('participants.read_assigned'))
);

-- Payment updates are limited to verification metadata; amount, booking, type and proof cannot be altered.
create or replace function public.guard_payment_verification_update()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not public.current_user_is_owner() then
    if not public.current_user_has_permission('payments.verify') then
      raise exception 'Anda tidak memiliki izin verifikasi pembayaran.';
    end if;
    if (to_jsonb(new)-array['verified_by','verified_at','verification_notes'])
      is distinct from (to_jsonb(old)-array['verified_by','verified_at','verification_notes']) then
      raise exception 'Akun verifikator hanya boleh mengubah metadata verifikasi pembayaran.';
    end if;
    if new.verified_by is distinct from auth.uid() then
      raise exception 'verified_by harus sesuai dengan pengguna yang sedang masuk.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_payment_verification_update on public.payments;
create trigger guard_payment_verification_update before update on public.payments
for each row execute function public.guard_payment_verification_update();

-- Prevent assignment records for inactive users or mismatched organizational roles.
create or replace function public.guard_cms_trip_assignment()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_role_key text; v_status text;
begin
  select r.role_key,p.account_status into v_role_key,v_status
  from public.profiles p left join public.cms_roles r on r.id=p.primary_role_id
  where p.id=new.profile_id;
  if not found or v_status <> 'active' then
    raise exception 'Hanya anggota aktif yang dapat ditugaskan ke trip.';
  end if;
  if v_role_key is distinct from new.assignment_role then
    raise exception 'Jabatan anggota tidak sesuai dengan jenis penugasan.';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_cms_trip_assignment on public.cms_trip_assignments;
create trigger guard_cms_trip_assignment before insert or update on public.cms_trip_assignments
for each row execute function public.guard_cms_trip_assignment();

-- Prevent deleting the last active Owner account through account-status RPC.
create or replace function public.set_cms_account_status(p_user_id uuid,p_status text,p_notes text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_old text; v_owner_count integer;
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
  if p_status='suspended' and exists (
    select 1 from public.profiles t join public.cms_roles r on r.id=t.primary_role_id
    where t.id=p_user_id and r.role_key='owner'
  ) then
    select count(*) into v_owner_count from public.profiles t join public.cms_roles r on r.id=t.primary_role_id
      where r.role_key='owner' and t.account_status='active' and t.id<>p_user_id;
    if v_owner_count=0 then raise exception 'Tidak dapat menonaktifkan Owner aktif terakhir.'; end if;
  end if;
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
