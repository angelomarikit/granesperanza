-- M4: Scope helpers and default-deny RLS

alter table public.organizations enable row level security;
alter table public.businesses enable row level security;
alter table public.branches enable row level security;
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.capabilities enable row level security;
alter table public.role_capabilities enable row level security;
alter table public.memberships enable row level security;

revoke all on public.organizations from public;
revoke all on public.businesses from public;
revoke all on public.branches from public;
revoke all on public.profiles from public;
revoke all on public.roles from public;
revoke all on public.capabilities from public;
revoke all on public.role_capabilities from public;
revoke all on public.memberships from public;

grant select on public.organizations to authenticated;
grant select on public.businesses to authenticated;
grant select on public.branches to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.roles to authenticated;
grant select on public.capabilities to authenticated;
grant select on public.role_capabilities to authenticated;
grant select on public.memberships to authenticated;

create or replace function public.has_org_wide_access(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    join public.roles r on r.id = m.role_id
    where m.user_id = auth.uid()
      and m.organization_id = p_organization_id
      and m.status = 'active'
      and r.code = 'owner'
  );
$$;

create or replace function public.can_access_branch(p_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.branches b
    where b.id = p_branch_id
      and (
        public.has_org_wide_access(b.organization_id)
        or exists (
          select 1
          from public.memberships m
          where m.user_id = auth.uid()
            and m.branch_id = b.id
            and m.status = 'active'
        )
      )
  );
$$;

create or replace function public.has_capability(p_capability_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    join public.role_capabilities rc on rc.role_id = m.role_id
    where m.user_id = auth.uid()
      and m.status = 'active'
      and rc.capability_code = p_capability_code
  );
$$;

grant execute on function public.has_org_wide_access(uuid) to authenticated;
grant execute on function public.can_access_branch(uuid) to authenticated;
grant execute on function public.has_capability(text) to authenticated;

-- Organizations
create policy organizations_select_member on public.organizations
  for select to authenticated
  using (
    public.has_org_wide_access(id)
    or exists (
      select 1 from public.memberships m
      where m.organization_id = organizations.id
        and m.user_id = auth.uid()
        and m.status = 'active'
    )
  );

-- Businesses
create policy businesses_select_scoped on public.businesses
  for select to authenticated
  using (
    public.has_org_wide_access(organization_id)
    or exists (
      select 1 from public.memberships m
      where m.organization_id = businesses.organization_id
        and m.business_id = businesses.id
        and m.user_id = auth.uid()
        and m.status = 'active'
    )
  );

-- Branches
create policy branches_select_scoped on public.branches
  for select to authenticated
  using (public.can_access_branch(id));

-- Profiles
create policy profiles_select_self_or_owner on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.has_org_wide_access(organization_id)
  );

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Roles / capabilities catalog (read-only for authenticated)
create policy roles_select_authenticated on public.roles
  for select to authenticated using (true);

create policy capabilities_select_authenticated on public.capabilities
  for select to authenticated using (true);

create policy role_capabilities_select_authenticated on public.role_capabilities
  for select to authenticated using (true);

-- Memberships
create policy memberships_select_scoped on public.memberships
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.has_org_wide_access(organization_id)
    or (
      public.has_capability('admin.staff.manage')
      and public.can_access_branch(branch_id)
    )
  );