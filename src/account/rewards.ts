import type {Result} from './backend';
import {stats,zone} from './stats';

const month=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',timeZone:zone});
export type Standing={scope:string;place?:number;unavailable?:boolean;month:string};

export const monthKey=(date:Date)=>month.format(date);

export function movement(before:Standing[],row:Standing,finished:string){
  const prior=before.find(r=>r.scope===row.scope);
  if(!row.place || !prior?.place || prior.month!==row.month || month.format(new Date(finished))!==row.month)return 0;
  return Math.max(0,prior.place-row.place);
}

// Supabase orders the history newest first. A retried acknowledgement may
// arrive after another device has finished a later game.
export function receipt(rows:Result[],id:string,caseId:string,systemCases:string[]){
  const index=rows.findIndex(r=>r.id===id && r.case_id===caseId);
  if(index<0)throw new Error('Falta la entrega confirmada');
  const result=rows[index];
  const before=stats(rows.slice(index+1));
  const after=stats(rows.slice(index));
  return {result,earned:after.xp-before.xp,current:stats(rows),
    levelUp:after.level>before.level,
    badge:systemCases.length>0 && systemCases.every(c=>after.mastered.has(c)) && !before.mastered.has(caseId)};
}
export type Receipt=ReturnType<typeof receipt>;
