begin;
select plan(5);

select tests.create_supabase_user('salon_main_staff', 'main-staff@example.com');
select tests.create_supabase_user('salon_sm_staff', 'sm-staff@example.com');

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id)
values (
  tests.get_supabase_uid('salon_main_staff'),
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222201',
  '33333333-3333-4333-8333-333333333301',
  '44444444-4444-4444-8444-444444444403'
);

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id)
values (
  tests.get_supabase_uid('salon_sm_staff'),
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222201',
  '33333333-3333-4333-8333-333333333302',
  '44444444-4444-4444-8444-444444444403'
);

select tests.authenticate_as('main-staff@example.com');
select results_eq(
  $$ select count(*)::int from public.branches $$,
  ARRAY[1],
  'salon main staff sees exactly one branch'
);
select isnt_empty(
  $$ select 1 from public.branches where id = '33333333-3333-4333-8333-333333333301'::uuid $$,
  'salon main staff can read salon main branch'
);
select is_empty(
  $$ select 1 from public.branches where id = '33333333-3333-4333-8333-333333333302'::uuid $$,
  'salon main staff cannot read salon sm branch'
);

select tests.authenticate_as('sm-staff@example.com');
select is_empty(
  $$ select 1 from public.branches where id = '33333333-3333-4333-8333-333333333301'::uuid $$,
  'salon sm staff cannot read salon main branch'
);

select tests.clear_authentication();

select * from finish();
rollback;