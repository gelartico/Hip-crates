begin;
-- The existing profile RLS applies to the optional self-declared stage.
alter table public.students add column study_stage text
 check (study_stage in ('preclinical','clinical','intern','graduate'));

create function hip_private.profile_stage(firstname text,lastname text,handle text,school text,site text,portrait integer,opt_in boolean,stage text)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform hip_private.profile_save(firstname,lastname,handle,school,site,portrait,opt_in);
 update public.students set study_stage=stage where user_id=hip_private.actor();
end $$;
create function public.profile_stage(firstname text,lastname text,handle text,school text,site text,portrait integer,opt_in boolean,stage text)
returns void language sql security invoker set search_path='' as $$select hip_private.profile_stage($1,$2,$3,$4,$5,$6,$7,$8)$$;
revoke all on function hip_private.profile_stage, public.profile_stage from public,anon;
grant execute on function hip_private.profile_stage, public.profile_stage to authenticated;

-- Freeze the eligible versions. An additional rubric needs its own season policy.
create table hip_private.league_v1 (
 case_id text primary key, version text not null,
 foreign key(case_id,version) references hip_private.rubrics
);
alter table hip_private.league_v1 enable row level security;
revoke all on hip_private.league_v1 from public,anon,authenticated;
insert into hip_private.league_v1
 select case_id,version from hip_private.rubrics where version='831a815-v1' and active;
do $$ begin
 if (select count(*) from hip_private.league_v1)<>16 then raise exception 'Unexpected v1 catalogue'; end if;
end $$;

create function hip_private.check_eligible() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from hip_private.league_v1 v join hip_private.rubrics r using(case_id,version)
   where v.case_id=new.case_id and v.version=new.version and r.system_id=new.system_id and r.active)
 then raise exception 'Ineligible case'; end if;
 return new;
end $$;
revoke all on function hip_private.check_eligible from public,anon,authenticated;
create trigger v1_only before insert on public.attempts for each row execute function hip_private.check_eligible();

-- Keep the original RPC contract for receipts, avatar authorization and older clients.
create or replace function hip_private.league(period text,scope text)
returns table(place bigint,handle text,points bigint,mine boolean)
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=hip_private.actor(); me public.students; since_at timestamptz;
begin
 select * into strict me from public.students where user_id=actor and competing;
 if period is null or period not in ('month','year') or scope is null or scope not in ('global','school','campus','stage')
   or (scope='campus' and me.campus is null) or (scope='stage' and me.study_stage is null)
   then raise exception 'Invalid league'; end if;
 since_at:=date_trunc(period,now(),'America/Argentina/Buenos_Aires');
 return query
 with best as (
   select a.user_id,a.case_id,max(a.xp) as best_xp
   from public.attempts a join hip_private.league_v1 v using(case_id,version)
   join public.students s using(user_id)
   where a.finished_at between since_at and now() and s.competing and cardinality(a.decisions)>0
    and (scope='global' or (scope='stage' and s.study_stage=me.study_stage)
      or (s.institution=me.institution and (scope='school' or (scope='campus' and s.campus=me.campus))))
   group by a.user_id,a.case_id
 ), totals as (
   select user_id,sum(best_xp) as pts from best group by user_id
 ), ranked as (
   select rank() over(order by t.pts desc) as pos,s.alias,t.pts,t.user_id=actor as own,
          row_number() over(order by t.pts desc,s.alias) as n
   from totals t join public.students s using(user_id)
 ) select pos,alias,pts,own from ranked where n<=10 or own order by n;
end $$;

-- No user identifiers, names, ranks, school filters or per-user scores.
create function public.league_summary(period text)
returns table(players bigint,completed bigint) language plpgsql stable security definer set search_path='' as $$
begin
 if period is null or period not in ('month','year') then raise exception 'Invalid period'; end if;
 return query
 select count(distinct a.user_id), count(distinct (a.user_id,a.case_id))
 from public.attempts a join hip_private.league_v1 v using(case_id,version)
 join public.students s using(user_id)
 where a.finished_at between date_trunc(period,now(),'America/Argentina/Buenos_Aires') and now()
   and s.competing and cardinality(a.decisions)>0;
end $$;
revoke all on function public.league_summary from public;
grant execute on function public.league_summary to anon,authenticated;
notify pgrst,'reload schema';
commit;
