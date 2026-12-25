import type {Round} from './account/play';
import { useAccount } from './account/Session';
import { Game, rpc, standings } from './account/backend';
import {receipt,type Receipt,type Standing} from './account/rewards';
import {Completion} from './components/Completion';
import type {Page} from './account/Dashboard';
import './components/guardia.css';
import React, { useRef, useState } from 'react';
import { CLINICAL_CASES } from './data/cases';
import { VitalSigns, ClinicalStage, ChatMessage, NursingLogEntry, ClinicalCase } from './types/clinical';
import { Header } from './components/Navigation/Header';
import { changes, type Decision, Review, respiratoryId, type Attempt } from './components/Guardia';
import {interview,type Context} from './interview/answer';
import { topic04, interviewAnswer } from './data/drafts/topic04';
import { Launch } from './components/Launch';
import { respiratoryBank } from './data/drafts/respiratory';
import { approvedBank } from './data/drafts/approved';
import { facultyBank } from './data/drafts/faculty';
import { BatchMenu, BatchReview } from './components/BatchReview';
import { Teacher } from './components/Teacher';
import { Mission } from './components/Mission';
import { Station } from './components/Station';
import { ClinicalDebrief } from './components/ClinicalDebrief';
import { CaseCreatorModal } from './components/CaseCreatorModal';
import { WelcomeStageModal } from './components/WelcomeStageModal';
import { OrderResolution } from './utils/orderSystem';
import { processStudentInteraction } from './utils/clinicalEngine';
import { medicalAudio } from './utils/audioSynth';
import { X } from 'lucide-react';
import './components/mission.css';
import confetti from 'canvas-confetti';

const WELCOME_STAGE_0_MESSAGE = `¡Bienvenidos a Hipócrates, el mejor simulador de casos clínicos! 🩺🤖

Por favor, selecciona el módulo o especialidad que deseas practicar hoy:

1️⃣ 🫁 **Respiratorio**
2️⃣ 🫀 **Cardio**
3️⃣ 🧠 **Neuro**
4️⃣ 🫄 **Digestivo**
5️⃣ 🎲 **Hipócrates elige el módulo** (Caso aleatorio sorpresa)

*Escribe el número o el nombre del módulo para comenzar el caso.*`;

// The clinical review bank is absent from normal release builds.
const route = import.meta.env.TEACHER_BUILD ? new URLSearchParams(location.search).get('revision') : null;
const bank = import.meta.env.TEACHER_BUILD && route
  ? topic04(CLINICAL_CASES.find(c => c.id === respiratoryId)!) : [];
const approved = [...respiratoryBank(), ...approvedBank()];
const batchRoute = import.meta.env.FACULTY ? new URLSearchParams(location.search).get('revision') : null;
const faculty = import.meta.env.FACULTY ? facultyBank() : [];
const teacherEntry = faculty.find(item => item.route === batchRoute);
const review = teacherEntry || bank.find((_, i) => route === '04-' + (i+1));


export default function App() {
  const [selected,setSelected] = useState(respiratoryId);
  const entry = teacherEntry || approved.find(item=>item.patient.id===selected);
  const scene = entry?.scene || review?.scene;
  const run = useRef<Game|null>(null);
  const session = useRef(0);
  const conversation = useRef<Context|undefined>(undefined);
  const [casesList, setCasesList] = useState<ClinicalCase[]>(CLINICAL_CASES);
  const [currentCaseId, setCurrentCaseId] = useState<string>('caso_resp_001');
  const activeCase = entry?.patient || review?.patient || casesList.find((c) => c.id === currentCaseId) || casesList[0];

  const [vitals, setVitals] = useState<VitalSigns>(activeCase.initialVitals);
  const [stage, setStage] = useState<ClinicalStage>('initial');
  const [administeredActions, setAdministeredActions] = useState<string[]>([]);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);
  const [phase, setPhase] = useState<'receive' | 'attend' | 'review'>('receive');
  const [decision, setDecision] = useState<Decision>();
  const [previous, setPrevious] = useState<Attempt>();
  const guard = !!entry || !!review || activeCase.id === respiratoryId;
  const attending = !guard || phase === 'attend';
  React.useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [phase, currentCaseId]);

  function changeCase(id: string) {
    setCurrentCaseId(id);
    setPhase(id === respiratoryId ? 'receive' : 'attend');
    setPrevious(undefined);
  }

  function canLeave() {
    return !guard || !attending || window.confirm('¿Salir sin entregar? Se perderá el progreso de esta guardia.');
  }


  // Efficiency budget & Hospital timer
  const [efficiencyPoints, setEfficiencyPoints] = useState<number>(100);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(0);

  // Modals state
  const [isDebriefModalOpen, setIsDebriefModalOpen] = useState<boolean>(false);
  const [isCaseCreatorModalOpen, setIsCaseCreatorModalOpen] = useState<boolean>(false);

  // Initial patient greeting per case
  const getInitialMessage = (c: typeof activeCase): ChatMessage => {
    if (scene) return {id:'arrival',sender:'system',text:c.chiefComplaint,timestamp:'08:00'};
    if (c.id === 'caso_resp_001') {
      return {
        id: `init-${Date.now()}`,
        sender: 'robodoc',
        text: `Doctora... (toso con dificultad, me sujeto el costado derecho del tórax con dolor pleurítico y respiro agitada)... me falta el aire... cada vez que toso o respiro hondo siento una cuchillada en el costado derecho... además tengo más de 38°C de fiebre y lo que escupo sale de un color marrón herrumbroso... por favor, ayúdeme...`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }

    if (c.id === 'caso_neu_001') {
      return {
        id: `init-${Date.now()}`,
        sender: 'robodoc',
        text: `Doc... tor... (hablo con mucho esfuerzo, arrastrando las palabras, con asimetría facial y caída labial derecha)... no... brazo... no puedo... mover... el brazo... ni la pierna... derecha... se me durmió... de golpe... hace... una hora...`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }

    if (c.id === 'caso_car_001') {
      return {
        id: `init-${Date.now()}`,
        sender: 'robodoc',
        text: `Ufff... doctor... (me llevo la mano al centro del pecho con dolor opresivo angustiante)... me aprieta horrible desde hace dos horas... siento como si una losa enorme me estuviera aplastando el pecho... me entra un sudor muy frío y náuseas... y se me sube a la mandíbula y al brazo izquierdo... por favor, ayúdeme...`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }

    if (c.id === 'caso_dig_001' || c.id === 'caso_001') {
      return {
        id: `init-${Date.now()}`,
        sender: 'robodoc',
        text: `Ufff... doctor/a... (me llevo la mano al abdomen superior con molestia sorda y pesadez)... qué bueno que me atiende... vengo porque desde hace tres meses tengo un dolor sordo y pesado aquí en la boca del estómago que empeora mucho cada vez que como... además me lleno apenas con dos bocados y ya he perdido 8 kilos... me noto muy cansado y débil... por favor, ayúdeme...`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }

    if (c.id === 'caso_004') {
      return {
        id: `init-${Date.now()}`,
        sender: 'robodoc',
        text: `Doctor... (con voz apagada, débil y con temblor)... me siento muy débil, mareado y con mucho frío... cada vez que intento sentarme o pararme se me nubla la vista por completo y siento que me desmayo... además tengo la boca muy seca y en las últimas 24 horas fui dos veces de cuerpo y salió todo negro, negro como alquitrán y con un olor espantoso... ayúdeme por favor...`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }

    const isMale = c.gender === 'masculino';
    return {
      id: `init-${Date.now()}`,
      sender: 'robodoc',
      text: isMale
        ? `Ufff... doctor... (me llevo la mano al centro del pecho con dolor opresivo)... me aprieta horrible desde hace dos horas... siento como si una losa enorme me estuviera aplastando... me entra un sudor muy frío y muchas náuseas... por favor, ayúdeme...`
        : `Ay doctor... (respiro agitada y con dificultad)... casi no puedo hablar... siento una punzada intensa en el pecho cada vez que tomo aire y un ahogo tremendo...`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  };

  const [patientMessages, setPatientMessages] = useState<ChatMessage[]>([
    {
      id: 'init-welcome',
      sender: 'robodoc',
      text: WELCOME_STAGE_0_MESSAGE,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Initial Nursing/System Log
  const getInitialNursingLogs = (): NursingLogEntry[] => [
    {
      id: 'log-init-1',
      timestamp: '08:00',
      department: 'Enfermería de Urgencias',
      orderText: scene?.setting || 'Ingreso en Box 1 de Urgencias',
      responseText: scene ? activeCase.chiefComplaint : 'Paciente monitorizado. Vía venosa periférica permeable. Monitor activo.',
      cost: 0,
      waitTimeMin: 0,
      tipo: 'tratamiento',
    },
  ];

  const [nursingLogs, setNursingLogs] = useState<NursingLogEntry[]>(getInitialNursingLogs());

  // ETAPA 1: Select module from modal or command
  const handleSelectModule = (choice: 1 | 2 | 3 | 4 | 5) => {
    let targetCaseId = 'caso_resp_001';
    if (choice === 1) targetCaseId = 'caso_resp_001';
    else if (choice === 2) targetCaseId = 'caso_car_001';
    else if (choice === 3) targetCaseId = 'caso_neu_001';
    else if (choice === 4) targetCaseId = 'caso_dig_001';
    else if (choice === 5) {
      const pool = ['caso_resp_001', 'caso_car_001', 'caso_neu_001', 'caso_dig_001'];
      targetCaseId = pool[Math.floor(Math.random() * pool.length)];
    }

    const selectedCase = casesList.find((c) => c.id === targetCaseId) || casesList[0];
    changeCase(selectedCase.id);
    setVitals({ ...selectedCase.initialVitals });
    setStage('initial');
    setAdministeredActions([]);
    setEfficiencyPoints(100);
    setElapsedMinutes(0);
    session.current++;
    conversation.current=undefined;
    setIsSimulating(false);
    setPatientMessages([getInitialMessage(selectedCase)]);
    setNursingLogs(getInitialNursingLogs());
    setIsWelcomeModalOpen(false);

    if (selectedCase.id !== respiratoryId) medicalAudio.speakText(getInitialMessage(selectedCase).text, selectedCase.gender === 'femenino');
  };

  // Reset case
  const handleResetCase = () => {
    setVitals({ ...activeCase.initialVitals });
    setStage('initial');
    setAdministeredActions([]);
    setEfficiencyPoints(100);
    setElapsedMinutes(0);
    session.current++;
    conversation.current=undefined;
    setIsSimulating(false);
    setPatientMessages([getInitialMessage(activeCase)]);
    setNursingLogs(getInitialNursingLogs());
  };

  // Switch case
  const handleSelectCase = (caseId: string) => {
    const newCase = casesList.find((c) => c.id === caseId) || casesList[0];
    changeCase(caseId);
    setVitals({ ...newCase.initialVitals });
    setStage('initial');
    setAdministeredActions([]);
    setEfficiencyPoints(100);
    setElapsedMinutes(0);
    session.current++;
    conversation.current=undefined;
    setIsSimulating(false);
    setPatientMessages([getInitialMessage(newCase)]);
    setNursingLogs(getInitialNursingLogs());
  };

  // Load new case from CaseCreatorModal
  const handleLoadCaseToSimulator = (newCase: ClinicalCase) => {
    setCasesList((prev) => [newCase, ...prev.filter((c) => c.id !== newCase.id)]);
    changeCase(newCase.id);
    setVitals({ ...newCase.initialVitals });
    setStage('initial');
    setAdministeredActions([]);
    setEfficiencyPoints(100);
    setElapsedMinutes(0);
    session.current++;
    conversation.current=undefined;
    setIsSimulating(false);
    setPatientMessages([getInitialMessage(newCase)]);
    setNursingLogs(getInitialNursingLogs());
  };

  // ========================================================
  // CENTRAL COLUMN: Anamnesis / Chat with Gemini (First person)
  // ========================================================
  const handleSendPatientMessage = async (text: string) => {
    if (!text.trim() || isSimulating) return;
    if (guard) {
      const result = scene && !scene.provisional
        ? {text:interviewAnswer(scene,text),context:undefined}
        : interview({caseId:activeCase.id,speaker:scene?.speaker,interview:scene?.interview},text,conversation.current);
      conversation.current=result.context;
      const message:ChatMessage={id:crypto.randomUUID(),sender:'student',text:text.trim(),timestamp:'08:00'};
      const reply:ChatMessage={id:crypto.randomUUID(),sender:'system',type:'anamnesis',text:result.text,timestamp:'08:00'};
      setPatientMessages(prev=>[...prev,message,reply]);
      return;
    }
    if (!guard && /^(?:m[oó]dulo )?(?:[1-5](?:️⃣)?|respiratorio|cardio|neuro|digestivo|hip[oó]crates elige|aleatorio|sorpresa)$/i.test(text.trim()) && !canLeave()) return;

    const requestSession = session.current;
    const studentMessage: ChatMessage = {
      id: `msg-${Date.now()}-student`,
      sender: 'student',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setPatientMessages((prev) => [...prev, studentMessage]);
    setIsSimulating(true);

    try {
      let result;

      // Server proxy call to /api/chat
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text.trim(),
            caseId: activeCase.id,
            currentVitals: vitals,
            currentStage: stage,
            history: patientMessages.filter(m => !m.isPhysicalExam).slice(-5).map(({ type, changes, ...message }) => message),
            administeredActions,
          }),
        });

        if (response.ok) {
          result = await response.json();
        }
      } catch (networkError) {
        console.warn('Network API not available, using clinical engine:', networkError);
      }

      if (!result || !result.reply) {
        result = processStudentInteraction(
          text.trim(),
          activeCase,
          vitals,
          stage,
          administeredActions
        );
      }

      if (requestSession !== session.current) return;
      let speaker = activeCase;
      if (result.isWelcomeStage) {
        setIsWelcomeModalOpen(true);
      }

      if (result.selectedCaseId) {
        const selectedId = result.selectedCaseId;
        const nextCase = casesList.find((c) => c.id === selectedId);
        if (nextCase) {
          speaker = nextCase;
          changeCase(nextCase.id);
          setVitals({ ...nextCase.initialVitals });
          setStage('initial');
          setAdministeredActions([]);
          setEfficiencyPoints(100);
          setElapsedMinutes(0);
          setNursingLogs(getInitialNursingLogs());
          setIsWelcomeModalOpen(false);
        }
      }

      if (result.vitalUpdates) {
        setVitals((prev) => ({
          ...prev,
          ...result.vitalUpdates,
        }));
      }

      if (result.stageUpdate) {
        setStage(result.stageUpdate);
      }

      if (result.actionDetected && !administeredActions.includes(result.actionDetected)) {
        setAdministeredActions((prev) => [...prev, result.actionDetected]);
      }

      const robodocMessage: ChatMessage = {
        id: `msg-${Date.now()}-robodoc`,
        sender: 'robodoc',
        text: result.reply,
        changes: guard ? changes(vitals, result.vitalUpdates) : undefined,
        type: result.actionDetected ? 'treatment' : undefined,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setPatientMessages((prev) => result.selectedCaseId ? [robodocMessage] : [...prev, robodocMessage]);

      // Voice synthesis
      if (!guard && result.selectedCaseId !== respiratoryId) medicalAudio.speakText(result.reply, speaker.gender === 'femenino');
    } catch (err) {
      console.error('Error handling student query:', err);
    } finally {
      if (requestSession === session.current) setIsSimulating(false);
    }
  };

  // ========================================================
  // RIGHT COLUMN: Terminal de Órdenes y Enfermería
  // Validates order against JSON, updates cost and wait time
  // ========================================================
  const handleOrderProcessed = (resolution: OrderResolution, orderText: string) => {
    if (guard && !scene?.provisional && resolution.actionId && nursingLogs.some(l => l.actionId === resolution.actionId)) return;
    // 1. Deduct efficiency points
    setEfficiencyPoints((pts) => Math.max(0, pts - resolution.cost));

    // 2. Advance simulated hospital time
    setElapsedMinutes((prevMins) => prevMins + resolution.waitTimeMin);

    // Compute formatted time (starting at 08:00)
    const newTotalMins = 8 * 60 + elapsedMinutes + resolution.waitTimeMin;
    const hrs = Math.floor(newTotalMins / 60) % 24;
    const mins = newTotalMins % 60;
    const timeFormatted = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;

    // 3. Create and append nursing log entry
    const effect = guard && resolution.actionId
      ? activeCase.expectedActions.find(a => a.id === resolution.actionId)?.vitalImpact
        ?? activeCase.contraindicatedActions.find(a => a.id === resolution.actionId)?.vitalPenalty
      : undefined;
    if (effect) setVitals(v => ({...v, ...effect}));
    const newLog: NursingLogEntry = {
      changes: changes(vitals, effect),
      id: `log-${Date.now()}`,
      timestamp: scene?.provisional?'':timeFormatted,
      department: resolution.department,
      afterMessages: patientMessages.length,
      orderText,
      caseId: activeCase.id,
      orderId: resolution.matchedOrder?.id,
      actionId: resolution.actionId,
      responseText: guard && !scene && resolution.tipo === 'rechazado' ? 'Se registró la decisión de alta.'
        : guard && resolution.actionId === 'antibiotic_therapy'
        ? resolution.responseText.replace(' cubriendo Streptococcus pneumoniae y atípicos', '')
        : resolution.responseText,
      cost: resolution.cost,
      waitTimeMin: resolution.waitTimeMin,
      tipo: resolution.tipo,
      valores: resolution.valores,
      imageType: resolution.imageType,
    };

    if(resolution.actionId)run.current?.register(resolution.actionId);
    setNursingLogs((prev) => [...prev, newLog]);

    // 5. If order triggers clinical treatment or penalty
    if (resolution.actionId) {
      if (!administeredActions.includes(resolution.actionId)) {
        setAdministeredActions((prev) => [...prev, resolution.actionId!]);
      }

      if (
        resolution.actionId === 'urgent_reperfusion' ||
        resolution.actionId === 'oncology_consult' ||
        (resolution.actionId === 'order_endoscopy' && activeCase.id === 'caso_004')
      ) {
        setStage('resolved');
        setVitals((v) => ({
          ...v,
          painScore: 1,
          heartRate: 80,
          bpSystolic: Math.max(115, v.bpSystolic),
          bpDiastolic: Math.max(72, v.bpDiastolic),
        }));
        try {
          confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        } catch {}
      } else if (
        resolution.actionId === 'give_nsaids' ||
        resolution.actionId === 'give_nsaids_gastric' ||
        resolution.actionId === 'reinit_nsaid_error'
      ) {
        setStage('worsened');
        setVitals((v) => ({
          ...v,
          bpSystolic: Math.max(75, v.bpSystolic - 15),
          heartRate: Math.min(135, v.heartRate + 15),
          painScore: Math.min(10, v.painScore + 4),
        }));
      } else if (resolution.actionId === 'fluid_resuscitation') {
        setStage((s) => (s === 'initial' ? 'improving' : s));
        setVitals((v) => ({
          ...v,
          bpSystolic: 105,
          bpDiastolic: 68,
          heartRate: 94,
        }));
      } else if (resolution.actionId === 'blood_transfusion') {
        setStage((s) => (s === 'initial' ? 'improving' : s));
        setVitals((v) => ({
          ...v,
          bpSystolic: 115,
          bpDiastolic: 72,
          heartRate: 84,
        }));
      } else if (resolution.actionId === 'high_dose_ppi' || resolution.actionId === 'give_ppi') {
        setStage((s) => (s === 'initial' ? 'improving' : s));
        setVitals((v) => ({
          ...v,
          painScore: Math.max(1, v.painScore - 2),
        }));
      } else if (resolution.actionId === 'iron_replacement') {
        setStage((s) => (s === 'initial' ? 'improving' : s));
      } else if (
        resolution.actionId === 'premature_discharge_gastric' ||
        resolution.actionId === 'discharge_error'
      ) {
        setStage('critical');
        setVitals((v) => ({
          ...v,
          bpSystolic: 65,
          bpDiastolic: 40,
          heartRate: 135,
          painScore: 7,
        }));
      } else if (resolution.actionId === 'sengstaken_error') {
        setStage('worsened');
        setVitals((v) => ({
          ...v,
          bpSystolic: 80,
          bpDiastolic: 50,
          heartRate: 120,
        }));
      } else if (resolution.actionId === 'nitrates_sublingual') {
        setStage((s) => (s === 'initial' ? 'improving' : s));
        setVitals((v) => ({
          ...v,
          bpSystolic: 135,
          bpDiastolic: 85,
          painScore: Math.max(3, v.painScore - 3),
        }));
      } else if (resolution.actionId === 'morphine_analgesia') {
        setStage((s) => (s === 'initial' ? 'improving' : s));
        setVitals((v) => ({
          ...v,
          painScore: Math.max(2, v.painScore - 4),
          heartRate: Math.max(78, v.heartRate - 12),
        }));
      } else if (resolution.actionId === 'aspirin_loading') {
        setStage((s) => (s === 'initial' ? 'improving' : s));
        setVitals((v) => ({
          ...v,
          painScore: Math.max(6, v.painScore - 1),
        }));
      }
    }
  };

  const account = useAccount();

  const saving = useRef(false);
  const [sync,setSync] = useState('');
  const [saved,setSaved]=useState<Receipt>();
  const [sending,setSending]=useState(false);
  const [round,setRound]=useState<Round>();
  const [initialPage,setInitialPage]=useState<Page|'intake'>('home');
  const before=useRef<Standing[]>([]);
  async function startGame(){
    if(saving.current)return;
    saving.current=true;
    try{
      if(account?.user){
        setSync('Abriendo guardia…');
        const [id,positions]=await Promise.all([
          rpc<string>('game_start',{mission:activeCase.id}),standings(account.profile)
        ]);
        before.current=positions;
        run.current=new Game(id);
      }
      setSync('');
      setSaved(undefined);
      handleResetCase();
      setPhase('attend');
    }catch{
      setSync('No pudimos iniciar la guardia. Comprueba la conexión y vuelve a intentar.');
    }finally{saving.current=false}
  }
  const catalog=[CLINICAL_CASES.find(c=>c.id===respiratoryId)!,...approved.map(a=>a.patient)];
  function navigate(page:Page|'next'){
    if(saving.current)return;
    const next=catalog[(catalog.findIndex(c=>c.id===activeCase.id)+1)%catalog.length];
    const advance=page==='next'&&round&&round.at+1<round.ids.length;
    setSelected(advance?round.ids[round.at+1]:page==='next'?next.id:respiratoryId);
    setRound(advance?{...round,at:round.at+1}:undefined);
    setInitialPage(page==='next'?'intake':page);
    setPrevious(undefined);
    setDecision(undefined);
    setSaved(undefined);
    setSync('');
    run.current=null;
    setPhase('receive');
  }
  async function confirmResult(){
    if(!run.current||saving.current)return;
    saving.current=true;
    setSending(true);
    try{
      const id=await run.current.finish();
      const rows=await account.refresh();
      const system=catalog.filter(c=>c.clinicalModule===activeCase.clinicalModule).map(c=>c.id);
      setSaved(receipt(rows,id,activeCase.id,system));
    }catch{
      // Keep the same immutable game and sequence for an idempotent retry.
      setSaved(undefined);
    }finally{saving.current=false;setSending(false)}
  }
  function finishGame(answer:Decision){
    if(saving.current)return;
    setDecision(answer);
    setPhase('review');
    void confirmResult();
  }
  function retry(){
    setPrevious({decision,actions:recorded,orders:nursingLogs.slice(1).map(l=>l.orderText)});
    void startGame();
  }
  const recorded = scene ? administeredActions : nursingLogs.flatMap(l => l.actionId ? [l.actionId] : []);
  if (import.meta.env.FACULTY && !entry) return <BatchMenu bank={faculty}/>;
  if (import.meta.env.TEACHER_BUILD && route === '04') return <Teacher bank={bank}/>;

  return (
    <div className="simulator bg-slate-950 text-slate-100 font-sans">
      <div className={guard ? "station-frame game" : "station-frame"}>
      {sync && <div className="save-notice" role="status">{sync}</div>}
      {guard && phase === 'receive' && <Launch initialPage={initialPage} approved={approved} selectCase={(id,r)=>{setSelected(id);setRound(r)}}
        scene={review?.scene} patient={activeCase} start={startGame}/>}
      {guard && phase==='review' && decision && (review ?
        entry?<BatchReview entry={entry} logs={nursingLogs} messages={patientMessages} hypothesis={decision.hypothesis} retry={retry}/>:
        <Review scene={scene} vitals={vitals} decision={decision} patient={activeCase} actions={recorded}
          logs={nursingLogs} messages={patientMessages} previous={previous} retry={retry}/> :
        <Completion round={round} patient={activeCase} scene={scene} vitals={vitals} decision={decision} logs={nursingLogs}
          messages={patientMessages} previous={previous} saved={saved} before={before.current} saving={sending}
          retry={retry} resend={confirmResult} go={navigate}/>)}
      {guard && attending && <Mission scene={scene} patient={activeCase} vitals={vitals}
        messages={patientMessages} logs={nursingLogs} busy={isSimulating || saving.current} send={handleSendPatientMessage}
        efficiency={efficiencyPoints} canLeave={canLeave}
        order={handleOrderProcessed} submit={finishGame}
        examine={(title, finding) => setPatientMessages(prev => [...prev, {
          id: crypto.randomUUID(), sender: 'system', text: title + ' · ' + finding,
          isPhysicalExam: true, timestamp: nursingLogs.at(-1)!.timestamp,
        }])}/>}
      {!guard && <>
      <Header
        currentCase={activeCase}
        cases={casesList}
        onSelectCase={id => { if (canLeave()) handleSelectCase(id); }}
        onResetCase={() => {
          if (!canLeave()) return;
          handleResetCase();
        }}
        onOpenCaseCreator={() => setIsCaseCreatorModalOpen(true)}
        onGoToWelcome={() => setIsWelcomeModalOpen(true)}
        efficiencyPoints={efficiencyPoints}
        elapsedMinutes={elapsedMinutes}
      />

      <Station key={activeCase.id + session.current} patient={activeCase} vitals={vitals} stage={stage}
        messages={patientMessages} logs={nursingLogs} busy={isSimulating || saving.current} send={handleSendPatientMessage}
        order={handleOrderProcessed}
        evaluate={() => setIsDebriefModalOpen(true)}/>
      </>}
      </div>

      {/* Modal Debrief de Competencias y Guías Clínicas */}
      {isDebriefModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl relative">
            <button
              onClick={() => setIsDebriefModalOpen(false)}
              aria-label="Cerrar evaluación" className="absolute top-1 right-1 size-11 grid place-items-center p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <ClinicalDebrief
              clinicalCase={activeCase}
              administeredActions={administeredActions}
              stage={stage}
            />
          </div>
        </div>
      )}

      {/* Modal Creador y Organizador de Casos (Modo 2: Panel Docente) */}
      <CaseCreatorModal
        isOpen={isCaseCreatorModalOpen}
        onClose={() => setIsCaseCreatorModalOpen(false)}
        onLoadCaseToSimulator={c => { if (canLeave()) handleLoadCaseToSimulator(c); }}
      />

      {/* Modal Etapa 0: Pantalla de Bienvenida y Selección de Módulo */}
      <WelcomeStageModal
        isOpen={isWelcomeModalOpen}
        onSelectModule={choice => { if (canLeave()) handleSelectModule(choice); }}
        onClose={() => setIsWelcomeModalOpen(false)}
      />

    </div>
  );
}
