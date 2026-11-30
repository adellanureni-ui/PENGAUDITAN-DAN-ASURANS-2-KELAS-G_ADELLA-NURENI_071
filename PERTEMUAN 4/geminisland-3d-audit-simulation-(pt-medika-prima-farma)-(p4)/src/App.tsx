import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  COMPANY_INFO,
  NPCS,
  type CleanSkuInspectionId,
  type EvidenceId,
  type FindingCaseId,
  type InspectableObjectId,
  type JournalLine,
  type NpcId,
  type NpcInsightId,
  type ZoneId,
} from './data/auditDataset';
import {
  AuditWorld,
  type HoverInfo,
  type LightingMood,
  type WorldLabelDescriptor,
} from './game/AuditWorld';
import { soundEngine } from './game/sound';
import { TitleScreen } from './components/TitleScreen';
import { GameHud } from './components/GameHud';
import { NpcInterviewModal, type ChatMessage } from './components/NpcInterviewModal';
import { EvidenceModal } from './components/EvidenceModal';
import { PharmaFlowErpModal, type ErpTab } from './components/PharmaFlowErpModal';
import { WorkingPaperModal, type EvaluationResult } from './components/WorkingPaperModal';

type ActiveOverlay =
  | { type: 'none' }
  | { type: 'npc'; npcId: NpcId }
  | { type: 'evidence'; objectId: InspectableObjectId | 'bag' }
  | { type: 'erp'; initialTab: ErpTab }
  | { type: 'kkp' }
  | { type: 'guide' };

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<AuditWorld | null>(null);

  const [started, setStarted] = useState(false);
  const [activeZone, setActiveZone] = useState<ZoneId>('campus');
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [nearbyInfo, setNearbyInfo] = useState<HoverInfo | null>(null);
  const [worldLabels, setWorldLabels] = useState<WorldLabelDescriptor[]>([]);

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [lightingMood, setLightingMood] = useState<LightingMood>('dusk');
  const [muted, setMuted] = useState(false);
  const [overlay, setOverlay] = useState<ActiveOverlay>({ type: 'none' });

  const [collectedEvidence, setCollectedEvidence] = useState<EvidenceId[]>([]);
  const [inspectedCleanSkus, setInspectedCleanSkus] = useState<CleanSkuInspectionId[]>([]);
  const [unlockedInsights, setUnlockedInsights] = useState<NpcInsightId[]>([]);
  const [flaggedErpIds, setFlaggedErpIds] = useState<string[]>([]);

  const [identifiedCases, setIdentifiedCases] = useState<FindingCaseId[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalLine[]>([]);
  const [opinionIfUnadjusted, setOpinionIfUnadjusted] = useState('');
  const [rationale, setRationale] = useState('');
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

  const [npcHistories, setNpcHistories] = useState<Record<NpcId, ChatMessage[]>>(() => {
    const initial = {} as Record<NpcId, ChatMessage[]>;
    for (const npc of NPCS) {
      initial[npc.id] = [{ role: 'model', text: npc.greeting, mood: 'netral' }];
    }
    return initial;
  });

  // Mount isolated Three.js canvas once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const world = new AuditWorld(mountEl, {
      onSelectNpc: (npcId) => {
        setOverlay({ type: 'npc', npcId });
      },
      onInspectEvidence: (evidenceId) => {
        setCollectedEvidence((prev) => {
          if (!prev.includes(evidenceId)) {
            if (evidenceId === 'ev_chiller_log') {
              soundEngine.playAlertBeep();
            } else {
              soundEngine.playEvidenceFound();
            }
            world.markObjectInspected(evidenceId);
            return [...prev, evidenceId];
          }
          return prev;
        });
        setOverlay({ type: 'evidence', objectId: evidenceId });
      },
      onInspectCleanSku: (skuId) => {
        setInspectedCleanSkus((prev) => {
          if (!prev.includes(skuId)) {
            soundEngine.playEvidenceFound();
            world.markObjectInspected(skuId);
            return [...prev, skuId];
          }
          return prev;
        });
        setOverlay({ type: 'evidence', objectId: skuId });
      },
      onOpenErpTab: (tab) => {
        setOverlay({ type: 'erp', initialTab: tab });
      },
      onHoverChange: (info) => {
        setHoverInfo(info);
      },
      onNearbyChange: (info) => {
        setNearbyInfo(info);
      },
      onZoneChange: (zoneId) => {
        setActiveZone(zoneId);
      },
      onLabelsReady: (labels) => {
        setWorldLabels(labels);
      },
    });

    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  // Global keyboard shortcuts during gameplay
  useEffect(() => {
    if (!started) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Escape') {
        setOverlay({ type: 'none' });
        return;
      }
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'KeyL') {
        setShowLabels((prev) => {
          const next = !prev;
          worldRef.current?.setShowLabels(next);
          return next;
        });
      } else if (e.code === 'KeyE') {
        soundEngine.playUiClick();
        setOverlay((prev) => (prev.type === 'erp' ? { type: 'none' } : { type: 'erp', initialTab: 'tb' }));
      } else if (e.code === 'KeyK') {
        soundEngine.playUiClick();
        setOverlay((prev) => (prev.type === 'kkp' ? { type: 'none' } : { type: 'kkp' }));
      } else if (e.code === 'KeyB') {
        soundEngine.playUiClick();
        setOverlay((prev) =>
          prev.type === 'evidence' ? { type: 'none' } : { type: 'evidence', objectId: 'bag' }
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started]);

  const handleStart = () => {
    soundEngine.playUiClick();
    setStarted(true);
    worldRef.current?.setTitleScreenMode(false);
  };

  const handleSelectZone = (zoneId: ZoneId) => {
    soundEngine.playUiClick();
    worldRef.current?.focusZone(zoneId);
  };

  const handleToggleLabels = () => {
    soundEngine.playUiClick();
    setShowLabels((prev) => {
      const next = !prev;
      worldRef.current?.setShowLabels(next);
      return next;
    });
  };

  const handleToggleLighting = () => {
    soundEngine.playUiClick();
    setLightingMood((prev) => {
      const next: LightingMood = prev === 'dusk' ? 'day' : 'dusk';
      worldRef.current?.setLightingMood(next);
      return next;
    });
  };

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
  };

  const handleAppendNpcMessage = (npcId: NpcId, msg: ChatMessage) => {
    setNpcHistories((prev) => ({
      ...prev,
      [npcId]: [...prev[npcId], msg],
    }));
  };

  const handleUnlockInsight = (id: NpcInsightId) => {
    setUnlockedInsights((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleToggleCase = (id: FindingCaseId) => {
    setIdentifiedCases((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleFlag = (id: string) => {
    setFlaggedErpIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleInspectSkuIn3D = (objectId: InspectableObjectId) => {
    setOverlay({ type: 'none' });
    worldRef.current?.focusZone('warehouse');
    setTimeout(() => {
      worldRef.current?.triggerInteractiveById(objectId);
    }, 350);
  };

  const isIdInspected = (id: string) =>
    collectedEvidence.includes(id as EvidenceId) ||
    inspectedCleanSkus.includes(id as CleanSkuInspectionId);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Isolated WebGL Mount Container */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Projected 3D-to-2D World Labels Layer (zero per-frame React re-render; positioned directly via ref) */}
      <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
        {worldLabels.map((lbl) => {
          const done = isIdInspected(lbl.id);
          return (
            <button
              key={lbl.id}
              ref={(el) => worldRef.current?.registerLabelElement(lbl.id, el)}
              onClick={() => worldRef.current?.triggerInteractiveById(lbl.id)}
              style={{ opacity: 0, pointerEvents: 'none', left: 0, top: 0 }}
              className="fixed flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-950/90 hover:bg-slate-900 border border-slate-700/90 text-[10px] font-mono text-slate-100 shadow-md cursor-pointer whitespace-nowrap"
            >
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: done ? '#22c55e' : lbl.accentColor }}
              />
              <span>{lbl.shortTag}</span>
              {done && <Check className="w-3 h-3 text-emerald-400" />}
            </button>
          );
        })}
      </div>

      {!started && <TitleScreen onStart={handleStart} />}

      {started && (
        <GameHud
          activeZone={activeZone}
          collectedEvidence={collectedEvidence}
          inspectedCleanSkus={inspectedCleanSkus}
          unlockedInsights={unlockedInsights}
          identifiedCasesCount={identifiedCases.length}
          dockCollapsed={dockCollapsed}
          showLabels={showLabels}
          lightingMood={lightingMood}
          muted={muted}
          hoverInfo={hoverInfo}
          nearbyInfo={nearbyInfo}
          onSelectZone={handleSelectZone}
          onOpenErp={() => {
            soundEngine.playUiClick();
            setOverlay({ type: 'erp', initialTab: 'tb' });
          }}
          onOpenKkp={() => {
            soundEngine.playUiClick();
            setOverlay({ type: 'kkp' });
          }}
          onOpenEvidenceBag={() => {
            soundEngine.playUiClick();
            setOverlay({ type: 'evidence', objectId: 'bag' });
          }}
          onToggleDock={() => setDockCollapsed((v) => !v)}
          onToggleLabels={handleToggleLabels}
          onToggleLighting={handleToggleLighting}
          onToggleMute={handleToggleMute}
          onOpenGuide={() => {
            soundEngine.playUiClick();
            setOverlay({ type: 'guide' });
          }}
          onTriggerNearby={() => {
            if (nearbyInfo) worldRef.current?.triggerInteractiveById(nearbyInfo.id);
          }}
        />
      )}

      {overlay.type === 'npc' && (
        <NpcInterviewModal
          npcId={overlay.npcId}
          collectedEvidence={collectedEvidence}
          unlockedInsights={unlockedInsights}
          messages={npcHistories[overlay.npcId]}
          onAppendMessage={handleAppendNpcMessage}
          onUnlockInsight={handleUnlockInsight}
          onClose={() => setOverlay({ type: 'none' })}
        />
      )}

      {overlay.type === 'evidence' && (
        <EvidenceModal
          activeObjectId={overlay.objectId}
          collectedEvidence={collectedEvidence}
          inspectedCleanSkus={inspectedCleanSkus}
          unlockedInsights={unlockedInsights}
          onSelectObject={(id) => setOverlay({ type: 'evidence', objectId: id })}
          onJumpToZone={handleSelectZone}
          onClose={() => setOverlay({ type: 'none' })}
        />
      )}

      {overlay.type === 'erp' && (
        <PharmaFlowErpModal
          initialTab={overlay.initialTab}
          flaggedErpIds={flaggedErpIds}
          onToggleFlag={handleToggleFlag}
          onInspectSkuIn3D={handleInspectSkuIn3D}
          onClose={() => setOverlay({ type: 'none' })}
        />
      )}

      {overlay.type === 'kkp' && (
        <WorkingPaperModal
          identifiedCases={identifiedCases}
          entries={journalEntries}
          opinionIfUnadjusted={opinionIfUnadjusted}
          rationale={rationale}
          evaluation={evaluation}
          onToggleCase={handleToggleCase}
          onChangeEntries={setJournalEntries}
          onChangeOpinion={setOpinionIfUnadjusted}
          onChangeRationale={setRationale}
          onSetEvaluation={setEvaluation}
          onClose={() => setOverlay({ type: 'none' })}
        />
      )}

      {overlay.type === 'guide' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">
                Panduan Fieldwork Audit — {COMPANY_INFO.entityName}
              </h2>
              <button
                onClick={() => setOverlay({ type: 'none' })}
                className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-300 leading-relaxed">
              <p>
                <strong className="text-white">1. Eksplorasi 4 Zona 3D &amp; Semua 6 SKU Gudang:</strong> Gunakan
                tombol zona di dock bawah, berjalan dengan <span className="font-mono text-sky-300">WASD</span> (naiki
                tangga tengah ke Lantai 2), atau klik langsung label 3D melayang (toggle <span className="font-mono text-sky-300">L</span>).
              </p>
              <p>
                <strong className="text-white">2. Stock Opname &amp; Pengumpulan Bukti:</strong> Periksa seluruh rak
                gudang (Chiller A &amp; B, Rak E-02, E-05, K-01, R-10, Meja DO-23-7704), Map Kontrak Sales, Terminal QA
                SOP-QA-014, serta Buku Besar &amp; Kartu Utang Accounting.
              </p>
              <p>
                <strong className="text-white">3. Konfrontasi NPC dengan Bukti:</strong> Wawancarai keempat manajer
                (Rina, Budi, Dr. Hendra, Siti). Klik pil bukti fisik saat wawancara untuk membongkar pengakuan penting!
              </p>
              <p>
                <strong className="text-white">4. Verifikasi PharmaFlow ERP (E) &amp; Susun KKP (K):</strong> Gunakan
                tickmark ERP, Kalkulator PSAK 72, dan Kerangka Akun di KKP untuk menyusun jurnal penyesuaian, lalu kirim
                ke Partner KAP untuk penilaian &amp; ekspor laporan.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
