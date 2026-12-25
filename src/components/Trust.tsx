import {useRef,useState} from 'react';

const topics=['Política de privacidad','Términos','Reportar error / enviar feedback'];

export function Trust({caseId,version='831a815-v1',result=false,compact=false}:{caseId?:string;version?:string;result?:boolean;compact?:boolean}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [page,setPage]=useState<number|null>(null);
  const [message,setMessage]=useState('');
  const [type,setType]=useState('Interfaz');
  const [notice,setNotice]=useState('');
  const report=[caseId&&'Guardia · '+caseId,caseId&&'Rúbrica · '+version,type,message.trim()].filter(Boolean).join('\n');
  return <div className="trust">
    {topics.map((topic,i)=>compact&&i<2?null:<button type="button" key={topic} onClick={()=>{setPage(i);dialog.current?.showModal()}}>
      {result&&i===2?'¿Encontraste un error en este caso?':caseId&&i===2?'Reportar un error clínico':topic}</button>)}
    {!compact&&<nav aria-label="Documentos"><a target="_blank" rel="noreferrer" href="/privacidad/">Privacidad completa</a> · <a target="_blank" rel="noreferrer" href="/terminos/">Términos de uso</a></nav>}
    <dialog ref={dialog} aria-labelledby="trust-title" onClose={()=>{setMessage('');setNotice('');setPage(null)}}>
      {page!==null&&<>
      <small>{page===2?'Informe local':'Borrador para revisión'}</small>
      <h3 id="trust-title">{page===2&&caseId?"Reportar un error clínico":topics[page]}</h3>
      {page===0?<><p>Puedes jugar como invitado. No se guardan tus partidas en el servidor. En este navegador quedan la preferencia del tutorial, la sesión y la pausa de la guardia completa. Las últimas 64 prácticas de invitado guardan solo el día, caso y criterios cumplidos. Puedes borrarlas desde Inicio. La tarjeta para compartir se crea en tu dispositivo.</p>
        <p>Si inicias sesión, Supabase gestiona tu identidad y correo. Guardamos tu perfil, afiliación y etapa declaradas, decisiones registradas por identificador, intentos y resultados para calcular progreso y XP. La entrevista libre y la hipótesis permanecen en la partida.</p>
        <p>El ranking es voluntario. Otros participantes ven alias, avatar, posición y XP, y pueden inferir tu universidad o sede. La foto es opcional y privada salvo que autorices mostrarla en el ranking. Puedes retirar ambos permisos por separado en Perfil.</p>
        <p>El historial se conserva mientras tengas cuenta. Volver a mi avatar elimina la foto. Eliminar cuenta borra tu cuenta, foto, perfil e intentos activos e históricos. No podemos retirar copias que otros ya hayan guardado.</p>
        <p>Quedan por confirmar el contacto del responsable y los plazos de conservación de registros técnicos y copias de seguridad de los proveedores.</p></>
      :page===1?<><p>Hipócrates es un proyecto educativo independiente con casos ficticios e imágenes simuladas. Sirve para practicar razonamiento clínico. No ofrece consejo médico ni sustituye la supervisión profesional.</p>
        <p>No introduzcas datos reales de pacientes ni información sensible. Usa una foto propia o autorizada y un alias que proteja tu identidad. El resultado de una guardia no acredita competencia profesional.</p></>
      :<>{caseId&&<p>{caseId} · Rúbrica {version}</p>}
        <label>Tipo de problema<select value={type} onChange={e=>setType(e.target.value)}>
          {['Interfaz','Entrevista','Estudios','Contenido clínico','Evaluación','Cuenta','Otro'].map(t=><option key={t}>{t}</option>)}</select></label>
        <label>Mensaje<textarea maxLength={1200} rows={4} value={message} onChange={e=>setMessage(e.target.value)}/></label>
        <p>Evita datos personales y de pacientes. Solo se incluirán los campos visibles. Aún no hay un canal de envío confirmado. Descarga el reporte para revisarlo y compartirlo por tu cuenta.</p>
        {message.trim()&&<><strong>Vista previa</strong><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',userSelect:'text'}}>{report}</pre>
          <button type="button" onClick={async()=>{
            try{await navigator.clipboard.writeText(report);setNotice('Reporte copiado')}
            catch{setNotice('Selecciona y copia el texto de la vista previa.')}
          }}>Copiar reporte</button>
          {typeof navigator.share==='function'&&<button type="button" onClick={async()=>{
            try{await navigator.share({text:report})}catch{setNotice('No se compartió el reporte.')}
          }}>Compartir reporte</button>}
          <div role="status">{notice}</div></>}
        <button type="button" className="primary"  disabled={!message.trim()} onClick={()=>{
          const a=document.createElement('a');
          a.href=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));
          a.download='hipocrates-reporte.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
        }}>Descargar reporte</button></>}
      <button type="button" onClick={()=>dialog.current?.close()}>Cerrar</button>
      </>}
    </dialog>
  </div>
}
