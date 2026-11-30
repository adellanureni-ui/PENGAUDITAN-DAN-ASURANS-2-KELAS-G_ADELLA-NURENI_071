import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AJE_ITEMS,
  AUDIT_HOTSPOTS,
  CameraPresetId,
  FlowMode,
  formatRp,
} from './data/auditData';
import { synthAudio } from './audio/synthAudio';
import { DioramaEngine, PlayerSnapshot, ProjectedPin } from './scene/DioramaEngine';
import { TitleScreen } from './components/TitleScreen';
import { Minimap } from './components/Minimap';
import { BottomDock } from './components/BottomDock';
import { TouchControls } from './components/TouchControls';
import { WorkbenchModal, WorkbenchTabId } from './components/WorkbenchModal';

const STORAGE_KEY = 'audit_diorama_mpf_2023_v1';

interface SavedProgress {
  solvedCases: Record<string, boolean>;
  appliedAjes: Record<string, boolean>;
  ajeValidated: Record<string, boolean>;
  flowMode: FlowMode;
  audioEnabled: boolean;
}

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        solvedCases: parsed.solvedCases ?? {},
        appliedAjes: parsed.appliedAjes ?? {},
        ajeValidated: parsed.ajeValidated ?? {},
        flowMode: parsed.flowMode ?? 'off',
        audioEnabled: parsed.audioEnabled ?? true,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return {
    solvedCases: {},
    appliedAjes: {},
    ajeValidated: {},
    flowMode: 'off',
    audioEnabled: true,
  };
}

export default function App() {
  const initial = useMemo(() => loadSavedProgress(), []);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DioramaEngine | null>(null);

  const [started, setStarted] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  // Audit progress & simulation state
  const [solvedCases, setSolvedCases] = useState<Record<string, boolean>>(initial.solvedCases);
  const [appliedAjes, setAppliedAjes] = useState<Record<string, boolean>>(initial.appliedAjes);
  const [ajeValidated, setAjeValidated] = useState<Record<string, boolean>>(initial.ajeValidated);
  const [selectedHotspotId, setSelectedHotspotId] = useState<string>('trx103');

  // Viewport & HUD controls
  const [activePreset, setActivePreset] = useState<CameraPresetId | 'follow'>('hero');
  const [flowMode, setFlowMode] = useState<FlowMode>(initial.flowMode);
  const [showPins, setShowPins] = useState(true);
  const [animPaused, setAnimPaused] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(initial.audioEnabled);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [minimapCollapsed, setMinimapCollapsed] = useState(false);
  const [touchEnabled, setTouchEnabled] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  );
  const [resetArmed, setResetArmed] = useState(false);

  // Workbench Modal state
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTabId>('inspect');

  // Live 3D projection & player telemetry
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const [playerSnap, setPlayerSnap] = useState<PlayerSnapshot>({
    x: 4.4,
    z: 5.55,
    yaw: Math.PI,
    zoneName: 'Meja Auditor',
    nearbyHotspotId: 'aje_board',
    gamepadConnected: false,
  });
  const [compassTarget, setCompassTarget] = useState<{ x: number; z: number } | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'success' | 'warn' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ msg, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  // Persist progress
  useEffect(() => {
    try {
      const payload: SavedProgress = {
        solvedCases,
        appliedAjes,
        ajeValidated,
        flowMode,
        audioEnabled,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Non-blocking
    }
  }, [solvedCases, appliedAjes, ajeValidated, flowMode, audioEnabled]);

  useEffect(() => {
    synthAudio.setEnabled(audioEnabled);
  }, [audioEnabled]);

  // Mount isolated Three.js engine once
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new DioramaEngine(host, {
      onSelectHotspot: (hotspotId) => {
        synthAudio.select();
        setSelectedHotspotId(hotspotId);
        const hs = AUDIT_HOTSPOTS.find((h) => h.id === hotspotId);
        if (hs) {
          setActivePreset(hs.cameraPreset);
          engine.setCameraPreset(hs.cameraPreset, false);
        }
        setWorkbenchTab(hotspotId === 'aje_board' ? 'aje' : 'inspect');
        setWorkbenchOpen(true);
      },
      onInspectProximity: (hotspotId) => {
        synthAudio.select();
        setSelectedHotspotId(hotspotId);
        engine.setSelectedHotspot(hotspotId);
        setWorkbenchTab(hotspotId === 'aje_board' ? 'aje' : 'inspect');
        setWorkbenchOpen(true);
      },
      onPinsProjected: (projected) => {
        setPins(projected);
      },
      onPlayerSnapshot: (snap) => {
        setPlayerSnap(snap);
      },
      onWebglContextLost: (lost) => {
        setWebglLost(lost);
      },
    });

    engineRef.current = engine;
    engine.setFlowMode(initial.flowMode);
    engine.updateAuditVisuals(
      initial.solvedCases,
      initial.appliedAjes,
      Object.values(initial.ajeValidated).filter(Boolean).length
    );

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [initial]);

  // Sync modal / title / pause / flow / audit state into engine
  useEffect(() => {
    engineRef.current?.setTitleAttractMode(!started);
  }, [started]);

  useEffect(() => {
    engineRef.current?.setModalOpen(workbenchOpen);
  }, [workbenchOpen]);

  useEffect(() => {
    engineRef.current?.setAnimPaused(animPaused);
  }, [animPaused]);

  useEffect(() => {
    engineRef.current?.setFlowMode(flowMode);
  }, [flowMode]);

  useEffect(() => {
    const ajeCount = Object.values(appliedAjes).filter(Boolean).length;
    engineRef.current?.updateAuditVisuals(solvedCases, appliedAjes, ajeCount);
  }, [solvedCases, appliedAjes]);

  // Global keyboard shortcuts (H = hide/show dock, K = open Kertas Kerja, V = toggle Follow Cam, M = audio)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!started) return;

      if (e.code === 'KeyH' && !workbenchOpen) {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'KeyK') {
        e.preventDefault();
        synthAudio.click();
        setWorkbenchOpen((prev) => !prev);
      } else if (e.code === 'KeyV' && !workbenchOpen) {
        synthAudio.click();
        setActivePreset((prev) => {
          const next = prev === 'follow' ? 'hero' : 'follow';
          if (next === 'follow') {
            engineRef.current?.setFollowPlayerCam(true);
          } else {
            engineRef.current?.setCameraPreset('hero', false);
          }
          return next;
        });
      } else if (e.code === 'KeyM' && !workbenchOpen) {
        setAudioEnabled((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, workbenchOpen]);

  const handleStart = useCallback(
    (mode: 'investigate' | 'explore') => {
      synthAudio.select();
      setStarted(true);
      if (mode === 'explore') {
        setFlowMode('both');
        setActivePreset('hero');
        engineRef.current?.setCameraPreset('hero', false);
        showToast('Mode Jelajah aktif: klik objek 3D atau pin untuk inspeksi dokumen & AJE.', 'info');
      } else {
        setActivePreset('hero');
        engineRef.current?.setCameraPreset('hero', false);
        showToast('Mode Investigasi aktif: gerakkan auditor (WASD) atau klik objek 3D.', 'info');
      }
    },
    [showToast]
  );

  const handleSelectPreset = useCallback((preset: CameraPresetId | 'follow') => {
    synthAudio.click();
    setActivePreset(preset);
    if (preset === 'follow') {
      engineRef.current?.setFollowPlayerCam(true);
    } else {
      engineRef.current?.setCameraPreset(preset, false);
    }
  }, []);

  const handleSelectHotspot = useCallback((id: string, focusCamera = true) => {
    synthAudio.select();
    setSelectedHotspotId(id);
    engineRef.current?.setSelectedHotspot(id);
    const hs = AUDIT_HOTSPOTS.find((h) => h.id === id);
    if (focusCamera && hs) {
      setActivePreset(hs.cameraPreset);
      engineRef.current?.setCameraPreset(hs.cameraPreset, false);
    }
  }, []);

  const handleGuideToHotspot = useCallback(
    (id: string) => {
      const hs = AUDIT_HOTSPOTS.find((h) => h.id === id);
      if (!hs) return;
      const target = { x: hs.standPoint[0], z: hs.standPoint[1] };
      setCompassTarget(target);
      engineRef.current?.setCompassTarget(target);
      setActivePreset(hs.cameraPreset);
      engineRef.current?.setCameraPreset(hs.cameraPreset, false);
      showToast(`Kompas diarahkan ke ${hs.code} (${hs.shortTitle}).`, 'info');
    },
    [showToast]
  );

  const handleMarkCaseSolved = useCallback(
    (id: string) => {
      setSolvedCases((prev) => {
        const next = { ...prev, [id]: true };
        const count = Object.values(next).filter(Boolean).length;
        if (count === 6) {
          synthAudio.fanfare();
          showToast('Seluruh 6 kasus lapangan terverifikasi! Lanjutkan validasi 4 AJE.', 'success');
        } else {
          showToast(`Bukti ${id.toUpperCase()} tercatat sah di Kertas Kerja (${count}/6).`, 'success');
        }
        return next;
      });
    },
    [showToast]
  );

  const handleToggleAjeSandbox = useCallback((ajeId: string) => {
    synthAudio.ajeToggle();
    setAppliedAjes((prev) => ({ ...prev, [ajeId]: !prev[ajeId] }));
  }, []);

  const handleValidateAje = useCallback(
    (ajeId: string) => {
      setAjeValidated((prev) => {
        const next = { ...prev, [ajeId]: true };
        const count = Object.values(next).filter(Boolean).length;
        if (count === 4) {
          synthAudio.fanfare();
          showToast('Seluruh 4 Usulan AJE tervalidasi! Net Overstatement Rp 139.000.000 terkoreksi.', 'success');
        } else {
          synthAudio.success();
          showToast(`${ajeId} berhasil divalidasi dan diterapkan ke Papan Tulis 3D.`, 'success');
        }
        return next;
      });
      setAppliedAjes((prev) => ({ ...prev, [ajeId]: true }));
    },
    [showToast]
  );

  const handleApplyAllAjes = useCallback(() => {
    synthAudio.fanfare();
    const all: Record<string, boolean> = {};
    AJE_ITEMS.forEach((a) => {
      all[a.id] = true;
    });
    setAppliedAjes(all);
    showToast('Semua AJE-01 s.d. AJE-04 diterapkan. Status Laporan: Audited (Rp 0 salah saji).', 'success');
  }, [showToast]);

  const handleResetAllAjes = useCallback(() => {
    synthAudio.click();
    setAppliedAjes({});
    showToast('Sandbox AJE dikembalikan ke saldo Unaudited (Overstatement Rp 139.000.000).', 'warn');
  }, [showToast]);

  const handleExportCsv = useCallback(() => {
    const lines = [
      'KAP Kanaka & Rekan - Kertas Kerja Pemeriksaan Siklus Penjualan PT Medika Prima Farma (31/12/2023)',
      'Kode_AJE,Sampel,Akun_Debit,Akun_Kredit,Nominal_Rp,Status_Sandbox,Status_Validasi',
      ...AJE_ITEMS.map(
        (a) =>
          `${a.id},${a.sample},"${a.debitAccLabel}","${a.creditAccLabel}",${a.amount},${
            appliedAjes[a.id] ? 'Diterapkan' : 'Belum'
          },${ajeValidated[a.id] ? 'Tervalidasi' : 'Draft'}`
      ),
      'TOTAL_NET_OVERSTATEMENT,,,,139000000,,',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Kertas_Kerja_Audit_PT_MPF_2023.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    synthAudio.ajeToggle();
    showToast('Kertas Kerja Audit (.CSV) berhasil diunduh.', 'success');
  }, [appliedAjes, ajeValidated, showToast]);

  const handleResetProgress = useCallback(() => {
    if (!resetArmed) {
      setResetArmed(true);
      window.setTimeout(() => setResetArmed(false), 3500);
      return;
    }
    setResetArmed(false);
    setSolvedCases({});
    setAppliedAjes({});
    setAjeValidated({});
    setCompassTarget(null);
    engineRef.current?.resetPlayerPosition();
    engineRef.current?.setCameraPreset('hero', false);
    setActivePreset('hero');
    synthAudio.click();
    showToast('Seluruh progres investigasi audit & AJE telah direset.', 'warn');
  }, [resetArmed, showToast]);

  // Derived HUD metrics
  const solvedCasesCount = Object.values(solvedCases).filter(Boolean).length;
  const appliedAjeCount = Object.values(appliedAjes).filter(Boolean).length;
  const salesAdj = AJE_ITEMS.reduce((acc, a) => acc + (appliedAjes[a.id] ? a.salesDelta : 0), 0);
  const sisaOverstatement = 139_000_000 + salesAdj;

  const nearbyHotspot = playerSnap.nearbyHotspotId
    ? AUDIT_HOTSPOTS.find((h) => h.id === playerSnap.nearbyHotspotId) ?? null
    : null;

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-[#0e151a] select-none">
      {/* Isolated Full-Bleed WebGL Canvas Container */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* Graceful WebGL Context Loss Banner */}
      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e151a]/95 p-6 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="text-lg font-semibold text-white">Konteks Grafis 3D Terhenti</h2>
            <p className="text-sm text-slate-300">
              WebGL sedang memulihkan sumber daya GPU. Muat ulang halaman jika diorama tidak kembali otomatis.
            </p>
          </div>
        </div>
      )}

      {/* Projected Interactive 3D Hotspot Pins */}
      {started && showPins && !workbenchOpen && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {pins.map((pin) => {
            if (!pin.visible) return null;
            const hs = AUDIT_HOTSPOTS.find((h) => h.id === pin.id);
            if (!hs) return null;
            const isSel = hs.id === selectedHotspotId;
            const isDone =
              hs.id === 'aje_board' ? appliedAjeCount >= 4 : Boolean(solvedCases[hs.id]);
            const toneColor = isDone
              ? 'border-emerald-400/80 text-emerald-200'
              : hs.severity === 'over' || hs.severity === 'fraud'
              ? 'border-rose-400/80 text-rose-100'
              : hs.severity === 'under'
              ? 'border-sky-400/80 text-sky-100'
              : hs.severity === 'toc'
              ? 'border-amber-400/80 text-amber-100'
              : 'border-emerald-400/80 text-emerald-100';

            return (
              <button
                key={pin.id}
                type="button"
                style={{
                  transform: `translate(${pin.x}px, ${pin.y}px) translate(-50%, -100%)`,
                }}
                onClick={() => {
                  handleSelectHotspot(hs.id, true);
                  setWorkbenchTab(hs.id === 'aje_board' ? 'aje' : 'inspect');
                  setWorkbenchOpen(true);
                }}
                className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-md border text-[11px] font-mono-tabular font-semibold shadow-lg transition-colors cursor-pointer whitespace-nowrap ${
                  isSel
                    ? 'bg-sky-500 border-sky-300 text-slate-950 z-20'
                    : `bg-[#0e171f]/92 ${toneColor} hover:bg-[#172836]`
                }`}
              >
                <span>{hs.code}</span>
                {isDone && <span className="ml-1.5 text-emerald-400">✓</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* Title Screen Overlay */}
      {!started && <TitleScreen onStart={handleStart} />}

      {/* Playing HUD Layer (Zero backdrop-filter, Low Occlusion) */}
      {started && (
        <div className="pointer-events-none fixed inset-0 z-20">
          {/* Top-Left Minimal Identity & Tabular Status Strip */}
          <div className="fixed top-4 left-4 max-w-[min(480px,calc(100vw-220px))] pointer-events-auto rounded-lg bg-[#101a22]/94 border border-slate-700/80 px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-sm font-semibold text-white tracking-tight truncate">
                PT Medika Prima Farma · Audit Siklus Penjualan
              </h1>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono-tabular text-slate-300">
              <span className="text-sky-300">{playerSnap.zoneName}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>Bukti {solvedCasesCount}/6</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>AJE {appliedAjeCount}/4</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span
                className={
                  sisaOverstatement === 0
                    ? 'text-emerald-400 font-semibold'
                    : 'text-rose-400 font-semibold'
                }
              >
                {sisaOverstatement === 0
                  ? 'Audited (Rp 0)'
                  : `Overstatement ${formatRp(sisaOverstatement)}`}
              </span>
            </div>

            {/* Active 3D Flow Legend (Only shown when a flow mode is active) */}
            {flowMode !== 'off' && (
              <div className="mt-2 pt-2 border-t border-slate-800 text-[11px] text-slate-300 leading-snug">
                {flowMode === 'accounting' && (
                  <span>
                    <strong className="text-sky-300">Siklus Akuntansi (Biru):</strong> Z1 PO/SO → Z2 Gudang/BOL → Z3 Billing/Kas → Z4 Laporan Keuangan.
                  </span>
                )}
                {flowMode === 'audit' && (
                  <span>
                    <strong className="text-rose-400">Vouching (Merah):</strong> Uji Keterjadian Z4 → Z2/Z1 ·{' '}
                    <strong className="text-emerald-400">Tracing (Hijau):</strong> Uji Cutoff BOL-7705 → Z3/Z4.
                  </span>
                )}
                {flowMode === 'both' && (
                  <span>
                    <strong className="text-sky-300">Biru</strong> Akuntansi ·{' '}
                    <strong className="text-rose-400">Merah</strong> Vouching ·{' '}
                    <strong className="text-emerald-400">Hijau</strong> Tracing (Arens Bab 14).
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Top-Right Compact Collapsible Minimap */}
          <div className="fixed top-4 right-4 hidden sm:block">
            <Minimap
              playerX={playerSnap.x}
              playerZ={playerSnap.z}
              playerYaw={playerSnap.yaw}
              solvedCases={solvedCases}
              ajeSolvedCount={appliedAjeCount}
              compassTarget={compassTarget}
              collapsed={minimapCollapsed}
              onToggleCollapse={() => setMinimapCollapsed((prev) => !prev)}
              onClickMap={(wx, wz) => {
                const target = { x: wx, z: wz };
                setCompassTarget(target);
                engineRef.current?.setCompassTarget(target);
                showToast('Garis kompas ditetapkan ke titik denah.', 'info');
              }}
            />
          </div>

          {/* Center-Bottom Toast + Proximity Action Prompt */}
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono-tabular shadow-lg bg-[#0d161d]/95 ${
                  toast.tone === 'success'
                    ? 'border-emerald-500/70 text-emerald-300'
                    : toast.tone === 'warn'
                    ? 'border-amber-500/70 text-amber-300'
                    : 'border-slate-700 text-slate-200'
                }`}
              >
                {toast.msg}
              </div>
            )}

            {nearbyHotspot && !workbenchOpen && (
              <button
                type="button"
                onClick={() => {
                  synthAudio.select();
                  setSelectedHotspotId(nearbyHotspot.id);
                  engineRef.current?.setSelectedHotspot(nearbyHotspot.id);
                  setWorkbenchTab(nearbyHotspot.id === 'aje_board' ? 'aje' : 'inspect');
                  setWorkbenchOpen(true);
                }}
                className="pointer-events-auto inline-flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-lg bg-[#101c26]/96 border border-sky-400 text-xs font-semibold text-white shadow-xl hover:bg-[#172836] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-sky-500 text-slate-950 font-mono-tabular font-bold">
                  E
                </span>
                <span>
                  Periksa {nearbyHotspot.code} · {nearbyHotspot.shortTitle}
                </span>
              </button>
            )}
          </div>

          {/* Unified Collapsible Bottom Control Dock */}
          <BottomDock
            collapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
            activePreset={activePreset}
            onSelectPreset={handleSelectPreset}
            flowMode={flowMode}
            onChangeFlowMode={(mode) => {
              synthAudio.click();
              setFlowMode(mode);
            }}
            showPins={showPins}
            onTogglePins={() => {
              synthAudio.click();
              setShowPins((prev) => !prev);
            }}
            animPaused={animPaused}
            onToggleAnimPaused={() => {
              synthAudio.click();
              setAnimPaused((prev) => !prev);
            }}
            audioEnabled={audioEnabled}
            onToggleAudio={() => setAudioEnabled((prev) => !prev)}
            touchEnabled={touchEnabled}
            onToggleTouch={() => {
              synthAudio.click();
              setTouchEnabled((prev) => !prev);
            }}
            onOpenWorkbench={() => {
              synthAudio.click();
              setWorkbenchOpen(true);
            }}
            onResetAll={handleResetProgress}
            resetArmed={resetArmed}
          />

          {/* Optional Touch Virtual Joystick & Action Buttons */}
          <TouchControls
            visible={touchEnabled && !workbenchOpen}
            canInspect={Boolean(nearbyHotspot)}
            onJoystickMove={(x, y) => engineRef.current?.setTouchJoystick(x, y)}
            onInspect={() => {
              if (!nearbyHotspot) return;
              synthAudio.select();
              setSelectedHotspotId(nearbyHotspot.id);
              setWorkbenchTab(nearbyHotspot.id === 'aje_board' ? 'aje' : 'inspect');
              setWorkbenchOpen(true);
            }}
            onJump={() => engineRef.current?.triggerJump()}
          />
        </div>
      )}

      {/* Comprehensive Audit Workbench Modal */}
      <WorkbenchModal
        open={workbenchOpen}
        activeTab={workbenchTab}
        selectedHotspotId={selectedHotspotId}
        solvedCases={solvedCases}
        appliedAjes={appliedAjes}
        ajeValidated={ajeValidated}
        onClose={() => setWorkbenchOpen(false)}
        onChangeTab={setWorkbenchTab}
        onSelectHotspot={handleSelectHotspot}
        onGuideToHotspot={handleGuideToHotspot}
        onMarkCaseSolved={handleMarkCaseSolved}
        onToggleAjeSandbox={handleToggleAjeSandbox}
        onApplyAllAjes={handleApplyAllAjes}
        onResetAllAjes={handleResetAllAjes}
        onValidateAje={handleValidateAje}
        onExportCsv={handleExportCsv}
      />
    </div>
  );
}
