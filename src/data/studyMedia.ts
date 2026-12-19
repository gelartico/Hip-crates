import type { AvailableOrder, ClinicalCase, NursingLogEntry } from '../types/clinical';

type Modality = NonNullable<AvailableOrder['modality']>;
export type Media = {
  caseId:string; studyId:string; report:string; src:string; source:string;
  finding:'normal'|'abnormal';
  review:'pending'|'approved';
} & (
  | { modality:'ECG'; kind:'validated-trace'|'signal-simulator' }
  | { modality:Exclude<Modality,'ECG'>; kind:'simulated'|'licensed' }
);

// Add reviewed batches here. The exact report is part of the association:
// changed findings invalidate a previously reviewed image.
const batches: Media[][] = [[{
  caseId: 'caso_resp_001',
  studyId: 'rx_torax_pneumo',
  modality: 'RX',
  kind: 'simulated',
  finding: 'abnormal',
  review: 'approved',
  report: 'Consolidación alveolar lobar en lóbulo inferior derecho (LID) con broncograma aéreo franco. Senos costofrénicos libres.',
  source: 'Proyección frontal PA · Simulación generada con OpenAI a partir del informe del caso.',
  src: '/estudios/torax-pa-61f8fca5.png',
}], [
  {
    caseId:'PLE-02', studyId:'eco', modality:'Ecografía', kind:'simulated',
    finding:'abnormal', review:'approved', src:'/estudios/eco-5ccff717.png',
    report:'Colección septada a la derecha.',
    source:'Simulación con IA · Plano intercostal longitudinal derecho.',
  },
  {
    caseId:'PAN-01', studyId:'us', modality:'Ecografía', kind:'simulated',
    finding:'abnormal', review:'approved', src:'/estudios/eco-3e41bb49.png',
    report:'Litiasis vesicular sin dilatación de la vía biliar.',
    source:'Simulación con IA · Dos vistas longitudinales de vesícula y vía biliar.',
  },
  {
    caseId:'PAN-02', studyId:'us', modality:'Ecografía', kind:'simulated',
    finding:'abnormal', review:'approved', src:'/estudios/eco-4b378406.png',
    report:'Vía biliar dilatada y cálculo en colédoco.',
    source:'Simulación con IA · Eje largo oblicuo de la vía biliar.',
  },
]];
declare const __LOCAL_STUDY__: Media | null;
const local = typeof __LOCAL_STUDY__ !== 'undefined' ? __LOCAL_STUDY__ : null;

export function modality(order: AvailableOrder): Modality | undefined {
  if (order.imageType === 'ecg') return 'ECG';
  if (order.modality) return order.modality;
  if (order.id === 'veda' || order.id === 'veda_urgente') return 'VEDA';
  if (order.imageType === 'xray') return 'RX';
  if (order.imageType === 'angiotac') return 'TC';
  if (order.tipo === 'imagen') return 'Imagen';
}

export function studyResult(patient:ClinicalCase, log:NursingLogEntry, catalog:Media[]=batches.flat()) {
  if (patient.id !== log.caseId || !log.orderId) return;
  const order = patient.ordenes_disponibles.estudios.find(o => o.id === log.orderId);
  if (!order) return;
  const type = modality(order);
  if (!type) return;
  const candidates = local?.caseId === patient.id && local.studyId === order.id ? [local] : catalog;
  const matches = candidates.filter(m =>
    !!m.source && !!m.src && (m.finding === 'normal' || m.finding === 'abnormal') &&
    m.caseId === patient.id && m.studyId === order.id && m.modality === type &&
    m.report === order.reporte && m.report === log.responseText &&
    (m.review === 'approved' || (m === local && m.review === 'pending')) &&
    (type !== 'ECG' || m.kind === 'signal-simulator' || m.kind === 'validated-trace'));
  return {
    caseId: patient.id, studyId:order.id, modality:type, report:log.responseText,
    reportSource:'Catálogo del caso', media: matches.length === 1 ? matches[0] : undefined,
  };
}
