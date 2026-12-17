import { useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { ClinicalCase, NursingLogEntry } from '../types/clinical';
import { studyResult } from '../data/studyMedia';

export function StudyMedia({patient,log}:{patient:ClinicalCase;log:NursingLogEntry}) {
  const viewer = useRef<HTMLDialogElement>(null);
  const [failed,setFailed] = useState(false);
  const [zoom,setZoom] = useState(1);
  const study = studyResult(patient,log);
  if (!study) return null;
  const media = study.media;
  if (!media || failed) return <p className="study-empty">{study.modality} · Imagen no disponible</p>;
  const label = {
    simulated:'Imagen simulada', licensed:'Imagen docente',
    'signal-simulator':'Trazado simulado', 'validated-trace':'Trazado validado',
  }[media.kind];
  return <figure className="study-media">
    <figcaption>{study.modality} · {label}{media.review === 'pending' && ' · Pendiente de revisión docente'}</figcaption>
    <button onClick={() => {setZoom(1); viewer.current?.showModal()}} aria-label="Ampliar imagen">
      <img src={media.src} alt={label} onError={() => setFailed(true)}/>
      <span><Maximize2 size={16}/> Ampliar imagen</span>
    </button>
    <p>{media.source}</p>
    <dialog ref={viewer} aria-label={label} className="study-zoom">
      <div>
        <button disabled={zoom===1} onClick={() => setZoom(zoom-1)} aria-label="Reducir">−</button>
        <b>{zoom}×</b>
        <button disabled={zoom===4} onClick={() => setZoom(zoom+1)} aria-label="Ampliar">+</button>
        <button aria-label="Cerrar imagen" onClick={() => viewer.current?.close()}><X/></button>
      </div>
      <div className="study-pan"><img alt={label} src={media.src} style={{width:zoom*100+'%'}}/></div>
      <p>{label}{media.review === 'pending' && ' · Pendiente de revisión docente'}</p>
    </dialog>
  </figure>;
}
