-- Idempotent memberships for demo staff (resolve user_id from auth.users by email).

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
select u.id,
  '11111111-1111-4111-8111-111111111111'::uuid,
  '22222222-2222-4222-8222-222222222201'::uuid,
  '33333333-3333-4333-8333-333333333301'::uuid,
  '44444444-4444-4444-8444-444444444401'::uuid,
  'active'
from auth.users u
where lower(u.email) = lower('admin@graneperanza.com')
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
select u.id,
  '11111111-1111-4111-8111-111111111111'::uuid,
  '22222222-2222-4222-8222-222222222201'::uuid,
  '33333333-3333-4333-8333-333333333301'::uuid,
  '44444444-4444-4444-8444-444444444403'::uuid,
  'active'
from auth.users u
where lower(u.email) = lower('salon@granesperanza.com')
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
select u.id,
  '11111111-1111-4111-8111-111111111111'::uuid,
  '22222222-2222-4222-8222-222222222201'::uuid,
  '33333333-3333-4333-8333-333333333302'::uuid,
  '44444444-4444-4444-8444-444444444403'::uuid,
  'active'
from auth.users u
where lower(u.email) = lower('salon@granesperanza.com')
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
select u.id,
  '11111111-1111-4111-8111-111111111111'::uuid,
  '22222222-2222-4222-8222-222222222203'::uuid,
  '33333333-3333-4333-8333-333333333304'::uuid,
  '44444444-4444-4444-8444-444444444403'::uuid,
  'active'
from auth.users u
where lower(u.email) = lower('hotel@granesperanza.com')
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
select u.id,
  '11111111-1111-4111-8111-111111111111'::uuid,
  '22222222-2222-4222-8222-222222222202'::uuid,
  '33333333-3333-4333-8333-333333333303'::uuid,
  '44444444-4444-4444-8444-444444444403'::uuid,
  'active'
from auth.users u
where lower(u.email) = lower('events@granesperanza.com')
on conflict (user_id, branch_id) do update set role_id = excluded.role_id, status = 'active';