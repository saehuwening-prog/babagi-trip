-- BABAGI: explicit table privileges for server-side Edge Functions.
-- service_role bypasses RLS, but still requires SQL table privileges.
-- Keep browser roles and existing RLS policies unchanged.

grant usage on schema public to service_role;

grant select, insert, update
on table public.profiles
to service_role;

grant select
on table public.cms_roles
to service_role;

grant insert
on table public.cms_audit_log
to service_role;
