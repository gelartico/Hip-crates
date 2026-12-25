import {Trust} from '../components/Trust';
import { createContext,useContext,useEffect,useState,useRef, type ReactNode } from 'react';
import { ArrowRight, LoaderCircle, LogIn } from 'lucide-react';
import { db,email,google,readResults,type Student,type School,type Result } from './backend';
import { Profile } from './Profile';
import './account.css';

type Account={
  user:string|null; profile:Student|null; schools:School[]; history:Result[];
  leave:()=>Promise<void>; refresh:()=>Promise<Result[]>; update:()=>Promise<void>;
};
const Session=createContext<Account|null>(null);
export const useAccount=()=>useContext(Session)!;
function guestMode(value?:boolean){
  try{
    if(value!==undefined) sessionStorage.setItem('hip.guest',String(value));
    return sessionStorage.getItem('hip.guest')==='true';
  }catch{return false}
}

function Access({guest}:{guest:()=>void}){
  const [mode,setMode]=useState<'start'|'login'|'signup'>('start');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function login(form?:FormData){
    if(!db || busy) return;
    setBusy(true); setMessage('');
    try{
      const redirectTo=location.origin+'/';
      if(!form){
        const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo}});
        if(error) throw error;
        return;
      }
      const credentials={email:String(form.get('email')).trim(),password:String(form.get('password'))};
      const {data,error}=mode==='signup'
        ? await db.auth.signUp({...credentials,options:{emailRedirectTo:redirectTo}})
        : await db.auth.signInWithPassword(credentials);
      if(error) throw error;
      if(!data.session) setMessage('Revisa tu correo para confirmar la cuenta. Abre el enlace en este navegador.');
    }catch{setMessage('No se pudo completar el acceso. Revisa tus datos y la conexión.')}
    finally{setBusy(false)}
  }
  return <main className="access">
    <div className="poster">
      <div className="crest"><img alt="" src="/hipocrates.svg"/></div>
      <h1>Hipócrates</h1><p>Tu próxima guardia empieza aquí</p>
      <img className="hospital" alt="" src="/guardia.svg"/>
    </div>
    <section className="access-menu">
      <small>{import.meta.env.TEST_ACCOUNTS?'Laboratorio · Cuentas descartables':import.meta.env.GAME_BETA?'Beta · Práctica local':'Simulador clínico'}</small>
      <h2>{mode==='signup'?'Crear cuenta':'Iniciar sesión'}</h2>
      {mode==='start'?<>
        {google&&<button className="google" disabled={busy} onClick={()=>login()}><b aria-hidden="true">G</b> Continuar con Google</button>}
        {email && <button className="outline" disabled={busy} onClick={()=>setMode('login')}><LogIn size={18}/> Iniciar sesión con correo</button>}
        {!google && <p>{email?'Prueba local descartable. Usa un correo ficticio y una contraseña de prueba.':'Las cuentas aún no están habilitadas en esta vista previa. Puedes jugar las 16 guardias como invitado.'}</p>}
        {google && <p>Inicia sesión para guardar tu progreso en otros dispositivos. El ranking es opcional.</p>}
      </>:<form onSubmit={e=>{e.preventDefault();login(new FormData(e.currentTarget))}}>
        <label>Correo<input required type="email" name="email" autoComplete="email"/></label>
        <label>Contraseña<input required minLength={8} name="password" type="password" autoComplete={mode==='login'?'current-password':'new-password'}/></label>
        <button disabled={busy} className="primary">{mode==='login'?'Iniciar sesión':'Crear cuenta'}</button>
        <button type="button" onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('')}}>{mode==='login'?'Crear cuenta':'Ya tengo cuenta'}</button>
        <button type="button" onClick={()=>{setMode('start');setMessage('')}}>Volver</button>
      </form>}
      {message && <p role="alert">{message}</p>}
      {mode==='start' && <button className="guest-play" onClick={guest}>Jugar como invitado <ArrowRight size={19}/></button>}
    </section>
    <Trust/>
  </main>;
}

export function AccountGate({children}:{children:ReactNode}){
  const [guest,setGuest]=useState(()=>guestMode());
  const [user,setUser]=useState<string|null>(null);
  const [ready,setReady]=useState(!db);
  const [error,setError]=useState(false);
  const [history,setHistory]=useState<Result[]>([]);
  const [profile,setProfile]=useState<Student|null>(null);
  const [schools,setSchools]=useState<School[]>([]);
  const current=useRef<string|null>(null);
  async function load(id:string){
    const [person,catalog,rows]=await Promise.all([
      db!.from('students').select().eq('user_id',id).maybeSingle(),
      db!.from('institutions').select().order('label'),readResults(id)
    ]);
    if(person.error||catalog.error) throw person.error||catalog.error;
    if(current.current!==id) return;
    setProfile(person.data);setSchools(catalog.data);setHistory(rows);
  }
  useEffect(()=>{
    if(!db) return;
    let active=true;
    const {data}=db.auth.onAuthStateChange((event,session)=>{
      if(!active) return;
      const id=session?.user.id??null;
      if(id && id===current.current) return;
      current.current=id;
      setHistory([]);setProfile(null);setSchools([]);setUser(null);setError(false);
      if(!id){setReady(true);return}
      guestMode(false);setGuest(false);setReady(false);
      // Never call back into Auth while its notification lock is held.
      setTimeout(async()=>{
        if(!active||current.current!==id) return;
        try{
          const {data,error}=await db!.auth.getUser();
          if(error||data.user?.id!==id) throw error;
          await load(id);
          if(active&&current.current===id){setUser(id);setReady(true)}
        }catch{if(active&&current.current===id)setError(true)}
      },0);
    });
    return ()=>{active=false;current.current=null;data.subscription.unsubscribe()};
  },[]);
  async function leave(){
    guestMode(false);setGuest(false);
    if(db && current.current){
      const {error}=await db.auth.signOut({scope:'local'});
      if(error) throw error;
    }
  }
  async function refresh(){
    if(!user) return [];
    const rows=await readResults(user);
    if(current.current===user) setHistory(rows);
    return rows;
  }
  const frame=(node:ReactNode)=><div className="station-frame game account">{node}</div>;
  return <Session.Provider value={{user,profile,history,schools,leave,refresh,update:()=>load(user!)}}>
    {error?frame(<main className="hub"><h1>No pudimos recuperar tu perfil</h1><button onClick={()=>location.reload()}>Reintentar</button>
      <button onClick={()=>leave().catch(()=>setError(true))}>Cerrar sesión</button></main>)
    :!ready?frame(<div className="session-loader"><LoaderCircle/> Comprobando sesión…</div>)
    :user&&!profile?frame(<main className="hub"><Profile/></main>)
    :user||guest?children:frame(<Access guest={()=>{guestMode(true);setGuest(true)}}/>)}
  </Session.Provider>
}
