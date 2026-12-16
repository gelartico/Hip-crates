import React, { useEffect, useRef, useState } from 'react';
import { ClinicalCase, VitalSigns, ClinicalStage } from '../types/clinical';
import { Volume2, VolumeX } from 'lucide-react';
import { medicalAudio } from '../utils/audioSynth';

interface LeftRobotColumnProps {
  clinicalCase: ClinicalCase;
  vitals: VitalSigns;
  stage: ClinicalStage;
  onLogs: () => void;
  onSelectAction: (query: string) => void;
}

export const LeftRobotColumn: React.FC<LeftRobotColumnProps> = ({
  clinicalCase,
  vitals,
  stage,
  onLogs,
  onSelectAction,
}) => {
  const [hoverZone, setHoverZone] = useState<string | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isYellow = clinicalCase.colorTheme === 'yellow';
  const isPink = clinicalCase.colorTheme === 'pink';
  const isBlue = !isYellow && !isPink;

  // Toggle Audio Beep
  const toggleMute = () => {
    const nextState = !isAudioMuted;
    setIsAudioMuted(nextState);
    medicalAudio.setMuted(nextState);
  };

  // Heartbeat sound interval synced to vitals.heartRate
  useEffect(() => {
    if (isAudioMuted) return;

    const intervalMs = (60 / vitals.heartRate) * 1000;
    const interval = setInterval(() => {
      medicalAudio.playQRSBeep(vitals.heartRate > 110 ? 980 : 880);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [vitals.heartRate, isAudioMuted]);

  // Real-time canvas oscilloscope for ECG lead II / V3
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = getComputedStyle(canvas);
    const background = theme.getPropertyValue('--monitor');
    const trace = theme.getPropertyValue(stage === 'critical' ? '--color-red-400' : '--color-cyan-400');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animationFrameId: number;
    let x = 0;
    const width = canvas.width;
    const height = canvas.height;
    const baseline = height * 0.55;

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    let phase = 0;
    const render = () => {
      ctx.fillStyle = background;
      ctx.fillRect(x, 0, 14, height);

      // Grid line
      ctx.strokeStyle = '#24433f';
      ctx.lineWidth = 1;
      const nearestGridX = Math.floor(x / 18) * 18;
      if (nearestGridX >= x && nearestGridX <= x + 14) {
        ctx.beginPath();
        ctx.moveTo(nearestGridX, 0);
        ctx.lineTo(nearestGridX, height);
        ctx.stroke();
      }

      const hrSpeed = (vitals.heartRate / 60) * 0.045;
      phase += hrSpeed;
      if (phase >= 1) phase -= 1;

      let yOffset = 0;
      const isCase1 = clinicalCase.id === 'caso-01';

      if (phase < 0.15) {
        const pNorm = phase / 0.15;
        yOffset = -Math.sin(pNorm * Math.PI) * 5;
      } else if (phase >= 0.22 && phase < 0.25) {
        yOffset = 3;
      } else if (phase >= 0.25 && phase < 0.31) {
        const rNorm = (phase - 0.25) / 0.06;
        yOffset = -Math.sin(rNorm * Math.PI) * 38;
      } else if (phase >= 0.31 && phase < 0.35) {
        yOffset = 6;
      } else if (phase >= 0.35 && phase < 0.55) {
        const stNorm = (phase - 0.35) / 0.2;
        if (isCase1 && stage !== 'resolved') {
          // STEMI ST elevation
          yOffset = -(15 + Math.sin(stNorm * Math.PI) * 12);
        } else {
          yOffset = -Math.sin(stNorm * Math.PI) * 8;
        }
      }

      const currentY = baseline + yOffset;

      ctx.strokeStyle = trace;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';


      ctx.beginPath();
      ctx.moveTo(Math.max(0, x - 2), baseline);
      ctx.lineTo(x, currentY);
      ctx.stroke();
      ctx.shadowBlur = 0;

      x += 2;
      if (x >= width) x = 0;

      if (!motion.matches) animationFrameId = requestAnimationFrame(render);
    };

    const draw = () => {
      cancelAnimationFrame(animationFrameId);
      if (motion.matches) {
        for (let i = 0; i < width; i += 2) render();
      } else animationFrameId = requestAnimationFrame(render);
    };
    draw();
    motion.addEventListener('change', draw);
    return () => {
      motion.removeEventListener('change', draw);
      cancelAnimationFrame(animationFrameId);
    };
  }, [vitals.heartRate, clinicalCase.id, stage, isBlue]);

  // Eye and LED color based on stage
  let glowColor = 'var(--color-cyan-400)';

  if (stage === 'critical' || stage === 'worsened') {
    glowColor = '#ef4444';
  } else if (stage === 'resolved') {
    glowColor = '#10b981';
  }

  const heartBeatSec = (60 / vitals.heartRate).toFixed(2);
  const map = Math.round(vitals.bpDiastolic + (vitals.bpSystolic - vitals.bpDiastolic) / 3);

  // Pathological thresholds
  const isPaPathological = vitals.bpSystolic < 90 || vitals.bpSystolic >= 140 || vitals.bpDiastolic < 60 || vitals.bpDiastolic >= 90;
  const isFcPathological = vitals.heartRate > 100 || vitals.heartRate < 60;
  const isSatPathological = vitals.oxygenSat < 92;
  const isTempPathological = vitals.temperature >= 37.8 || vitals.temperature < 35.8;
  const hasStElevation = (clinicalCase.id === 'caso_car_001' || clinicalCase.id === 'caso-01') && stage !== 'resolved';

  const previousVitals = useRef(vitals);
  useEffect(() => { previousVitals.current = vitals; }, [vitals]);
  const previous = previousVitals.current;
  const previousValues = [previous.bpSystolic + '/' + previous.bpDiastolic, previous.heartRate, previous.oxygenSat,
    previous.respRate, previous.temperature.toFixed(1), previous.painScore];
  const symptoms = clinicalCase.currentSymptoms;
  const readings = [
    ['PA', vitals.bpSystolic + '/' + vitals.bpDiastolic, 'mmHg', isPaPathological],
    ['FC', vitals.heartRate, 'lpm', isFcPathological],
    ['SpO₂', vitals.oxygenSat, '%', isSatPathological],
    ['FR', vitals.respRate, 'rpm', false],
    ['Temp', vitals.temperature.toFixed(1), '°C', isTempPathological],
    ['EVA', vitals.painScore, '/10', vitals.painScore >= 7],
  ] as const;

  return (
    <>
      <section className="vital-strip" aria-label="Signos vitales">
        <div className="wave">
          <span>ECG · II</span>
          {hasStElevation && <span className="text-amber-300"> ST ↑ +3mm</span>}
          <canvas ref={canvasRef} width={240} height={36}/>
        </div>
        {readings.map(([name, value, unit, abnormal], index) =>
          <div className="reading" key={name}>
            <span>{name} <i>{unit}</i></span>
            <strong key={value} data-changed={previousValues[index] !== value || undefined} className={abnormal ? 'alert-value' : ''}>{value}</strong>
          </div>
        )}
        <button onClick={toggleMute} title={isAudioMuted ? 'Activar sonido' : 'Silenciar sonido'}>
          {isAudioMuted ? <VolumeX size={18}/> : <Volume2 size={18}/>}
        </button>
      </section>
      <aside className="case-file">
        <h2>Ficha clínica</h2>
        <p className="case-code">{clinicalCase.code}</p>
        <p className="case-status">{stage === 'critical' ? 'Crítico' : stage === 'worsened' ? 'Deterioro' :
          stage === 'resolved' ? 'Estable' : stage === 'improving' ? 'En mejoría' : 'Sintomático'}</p>
        <dl>
          {[
            ['Inicio', symptoms?.onset],
            ['Localización', symptoms?.painLocation],
            ['Carácter', symptoms?.painQuality],
            ['PAM', map + ' mmHg'],
          ].map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <button className="log-access" onClick={onLogs}>Registro de enfermería <span>→</span></button>
        <small>Exploración física</small>
        {/* Robot SVG Graphics Container (Centered & Proportionate) */}
        <div className="relative w-full max-w-[150px] aspect-[4/4.8] flex items-center justify-center my-0.5">
          <svg
            viewBox="0 0 400 500"
            className="w-full h-full select-none"
          >
            <defs>
              <linearGradient id="leftChassisGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="50%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#090d16" />
              </linearGradient>

              <linearGradient id="leftPlateGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>

              <radialGradient id="leftReactorGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={glowColor} stopOpacity="1" />
                <stop offset="60%" stopColor={glowColor} stopOpacity="0.4" />
                <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Neck */}
            <rect x="175" y="140" width="50" height="35" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <line x1="185" y1="150" x2="215" y2="150" stroke={glowColor} strokeWidth="1.5" strokeOpacity="0.6" />
            <line x1="185" y1="160" x2="215" y2="160" stroke={glowColor} strokeWidth="1.5" strokeOpacity="0.6" />

            {/* Shoulders */}
            <circle cx="85" cy="200" r="30" fill="url(#leftPlateGrad)" stroke="#475569" strokeWidth="2" />
            <circle cx="315" cy="200" r="30" fill="url(#leftPlateGrad)" stroke="#475569" strokeWidth="2" />

            {/* Torso */}
            <path
              d="M 110,180 L 290,180 L 275,370 L 200,400 L 125,370 Z"
              fill="url(#leftChassisGrad)"
              stroke={glowColor}
              strokeWidth="2.5"
              strokeOpacity="0.7"
            />

            {/* Rib Lines */}
            <path d="M 130,210 L 200,230 L 270,210" fill="none" stroke="#475569" strokeWidth="2" />
            <path d="M 135,270 L 175,285" fill="none" stroke="#334155" strokeWidth="1.5" />
            <path d="M 265,270 L 225,285" fill="none" stroke="#334155" strokeWidth="1.5" />
            <path d="M 140,310 L 175,325" fill="none" stroke="#334155" strokeWidth="1.5" />
            <path d="M 260,310 L 225,325" fill="none" stroke="#334155" strokeWidth="1.5" />

            {/* Heart Reactor */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectAction('Ausculto el tórax y corazón')}
              onMouseEnter={() => setHoverZone('cardiac')}
              onMouseLeave={() => setHoverZone(null)}
            >
              <circle cx="180" cy="255" r="40" fill="url(#leftReactorGlow)" opacity="0.35" />
              <circle
                cx="180"
                cy="255"
                r="24"
                fill="#090d16"
                stroke={glowColor}
                strokeWidth="2.5"
              />
              <path
                d="M 180,268 C 170,256 164,248 164,242 C 164,236 169,232 175,232 C 178,232 180,234 180,236 C 180,234 182,232 185,232 C 191,232 196,236 196,242 C 196,248 190,256 180,268 Z"
                fill={glowColor}
                style={{
                  transformOrigin: '180px 250px',
                  animation: `pulse ${heartBeatSec}s infinite`,
                }}
              />
            </g>

            {/* Left Arm (Cuff) */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectAction('Tomo la presión en el brazo')}
              onMouseEnter={() => setHoverZone('arm_left')}
              onMouseLeave={() => setHoverZone(null)}
            >
              <rect x="55" y="225" width="30" height="90" rx="12" fill="url(#leftChassisGrad)" stroke="#475569" strokeWidth="2" />
              <rect x="53" y="245" width="34" height="40" rx="4" fill="#0f172a" stroke={glowColor} strokeWidth="1.5" strokeDasharray="3 3" />
              <text x="70" y="268" textAnchor="middle" fill={glowColor} fontSize="9" fontFamily="monospace">PA</text>
            </g>

            {/* Right Arm (Irradiation) */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectAction('¿El dolor se irradia hacia el brazo izquierdo?')}
              onMouseEnter={() => setHoverZone('arm_right')}
              onMouseLeave={() => setHoverZone(null)}
            >
              <rect x="315" y="225" width="30" height="90" rx="12" fill="url(#leftChassisGrad)" stroke="#475569" strokeWidth="2" />
              {hasStElevation && (
                <line x1="330" y1="230" x2="330" y2="305" stroke="#f43f5e" strokeWidth="2.5" strokeDasharray="4 3" opacity="0.8" />
              )}
            </g>

            {/* Abdomen */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectAction('Palpo el abdomen')}
              onMouseEnter={() => setHoverZone('abdomen')}
              onMouseLeave={() => setHoverZone(null)}
            >
              <path
                d="M 155,340 L 245,340 L 235,385 L 165,385 Z"
                fill={hoverZone === 'abdomen' ? 'var(--color-cyan-950)' : '#0f172a'}
                stroke="#334155"
                strokeWidth="1.5"
              />
              <circle cx="200" cy="362" r="4" fill="#475569" />
            </g>

            {/* Robot Head */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectAction('¿Siente dolor en el cuello o mandíbula?')}
              onMouseEnter={() => setHoverZone('head')}
              onMouseLeave={() => setHoverZone(null)}
            >
              <rect
                x="125"
                y="35"
                width="150"
                height="115"
                rx="28"
                fill="url(#leftChassisGrad)"
                stroke={glowColor}
                strokeWidth="2.5"
              />
              <rect x="110" y="70" width="15" height="40" rx="5" fill="#334155" stroke="#475569" strokeWidth="1.5" />
              <rect x="275" y="70" width="15" height="40" rx="5" fill="#334155" stroke="#475569" strokeWidth="1.5" />
              <circle cx="117" cy="65" r="4" fill={glowColor} />
              <circle cx="283" cy="65" r="4" fill={glowColor} />

              <rect x="142" y="55" width="116" height="65" rx="16" fill="#050a12" stroke="#1e293b" strokeWidth="2" />

              {/* Eyes */}
              {stage === 'critical' ? (
                <g stroke="#ef4444" strokeWidth="3" strokeLinecap="round">
                  <line x1="165" y1="75" x2="185" y2="95" />
                  <line x1="185" y1="75" x2="165" y2="95" />
                  <line x1="215" y1="75" x2="235" y2="95" />
                  <line x1="235" y1="75" x2="215" y2="95" />
                </g>
              ) : vitals.painScore >= 6 ? (
                <g>
                  <path d="M 162,88 L 188,80" stroke={glowColor} strokeWidth="4" strokeLinecap="round" />
                  <path d="M 238,88 L 212,80" stroke={glowColor} strokeWidth="4" strokeLinecap="round" />
                  <circle cx="175" cy="88" r="3.5" fill={glowColor} />
                  <circle cx="225" cy="88" r="3.5" fill={glowColor} />
                </g>
              ) : (
                <g>
                  <ellipse cx="175" cy="85" rx="10" ry="7" fill={glowColor} />
                  <ellipse cx="225" cy="85" rx="10" ry="7" fill={glowColor} />
                  <ellipse cx="177" cy="83" rx="3" ry="2" fill="#ffffff" />
                  <ellipse cx="227" cy="83" rx="3" ry="2" fill="#ffffff" />
                </g>
              )}

              <g stroke="#334155" strokeWidth="1.5">
                <line x1="180" y1="105" x2="220" y2="105" />
                <line x1="185" y1="109" x2="215" y2="109" />
              </g>

              {vitals.painScore >= 7 && (
                <path
                  d="M 252,65 C 252,61 247,56 247,56 C 247,56 242,61 242,65 C 242,68 244,70 247,70 C 250,70 252,68 252,65 Z"
                  fill={glowColor}
                  opacity="0.9"
                  className="animate-bounce"
                />
              )}
            </g>
          </svg>

          {hoverZone && (
            <div className="absolute top-1 bg-slate-950/95 text-cyan-300 border border-cyan-500/50 px-2 py-0.5 rounded-full text-[10px] font-mono shadow-lg pointer-events-none">
              {hoverZone === 'cardiac' && 'Auscultar corazón'}
              {hoverZone === 'head' && 'Explorar cuello'}
              {hoverZone === 'arm_left' && 'Medir PA'}
              {hoverZone === 'arm_right' && 'Explorar brazo'}
              {hoverZone === 'abdomen' && 'Palpar abdomen'}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
