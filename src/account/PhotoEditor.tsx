import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Camera,Check,ImagePlus,RotateCcw,ZoomIn} from 'lucide-react';
import {useAccount} from './Session';
import {rpc} from './backend';
import {compress,draw,openRaster,ownPhoto,photoRequest,rectangle,type Crop} from './photo';
import './photo.css';

const center={x:.5,y:.5,zoom:1};
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

export function Portrait({children,revision,user,period,scope,preview}:{
  children:ReactNode;revision?:string|null;user?:string;period?:string;scope?:string;preview?:Blob
}){
  const [photo,setPhoto]=useState<{url:string;key:string}>();
  const key=[revision,user,period,scope].join('/');
  useEffect(()=>{
    if(!revision&&!preview){setPhoto(undefined);return}
    let active=true,url='';
    const read=preview?Promise.resolve(preview):user?ownPhoto(user):photoRequest('GET',revision!,undefined,{period:period!,scope:scope!});
    read.then(blob=>{
      if(active&&blob){url=URL.createObjectURL(blob);setPhoto({url,key})}
    }).catch(()=>{/* Keep the student's selected icon when offline. */});
    return ()=>{active=false;if(url)URL.revokeObjectURL(url)};
  },[key,preview]);
  return (preview||revision)&&photo?.key===key?<img className="portrait" alt="" src={photo.url}/>:children;
}

function Cropper({image,busy,apply,cancel,error}:{image:HTMLImageElement;busy:boolean;
  apply:(crop:Crop)=>void;cancel:()=>void;error:string}){
  const [crop,setCrop]=useState(center);
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const drag=useRef<{id:number;x:number;y:number;from:Crop}|null>(null);
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close()},[]);
  useEffect(()=>{draw(canvas.current!,image,crop)},[image,crop]);
  function pan(dx:number,dy:number,from:Crop){
    const {w,h,side}=rectangle(image,from);
    setCrop({...from,x:w===side ? 0.5 : clamp(from.x-dx*side/(w-side)),y:h===side ? 0.5 : clamp(from.y-dy*side/(h-side))});
  }
  return <dialog ref={dialog} className="photo-crop" aria-labelledby="crop-title" onCancel={e=>{e.preventDefault();if(!busy)cancel()}}>
    <small>Foto de perfil</small><h2 id="crop-title">Ajusta el encuadre</h2>
    <p>Arrastra la foto o usa las flechas para centrarla.</p>
    <canvas width="256" height="256" ref={canvas} tabIndex={0} aria-label="Vista previa circular. Mover con las flechas"
      onPointerDown={e=>{
        if(busy||!e.isPrimary)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,from:crop};
      }}
      onLostPointerCapture={()=>{drag.current=null}}
      onPointerMove={e=>{
        const start=drag.current;
        if(busy||start?.id!==e.pointerId)return;
        const size=e.currentTarget.clientWidth;
        pan((e.clientX-start.x)/size,(e.clientY-start.y)/size,start.from);
      }}
      onKeyDown={e=>{
        if(busy||!e.key.startsWith('Arrow'))return;
        e.preventDefault();
        pan(e.key==='ArrowLeft'?-.05:e.key==='ArrowRight' ? .05 : 0,e.key==='ArrowUp'?-.05:e.key==='ArrowDown' ? .05 : 0,crop);
      }}/>
    <div className="photo-zoom"><ZoomIn size={20}/>
      <input type="range" aria-label="Acercar foto" min="1" max="4" step=".01" value={crop.zoom} disabled={busy}
        onChange={e=>setCrop({...crop,zoom:Number(e.target.value)})}/>
      <button type="button" aria-label="Restablecer encuadre" onClick={()=>setCrop(center)} disabled={busy}><RotateCcw size={18}/></button>
    </div>
    {error&&<p role="alert">{error}</p>}
    <div className="crop-choices"><button type="button" disabled={busy} onClick={cancel}>Cancelar</button>
      <button className="primary" type="button" disabled={busy} onClick={()=>apply(crop)}><Check size={18}/>{busy?'Guardando…':'Usar foto'}</button></div>
  </dialog>;
}

export function PhotoEditor({icon,busy,setBusy,demo=false}:{icon:ReactNode;busy:boolean;setBusy:(v:boolean)=>void;demo?:boolean}){
  const {profile,user,update}=useAccount();
  const picker=useRef<HTMLInputElement>(null);
  const [image,setImage]=useState<HTMLImageElement>();
  const [local,setLocal]=useState<Blob>();
  const [error,setError]=useState('');
  const [note,setNote]=useState('');
  const revision=profile?.photo_revision??null;
  const hasPhoto=!!(revision||local);
  async function act(task:()=>Promise<void>,failure='No pudimos confirmar el cambio. Revisa tu conexión y vuelve a intentarlo.'){
    setBusy(true);setNote('');setError('');
    try{await task()}catch{
      setError(failure);
      // A dropped response may have followed a successful write.
      if(!demo&&user)await update().catch(()=>{});
    }finally{setBusy(false)}
  }
  async function save(crop:Crop){
    await act(async()=>{
      const jpeg=await compress(image!,crop);
      if(demo)setLocal(jpeg);
      else{await photoRequest('PUT',revision,jpeg);await update()}
      setImage(undefined);
      setNote(demo?'Vista previa local.':'Foto guardada. Solo tú puedes verla.');
    });
  }
  function remove(){
    if(!window.confirm('¿Eliminar esta foto y volver a tu avatar?'))return;
    act(async()=>{
      if(demo)setLocal(undefined);
      else{await photoRequest('DELETE',revision);await update()}
      setNote('Foto eliminada.');
    });
  }
  return <section className="photo-edit" aria-label="Foto de perfil">
    <div className="photo-row">
      <div className="photo-frame"><Portrait revision={revision} user={user??undefined} preview={local}>{icon}</Portrait></div>
      <div><small>{demo?'Prueba local':hasPhoto?'Tu foto':'Tu avatar'}</small>
        <button type="button" className="photo-pick" disabled={busy} onClick={()=>picker.current?.click()}>
          {hasPhoto?<Camera size={18}/>:<ImagePlus size={18}/>}{hasPhoto?'Cambiar foto':'Subir mi foto'}</button>
      </div>
    </div>
    <input hidden type="file" ref={picker} aria-label="Elegir una imagen" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif"
      onChange={e=>{
        const file=e.target.files?.[0];e.target.value='';
        if(file)act(async()=>setImage(await openRaster(file)),'No se pudo abrir la imagen. Prueba con una foto JPG, PNG o WebP de hasta 20 MB.');
      }}/>
    {demo&&<p>Prueba el recorte en este dispositivo. La foto se descarta al salir del perfil y no se sube a ningún servidor.</p>}
    {hasPhoto&&<button type="button" className="photo-remove" disabled={busy} onClick={remove}><RotateCcw size={16}/>Volver a mi avatar</button>}
    {revision&&profile?.competing&&<label className="opt"><input type="checkbox" checked={profile.photo_shared} disabled={busy}
      onChange={e=>{
        const visible=e.target.checked;
        act(async()=>{
          await rpc('share_photo',{revision,visible});await update();
          setNote(visible?'Foto visible para participantes del ranking.':'En el ranking se mostrará tu avatar.');
        });
      }}/>Mostrar mi foto a otros participantes del ranking</label>}
    {!demo&&<p>{hasPhoto?'Al cambiar de foto, la nueva vuelve a ser privada.':'Solo tú verás tu foto hasta que decidas compartirla en el ranking.'}</p>}
    {image?<Cropper image={image} busy={busy} apply={save} cancel={()=>{setImage(undefined);setError('')}} error={error}/>
      :error?<p role="alert">{error}</p>:note&&<p role="status">{note}</p>}
  </section>;
}
