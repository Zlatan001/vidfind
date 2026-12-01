create table public.identifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  clip_path text not null,
  file_name text not null check (char_length(file_name) <= 255),
  status text not null default 'processing' check (status in ('processing','matched','no_match','failed')),
  result jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  constraint result_only_when_matched check ((status = 'matched') = (result is not null))
);
create index on public.identifications (user_id, created_at desc);
create unique index on public.identifications (clip_path);

alter table public.identifications enable row level security;
-- Clients may only read and delete their own rows. Only the server writes results.
create policy "read own" on public.identifications for select to authenticated using ((select auth.uid()) = user_id);
create policy "delete own" on public.identifications for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.identifications from anon, authenticated;
grant select, delete on public.identifications to authenticated;
grant all on public.identifications to service_role;

-- Usage log is separate so deleting history cannot reset the daily limit.
create table public.usage_events (
  clip_path text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.usage_events enable row level security;
revoke all on public.usage_events from anon, authenticated;
grant all on public.usage_events to service_role;

create function public.create_identification(p_user uuid, p_path text, p_name text, p_daily_limit int)
returns table (job_id uuid, is_new boolean)
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  -- Close jobs abandoned by a stopped worker.
  update public.identifications set status = 'failed', error_message = 'Analysis timed out. Please upload the clip again.'
    where user_id = p_user and status = 'processing' and created_at < now() - interval '10 minutes';
  return query select i.id, false from public.identifications i where i.clip_path = p_path and i.user_id = p_user;
  if found then return; end if;
  if exists (select 1 from public.usage_events u where u.clip_path = p_path) then raise exception 'CLIP_USED'; end if;
  if (select count(*) from public.usage_events u where u.user_id = p_user and u.created_at > now() - interval '24 hours') >= p_daily_limit
    then raise exception 'DAILY_LIMIT'; end if;
  insert into public.usage_events (clip_path, user_id) values (p_path, p_user);
  return query insert into public.identifications (user_id, clip_path, file_name) values (p_user, p_path, p_name) returning id, true;
end $$;
revoke all on function public.create_identification(uuid, text, text, int) from public, anon, authenticated;
grant execute on function public.create_identification(uuid, text, text, int) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clips', 'clips', false, 52428800, array['video/mp4','video/quicktime']);
create policy "upload own clips" on storage.objects for insert to authenticated
  with check (bucket_id = 'clips' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "read own clips" on storage.objects for select to authenticated
  using (bucket_id = 'clips' and (storage.foldername(name))[1] = (select auth.uid())::text);
