// Fragmento morfológico, ejes adimensionales. Los coeficientes son gráficos,
// no una frecuencia, amplitud ni duración asignadas a la viñeta.
// Solo el servidor docente y el cuaderno de revisión importan este módulo.
const leads:Record<string,Record<string,number>>={
 'SIM-017/ek':{V3:1,V4:1,V5:1}, 'SIM-018/ek':{V4:-1,V5:-1,V6:-1},
 'SIM-019/ek':{II:1,III:1.5,aVF:1}, 'SIM-019/right':{V4R:1}
};
export function tracing(caseId:string,study:string){
 const segment=leads[caseId+'/'+study];
 if(!segment)return;
 const rows=Object.entries(segment).map(([name,offset],i)=>{
   const path=Array.from({length:651},(_,x)=>{
     const phase=(x%325)/325;
     const wave=(center:number,width:number)=>Math.exp(-(((phase-center)/width)**2));
     const slope=(center:number)=>1/(1+Math.exp((center-phase)*190));
     const st=offset*12*(slope(.367)-slope(.59));
     const y=62+115*i-(8*wave(.145,.04)-6*wave(.284,.012)+44*wave(.31,.012)
       -12*wave(.345,.012)+st+11*wave(.65,.074));
     return (x?'L':'M')+(x+68)+' '+y.toFixed(1);
   }).join('');
   return '<text x="8" y="'+(66+115*i)+'" font-size="20">'+name+'</text><path d="'+path+'" stroke="#162d2a" stroke-width="2" fill="none"/>';
 });
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 730 '+rows.length*115+'"><rect width="100%" height="100%" fill="#fff9f6"/>'+rows.join('')+'</svg>';
 return {src:'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'),
   source:'Candidato docente · fragmento sintético sin escala diagnóstica. Pendiente de validación.'};
}
