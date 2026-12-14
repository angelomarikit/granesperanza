begin;
select plan(1);

\set salon_main '33333333-3333-4333-8333-333333333301'

select ok(
  (public._branch_kpi_core(
    :'salon_main'::uuid,
    (timezone('utc', now()))::date,
    (timezone('utc', now()))::date,
    false
  )->>'net_sales_minor')::bigint >= 0,
  'net_sales_minor is non-negative for empty day'
);

select * from finish();
rollback;