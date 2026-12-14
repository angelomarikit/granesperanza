begin;
select plan(3);

set local role anon;

select lives_ok(
  $$ select public.public_branch_directory() $$,
  'anon can call public_branch_directory'
);

select isnt(
  public.public_branch_directory(),
  '[]'::jsonb,
  'branch directory returns seed branches'
);

select lives_ok(
  $$ select public.public_list_services('salon_main') $$,
  'anon can list salon services'
);

select * from finish();
rollback;