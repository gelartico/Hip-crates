import React, { useState } from 'react';
import { ClinicalCase } from '../../types/clinical';
import {
  ChevronDown,
  RotateCcw,
  Sparkles,
  Home,
  Clock,
  Check,
} from 'lucide-react';

export interface HeaderProps {
  currentCase: ClinicalCase;
  cases: ClinicalCase[];
  efficiencyPoints: number;
  elapsedMinutes: number;
  onSelectCase: (caseId: string) => void;
  onResetCase: () => void;
  onOpenCaseCreator?: () => void;
  onGoToWelcome?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentCase,
  cases,
  efficiencyPoints,
  elapsedMinutes,
  onSelectCase,
  onResetCase,
  onOpenCaseCreator,
  onGoToWelcome,
}) => {

  const [isCaseMenuOpen, setIsCaseMenuOpen] = useState(false);

  // Formatted Specialty Name
  const specialtyName = currentCase.clinicalModule
    ? currentCase.clinicalModule.charAt(0).toUpperCase() + currentCase.clinicalModule.slice(1)
    : currentCase.code.includes('Módulo')
    ? currentCase.code.split('·')[0]?.replace('Módulo', '').trim() || 'Medicina Interna'
    : 'Medicina Interna';

  // Format hospital elapsed time starting at 08:00
  const formatHospitalTime = (extraMins: number = 0) => {
    const totalMins = 8 * 60 + extraMins;
    const hrs = Math.floor(totalMins / 60) % 24;
    const mins = totalMins % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  return (
    <header className="station-bar">
      <div className="wordmark"><img src="/hipocrates.svg" width="30" height="35" alt=""/> Hipócrates <span>Estación clínica</span></div>
      <div className="station-tools">
          <span className="hospital-clock" title="Eficiencia hospitalaria">{efficiencyPoints} pts</span>
          <span className="hospital-clock" title="Reloj simulado del hospital">
            <Clock size={15}/> {formatHospitalTime(elapsedMinutes)}
          </span>
          {/* Quick Home / Modules Stage 0 */}
          {onGoToWelcome && (
            <button
              type="button"
              onClick={onGoToWelcome}
              className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-cyan-300 hover:text-cyan-200 transition-colors"
              title="Volver a Inicio / Módulos"
            >
              <Home className="w-4 h-4" />
            </button>
          )}

          {/* Case Selector Dropdown Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsCaseMenuOpen(!isCaseMenuOpen)}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/80 border border-white/10 text-slate-200 text-xs font-mono font-medium hover:border-white/20 transition-colors"
            >
              <span className="truncate max-w-[84px] sm:max-w-[132px]" title={currentCase.code}>{specialtyName}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {isCaseMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-64 sm:w-72 bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl py-1.5 z-50 divide-y divide-white/5 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  Cambiar Caso Clínico
                </div>
                <div className="py-1 max-h-60 overflow-y-auto">
                  {cases.map((c) => {
                    const isCurrent = c.id === currentCase.id;

                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          onSelectCase(c.id);
                          setIsCaseMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between transition-colors ${
                          isCurrent
                            ? 'bg-slate-800/90 text-cyan-300 font-semibold'
                            : 'text-slate-300 hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full shrink-0 bg-cyan-400`} />
                            <span className="font-mono">{c.code}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">{c.chiefComplaint}</div>
                        </div>
                        {isCurrent && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {onOpenCaseCreator && (
                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCaseMenuOpen(false);
                        onOpenCaseCreator();
                      }}
                      className="w-full py-1.5 px-2 rounded-xl bg-gradient-to-r from-cyan-500/20 to-cyan-500/20 hover:from-cyan-500/30 hover:to-cyan-500/30 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Modo Docente (Crear Caso)</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Reset Case */}
          <button
            type="button"
            onClick={onResetCase}
            className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-slate-200 transition-colors"
            title="Reiniciar simulación"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
    </header>
  );
};
