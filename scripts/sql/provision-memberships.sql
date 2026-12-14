-- Provision demo staff memberships (idempotent). Run via: npx supabase db query --linked --yes --file scripts/sql/provision-memberships.sql

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
values
  (
    '9fcde373-5653-47b7-9de1-43e3832667a0',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333301',
    '44444444-4444-4444-8444-444444444401',
    'active'
  )
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
values
  (
    'c5b73aa4-8bae-4f85-b5eb-0a3d9c68411f',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333301',
    '44444444-4444-4444-8444-444444444403',
    'active'
  ),
  (
    'c5b73aa4-8bae-4f85-b5eb-0a3d9c68411f',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333302',
    '44444444-4444-4444-8444-444444444403',
    'active'
  )
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
values
  (
    '324a4047-5c21-4c3e-9096-a39d252234e5',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222203',
    '33333333-3333-4333-8333-333333333304',
    '44444444-4444-4444-8444-444444444403',
    'active'
  )
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
values
  (
    '5c0e2458-1aea-40d7-b4de-8afd038a984b',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222202',
    '33333333-3333-4333-8333-333333333303',
    '44444444-4444-4444-8444-444444444403',
    'active'
  )
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';