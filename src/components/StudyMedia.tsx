import { useLayoutEffect, useRef, useState } from 'react';
import { Maximize2, ArrowLeft } from 'lucide-react';
import type { ClinicalCase, NursingLogEntry } from '../types/clinical';
import { studyResult } from '../data/studyMedia';

export function StudyMedia({patient,log}:{patient:ClinicalCase;log:NursingLogEntry}) {
  const viewer = useRef<HTMLDialogElement>(null);
  const [failed,setFailed] = useState(false);
  const [zoom,setZoom] = useState(2);
  const pan = useRef<HTMLDivElement>(null);
  function centerImage() {
    const el = pan.current;
    if (el) el.scrollTo((el.scrollWidth-el.clientWidth)/2,(el.scrollHeight-el.clientHeight)/2);
  }
  useLayoutEffect(centerImage,[zoom]);
  const study = studyResult(patient,log);
  if (!study) return <p className="study-empty">Solo informe. Este estudio no tiene imagen adjunta.</p>;
  const media = study.media;
  if (!media) return <p className="study-empty">{study.modality} · Solo informe. Este estudio no tiene imagen adjunta.</p>;
  if (failed) return <p className="study-empty" role="status">{study.modality} · La imagen no pudo cargarse. Puedes leer el informe debajo.</p>;
  const label = {
    simulated:'Imagen simulada', licensed:'Imagen docente',
    'signal-simulator':'Trazado simulado', 'validated-trace':'Trazado validado',
  }[media.kind];
  function openViewer() {
    setZoom(2);
    viewer.current?.showModal();
    centerImage();
  }
  return <figure className="study-media">
    <button onClick={openViewer} aria-label="Ampliar imagen">
      <img src={media.src} alt={label} onError={() => setFailed(true)}/>
    </button>
    <figcaption>
      <span title={media.source}>{study.modality} · {label}{media.review === 'pending' && ' · Pendiente de revisión docente'}</span>
      <button aria-label="Ver en pantalla completa" onClick={openViewer}><Maximize2 size={16}/> Ampliar</button>
    </figcaption>
    <dialog ref={viewer} aria-label={label} className="study-zoom">
      <div>
        <button aria-label="Cerrar imagen" onClick={() => viewer.current?.close()}><ArrowLeft size={18}/> Volver</button>
        <button disabled={zoom===1} onClick={() => setZoom(zoom-1)} aria-label="Reducir">−</button>
        <b>{zoom}×</b>
        <button disabled={zoom===4} onClick={() => setZoom(zoom+1)} aria-label="Ampliar">+</button>
      </div>
      <div className="study-pan" ref={pan}><img onLoad={centerImage} alt={label} src={media.src} style={{width:zoom*100+'%'}}/></div>
      <p>{label} · {media.source}{media.review === 'pending' && ' · Pendiente de revisión docente'}</p>
    </dialog>
  </figure>;
}
