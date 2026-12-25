import {useEffect,useRef,useState} from 'react';
import {Share2,Download,Link2,X} from 'lucide-react';

const link='https://hipocrates-app-gray.vercel.app/';
export function ShareCard({system,score,streak}:{system:string;score:number;streak:number}){
  const modal=useRef<HTMLDialogElement>(null);
  const [card,setCard]=useState<{url:string;file:File}>();
  const [message,status]=useState('');
  const [busy,setBusy]=useState(false);
  const [ready,painted]=useState(false);
  useEffect(()=>{
    if(!card)return;
    return ()=>URL.revokeObjectURL(card.url);
  },[card]);
  async function preview(){
    setBusy(true);painted(false);status('');
    try{
      const mark=new Image();
      mark.src='/hipocrates.svg';
      await mark.decode();
      const canvas=document.createElement('canvas');
      canvas.width=1080;canvas.height=1920;
      const g=canvas.getContext('2d')!;
      g.fillStyle='#0c3937';g.fillRect(0,0,1080,1920);
      g.fillStyle='#faf6eb';g.fillRect(60,60,960,1800);
      g.drawImage(mark,104,111,111,111);
      function write(text:string,y:number,font:string,ink='#103735'){
        g.fillStyle=ink;g.font=font;g.fillText(text,124,y,830);
      }
      g.fillStyle='#103735';g.font='80px Georgia';g.fillText('Hipócrates',236,194);
      g.fillStyle='#0b6258';g.fillRect(60,330,960,850);
      g.strokeStyle='#9cdebf';g.lineWidth=7;g.beginPath();
      [[115,560],[332,560],[380,500],[429,615],[487,430],[541,640],[601,530],[657,560],[957,560]].forEach(([x,y])=>g.lineTo(x,y));g.stroke();
      write('GUARDIA COMPLETADA',750,'bold 44px sans-serif','#bfead8');
      write(score+'%',1010,'bold 246px sans-serif','#fffdf7');
      write('Rendimiento clínico',1100,'52px sans-serif','#fffdf7');
      write(system,1340,'92px Georgia');
      write(streak?'Racha de '+streak+(streak===1?' día':' días'):'Guardia de práctica',1450,'bold 52px sans-serif');
      write('Simulación educativa',1580,'42px sans-serif');
      write('hipocrates-app-gray.vercel.app',1770,'bold 43px sans-serif','#0b6258');
      const blob=await new Promise<Blob|null>(done=>canvas.toBlob(done,'image/png'));
      if(!blob)throw Error();
      setCard({url:URL.createObjectURL(blob),file:new File([blob],'hipocrates.png',{type:'image/png'})});
      modal.current?.showModal();
    }catch{status('No pudimos generar la tarjeta. Intenta nuevamente.')}
    finally{setBusy(false)}
  }
  async function share(){
    try{await navigator.share({files:[card!.file],text:'Mi guardia en Hipócrates · '+link})}
    catch(e){if((e as Error).name!=='AbortError')status('Descarga la imagen o copia el enlace.')}
  }
  return <section className="share-card">
    <button className="journey" onClick={preview} disabled={busy}><Share2 size={19}/>{busy?'Preparando…':'Crear tarjeta para compartir'}</button>
    {!card&&message&&<p role="alert">{message}</p>}
    <dialog ref={modal} aria-label="Vista previa de tarjeta" onClose={()=>{setCard(undefined);status('')}}>
      <button onClick={()=>modal.current?.close()}><X size={18}/> Cerrar</button>
      {card&&<>
        <img onLoad={()=>painted(true)} onError={()=>status('No se pudo abrir la vista previa. Vuelve a intentarlo.')} alt={'Guardia completada · '+system+' · '+score+'%'} src={card.url}/>
        {!ready&&!message&&<p role="status">Preparando vista previa…</p>}
        {ready&&<><p>Sin datos de perfil ni diagnóstico. Tú eliges si compartirla.</p>
        {navigator.canShare?.({files:[card.file]})&&<button className="primary" onClick={share}><Share2/> Compartir</button>}
        <a download="hipocrates.png" href={card.url}><Download size={18}/> Descargar imagen</a>
        <button onClick={async()=>{try{await navigator.clipboard.writeText(link);status('Enlace copiado.')}catch{status(link)}}}><Link2 size={18}/> Copiar enlace</button></>}
        <p role="status">{message}</p></>}
    </dialog>
  </section>;
}
