-- BABAGI RBAC: add Operator Trip role enum value.
-- Run this migration by itself, then run 0009 in a separate SQL Editor execution.
alter type public.app_role add value if not exists 'operator_trip';
