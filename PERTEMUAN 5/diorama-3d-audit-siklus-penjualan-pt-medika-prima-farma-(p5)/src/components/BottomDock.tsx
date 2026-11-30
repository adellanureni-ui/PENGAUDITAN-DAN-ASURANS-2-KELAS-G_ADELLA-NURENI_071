import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Gamepad2,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CameraPresetId, FlowMode } from '../data/auditData';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activePreset: CameraPresetId | 'follow';
  onSelectPreset: (preset: CameraPresetId | 'follow') => void;
  flowMode: FlowMode;
  onChangeFlowMode: (mode: FlowMode) => void;
  showPins: boolean;
  onTogglePins: () => void;
  animPaused: boolean;
  onToggleAnimPaused: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  touchEnabled: boolean;
  onToggleTouch: () => void;
  onOpenWorkbench: () => void;
  onResetAll: () => void;
  resetArmed: boolean;
}

const CAM_BUTTONS: { id: CameraPresetId | 'follow'; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'z1', label: 'Z1 ERP' },
  { id: 'z2', label: 'Z2 Gudang' },
  { id: 'z3', label: 'Z3 Kasir' },
  { id: 'z4', label: 'Z4 Auditor' },
  { id: 'follow', label: 'Ikuti (V)' },
];

const FLOW_BUTTONS: { id: FlowMode; label: string }[] = [
  { id: 'off', label: 'Standar' },
  { id: 'accounting', label: 'Akuntansi' },
  { id: 'audit', label: 'Audit' },
  { id: 'both', label: 'Semua' },
];

export const BottomDock: React.FC<BottomDockProps> = ({
  collapsed,
  onToggleCollapse,
  activePreset,
  onSelectPreset,
  flowMode,
  onChangeFlowMode,
  showPins,
  onTogglePins,
  animPaused,
  onToggleAnimPaused,
  audioEnabled,
  onToggleAudio,
  touchEnabled,
  onToggleTouch,
  onOpenWorkbench,
  onResetAll,
  resetArmed,
}) => {
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96vw]">
      {/* Collapse / Expand Pill Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#101a22]/95 border border-slate-700/80 text-[11px] font-mono-tabular text-slate-300 hover:text-white hover:border-sky-500/70 transition-colors cursor-pointer whitespace-nowrap"
        title="Tekan H untuk mode layar penuh (Zen Mode)"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Tampilkan Kontrol (H)' : 'Sembunyikan Kontrol (H)'}</span>
      </button>

      {/* Main Unified Control Dock */}
      {!collapsed && (
        <div className="pointer-events-auto rounded-xl bg-[#101a22]/95 border border-slate-700/80 shadow-2xl px-3 py-2 flex flex-wrap items-center justify-center gap-2">
          {/* Camera Presets Segmented Group */}
          <div
            role="group"
            aria-label="Kamera Zona"
            className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0a1117] border border-slate-800"
          >
            {CAM_BUTTONS.map((btn) => {
              const active = activePreset === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onSelectPreset(btn.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-[#162430]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:block w-px h-6 bg-slate-700/70" aria-hidden="true" />

          {/* Flow Mode Segmented Group */}
          <div
            role="group"
            aria-label="Visualisasi Alur 3D"
            className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0a1117] border border-slate-800"
          >
            {FLOW_BUTTONS.map((btn) => {
              const active = flowMode === btn.id;
              const activeClass =
                btn.id === 'audit'
                  ? 'bg-rose-500 text-white font-semibold'
                  : btn.id === 'both'
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'bg-sky-500 text-slate-950 font-semibold';
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onChangeFlowMode(btn.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? activeClass
                      : 'text-slate-300 hover:text-white hover:bg-[#162430]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:block w-px h-6 bg-slate-700/70" aria-hidden="true" />

          {/* Action & Utility Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenWorkbench}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Kertas Kerja (K)</span>
            </button>

            <button
              type="button"
              onClick={onTogglePins}
              title={showPins ? 'Sembunyikan Pin 3D' : 'Tampilkan Pin 3D'}
              className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                showPins
                  ? 'bg-[#172836] border-sky-500/60 text-sky-300'
                  : 'bg-[#0a1117] border-slate-800 text-slate-400 hover:text-white'
              }`}
              aria-label="Toggle Pin 3D"
            >
              <MapPin className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleAnimPaused}
              title={animPaused ? 'Lanjutkan Animasi' : 'Jeda Animasi'}
              className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                animPaused
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                  : 'bg-[#0a1117] border-slate-800 text-slate-300 hover:text-white'
              }`}
              aria-label="Jeda atau Putar Animasi"
            >
              {animPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              title={audioEnabled ? 'Bisukan Audio' : 'Aktifkan Audio'}
              className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                audioEnabled
                  ? 'bg-[#172836] border-slate-700 text-slate-200 hover:text-white'
                  : 'bg-[#0a1117] border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
              aria-label="Toggle Audio"
            >
              {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleTouch}
              title="Toggle Kontrol Sentuh Virtual Joystick"
              className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                touchEnabled
                  ? 'bg-[#172836] border-sky-500/60 text-sky-300'
                  : 'bg-[#0a1117] border-slate-800 text-slate-400 hover:text-white'
              }`}
              aria-label="Toggle Kontrol Sentuh"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onResetAll}
              title="Reset seluruh progres audit & AJE"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono-tabular transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                resetArmed
                  ? 'bg-rose-500/20 border-rose-500 text-rose-300 font-semibold'
                  : 'bg-[#0a1117] border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {resetArmed && <span>Konfirmasi Reset</span>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
