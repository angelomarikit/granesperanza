-- Allow colleagues in the same branch to read basic profile rows (attendance / payroll UI)

create policy profiles_select_branch_colleagues on public.profiles
  for select to authenticated
  using (
    exists (
      select 1
      from public.memberships me
      join public.memberships them
        on them.branch_id = me.branch_id
       and them.status = 'active'
      where me.user_id = auth.uid()
        and me.status = 'active'
        and them.user_id = profiles.id
    )
  );