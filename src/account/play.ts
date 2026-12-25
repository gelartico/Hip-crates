import type {Result} from './backend';
import {stats,zone} from './stats';

export const stages:Record<string,string>={preclinical:'Preclínica · 1.º a 3.º',clinical:'Clínica · 4.º y 5.º',intern:'PFO / Internado',graduate:'Egresado / Residente'};
export type Catalog={id:string;title:string;system:string}[];
const argentina=new Intl.DateTimeFormat('sv-SE',{timeZone:zone});
export const dayKey=(now=new Date())=>argentina.format(now);
export function daily(catalog:Catalog,now=new Date()){
  return catalog[Math.floor(Date.parse(dayKey(now))/86400000)%catalog.length];
}
export const valid=(row:Result)=>row.outcome!=='sin responder';
export function practice(catalog:Catalog,rows:Result[],now=new Date()){
  const real=rows.filter(valid);
  const day=daily(catalog,now);
  const best=new Map<string,number>();
  let improved=false;
  for(const r of [...real].reverse()){
    const percent=Math.round(100*r.passed/r.criteria);
    const prev=best.get(r.case_id);
    if(prev!==undefined && percent>prev)improved=true;
    best.set(r.case_id,Math.max(prev??0,percent));
  }
  const groups=[...new Set(catalog.map(c=>c.system))].map(name=>{
    const cases=catalog.filter(c=>c.system===name);
    const done=cases.filter(c=>best.get(c.id)===100).length;
    return {name,cases,done};
  });
  const weak=catalog.filter(c=>best.has(c.id)&&best.get(c.id)!<100)
    .sort((a,b)=>best.get(a.id)!-best.get(b.id)!)[0];
  const pending=catalog.find(c=>!best.has(c.id));
  const streak=stats(real,now).streak;
  const days=new Set(real.map(r=>Date.parse(dayKey(new Date(r.finished_at)))/86400000));
  const consistent=[...days].some(d=>days.has(d-1)&&days.has(d-2));
  const today=real.some(r=>r.case_id===day?.id&&dayKey(new Date(r.finished_at))===dayKey(now));
  const badges=[
    {title:'Primer pase',why:'Entrega una guardia con una conducta.',earned:!!real.length},
    {title:'En ascenso',why:'Supera tu mejor resultado anterior.',earned:improved},
    {title:'Constancia',why:'Mantén una racha de tres días.',earned:consistent},
    {title:'Al día',why:'Completa la guardia de hoy.',earned:today},
    ...groups.map(g=>({title:g.name,why:g.done+' de '+g.cases.length+' al 100 %',earned:g.done===g.cases.length}))
  ];
  return {day,today,groups,streak,badges,focus:weak??pending,weak:!!weak,completed:real.length};
}

// Browser-only practice retains at most 64 small entries. These never go to RPC.
const guestKey='hip.practice.1';
type Sample=[string,string,number,number];
export function guestHistory():Result[]{
  try{
    const samples:Sample[]=JSON.parse(localStorage.getItem(guestKey)??'[]');
    return samples.slice(0,64).filter(([id,d,n,t])=>/^(?:caso_resp_001|(?:PLE|EPI|SIN|PAN|ACV)-0[123])$/.test(id)
      && /^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&Number.isInteger(n)&&[1,3].includes(t)&&n>=0&&n<=t)
      .map(([case_id,date,passed,criteria],i)=>({id:String(i),finished_at:date+'T12:00:00Z',case_id,passed,criteria,
        system_id:'',version:'guest',xp:0,outcome:'práctica'}));
  }catch{return []}
}
export function recordGuest(id:string,n:number,t:number){
  try{
    const older=guestHistory().slice(0,63).map(r=>[r.case_id,r.finished_at.slice(0,10),r.passed,r.criteria]);
    localStorage.setItem(guestKey,JSON.stringify([[id,dayKey(),n,t],...older]));
    return true;
  }catch{return false}
}
export type Round={ids:string[];at:number};
const roundKey=(user:string|null)=>'hip.round.1.'+(user??'guest');
export function saveRound(user:string|null,value?:Round){
  try{
    if(value&&value.at<value.ids.length)localStorage.setItem(roundKey(user),JSON.stringify(value));
    else localStorage.removeItem(roundKey(user));
    return true;
  }catch{return false}
}
export function getRound(user:string|null,catalog:Catalog):Round|undefined{
  try{
    const r:Round=JSON.parse(localStorage.getItem(roundKey(user))??'null');
    if(!r||!Array.isArray(r.ids)||r.ids.length<3||r.ids.length>5||!Number.isInteger(r.at)||r.at<0||r.at>=r.ids.length)return;
    const systems=new Set(r.ids.map(id=>catalog.find(c=>c.id===id)?.system));
    if(!systems.has(undefined)&&systems.size===r.ids.length)return r;
  }catch{return}
}
export function newRound(catalog:Catalog,rows:Result[]):Round{
  const ids=practice(catalog,rows).groups.slice(0,5).map(g=>(practice(g.cases,rows).focus??daily(g.cases)).id);
  return {at:0,ids};
}
export function clearPractice(){
  try{localStorage.removeItem(guestKey);saveRound(null)}catch{/* No storage. */}
}
