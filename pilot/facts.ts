export type FactSpec=[id:string,polarity:'+'|'-'|'±',points:number,why:string];
type Answer=[prompt:string,match:RegExp,reply:string,id?:string];
export function linkFacts(spec:FactSpec[],rows:Answer[]){
  const byId=new Map<string,Answer>();
  for(const row of rows){
    const [prompt,,reply,id]=row;
    if(!id?.trim()||!prompt?.trim()||!reply?.trim()||byId.has(id))throw Error('Missing or duplicate answer');
    byId.set(id,row);
  }
  for(const index of [0,2] as const){
    if(new Set(rows.map(r=>r[index].trim().toLowerCase())).size!==rows.length)throw Error('Ambiguous interview');
  }
  if(new Set(spec.map(x=>x[0])).size!==spec.length||spec.length!==rows.length)throw Error('Invalid fact count');
  return spec.map(([id,polarity,points,why])=>{
    const row=byId.get(id);
    if(!row)throw Error('Missing fact');
    return {id,polarity,points,why,prompt:row[0],reply:row[2]};
  });
}
