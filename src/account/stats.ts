import type { Result } from './backend';
export const zone='America/Argentina/Buenos_Aires';
const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:zone});
const day=(timestamp:string|Date)=>Date.parse(calendar.format(new Date(timestamp)))/86400000;

export function stats(rows:Result[],now=new Date()){
  const days=new Set(rows.filter(r=>r.outcome!=='sin responder').map(r=>day(r.finished_at)));
  let cursor=day(now);
  if(!days.has(cursor)) cursor--;
  let streak=0;
  while(days.has(cursor--)) streak++;
  const best=new Map<string,number>();
  for(const r of rows) best.set(r.case_id,Math.max(best.get(r.case_id)??0,r.xp));
  const xp=[...best.values()].reduce((a,b)=>a+b,0);
  return {xp,level:1+Math.floor(xp/300),streak,
    performance:rows.length?Math.round(100*rows.reduce((n,r)=>n+r.passed/r.criteria,0)/rows.length):null,
    mastered:new Set([...best].filter(([,n])=>n===100).map(([id])=>id))};
}
