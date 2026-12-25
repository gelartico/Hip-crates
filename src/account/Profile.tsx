import {stages,saveRound} from './play';
import { useState } from 'react';
import { Activity, Brain, Flower, HeartPulse, Orbit, Stethoscope } from 'lucide-react';
import { useAccount } from './Session';
import {PhotoEditor} from './PhotoEditor';
import {photoRequest} from './photo';
import { rpc } from './backend';

const icons=[HeartPulse,Brain,Orbit,Stethoscope,Flower,Activity];
const labels=['Corazón','Cerebro','Órbita','Estetoscopio','Flor','Pulso'];
export function Avatar({index}:{index:number}){
  const Icon=icons[index];
  return <span className={'portrait portrait-'+index}><Icon size={24}/></span>;
}

export function Profile(){
  const {profile:p,user,schools,leave,update}=useAccount();
  const [school,setSchool]=useState(p?.institution??'');
  const [portrait,setPortrait]=useState(p?.avatar??0);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const sites=schools.find(s=>s.id===school)?.campuses??[];
  async function save(form:FormData){
    setBusy(true);setMessage('');
    try{
      const stage=form.get('stage');
      const supported=import.meta.env.TEST_ACCOUNTS || p?.study_stage!==undefined;
      await rpc(supported?'profile_stage':'profile_save',{...(supported?{stage:stage||null}:{}),firstname:form.get('first'),lastname:form.get('last'),handle:form.get('alias'),
        portrait,school,site:form.get('campus'),opt_in:form.has('consent')});
      await update();setMessage('Perfil guardado.');
    }catch(error){
      setMessage((error as {code?:string}).code==='23505'?'El alias ya está en uso. Elige otro.':'Revisa tus datos y vuelve a intentar.');
    }finally{setBusy(false)}
  }
  async function exit(erase=false){
    if(erase && !window.confirm('¿Eliminar tu cuenta, tu foto, tus partidas y tu posición de forma permanente?'))return;
    setBusy(true);
    try{
      if(erase){
        if(p?.photo_revision)await photoRequest('DELETE',p.photo_revision);
        await rpc('erase_student');saveRound(user);
      }
      await leave();
    }catch{setMessage('No se pudo completar la operación. Comprueba tu conexión.')}
    finally{setBusy(false)}
  }
  if(!user)return <><h1>Perfil de invitado</h1><p>Juega sin cuenta. Tus partidas no se guardan en la clasificación ni en otros dispositivos.</p>
    {import.meta.env.PHOTO_DEMO&&<PhotoEditor icon={<Avatar index={portrait}/>} busy={busy} setBusy={setBusy} demo/>}
    <button className="primary" onClick={()=>exit()}>Volver al acceso</button></>;
  return <>
    <small>Tu identidad en Hipócrates</small>
    <h1>{p?'Mi perfil':'Crea tu perfil'}</h1>
    {p?.photo_revision!==undefined&&<PhotoEditor icon={<Avatar index={portrait}/>} busy={busy} setBusy={setBusy}/>}
    <form onSubmit={e=>{e.preventDefault();save(new FormData(e.currentTarget))}}>
      <fieldset><legend>{p?.photo_revision?'Avatar de respaldo':'Avatar'}</legend><div className="portraits">{icons.map((_,i)=>
        <button key={i} aria-label={labels[i]} aria-pressed={i===portrait} type="button" onClick={()=>setPortrait(i)}>
          <Avatar index={i}/></button>)}</div></fieldset>
      <div className="names">
        <label>Nombre<input autoComplete="given-name" name="first" defaultValue={p?.first_name} maxLength={60} required/></label>
        <label>Apellido<input autoComplete="family-name" name="last" defaultValue={p?.last_name} maxLength={60} required/></label>
      </div>
      <label>Alias público<input name="alias" defaultValue={p?.alias} minLength={3} maxLength={22} pattern="[a-zA-Z0-9_]+" autoCapitalize="none" required/></label>
      <p>Usa de 3 a 22 letras sin tildes, números o guion bajo. Evita datos personales.</p>
      <label>Universidad<select required value={school} onChange={e=>setSchool(e.target.value)}>
        <option value="">Elige tu universidad</option>{schools.map(s=><option value={s.id} key={s.id}>{s.label}</option>)}</select></label>
      {sites.length>0 && <label>Sede<select key={school} required name="campus" defaultValue={school===p?.institution?p.campus??'':''}>
        <option value="">Elige tu sede</option>{sites.map(s=><option key={s}>{s}</option>)}</select></label>}
      {(import.meta.env.TEST_ACCOUNTS||p?.study_stage!==undefined)&&<label>Etapa académica · opcional<select name="stage" defaultValue={p?.study_stage??''}>
        <option value="">Sin declarar</option>
        {Object.entries(stages).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select></label>}
      <p>La universidad, la sede y la etapa son autodeclaradas. No se verifica la afiliación.</p>
      <label className="opt"><input name="consent" type="checkbox" defaultChecked={p?.competing}/>
        Quiero aparecer con mi alias y XP en el ranking global y en los de mi universidad, sede y etapa si la declaro.</label>
      <p>Solo los participantes ven alias y XP. Los visitantes ven totales anónimos. Al participar se incluyen tus mejores partidas de la temporada. Puedes retirarte cuando quieras. Tu nombre y correo son privados.</p>
      <button className="primary" disabled={busy}>{p?'Guardar cambios':'Guardar perfil'}</button>
    </form>
    {message&&<p role="status">{message}</p>}
    <button className="outline" disabled={busy} onClick={()=>exit()}>Cerrar sesión</button>
    <button className="danger" disabled={busy} onClick={()=>exit(true)}>Eliminar cuenta</button>
  </>;
}
