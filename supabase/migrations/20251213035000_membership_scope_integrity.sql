-- Enforce membership.business_id matches branch.business_id

alter table public.branches
  add constraint branches_id_business_unique unique (id, business_id);

alter table public.memberships
  add constraint memberships_branch_business_fkey
    foreign key (branch_id, business_id)
    references public.branches (id, business_id)
    on delete restrict;