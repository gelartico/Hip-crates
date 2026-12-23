begin;
-- Separate, append-only educational record. Deliberately not referenced by
-- attempts, game_start, game_finish, league, or any XP calculation.
create table public.pilot_attempts (
 id uuid primary key,
 user_id uuid not null references public.students(user_id) on delete cascade,
 case_id text not null check (case_id in ('PLE-02','SIN-02','PAN-01','ACV-03')),
 version text not null check (version='2.0-draft.1'),
 submitted_at timestamptz not null default now(),
 events text[] not null check (cardinality(events)<=160),
 anamnesis smallint not null check (anamnesis between 0 and 20),
 exam smallint not null check (exam between 0 and 15),
 studies smallint not null check (studies between 0 and 20),
 reasoning smallint not null check (reasoning between 0 and 20),
 care smallint not null check (care between 0 and 25),
 total integer generated always as (anamnesis+exam+studies+reasoning+care) stored
);
create index pilot_by_student on public.pilot_attempts(user_id,submitted_at desc);
alter table public.pilot_attempts enable row level security;
revoke all on public.pilot_attempts from public,anon,authenticated,service_role;
grant select on public.pilot_attempts to authenticated;
grant insert,select on public.pilot_attempts to service_role;
create policy pilot_own on public.pilot_attempts for select to authenticated
using (user_id=(select hip_private.actor()));

create function public.pilot_session() returns uuid language sql stable security invoker
set search_path='' as $$select hip_private.actor()$$;
revoke all on function public.pilot_session() from public,anon;
grant execute on function public.pilot_session() to authenticated;
notify pgrst,'reload schema';
commit;
