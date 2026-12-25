-- Export study_stage privately first if it is needed after a downgrade.
begin;
drop trigger v1_only on public.attempts;
drop function hip_private.check_eligible();
drop function public.league_summary(text);
drop function public.profile_stage, hip_private.profile_stage;
create or replace function hip_private.league(period text,scope text)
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
drop table hip_private.league_v1;
alter table public.students drop column study_stage;
notify pgrst,'reload schema';
commit;
