-- M19: Phase 4 RLS

alter table public.appointments enable row level security;
alter table public.service_completions enable row level security;
alter table public.commission_lines enable row level security;
alter table public.event_inquiries enable row level security;
alter table public.event_quotes enable row level security;
alter table public.event_reservations enable row level security;
alter table public.room_types enable row level security;
alter table public.hotel_rooms enable row level security;
alter table public.hotel_stays enable row level security;
alter table public.housekeeping_tasks enable row level security;

grant select on public.appointments to authenticated;
grant select on public.service_completions to authenticated;
grant select on public.commission_lines to authenticated;
grant select on public.event_inquiries to authenticated;
grant select on public.event_quotes to authenticated;
grant select on public.event_reservations to authenticated;
grant select, insert, update on public.room_types to authenticated;
grant select, insert, update on public.hotel_rooms to authenticated;
grant select on public.hotel_stays to authenticated;
grant select, update on public.housekeeping_tasks to authenticated;

create policy appointments_select_branch on public.appointments
  for select to authenticated using (public.can_access_branch(branch_id));

create policy appointments_manage on public.appointments
  for all to authenticated
  using (public.can_access_branch(branch_id) and public.has_capability('module.calendar.manage'))
  with check (public.can_access_branch(branch_id) and public.has_capability('module.calendar.manage'));

create policy service_completions_select on public.service_completions
  for select to authenticated using (public.can_access_branch(branch_id));

create policy commission_select on public.commission_lines
  for select to authenticated using (public.can_access_branch(branch_id));

create policy event_inquiries_select on public.event_inquiries
  for select to authenticated using (public.can_access_branch(branch_id));

create policy event_inquiries_manage on public.event_inquiries
  for all to authenticated
  using (public.can_access_branch(branch_id) and public.has_capability('module.calendar.manage'))
  with check (public.can_access_branch(branch_id) and public.has_capability('module.calendar.manage'));

create policy event_quotes_select on public.event_quotes
  for select to authenticated using (public.can_access_branch(branch_id));

create policy event_reservations_select on public.event_reservations
  for select to authenticated using (public.can_access_branch(branch_id));

create policy room_types_branch on public.room_types
  for all to authenticated
  using (public.can_access_branch(branch_id) and public.has_capability('module.catalog.manage'))
  with check (public.can_access_branch(branch_id) and public.has_capability('module.catalog.manage'));

create policy hotel_rooms_branch on public.hotel_rooms
  for all to authenticated
  using (public.can_access_branch(branch_id) and public.has_capability('module.catalog.manage'))
  with check (public.can_access_branch(branch_id) and public.has_capability('module.catalog.manage'));

create policy hotel_stays_select on public.hotel_stays
  for select to authenticated using (public.can_access_branch(branch_id));

create policy housekeeping_branch on public.housekeeping_tasks
  for all to authenticated
  using (public.can_access_branch(branch_id) and public.has_capability('module.calendar.manage'))
  with check (public.can_access_branch(branch_id) and public.has_capability('module.calendar.manage'));