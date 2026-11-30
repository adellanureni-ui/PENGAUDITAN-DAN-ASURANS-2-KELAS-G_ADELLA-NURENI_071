import {
  Building2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Database,
  FileSearch,
  HelpCircle,
  Moon,
  Sun,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CLEAN_SKU_INSPECTIONS,
  EVIDENCE_ARTIFACTS,
  NPC_INSIGHTS,
  ZONES,
  type CleanSkuInspectionId,
  type EvidenceId,
  type NpcInsightId,
  type ZoneId,
} from '../data/auditDataset';
import type { HoverInfo, LightingMood } from '../game/AuditWorld';

interface GameHudProps {
  activeZone: ZoneId;
  collectedEvidence: EvidenceId[];
  inspectedCleanSkus: CleanSkuInspectionId[];
  unlockedInsights: NpcInsightId[];
  identifiedCasesCount: number;
  dockCollapsed: boolean;
  showLabels: boolean;
  lightingMood: LightingMood;
  muted: boolean;
  hoverInfo: HoverInfo | null;
  nearbyInfo: HoverInfo | null;
  onSelectZone: (zoneId: ZoneId) => void;
  onOpenErp: () => void;
  onOpenKkp: () => void;
  onOpenEvidenceBag: () => void;
  onToggleDock: () => void;
  onToggleLabels: () => void;
  onToggleLighting: () => void;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onTriggerNearby: () => void;
}

export function GameHud({
  activeZone,
  collectedEvidence,
  inspectedCleanSkus,
  unlockedInsights,
  identifiedCasesCount,
  dockCollapsed,
  showLabels,
  lightingMood,
  muted,
  hoverInfo,
  nearbyInfo,
  onSelectZone,
  onOpenErp,
  onOpenKkp,
  onOpenEvidenceBag,
  onToggleDock,
  onToggleLabels,
  onToggleLighting,
  onToggleMute,
  onOpenGuide,
  onTriggerNearby,
}: GameHudProps) {
  const currentZone = ZONES.find((z) => z.id === activeZone) ?? ZONES[0];
  const totalChecks = EVIDENCE_ARTIFACTS.length + CLEAN_SKU_INSPECTIONS.length + NPC_INSIGHTS.length;
  const completedChecks =
    collectedEvidence.length + inspectedCleanSkus.length + unlockedInsights.length;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4">
      {/* Top-Left Compact Status Cluster (zero right/mid occlusion) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-slate-950/95 border border-slate-800 rounded-xl px-3.5 py-2 shadow-xl">
          <div className="flex items-center gap-2 pr-2.5 border-r border-slate-800">
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: currentZone.accentColor }}
            />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                {currentZone.code} · {currentZone.floor}
              </div>
              <div className="text-xs font-bold text-white leading-tight">{currentZone.name}</div>
            </div>
          </div>

          <button
            onClick={onOpenEvidenceBag}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-xs transition cursor-pointer tabular-nums"
            title="Lihat Berkas Audit, Stock Opname & Konfirmasi NPC (B)"
          >
            <FileSearch className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-300">Berkas:</span>
            <span className="font-bold text-emerald-300">
              {completedChecks}/{totalChecks}
            </span>
          </button>

          <button
            onClick={onOpenKkp}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-xs transition cursor-pointer tabular-nums"
            title="Buka Kertas Kerja Pemeriksaan (K)"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-300">Temuan KKP:</span>
            <span className="font-bold text-amber-300">{identifiedCasesCount}/4</span>
          </button>

          <button
            onClick={onToggleLabels}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${
              showLabels
                ? 'bg-sky-950/80 border-sky-600/60 text-sky-300'
                : 'bg-slate-900 border-slate-700/70 text-slate-400 hover:text-white'
            }`}
            title="Tampilkan / Sembunyikan Label 3D (L)"
          >
            <Tag className="w-4 h-4" />
          </button>

          <button
            onClick={onToggleLighting}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-amber-300 hover:text-amber-200 transition cursor-pointer"
            title={lightingMood === 'day' ? 'Mode Pencahayaan Senja' : 'Mode Pencahayaan Siang'}
          >
            {lightingMood === 'day' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onToggleMute}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-slate-300 hover:text-white transition cursor-pointer"
            title={muted ? 'Nyalakan Suara' : 'Bisukan Suara'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenGuide}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-slate-300 hover:text-white transition cursor-pointer"
            title="Panduan Singkat Audit"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Center: Proximity / Hover Prompt + Collapsible Control Dock */}
      <div className="flex flex-col items-center gap-2">
        {(hoverInfo || nearbyInfo) && (
          <button
            onClick={() => nearbyInfo && onTriggerNearby()}
            className="pointer-events-auto px-3.5 py-1.5 rounded-lg bg-slate-950/95 border border-sky-500/70 text-xs font-medium text-sky-200 shadow-lg cursor-pointer"
          >
            {hoverInfo ? (
              <>
                Klik untuk interaksi: <span className="font-bold text-white">{hoverInfo.label}</span>
              </>
            ) : (
              <>
                <span className="px-1.5 py-0.5 mr-1.5 rounded bg-sky-500 text-slate-950 font-mono font-bold text-[10px]">
                  SPASI / F
                </span>
                <span className="font-bold text-white">{nearbyInfo?.label}</span>
              </>
            )}
          </button>
        )}

        {/* Collapse / Expand Handle */}
        <button
          onClick={onToggleDock}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-slate-950/95 border border-b-0 border-slate-800 text-[11px] font-mono text-slate-400 hover:text-white transition cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Tampilkan Panel Kontrol (H)
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Sembunyikan Panel (H)
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-fit max-w-[94vw] bg-slate-950/95 border border-slate-800 rounded-2xl px-3 py-2.5 shadow-2xl flex flex-wrap items-center justify-center gap-2">
            {/* Zone Navigation Pills */}
            <div className="flex flex-wrap items-center gap-1 pr-2 border-r border-slate-800">
              {ZONES.map((z) => {
                const active = z.id === activeZone;
                return (
                  <button
                    key={z.id}
                    onClick={() => onSelectZone(z.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-slate-800 text-white border border-slate-600'
                        : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800/80 border border-transparent'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" style={{ color: z.accentColor }} />
                    <span>
                      {z.id === 'campus' ? 'Kampus' : `${z.code.replace('ZONA ', '')}. ${z.name.split(' ')[0]}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Primary Audit Tools */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={onOpenErp}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                PharmaFlow ERP (E)
              </button>
              <button
                onClick={onOpenKkp}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                Kertas Kerja / KKP (K)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
