// Singer et al., Sepsis-3 (2016), Box 4. Adult, suspected infection, outside ICU.
export function qsofa(rr?:number,sbp?:number,altered?:boolean){
  const items=[
    {label:'FR ≥ 22 rpm',value:rr==null||!Number.isFinite(rr)?null:rr>=22},
    {label:'PAS ≤ 100 mmHg',value:sbp==null||!Number.isFinite(sbp)?null:sbp<=100},
    {label:'Alteración mental',value:altered??null}
  ];
  return {items,total:items.some(i=>i.value===null)?null:items.filter(i=>i.value).length};
}
