begin;

-- Existing profiles retain their icon. A revision identifies a specific crop,
-- never a URL, account id or Storage path. No change to profile_save or league.
alter table public.students
  add column photo_revision uuid,
  add column photo_shared boolean not null default false,
  add constraint photo_consent check (not photo_shared or (competing and photo_revision is not null));
create unique index students_photo_revision on public.students(photo_revision) where photo_revision is not null;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('student-photos','student-photos',false,100000,array['image/jpeg']);

-- Authors can read their own one file. No client may bypass image validation
-- with direct uploads, copies, moves or deletion, even under a broader policy.
create policy photo_owner on storage.objects for select to authenticated
  using (bucket_id='student-photos' and name=(select hip_private.actor())::text || '.jpg');
create policy photo_read_guard on storage.objects as restrictive for select to authenticated
  using (bucket_id<>'student-photos' or name=(select hip_private.actor())::text || '.jpg');
create policy photo_anon_guard on storage.objects as restrictive for all to anon
  using (bucket_id<>'student-photos') with check (bucket_id<>'student-photos');
create policy photo_upload_guard on storage.objects as restrictive for insert to authenticated
  with check (bucket_id<>'student-photos');
create policy photo_replace_guard on storage.objects as restrictive for update to authenticated
  using (bucket_id<>'student-photos') with check (bucket_id<>'student-photos');
create policy photo_delete_guard on storage.objects as restrictive for delete to authenticated
  using (bucket_id<>'student-photos');

create function hip_private.reset_photo_consent() returns trigger
language plpgsql set search_path='' as $$
begin
  if not new.competing or new.photo_revision is distinct from old.photo_revision then
    new.photo_shared:=false;
  end if;
  return new;
end $$;
create trigger private_by_default before update on public.students
for each row execute function hip_private.reset_photo_consent();

-- Serialize Storage changes and account deletion. A crashed worker does not
-- block the next retry forever. Consent is suspended before overwriting bytes.
create table hip_private.photo_jobs (
  student uuid primary key references public.students(user_id) on delete cascade,
  ticket uuid not null, started timestamptz not null default now()
);
alter table hip_private.photo_jobs enable row level security;
revoke all on hip_private.photo_jobs from public,anon,authenticated;

create function public.photo_begin(student_id uuid, expected uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare job uuid:=gen_random_uuid();
begin
  update public.students set photo_shared=false where user_id=student_id
    and photo_revision is not distinct from expected;
  if not found then raise exception 'Stale profile'; end if;
  insert into hip_private.photo_jobs(student,ticket) values(student_id,job)
  on conflict(student) do update set ticket=job,started=now()
    where hip_private.photo_jobs.started<now()-interval '2 minutes';
  if not found then raise exception 'Photo busy'; end if;
  return job;
end $$;

create function public.photo_finish(student_id uuid, job uuid, revision uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.students where user_id=student_id for update;
  delete from hip_private.photo_jobs where student=student_id and ticket=job;
  if not found then raise exception 'Invalid job'; end if;
  update public.students set photo_revision=revision, photo_shared=false where user_id=student_id;
end $$;

create function hip_private.share_photo(revision uuid, visible boolean) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=hip_private.actor();
begin
  perform 1 from public.students where user_id=me for update;
  update public.students set photo_shared=visible where user_id=me and photo_revision=revision
    and (not visible or (competing and not exists(select from hip_private.photo_jobs where student=me)));
  if not found then raise exception 'Refresh profile'; end if;
end $$;
create function public.share_photo(revision uuid, visible boolean) returns void
language sql security invoker set search_path='' as $$select hip_private.share_photo($1,$2)$$;

-- Reuse the exact participation, period and scope checks. No new fields in
-- the old ranking RPC. Only a visible row may have a photo reference.
create function hip_private.league_faces(period text,scope text)
returns table(handle text,avatar smallint,revision uuid)
language sql stable security definer set search_path='' as $$
  select l.handle,s.avatar,case when s.photo_shared then s.photo_revision end
  from hip_private.league($1,$2) l join public.students s on s.alias=l.handle
  where s.competing
$$;
create function public.league_faces(period text,scope text)
returns table(handle text,avatar smallint,revision uuid)
language sql stable security invoker set search_path='' as $$select * from hip_private.league_faces($1,$2)$$;

create function public.photo_owner_id(revision uuid) returns uuid
language sql stable security definer set search_path='' as $$
  select user_id from public.students where photo_revision=$1 and photo_shared and competing
$$;
create function public.photo_actor() returns uuid language sql stable security invoker
set search_path='' as $$select hip_private.actor()$$;

-- The app removes the object via the Storage API first. A legacy client
-- cannot delete a profile leaving an orphaned file or race an upload.
create or replace function hip_private.erase_student() returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=hip_private.actor();
begin
  perform 1 from public.students where user_id=me for update;
  if exists(select from hip_private.photo_jobs where student=me)
    or exists(select from storage.objects where bucket_id='student-photos' and name=me::text||'.jpg')
    then raise exception 'Remove profile photo first'; end if;
  delete from auth.users where id=me;
end $$;

revoke all on function public.photo_begin(uuid,uuid),public.photo_finish(uuid,uuid,uuid),
  public.photo_owner_id(uuid),hip_private.reset_photo_consent()
  from public,anon,authenticated;
grant execute on function public.photo_begin(uuid,uuid),public.photo_finish(uuid,uuid,uuid),
  public.photo_owner_id(uuid) to service_role;
revoke all on function public.photo_actor(),public.share_photo(uuid,boolean),hip_private.share_photo(uuid,boolean),
  public.league_faces(text,text),hip_private.league_faces(text,text) from public,anon;
grant execute on function public.photo_actor(),public.share_photo(uuid,boolean),hip_private.share_photo(uuid,boolean),
  public.league_faces(text,text),hip_private.league_faces(text,text) to authenticated;

notify pgrst,'reload schema';
commit;
