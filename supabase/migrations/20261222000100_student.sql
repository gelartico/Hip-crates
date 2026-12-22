begin;
create schema hip_private;
revoke all on schema hip_private from public,anon,authenticated;
grant usage on schema hip_private to authenticated;

create table public.institutions(
  id text primary key, label text not null, campuses text[] not null default '{}'
);
insert into public.institutions values
  ('barcelo','Fundación Barceló',array['La Rioja','Buenos Aires','Santo Tomé']),
  ('uba','Universidad de Buenos Aires (UBA)','{}'),
  ('unc','Universidad Nacional de Córdoba','{}'),
  ('unlp','Universidad Nacional de La Plata','{}');

create table public.students(
  user_id uuid primary key references auth.users on delete cascade,
  first_name text not null check (length(btrim(first_name)) between 1 and 60),
  last_name text not null check (length(btrim(last_name)) between 1 and 60),
  alias text not null check(alias ~ '^[a-zA-Z0-9_]{3,22}$'),
  institution text not null references public.institutions,
  campus text, avatar smallint not null check (avatar between 0 and 5),
  competing boolean not null default false
);
create unique index unique_alias on public.students(lower(alias));

-- Server-only, immutable versions. New criteria require a new row and version.
create table hip_private.rubrics(
  case_id text, version text, active boolean not null default true,
  system_id text not null, cumulative boolean not null, options text[] not null,
  accepted text[] not null, primary key(case_id,version),
  check(cardinality(accepted)>0 and accepted <@ options)
);
create unique index current_rubric on hip_private.rubrics(case_id) where active;
create table public.attempts(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.students on delete cascade,
  case_id text not null, version text not null,
  foreign key(case_id,version) references hip_private.rubrics,
  system_id text not null, started_at timestamptz not null default now(),
  finished_at timestamptz, decisions text[] not null default '{}',
  passed integer, criteria integer, outcome text, xp integer check(xp between 0 and 100)
);
create index personal_history on public.attempts(user_id, finished_at desc);
create index season on public.attempts(finished_at,user_id,case_id) where finished_at is not null;

alter table public.students enable row level security;
alter table public.institutions enable row level security;
alter table public.attempts enable row level security;
alter table hip_private.rubrics enable row level security;
revoke all on public.students, public.institutions, public.attempts,hip_private.rubrics from public,anon,authenticated;
grant select on public.students,public.institutions,public.attempts to authenticated;

-- PostgREST validates the JWT. Also reject a token whose session was revoked.
create function hip_private.actor() returns uuid language plpgsql stable security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
  if actor is null or not exists(select 1 from auth.sessions s where s.user_id=actor
    and s.id=(auth.jwt()->>'session_id')::uuid and (s.not_after is null or s.not_after>now()))
    then raise exception 'Session invalid' using errcode='42501'; end if;
  return actor;
end $$;
create policy own_profile on public.students for select to authenticated using (user_id=(select hip_private.actor()));
create policy own_attempts on public.attempts for select to authenticated using (user_id=(select hip_private.actor()));
create policy catalog on public.institutions for select to authenticated using ((select hip_private.actor()) is not null);

create function hip_private.profile_save(firstname text,lastname text,handle text,school text,site text,portrait integer,opt_in boolean)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=hip_private.actor();
begin
  if not exists(select 1 from public.institutions where id=school and
    ((cardinality(campuses)=0 and site is null) or site=any(campuses)))
    then raise exception 'Invalid institution or campus'; end if;
  insert into public.students values(actor,btrim(firstname),btrim(lastname),btrim(handle),school,site,portrait,opt_in)
  on conflict(user_id) do update set first_name=excluded.first_name,last_name=excluded.last_name,
    alias=excluded.alias,institution=excluded.institution,campus=excluded.campus,
    avatar=excluded.avatar,competing=excluded.competing;
end $$;

create function hip_private.game_start(mission text) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=hip_private.actor(); result uuid;
begin
  insert into public.attempts(user_id,case_id,version,system_id)
  select actor,case_id,version,system_id from hip_private.rubrics where case_id=mission and active
  returning id into strict result;
  return result;
end $$;

create function hip_private.game_action(game uuid,seq integer,choice text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=hip_private.actor(); a public.attempts; r hip_private.rubrics;
begin
  select * into strict a from public.attempts where id=game and user_id=actor and finished_at is null for update;
  select * into strict r from hip_private.rubrics where case_id=a.case_id and version=a.version;
  if seq between 1 and cardinality(a.decisions) and a.decisions[seq]=choice then return; end if;
  if seq is distinct from cardinality(a.decisions)+1 or choice is null or not choice=any(r.options)
     or (r.cumulative and choice=any(a.decisions)) or choice=a.decisions[seq-1]
     then raise exception 'Invalid action'; end if;
  update public.attempts set decisions=array_append(decisions,choice) where id=game;
end $$;

create function hip_private.game_finish(game uuid,action_count integer) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=hip_private.actor(); a public.attempts; r hip_private.rubrics; hits integer; total integer;
begin
  select * into strict a from public.attempts where id=game and user_id=actor for update;
  if action_count is distinct from cardinality(a.decisions) then raise exception 'Invalid action count'; end if;
  if a.finished_at is not null then return; end if;
  select * into strict r from hip_private.rubrics where case_id=a.case_id and version=a.version;
  if r.cumulative then
    total:=cardinality(r.accepted);
    select count(*) into hits from unnest(r.accepted) as x where x=any(a.decisions);
  else
    total:=1;
    hits:=case when a.decisions[action_count]=any(r.accepted) then 1 else 0 end;
  end if;
  update public.attempts set finished_at=clock_timestamp(),passed=hits,criteria=total,
    outcome=case when action_count=0 then 'sin responder' when hits=total then 'acertada'
      when hits>0 then 'parcial' else 'no acertada' end,
    xp=round(100.0*hits/total) where id=game;
end $$;

create function hip_private.league(period text,scope text)
returns table(place bigint,handle text,points bigint,mine boolean)
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=hip_private.actor(); me public.students; since_at timestamptz;
begin
  select * into strict me from public.students where user_id=actor and competing;
  if period not in ('month','year') or scope not in ('global','school','campus')
    or (scope='campus' and me.campus is null) then raise exception 'Invalid league'; end if;
  since_at:=date_trunc(period,now(),'America/Argentina/Buenos_Aires');
  return query
  with best as (
    select a.user_id,a.case_id,max(a.xp) as best_xp
    from public.attempts a join public.students s using(user_id)
    where a.finished_at>=since_at and s.competing and
      (scope='global' or (s.institution=me.institution and
        (scope='school' or (scope='campus' and s.campus=me.campus))))
    group by a.user_id,a.case_id
  ), totals as (
    select user_id,sum(best_xp) as pts from best group by user_id
  ), ranked as (
    select rank() over(order by t.pts desc) as pos,s.alias,t.pts,t.user_id=actor as own,
           row_number() over(order by t.pts desc,s.alias) as n
    from totals t join public.students s using(user_id)
  ) select pos,alias,pts,own from ranked where n<=10 or own order by n;
end $$;

create function hip_private.erase_student() returns void
language plpgsql security definer set search_path='' as $$
begin
  delete from auth.users where id=hip_private.actor();
end $$;

-- Only these invoker wrappers are exposed by the public API.
create function public.profile_save(firstname text,lastname text,handle text,school text,site text,portrait integer,opt_in boolean)
returns void language sql security invoker set search_path='' as $$select hip_private.profile_save($1,$2,$3,$4,$5,$6,$7)$$;
create function public.game_start(mission text) returns uuid language sql security invoker set search_path='' as $$select hip_private.game_start($1)$$;
create function public.game_action(game uuid,seq integer,choice text) returns void language sql security invoker set search_path='' as $$select hip_private.game_action($1,$2,$3)$$;
create function public.game_finish(game uuid,action_count integer) returns void language sql security invoker set search_path='' as $$select hip_private.game_finish($1,$2)$$;
create function public.league(period text,scope text) returns table(place bigint,handle text,points bigint,mine boolean)
language sql stable security invoker set search_path='' as $$select * from hip_private.league($1,$2)$$;
create function public.erase_student() returns void language sql security invoker set search_path='' as $$select hip_private.erase_student()$$;
revoke all on all functions in schema hip_private from public,anon,authenticated;
grant execute on all functions in schema hip_private to authenticated;
revoke all on function public.profile_save(text,text,text,text,text,integer,boolean),public.game_start(text),
  public.game_action(uuid,integer,text),public.game_finish(uuid,integer),public.league(text,text),public.erase_student() from public,anon;
grant execute on function public.profile_save(text,text,text,text,text,integer,boolean),public.game_start(text),
  public.game_action(uuid,integer,text),public.game_finish(uuid,integer),public.league(text,text),public.erase_student() to authenticated;
commit;
