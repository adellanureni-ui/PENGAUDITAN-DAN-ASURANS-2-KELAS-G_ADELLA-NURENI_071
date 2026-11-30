import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Download,
  FileText,
  X,
} from 'lucide-react';
import {
  AJE_ITEMS,
  AUDIT_HOTSPOTS,
  BASE_TB,
  DOCUMENTS_DATA,
  formatJuta,
  formatRp,
  LAPPING_ROWS,
  STOT_ROWS,
  TRIAL_BALANCE_ROWS,
} from '../data/auditData';
import { synthAudio } from '../audio/synthAudio';

export type WorkbenchTabId = 'inspect' | 'docs' | 'aje' | 'report';

interface WorkbenchModalProps {
  open: boolean;
  activeTab: WorkbenchTabId;
  selectedHotspotId: string;
  solvedCases: Record<string, boolean>;
  appliedAjes: Record<string, boolean>;
  ajeValidated: Record<string, boolean>;
  onClose: () => void;
  onChangeTab: (tab: WorkbenchTabId) => void;
  onSelectHotspot: (id: string, focusCamera?: boolean) => void;
  onGuideToHotspot: (id: string) => void;
  onMarkCaseSolved: (id: string) => void;
  onToggleAjeSandbox: (ajeId: string) => void;
  onApplyAllAjes: () => void;
  onResetAllAjes: () => void;
  onValidateAje: (ajeId: string) => void;
  onExportCsv: () => void;
}

export const WorkbenchModal: React.FC<WorkbenchModalProps> = ({
  open,
  activeTab,
  selectedHotspotId,
  solvedCases,
  appliedAjes,
  ajeValidated,
  onClose,
  onChangeTab,
  onSelectHotspot,
  onGuideToHotspot,
  onMarkCaseSolved,
  onToggleAjeSandbox,
  onApplyAllAjes,
  onResetAllAjes,
  onValidateAje,
  onExportCsv,
}) => {
  const hotspot =
    AUDIT_HOTSPOTS.find((h) => h.id === selectedHotspotId) ?? AUDIT_HOTSPOTS[0];

  const [activeDocIdx, setActiveDocIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [numericInput, setNumericInput] = useState('');
  const [selectedDupRow, setSelectedDupRow] = useState<string | null>(null);
  const [caseFeedback, setCaseFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Interactive AJE builder drafts
  const [ajeDrafts, setAjeDrafts] = useState<
    Record<string, { dr: string; cr: string; amt: string }>
  >({});
  const [ajeMessages, setAjeMessages] = useState<
    Record<string, { ok: boolean; msg: string }>
  >({});

  // Sync local form state when switching hotspot
  useEffect(() => {
    setActiveDocIdx(0);
    const alreadySolved = Boolean(solvedCases[hotspot.id]);
    if (hotspot.minigame) {
      const nextAns: Record<string, string> = {};
      hotspot.minigame.questions.forEach((q) => {
        nextAns[q.id] = alreadySolved ? q.answer : '';
      });
      setAnswers(nextAns);
      setNumericInput(
        alreadySolved && hotspot.minigame.numericTarget
          ? String(hotspot.minigame.numericTarget.answer)
          : ''
      );
      setSelectedDupRow(
        alreadySolved && hotspot.minigame.targetRowId
          ? hotspot.minigame.targetRowId
          : null
      );
      setCaseFeedback(
        alreadySolved ? { ok: true, msg: hotspot.minigame.conclusion } : null
      );
    } else {
      setAnswers({});
      setNumericInput('');
      setSelectedDupRow(null);
      setCaseFeedback(null);
    }
  }, [hotspot.id, solvedCases]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmitCase = () => {
    const mg = hotspot.minigame;
    if (!mg) return;

    let valid = true;
    if (mg.type === 'duplicate_pick') {
      if (selectedDupRow !== mg.targetRowId) valid = false;
    }
    if (mg.type === 'recompute' && mg.numericTarget) {
      if (Number(numericInput) !== mg.numericTarget.answer) valid = false;
    }
    for (const q of mg.questions) {
      if (answers[q.id] !== q.answer) valid = false;
    }

    if (valid) {
      synthAudio.success();
      setCaseFeedback({ ok: true, msg: mg.conclusion });
      onMarkCaseSolved(hotspot.id);
    } else {
      synthAudio.error();
      setCaseFeedback({
        ok: false,
        msg: 'Analisis bukti belum tepat. Periksa kembali dokumen sumber autentik (tab Dokumen), surat jalan (BOL), atau perhitungan kuantitas.',
      });
    }
  };

  const handleCheckAjeDraft = (ajeId: string) => {
    const spec = AJE_ITEMS.find((a) => a.id === ajeId);
    if (!spec) return;
    const draft = ajeDrafts[ajeId] || { dr: '', cr: '', amt: '' };
    if (
      draft.dr === spec.drAccount &&
      draft.cr === spec.crAccount &&
      Number(draft.amt) === spec.amountMillion
    ) {
      onValidateAje(ajeId);
      setAjeMessages((prev) => ({
        ...prev,
        [ajeId]: {
          ok: true,
          msg: `${spec.id} sah! (Dr.) ${spec.drAccount} Rp ${spec.amountMillion} Jt / (Cr.) ${spec.crAccount} Rp ${spec.amountMillion} Jt.`,
        },
      }));
    } else {
      synthAudio.error();
      setAjeMessages((prev) => ({
        ...prev,
        [ajeId]: {
          ok: false,
          msg: `Jurnal ${spec.id} belum tepat. Periksa akun Debit/Kredit dan nominal (dalam Juta Rp).`,
        },
      }));
    }
  };

  // Compute live sandbox figures
  let salesAdj = 0;
  let arAdj = 0;
  let appliedCount = 0;
  for (const a of AJE_ITEMS) {
    if (appliedAjes[a.id]) {
      salesAdj += a.salesDelta;
      arAdj += a.arDelta;
      appliedCount++;
    }
  }
  const revBruto = BASE_TB.penjualan + salesAdj;
  const revBersih = revBruto - BASE_TB.retur;
  const arBruto = BASE_TB.piutang + arAdj;
  const labaKotor = revBersih - BASE_TB.hpp;
  const labaSebelumPajak = labaKotor - BASE_TB.bebanOps;
  const sisaOverstatement = 139_000_000 + salesAdj;
  const solvedCasesCount = Object.values(solvedCases).filter(Boolean).length;

  const activeDocKey = hotspot.docs[Math.min(activeDocIdx, hotspot.docs.length - 1)];
  const activeDoc = DOCUMENTS_DATA[activeDocKey];

  const tbComparisonRows = [
    { name: '1-1100 Kas & Setara Kas', un: BASE_TB.kas, adj: 0, total: false },
    { name: '1-1200 Piutang Usaha Bruto', un: BASE_TB.piutang, adj: arAdj, total: false },
    { name: '1-1250 CKPN (Kredit)', un: -BASE_TB.ckpn, adj: 0, total: false },
    { name: '4-1100 Penjualan Bruto', un: BASE_TB.penjualan, adj: salesAdj, total: false },
    { name: '4-1200 Retur & Potongan Penjualan', un: BASE_TB.retur, adj: 0, total: false },
    { name: 'Pendapatan Penjualan Bersih', un: BASE_TB.penjualan - BASE_TB.retur, adj: salesAdj, total: true },
    { name: '5-1000 Beban Pokok Penjualan (HPP)', un: BASE_TB.hpp, adj: 0, total: false },
    { name: 'Laba Kotor', un: BASE_TB.penjualan - BASE_TB.retur - BASE_TB.hpp, adj: salesAdj, total: true },
    { name: '6-xxx Total Beban Operasional', un: BASE_TB.bebanOps, adj: 0, total: false },
    {
      name: 'Laba Bersih Sebelum Pajak',
      un: BASE_TB.penjualan - BASE_TB.retur - BASE_TB.hpp - BASE_TB.bebanOps,
      adj: salesAdj,
      total: true,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#070c10]/80 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Kertas Kerja Pemeriksaan Audit PT Medika Prima Farma"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90dvh] rounded-xl bg-[#101920] border border-slate-700/90 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-[#0c1318]">
          <div className="min-w-0">
            <div className="text-[11px] font-mono-tabular text-slate-400">
              KAP Kanaka &amp; Rekan · Kertas Kerja Pemeriksaan · PT Medika Prima Farma (31 Des 2023)
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-white truncate mt-0.5">
              {activeTab === 'inspect' && hotspot.title}
              {activeTab === 'docs' && `Dokumen Sumber Autentik — ${hotspot.code}`}
              {activeTab === 'aje' && 'Sandbox & Validasi Usulan Jurnal Penyesuaian (AJE-01 s.d. AJE-04)'}
              {activeTab === 'report' && 'Matriks Lapping Kas BCA, Sampel STOT & Laporan Pemeriksaan'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16232d] hover:bg-[#1e303e] border border-slate-700 text-xs font-mono-tabular text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Tutup (Esc)</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Bagian Kertas Kerja"
          className="flex items-center gap-1 px-4 pt-2 border-b border-slate-800 bg-[#0d151b] overflow-x-auto shrink-0"
        >
          {(
            [
              { id: 'inspect', label: `Inspeksi & Uji Bukti (${solvedCasesCount}/6)` },
              { id: 'docs', label: `Dokumen Autentik (${hotspot.docs.length})` },
              { id: 'aje', label: `Sandbox AJE & Neraca (${appliedCount}/4)` },
              { id: 'report', label: 'Lapping, STOT & Laporan' },
            ] as { id: WorkbenchTabId; label: string }[]
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  synthAudio.click();
                  onChangeTab(t.id);
                }}
                className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-sky-400 text-white font-semibold'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto audit-scroll p-5 space-y-5">
          {/* Station Quick Picker Strip (Visible on Inspect & Docs tabs) */}
          {(activeTab === 'inspect' || activeTab === 'docs') && (
            <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-slate-800/80">
              {AUDIT_HOTSPOTS.map((hs) => {
                const isSelected = hs.id === hotspot.id;
                const isDone =
                  hs.id === 'aje_board'
                    ? appliedCount >= 4
                    : Boolean(solvedCases[hs.id]);
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => onSelectHotspot(hs.id, true)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono-tabular border transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                        : 'bg-[#0b1218] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span>{hs.code}</span>
                    {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 1: INSPEKSI TEMUAN & MINI-GAME FORENSIK                       */}
          {/* ================================================================= */}
          {activeTab === 'inspect' && (
            <div className="space-y-5">
              {/* Header Metadata & Actions */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-slate-400">
                    <span className="text-sky-300">{hotspot.zoneName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{hotspot.direction}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        hotspot.severity === 'over' || hotspot.severity === 'fraud'
                          ? 'text-rose-400 font-semibold'
                          : hotspot.severity === 'under'
                          ? 'text-sky-400 font-semibold'
                          : hotspot.severity === 'toc'
                          ? 'text-amber-300 font-semibold'
                          : 'text-emerald-400 font-semibold'
                      }
                    >
                      {hotspot.severityLabel}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{hotspot.findingDetail}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onGuideToHotspot(hotspot.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#16232d] hover:bg-[#1e3140] border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5 text-sky-400" />
                    <span>Arahkan Kompas 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTab('docs')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Lihat Dokumen ({hotspot.docs.length})</span>
                  </button>
                </div>
              </div>

              {/* Quantitative Metrics Row */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-lg bg-[#0b1218] border border-slate-800">
                  <div className="text-[11px] font-mono-tabular text-slate-400">Klien &amp; Faktur</div>
                  <div className="text-xs font-semibold text-white mt-1">{hotspot.customer}</div>
                  <div className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">{hotspot.invoice}</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b1218] border border-slate-800">
                  <div className="text-[11px] font-mono-tabular text-slate-400">Nilai Tercatat (Buku)</div>
                  <div className="text-base font-semibold font-mono-tabular text-slate-100 mt-1">
                    {formatRp(hotspot.bookValue)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b1218] border border-slate-800">
                  <div className="text-[11px] font-mono-tabular text-slate-400">Nilai Seharusnya (Audit)</div>
                  <div className="text-base font-semibold font-mono-tabular text-emerald-400 mt-1">
                    {formatRp(hotspot.auditValue)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b1218] border border-slate-800">
                  <div className="text-[11px] font-mono-tabular text-slate-400">Dampak Salah Saji</div>
                  <div
                    className={`text-base font-semibold font-mono-tabular mt-1 ${
                      hotspot.misstatement > 0
                        ? 'text-rose-400'
                        : hotspot.misstatement < 0
                        ? 'text-sky-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {hotspot.misstatement === 0 ? 'Rp 0 (TOC)' : formatRp(hotspot.misstatement)}
                  </div>
                </div>
              </div>

              {/* Assertion & Recommendation Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-lg bg-[#0c141b] border border-slate-800 space-y-2">
                  <div className="text-xs font-mono-tabular text-sky-300">Asersi &amp; Prosedur Pemeriksaan</div>
                  <p className="text-xs text-slate-200">
                    <span className="text-slate-400">Asersi:</span> {hotspot.assertion}
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <span className="text-slate-400">Prosedur:</span> {hotspot.procedure}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#0c141b] border border-slate-800 space-y-2">
                  <div className="text-xs font-mono-tabular text-emerald-300">
                    {hotspot.ajeCode ? `Usulan ${hotspot.ajeCode}` : 'Rekomendasi Pengendalian'}
                  </div>
                  <p className="text-xs font-mono-tabular text-slate-200 leading-relaxed">{hotspot.ajeText}</p>
                  {hotspot.ajeCode && (
                    <button
                      type="button"
                      onClick={() => onChangeTab('aje')}
                      className="mt-1 text-xs text-sky-400 hover:text-sky-300 underline underline-offset-4 cursor-pointer"
                    >
                      Buka Sandbox AJE &amp; Neraca Saldo →
                    </button>
                  )}
                </div>
              </div>

              {/* Interactive Forensic Verification Mini-Game (for the 6 cases) */}
              {hotspot.minigame ? (
                <div className="p-5 rounded-xl bg-[#0b131a] border border-slate-700/80 space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div className="text-xs font-mono-tabular text-amber-300">
                        Uji Bukti Audit Interaktif · {hotspot.code}
                      </div>
                      <p className="text-sm text-slate-200 mt-1">{hotspot.minigame.instruction}</p>
                    </div>
                    {solvedCases[hotspot.id] && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Tercatat di Kertas Kerja
                      </span>
                    )}
                  </div>

                  {/* Duplicate Row Picker Table (TRX-106) */}
                  {hotspot.minigame.type === 'duplicate_pick' && hotspot.minigame.ledgerRows && (
                    <div className="overflow-x-auto rounded-lg border border-slate-800">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-[#121e28] text-slate-400 font-mono-tabular">
                          <tr>
                            <th className="px-3 py-2">Entri</th>
                            <th className="px-3 py-2">Tanggal</th>
                            <th className="px-3 py-2">Faktur</th>
                            <th className="px-3 py-2">Surat Jalan</th>
                            <th className="px-3 py-2">Pelanggan</th>
                            <th className="px-3 py-2 text-right">Total (Rp)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {hotspot.minigame.ledgerRows.map((row) => {
                            const picked = selectedDupRow === row.id;
                            return (
                              <tr
                                key={row.id}
                                onClick={() => {
                                  synthAudio.click();
                                  setSelectedDupRow(row.id);
                                }}
                                className={`cursor-pointer transition-colors ${
                                  picked
                                    ? 'bg-amber-500/20 text-amber-200'
                                    : 'hover:bg-[#14222e] text-slate-200'
                                }`}
                              >
                                <td className="px-3 py-2 font-mono-tabular font-semibold">{row.id}</td>
                                <td className="px-3 py-2 font-mono-tabular">{row.date}</td>
                                <td className="px-3 py-2 font-mono-tabular">{row.inv}</td>
                                <td className="px-3 py-2 font-mono-tabular">{row.bol}</td>
                                <td className="px-3 py-2">{row.cust}</td>
                                <td className="px-3 py-2 text-right font-mono-tabular">{row.amt}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Numeric Recompute Input (TRX-104) */}
                  {hotspot.minigame.type === 'recompute' && hotspot.minigame.numericTarget && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="recompute-val"
                        className="block text-xs font-mono-tabular text-slate-300"
                      >
                        {hotspot.minigame.numericTarget.label}
                      </label>
                      <input
                        id="recompute-val"
                        type="number"
                        value={numericInput}
                        onChange={(e) => setNumericInput(e.target.value)}
                        placeholder={hotspot.minigame.numericTarget.placeholder}
                        className="w-full sm:w-72 px-3 py-2.5 rounded-lg bg-[#0f1a22] border border-slate-700 text-sm font-mono-tabular text-white"
                      />
                    </div>
                  )}

                  {/* Diagnostic Questions */}
                  <div className="grid grid-cols-1 gap-3.5">
                    {hotspot.minigame.questions.map((q) => (
                      <div key={q.id} className="space-y-1.5">
                        <label
                          htmlFor={`q-${q.id}`}
                          className="block text-xs font-mono-tabular text-slate-300"
                        >
                          {q.label}
                        </label>
                        <select
                          id={`q-${q.id}`}
                          value={answers[q.id] || ''}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          className="w-full px-3 py-2.5 rounded-lg bg-[#0f1a22] border border-slate-700 text-sm text-slate-100"
                        >
                          <option value="">-- Pilih simpulan audit berdasarkan bukti --</option>
                          {q.options.map((opt) => (
                            <option key={opt.val} value={opt.val}>
                              {opt.text}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleSubmitCase}
                      className="px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
                    >
                      {solvedCases[hotspot.id] ? 'Verifikasi Ulang Bukti' : 'Catat Bukti ke Kertas Kerja'}
                    </button>
                  </div>

                  {caseFeedback && (
                    <div
                      className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                        caseFeedback.ok
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                          : 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                      }`}
                    >
                      {caseFeedback.msg}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-5 rounded-xl bg-[#0b131a] border border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono-tabular text-emerald-400">
                      Meja Inspeksi KAP Kanaka &amp; Rekan
                    </div>
                    <p className="text-sm text-slate-200">
                      Lanjutkan ke Sandbox AJE untuk menyusun dan memvalidasi AJE-01 s.d. AJE-04 serta melihat dampak langsung pada papan tulis 3D.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeTab('aje')}
                    className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
                  >
                    Buka Simulasi AJE-01..04
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 2: DOKUMEN SUMBER AUTENTIK (SIMULASI KERTAS & STEMPEL)        */}
          {/* ================================================================= */}
          {activeTab === 'docs' && activeDoc && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {hotspot.docs.map((dk, idx) => {
                  const docItem = DOCUMENTS_DATA[dk];
                  const active = idx === activeDocIdx;
                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => {
                        synthAudio.click();
                        setActiveDocIdx(idx);
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-mono-tabular border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold'
                          : 'bg-[#0b1218] text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {docItem ? docItem.tab : dk}
                    </button>
                  );
                })}
              </div>

              {/* Authentic Simulated Paper Document */}
              <div className="rounded-lg bg-[#f9faf7] text-slate-900 border border-slate-300 p-6 shadow-md space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                  <div>
                    <div className="text-sm font-bold tracking-wide text-slate-900">
                      {activeDoc.org}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">{activeDoc.sub}</div>
                    <h3 className="text-base font-bold text-slate-950 mt-2">{activeDoc.title}</h3>
                  </div>
                  <div
                    className={`px-3 py-1.5 border-2 font-mono-tabular text-xs font-bold uppercase tracking-wider -rotate-2 ${
                      activeDoc.stampOk
                        ? 'border-emerald-700 text-emerald-800'
                        : 'border-rose-700 text-rose-800'
                    }`}
                  >
                    {activeDoc.stamp}
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-300 rounded">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-200 text-slate-800 font-mono-tabular">
                      <tr>
                        {activeDoc.headers.map((h) => (
                          <th key={h} className="px-3 py-2 border-b border-slate-300">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {activeDoc.rows.map((r, ri) => (
                        <tr key={ri} className="odd:bg-white even:bg-slate-50">
                          {r.map((cell, ci) => (
                            <td key={ci} className="px-3 py-2 text-slate-800">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div
                  className={`p-3.5 rounded border text-xs leading-relaxed flex items-start gap-2.5 ${
                    activeDoc.noteOk
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : 'bg-rose-50 border-rose-300 text-rose-950'
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-5 h-5 border font-mono-tabular font-bold shrink-0 ${
                      activeDoc.noteOk
                        ? 'border-emerald-700 text-emerald-800'
                        : 'border-rose-700 text-rose-800'
                    }`}
                  >
                    {activeDoc.noteOk ? '✓' : '✗'}
                  </span>
                  <div>
                    <strong>Evaluasi KAP Kanaka &amp; Rekan:</strong> {activeDoc.note}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 3: SANDBOX AJE, VALIDATOR & NERACA SALDO REAL-TIME            */}
          {/* ================================================================= */}
          {activeTab === 'aje' && (
            <div className="space-y-5">
              {/* Live KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-lg bg-[#0b1218] border border-slate-800">
                  <div className="text-[11px] font-mono-tabular text-slate-400">Penjualan Bruto (4-1100)</div>
                  <div className="text-base font-semibold font-mono-tabular text-white mt-1">
                    {formatRp(revBruto)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b1218] border border-slate-800">
                  <div className="text-[11px] font-mono-tabular text-slate-400">Piutang Usaha (1-1200)</div>
                  <div className="text-base font-semibold font-mono-tabular text-white mt-1">
                    {formatRp(arBruto)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b1218] border border-slate-800">
                  <div className="text-[11px] font-mono-tabular text-slate-400">Laba Sebelum Pajak</div>
                  <div className="text-base font-semibold font-mono-tabular text-sky-300 mt-1">
                    {formatRp(labaSebelumPajak)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b1218] border border-slate-800">
                  <div className="text-[11px] font-mono-tabular text-slate-400">Sisa Salah Saji Neto</div>
                  <div
                    className={`text-base font-semibold font-mono-tabular mt-1 ${
                      sisaOverstatement === 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {sisaOverstatement === 0 ? 'Rp 0 (Audited)' : formatRp(sisaOverstatement)}
                  </div>
                </div>
              </div>

              {/* Bulk Sandbox Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onApplyAllAjes}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    Terapkan Semua AJE (4/4)
                  </button>
                  <button
                    type="button"
                    onClick={onResetAllAjes}
                    className="px-3.5 py-2 rounded-lg bg-[#16232d] hover:bg-[#1e3140] border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
                  >
                    Reset ke Unaudited
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onExportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#122634] hover:bg-[#1a364a] border border-sky-500/50 text-sky-200 text-xs font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Kertas Kerja (.CSV)</span>
                </button>
              </div>

              {/* AJE-01..04 Interactive Cards (Both Direct Toggle + Manual Entry Validator) */}
              <div className="space-y-3">
                {AJE_ITEMS.map((spec) => {
                  const applied = Boolean(appliedAjes[spec.id]);
                  const validated = Boolean(ajeValidated[spec.id]);
                  const draft = ajeDrafts[spec.id] || {
                    dr: validated ? spec.drAccount : '',
                    cr: validated ? spec.crAccount : '',
                    amt: validated ? String(spec.amountMillion) : '',
                  };
                  const msg = ajeMessages[spec.id];

                  return (
                    <div
                      key={spec.id}
                      className={`p-4 rounded-xl border space-y-3 transition-colors ${
                        applied
                          ? 'bg-emerald-500/8 border-emerald-500/45'
                          : 'bg-[#0b1218] border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-mono-tabular text-slate-400">
                            {spec.id} · {spec.sample} · {validated ? 'Tervalidasi' : applied ? 'Aktif di Sandbox' : 'Belum Diterapkan'}
                          </div>
                          <div className="text-sm font-semibold text-white mt-0.5">{spec.label}</div>
                          <div className="text-xs font-mono-tabular text-slate-300 mt-1">
                            (Dr.) {spec.debitAccLabel} {formatRp(spec.amount)} / (Cr.) {spec.creditAccLabel} {formatRp(spec.amount)}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">{spec.note}</div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleAjeSandbox(spec.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                            applied
                              ? 'bg-[#16232d] border border-slate-600 text-slate-200 hover:bg-[#1e3140]'
                              : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                          }`}
                        >
                          {applied ? 'Batalkan dari Sandbox' : 'Terapkan ke Sandbox'}
                        </button>
                      </div>

                      {/* Manual Audit Entry Validator */}
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80 items-end">
                        <div>
                          <label className="block text-[10px] font-mono-tabular text-slate-400 mb-1">
                            Uji Akun Debit (Dr.)
                          </label>
                          <select
                            value={draft.dr}
                            onChange={(e) =>
                              setAjeDrafts((prev) => ({
                                ...prev,
                                [spec.id]: { ...draft, dr: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-2 rounded-md bg-[#0f1a22] border border-slate-700 text-xs text-slate-100"
                          >
                            <option value="">-- Pilih Debit --</option>
                            <option value="Penjualan">4-1100 Penjualan</option>
                            <option value="Piutang Usaha">1-1200 Piutang Usaha</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono-tabular text-slate-400 mb-1">
                            Uji Akun Kredit (Cr.)
                          </label>
                          <select
                            value={draft.cr}
                            onChange={(e) =>
                              setAjeDrafts((prev) => ({
                                ...prev,
                                [spec.id]: { ...draft, cr: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-2 rounded-md bg-[#0f1a22] border border-slate-700 text-xs text-slate-100"
                          >
                            <option value="">-- Pilih Kredit --</option>
                            <option value="Piutang Usaha">1-1200 Piutang Usaha</option>
                            <option value="Penjualan">4-1100 Penjualan</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono-tabular text-slate-400 mb-1">
                            Nominal (Juta Rp)
                          </label>
                          <input
                            type="number"
                            value={draft.amt}
                            onChange={(e) =>
                              setAjeDrafts((prev) => ({
                                ...prev,
                                [spec.id]: { ...draft, amt: e.target.value },
                              }))
                            }
                            placeholder={`Contoh: ${spec.amountMillion}`}
                            className="w-full px-2.5 py-2 rounded-md bg-[#0f1a22] border border-slate-700 text-xs font-mono-tabular text-white"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCheckAjeDraft(spec.id)}
                          className="px-3 py-2 rounded-md bg-[#172836] hover:bg-[#20384c] border border-sky-500/50 text-sky-200 text-xs font-semibold cursor-pointer"
                        >
                          Validasi {spec.id}
                        </button>
                      </div>

                      {msg && (
                        <div
                          className={`text-xs px-3 py-2 rounded border ${
                            msg.ok
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                              : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                          }`}
                        >
                          {msg.msg}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Live Trial Balance & Income Statement Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Rekap Neraca Saldo &amp; Laba Rugi (Real-Time)
                  </h3>
                  <span className="text-xs font-mono-tabular text-slate-400">Dalam Rp Juta</span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-xs">
                    <thead className="bg-[#0c141b] text-slate-400 font-mono-tabular">
                      <tr>
                        <th className="px-3 py-2.5 text-left">Akun</th>
                        <th className="px-3 py-2.5 text-right">Unaudited 2023</th>
                        <th className="px-3 py-2.5 text-right">AJE Neto</th>
                        <th className="px-3 py-2.5 text-right">Audited 2023</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {tbComparisonRows.map((row) => (
                        <tr
                          key={row.name}
                          className={row.total ? 'bg-[#12202b] font-semibold text-white' : 'text-slate-200'}
                        >
                          <td className="px-3 py-2">{row.name}</td>
                          <td className="px-3 py-2 text-right font-mono-tabular">{formatJuta(row.un)}</td>
                          <td
                            className={`px-3 py-2 text-right font-mono-tabular ${
                              row.adj < 0
                                ? 'text-rose-400'
                                : row.adj > 0
                                ? 'text-emerald-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {row.adj === 0 ? '—' : formatJuta(row.adj)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono-tabular">
                            {formatJuta(row.un + row.adj)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* TAB 4: MATRIKS LAPPING KAS, STOT & LAPORAN AUDIT LENGKAP          */}
          {/* ================================================================= */}
          {activeTab === 'report' && (
            <div className="space-y-6">
              {/* Framework Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#0b1218] border border-slate-800 space-y-2">
                  <div className="text-xs font-mono-tabular text-sky-300">
                    Siklus Akuntansi Manajemen (Forward Tracking)
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Customer PO → Internal SO (ERP) → Surat Jalan (BOL) → Faktur Penjualan (Billing) →
                    Jurnal Penjualan / Penerimaan Kas → Buku Besar &amp; Subledger → Laporan Keuangan.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#0b1218] border border-slate-800 space-y-2">
                  <div className="text-xs font-mono-tabular text-rose-300">
                    Siklus Audit Substantif (Arens Bab 14 &amp; 16)
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <strong>Backward Vouching (Merah):</strong> Jurnal/Faktur → BOL &amp; PO untuk uji Keterjadian
                    (Overstatement). <strong>Forward Tracing (Hijau):</strong> BOL → Jurnal untuk uji Kelengkapan
                    &amp; Pisah Batas (Understatement).
                  </p>
                </div>
              </div>

              {/* Lapping & Skimming Matrix */}
              <div className="space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-sm font-semibold text-white">
                    Investigasi Penerimaan Kas &amp; Skema Lapping (BKM-8801 s.d. BKM-8805)
                  </h3>
                  <span className="text-xs font-mono-tabular text-slate-400">
                    Rek. Bank BCA 882-0192-881
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-xs">
                    <thead className="bg-[#0c141b] text-slate-400 font-mono-tabular">
                      <tr>
                        <th className="px-3 py-2 text-left">BKM / Tgl</th>
                        <th className="px-3 py-2 text-left">Pelanggan &amp; Ref Bank</th>
                        <th className="px-3 py-2 text-right">Catat CRJ</th>
                        <th className="px-3 py-2 text-right">Mutasi Bank</th>
                        <th className="px-3 py-2 text-left">Evaluasi Audit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {LAPPING_ROWS.map((row) => (
                        <tr
                          key={row.bkm}
                          className={row.flag === 'err' ? 'bg-rose-500/10 text-rose-100' : 'text-slate-200'}
                        >
                          <td className="px-3 py-2 font-mono-tabular">
                            <div className="font-semibold">{row.bkm}</div>
                            <div className="text-[11px] text-slate-400">{row.date}</div>
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium">{row.cust}</div>
                            <div className="text-[11px] font-mono-tabular text-slate-400">{row.ref}</div>
                          </td>
                          <td className="px-3 py-2 text-right font-mono-tabular">{formatJuta(row.crj)}</td>
                          <td className="px-3 py-2 text-right font-mono-tabular">{formatJuta(row.bank)}</td>
                          <td className="px-3 py-2">{row.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Full STOT Matrix */}
              <div className="space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-sm font-semibold text-white">
                    Matriks Hasil Pengujian Substantif Atas Transaksi (STOT &amp; TOC)
                  </h3>
                  <span className="text-xs font-mono-tabular text-slate-400">
                    Klik baris untuk inspeksi 3D
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-xs">
                    <thead className="bg-[#0c141b] text-slate-400 font-mono-tabular">
                      <tr>
                        <th className="px-3 py-2 text-left">Sampel</th>
                        <th className="px-3 py-2 text-left">Pelanggan &amp; Dokumen</th>
                        <th className="px-3 py-2 text-right">Buku</th>
                        <th className="px-3 py-2 text-right">Audit</th>
                        <th className="px-3 py-2 text-right">Salah Saji</th>
                        <th className="px-3 py-2 text-left">Asersi / AJE</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {STOT_ROWS.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() => {
                            onSelectHotspot(row.hotspotId, true);
                            onChangeTab('inspect');
                          }}
                          className="hover:bg-[#142330] cursor-pointer text-slate-200 transition-colors"
                        >
                          <td className="px-3 py-2 font-mono-tabular">
                            <div className="font-semibold text-white">{row.id}</div>
                            <div className="text-[11px] text-slate-400">{row.inv}</div>
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium">{row.customer}</div>
                            <div className="text-[11px] font-mono-tabular text-slate-400">{row.docsRef}</div>
                          </td>
                          <td className="px-3 py-2 text-right font-mono-tabular">{formatJuta(row.book)}</td>
                          <td className="px-3 py-2 text-right font-mono-tabular">{formatJuta(row.audit)}</td>
                          <td
                            className={`px-3 py-2 text-right font-mono-tabular font-semibold ${
                              row.diff > 0
                                ? 'text-rose-400'
                                : row.diff < 0
                                ? 'text-sky-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {row.diff === 0 ? 'Rp 0' : formatJuta(row.diff)}
                          </td>
                          <td className="px-3 py-2">
                            <div>{row.assertion}</div>
                            <div className="text-[11px] font-mono-tabular text-emerald-400">{row.ajeRef}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Neraca Saldo Reference */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-white">
                  Neraca Saldo Terkait Siklus Penjualan (Unaudited 31/12/2023)
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-xs">
                    <thead className="bg-[#0c141b] text-slate-400 font-mono-tabular">
                      <tr>
                        <th className="px-3 py-2 text-left">No. Akun</th>
                        <th className="px-3 py-2 text-left">Nama Akun Buku Besar</th>
                        <th className="px-3 py-2 text-right">Debit (Rp)</th>
                        <th className="px-3 py-2 text-right">Kredit (Rp)</th>
                        <th className="px-3 py-2 text-left">Ref KKP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-200">
                      {TRIAL_BALANCE_ROWS.map((tb) => (
                        <tr key={tb.code}>
                          <td className="px-3 py-2 font-mono-tabular font-semibold">{tb.code}</td>
                          <td className="px-3 py-2">{tb.name}</td>
                          <td className="px-3 py-2 text-right font-mono-tabular">
                            {tb.debit ? formatRp(tb.debit).replace('Rp ', '') : '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono-tabular">
                            {tb.credit ? formatRp(tb.credit).replace('Rp ', '') : '—'}
                          </td>
                          <td className="px-3 py-2 font-mono-tabular text-slate-400">{tb.ref}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Audit Conclusion */}
              <div className="p-4 rounded-lg bg-[#0b131a] border border-slate-700/80 space-y-2 text-xs text-slate-300 leading-relaxed">
                <div className="font-mono-tabular text-amber-300 font-semibold">
                  Kesimpulan KAP Kanaka &amp; Rekan &amp; Prosedur Lanjutan (SA 330 &amp; Arens Bab 16)
                </div>
                <p>
                  1. <strong>Control Risk: TINGGI (HIGH)</strong> — akibat bypass plafon kredit PharmaFlow ERP v4.2,
                  pengakuan penjualan fiktif Bill &amp; Hold, ketidaksesuaian penagihan terhadap surat jalan,
                  duplikasi entri jurnal, dan skema Lapping / penggelapan kas Rp 20.000.000.
                </p>
                <p>
                  2. <strong>Dampak Moneter Bersih:</strong> Lebih saji (Net Overstatement) Penjualan Bruto,
                  Piutang Usaha, dan Laba Sebelum Pajak sebesar <strong>Rp 139.000.000</strong> (150 Jt + 24 Jt - 60 Jt + 25 Jt).
                </p>
                <p>
                  3. <strong>Tindak Lanjut Wajib:</strong> Perluas konfirmasi positif saldo piutang usaha ke seluruh
                  mitra utama, lakukan Sales Cutoff Test intensif ±10 hari sekitar 31/12/2023, dan jalankan
                  audit forensik / Proof of Cash atas penerimaan kas kasir.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
