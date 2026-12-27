-- M33: Optional private photos for POS sales, booking payments, and bookings.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pos-attachments', 'pos-attachments', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table public.pos_attachments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  sale_id uuid references public.sales(id) on delete restrict,
  account_id uuid references public.billing_accounts(id) on delete restrict,
  object_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  status text not null default 'pending' check (status in ('pending', 'ready', 'removed')),
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  removed_by uuid references auth.users(id) on delete set null,
  removed_at timestamptz,
  check (num_nonnulls(sale_id, account_id) = 1),
  foreign key (branch_id, organization_id) references public.branches(id, organization_id),
  foreign key (branch_id, business_id) references public.branches(id, business_id)
);
create index pos_attachments_sale_idx on public.pos_attachments(sale_id);
create index pos_attachments_account_idx on public.pos_attachments(account_id);

create or replace function public._can_view_pos_photos(p_branch_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.branch_has_capability(p_branch_id, 'module.pos.use')
      or public.branch_has_capability(p_branch_id, 'reports.branch');
$$;

-- Resolve a sale and its booking to the same attachment group.
create or replace function public._attachment_group(p_type text, p_id uuid)
returns table (sale_id uuid, account_id uuid)
language plpgsql stable security definer set search_path = public
as $$
declare t jsonb;
begin
  t := public._billing_target(p_type, p_id);
  if t is null then return; end if;
  sale_id := (t ->> 'sale_id')::uuid;
  account_id := (t ->> 'account_id')::uuid;
  return next;
end;
$$;

create or replace function public.prepare_pos_attachment(
  p_type text,
  p_id uuid,
  p_mime_type text,
  p_size_bytes integer
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  t jsonb;
  g record;
  v_id uuid := gen_random_uuid();
  v_path text;
  v_count integer;
  v_account uuid;
begin
  t := public._lock_billing_target(p_type, p_id);
  perform public._require_branch_capability((t ->> 'branch_id')::uuid, 'module.pos.use');

  if p_mime_type is null or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp') then
    raise exception 'choose a JPEG, PNG, or WebP photo';
  end if;
  if p_size_bytes is null or p_size_bytes < 1 or p_size_bytes > 5242880 then
    raise exception 'photo must be 5 MB or smaller';
  end if;

  -- Serialize attachment reservations for linked sales and bookings.
  perform pg_advisory_xact_lock(hashtext('attachments:' || coalesce(
    (select coalesce(b.id::text, '') from public.billing_accounts b
      where b.id = (t ->> 'account_id')::uuid),
    p_type || ':' || p_id::text)));

  select * into g from public._attachment_group(p_type, p_id);
  select count(*) into v_count from public.pos_attachments a
  where a.status <> 'removed'
    and ((g.sale_id is not null and a.sale_id = g.sale_id)
      or (g.account_id is not null and a.account_id = g.account_id))
    and (a.status = 'ready' or a.created_at > now() - interval '1 hour');
  if v_count >= 3 then raise exception 'a maximum of 3 photos can be attached'; end if;

  if p_type <> 'sale' then
    v_account := (public._ensure_billing_account(p_type, p_id)).id;
  end if;

  v_path := (t ->> 'organization_id') || '/' || (t ->> 'branch_id') || '/' || v_id::text
    || case p_mime_type when 'image/png' then '.png' when 'image/webp' then '.webp' else '.jpg' end;

  insert into public.pos_attachments (
    id, organization_id, business_id, branch_id, sale_id, account_id,
    object_path, mime_type, size_bytes, uploaded_by
  ) values (
    v_id, (t ->> 'organization_id')::uuid, (t ->> 'business_id')::uuid,
    (t ->> 'branch_id')::uuid,
    case when p_type = 'sale' then p_id end,
    v_account, v_path, p_mime_type, p_size_bytes, auth.uid()
  );
  return jsonb_build_object('id', v_id, 'object_path', v_path);
end;
$$;

create or replace function public.complete_pos_attachment(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  a public.pos_attachments;
  o storage.objects;
begin
  select * into a from public.pos_attachments where id = p_id for update;
  if not found then raise exception 'photo not found'; end if;
  perform public._require_branch_capability(a.branch_id, 'module.pos.use');
  if a.uploaded_by is distinct from auth.uid() then raise exception 'permission denied'; end if;
  if a.status = 'ready' then return; end if;
  if a.status <> 'ready' and a.status <> 'pending' then raise exception 'photo was removed'; end if;

  select * into o from storage.objects
  where bucket_id = 'pos-attachments' and name = a.object_path;
  if not found then raise exception 'photo upload was not found'; end if;
  if coalesce((o.metadata ->> 'size')::bigint, -1) <> a.size_bytes
     or coalesce(o.metadata ->> 'mimetype', '') <> a.mime_type then
    raise exception 'uploaded photo does not match the selected file';
  end if;

  update public.pos_attachments set status = 'ready' where id = a.id;
  perform public.write_audit_log(a.organization_id, a.branch_id,
    'pos.photo.attach', 'pos_attachment', a.id,
    jsonb_build_object('sale_id', a.sale_id, 'account_id', a.account_id));
end;
$$;

create or replace function public.list_pos_attachments(p_type text, p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  t jsonb;
  g record;
begin
  t := public._billing_target(p_type, p_id);
  if t is null or not public._can_view_pos_photos((t ->> 'branch_id')::uuid) then
    raise exception 'permission denied';
  end if;
  select * into g from public._attachment_group(p_type, p_id);
  return jsonb_build_object(
    'can_upload', public.branch_has_capability((t ->> 'branch_id')::uuid, 'module.pos.use'),
    'can_remove', public._branch_is_manager((t ->> 'branch_id')::uuid),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'object_path', a.object_path, 'mime_type', a.mime_type,
        'created_at', a.created_at, 'status', a.status
      ) order by a.created_at)
      from public.pos_attachments a
      where ((g.sale_id is not null and a.sale_id = g.sale_id)
          or (g.account_id is not null and a.account_id = g.account_id))
        and (a.status = 'ready' or (a.status = 'pending' and a.uploaded_by = auth.uid()))
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.remove_pos_attachment(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare a public.pos_attachments;
begin
  select * into a from public.pos_attachments where id = p_id for update;
  if not found then raise exception 'photo not found'; end if;
  if not (
    public._branch_is_manager(a.branch_id)
    or (a.status = 'pending' and a.uploaded_by = auth.uid()
        and public.branch_has_capability(a.branch_id, 'module.pos.use'))
  ) then
    raise exception 'permission denied';
  end if;
  if a.status = 'removed' then return; end if;
  update public.pos_attachments
  set status = 'removed', removed_by = auth.uid(), removed_at = now()
  where id = a.id;
  perform public.write_audit_log(a.organization_id, a.branch_id,
    'pos.photo.remove', 'pos_attachment', a.id, '{}'::jsonb);
end;
$$;

alter table public.pos_attachments enable row level security;
revoke all on public.pos_attachments from public, anon, authenticated;
grant select on public.pos_attachments to authenticated;
create policy pos_attachments_select on public.pos_attachments
for select to authenticated using (public._can_view_pos_photos(branch_id));

create or replace function public._pos_photo_object_access(p_name text, p_action text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.pos_attachments a
    where a.object_path = p_name and (
      (p_action = 'read' and public._can_view_pos_photos(a.branch_id)
        and (a.status = 'ready'
          or (a.status = 'pending' and a.uploaded_by = auth.uid())
          or (a.status = 'removed' and public._branch_is_manager(a.branch_id))))
      or
      (p_action = 'insert' and a.status = 'pending' and a.uploaded_by = auth.uid()
        and public.branch_has_capability(a.branch_id, 'module.pos.use'))
      or
      (p_action = 'delete' and a.status = 'removed'
        and (public._branch_is_manager(a.branch_id)
          or (a.uploaded_by = auth.uid()
              and public.branch_has_capability(a.branch_id, 'module.pos.use'))))
    )
  );
$$;

create policy pos_photos_storage_select on storage.objects
for select to authenticated
using (bucket_id = 'pos-attachments' and public._pos_photo_object_access(name, 'read'));

create policy pos_photos_storage_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'pos-attachments' and public._pos_photo_object_access(name, 'insert'));

create policy pos_photos_storage_delete on storage.objects
for delete to authenticated
using (bucket_id = 'pos-attachments' and public._pos_photo_object_access(name, 'delete'));

-- Restrictive policies prevent unrelated broad storage policies from exposing this bucket.
create policy pos_photos_storage_restrict_select on storage.objects
as restrictive for select to public
using (bucket_id <> 'pos-attachments' or public._pos_photo_object_access(name, 'read'));
create policy pos_photos_storage_restrict_insert on storage.objects
as restrictive for insert to public
with check (bucket_id <> 'pos-attachments' or public._pos_photo_object_access(name, 'insert'));
create policy pos_photos_storage_restrict_update on storage.objects
as restrictive for update to public
using (bucket_id <> 'pos-attachments')
with check (bucket_id <> 'pos-attachments');
create policy pos_photos_storage_restrict_delete on storage.objects
as restrictive for delete to public
using (bucket_id <> 'pos-attachments' or public._pos_photo_object_access(name, 'delete'));

do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig, p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any(array[
      '_can_view_pos_photos', '_attachment_group', 'prepare_pos_attachment',
      'complete_pos_attachment', 'list_pos_attachments', 'remove_pos_attachment',
      '_pos_photo_object_access'
    ])
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    if r.proname <> '_attachment_group' then
      execute format('grant execute on function %s to authenticated', r.sig);
    end if;
  end loop;
end;
$$;

notify pgrst, 'reload schema';
-- Anonymous requests must evaluate restrictive policies without breaking access to other buckets.
grant execute on function public._pos_photo_object_access(text, text) to anon;
