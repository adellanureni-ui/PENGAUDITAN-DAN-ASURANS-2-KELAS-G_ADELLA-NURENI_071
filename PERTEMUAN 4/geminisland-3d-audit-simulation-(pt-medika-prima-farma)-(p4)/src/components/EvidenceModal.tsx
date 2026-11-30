import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  MessageSquare,
  PackageCheck,
  ShieldAlert,
  Thermometer,
  X,
} from 'lucide-react';
import {
  CLEAN_SKU_INSPECTIONS,
  EVIDENCE_ARTIFACTS,
  NPC_INSIGHTS,
  ZONES,
  formatRupiah,
  type CleanSkuInspectionId,
  type EvidenceId,
  type InspectableObjectId,
  type NpcInsightId,
  type ZoneId,
} from '../data/auditDataset';

interface EvidenceModalProps {
  activeObjectId: InspectableObjectId | 'bag';
  collectedEvidence: EvidenceId[];
  inspectedCleanSkus: CleanSkuInspectionId[];
  unlockedInsights: NpcInsightId[];
  onSelectObject: (id: InspectableObjectId | 'bag') => void;
  onJumpToZone: (zoneId: ZoneId) => void;
  onClose: () => void;
}

export function EvidenceModal({
  activeObjectId,
  collectedEvidence,
  inspectedCleanSkus,
  unlockedInsights,
  onSelectObject,
  onJumpToZone,
  onClose,
}: EvidenceModalProps) {
  const artifact =
    activeObjectId === 'bag'
      ? null
      : EVIDENCE_ARTIFACTS.find((e) => e.id === activeObjectId) ?? null;

  const cleanSku =
    activeObjectId === 'bag'
      ? null
      : CLEAN_SKU_INSPECTIONS.find((c) => c.id === activeObjectId) ?? null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="w-full max-w-4xl max-h-[88vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {cleanSku ? (
              <PackageCheck className="w-5 h-5 text-sky-400" />
            ) : (
              <FileSearch className="w-5 h-5 text-emerald-400" />
            )}
            <div>
              <h2 className="text-base font-bold text-white">
                {artifact
                  ? artifact.title
                  : cleanSku
                  ? cleanSku.title
                  : 'Berkas Audit Lapangan & Progress Stock Opname'}
              </h2>
              <p className="text-xs text-slate-400">
                {artifact
                  ? `Sumber Fisik: ${artifact.sourceObjectLabel}`
                  : cleanSku
                  ? `Inspeksi Fisik Gudang: ${cleanSku.sourceObjectLabel}`
                  : `Bukti Utama: ${collectedEvidence.length}/${EVIDENCE_ARTIFACTS.length} · Stock Opname Wajar: ${inspectedCleanSkus.length}/${CLEAN_SKU_INSPECTIONS.length} · Konfirmasi NPC: ${unlockedInsights.length}/${NPC_INSIGHTS.length}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(artifact || cleanSku) && (
              <button
                onClick={() => onSelectObject('bag')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                Lihat Semua Berkas
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!artifact && !cleanSku && (
            <>
              {/* Section 1: 6 Core Audit Evidences */}
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-amber-300 font-bold mb-2.5">
                  1. Bukti Audit Material ({collectedEvidence.length}/{EVIDENCE_ARTIFACTS.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {EVIDENCE_ARTIFACTS.map((ev) => {
                    const collected = collectedEvidence.includes(ev.id);
                    const zone = ZONES.find((z) => z.id === ev.zoneId);
                    return (
                      <div
                        key={ev.id}
                        className={`p-3.5 rounded-xl border transition ${
                          collected
                            ? 'bg-slate-800/85 border-emerald-500/50'
                            : 'bg-slate-950/60 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-mono text-slate-400">
                            {zone?.code} · {zone?.name}
                          </span>
                          {collected ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Terkumpul
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                onJumpToZone(ev.zoneId);
                                onClose();
                              }}
                              className="text-[11px] font-mono text-sky-400 hover:text-sky-300 underline cursor-pointer"
                            >
                              Pergi ke {zone?.code} →
                            </button>
                          )}
                        </div>
                        <button
                          disabled={!collected}
                          onClick={() => collected && onSelectObject(ev.id)}
                          className={`text-left w-full ${collected ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          <div className="text-sm font-bold text-white">
                            {collected ? ev.title : `Objek: ${ev.sourceObjectLabel}`}
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            {collected
                              ? ev.keyFact
                              : 'Klik objek 3D bercincin di zona terkait untuk memverifikasi bukti ini.'}
                          </p>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: 4 Clean Warehouse SKU Stock Opname Stations */}
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-sky-300 font-bold mb-2.5">
                  2. Stock Opname SKU Reguler &amp; Chiller B ({inspectedCleanSkus.length}/{CLEAN_SKU_INSPECTIONS.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {CLEAN_SKU_INSPECTIONS.map((sku) => {
                    const done = inspectedCleanSkus.includes(sku.id);
                    return (
                      <button
                        key={sku.id}
                        onClick={() => done ? onSelectObject(sku.id) : (onJumpToZone('warehouse'), onClose())}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                          done
                            ? 'bg-slate-800/75 border-sky-500/40 hover:border-sky-400'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-sky-300 font-bold">{sku.sku} · {sku.batch}</span>
                          <span className={done ? 'text-emerald-300 font-semibold' : 'text-slate-500'}>
                            {done ? '✓ Terverifikasi Wajar' : 'Belum Diinspeksi → Gudang'}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white mt-1">{sku.sourceObjectLabel}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                          {sku.qtyText} · Nilai Buku {formatRupiah(sku.bookValue)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: NPC Confessions & Confirmations */}
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-pink-300 font-bold mb-2.5">
                  3. Hasil Wawancara &amp; Konfirmasi Manajemen ({unlockedInsights.length}/{NPC_INSIGHTS.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {NPC_INSIGHTS.map((ins) => {
                    const unlocked = unlockedInsights.includes(ins.id);
                    return (
                      <div
                        key={ins.id}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs ${
                          unlocked
                            ? 'bg-emerald-950/40 border-emerald-600/50 text-emerald-200'
                            : 'bg-slate-950/60 border-slate-800 text-slate-500'
                        }`}
                      >
                        <MessageSquare
                          className={`w-4 h-4 shrink-0 ${unlocked ? 'text-emerald-400' : 'text-slate-600'}`}
                        />
                        <span>{unlocked ? ins.label : 'Tanyakan bukti spesifik pada wawancara NPC terkait...'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Clean SKU Stock Opname Detail Card */}
          {cleanSku && (
            <div className="space-y-4">
              {cleanSku.id === 'sku_006_insulin' && (
                <div className="bg-slate-950 border border-emerald-500/40 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono text-emerald-300 font-bold">
                      SENSOR OTOMATIS CHILLER ROOM B — DESEMBER 2023 (UPS INDEPENDEN)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-bold">
                      STABIL 4,2°C
                    </span>
                  </div>
                  <svg viewBox="0 0 600 150" className="w-full h-36 bg-slate-900/80 rounded-lg border border-slate-800">
                    <rect x="40" y="75" width="540" height="46" fill="rgba(16,185,129,0.18)" />
                    <line x1="40" y1="75" x2="580" y2="75" stroke="#10b981" strokeDasharray="5 4" strokeWidth="1.5" />
                    <polyline
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="3"
                      points="45,98 150,96 260,100 370,97 480,99 570,98"
                    />
                    <text x="50" y="64" fill="#6ee7b7" fontSize="11" fontFamily="monospace">
                      22 Des 2023: Suhu Chiller B tetap 4,2°C (Tidak Terdampak Pemadaman)
                    </text>
                  </svg>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs tabular-nums">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div className="text-slate-400">Kode &amp; Batch</div>
                  <div className="font-bold text-sky-300 mt-0.5">{cleanSku.sku}</div>
                  <div className="text-[11px] text-slate-400">{cleanSku.batch}</div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div className="text-slate-400">Hitungan Fisik</div>
                  <div className="font-bold text-white mt-0.5">{cleanSku.qtyText}</div>
                  <div className="text-[11px] text-emerald-300">Cocok dengan ERP</div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div className="text-slate-400">Nilai Buku (1140)</div>
                  <div className="font-bold text-white mt-0.5">{formatRupiah(cleanSku.bookValue)}</div>
                  <div className="text-[11px] text-slate-400">ED: {cleanSku.expiryDate}</div>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                  <div className="text-slate-400 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-emerald-400" /> Kondisi Ruang
                  </div>
                  <div className="font-bold text-emerald-300 mt-0.5">{cleanSku.tempReading}</div>
                </div>
              </div>

              <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  Hasil Observasi Stock Opname
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{cleanSku.summary}</p>
                <div className="pt-2 border-t border-emerald-800/50 text-xs font-mono text-emerald-300 font-bold">
                  {cleanSku.auditConclusion}
                </div>
              </div>
            </div>
          )}

          {/* Core Audit Evidence Artifact Detail */}
          {artifact && (
            <>
              {artifact.id === 'ev_chiller_log' && (
                <div className="bg-slate-950 border border-red-500/40 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono text-sky-300 font-bold">
                      SENSOR OTOMATIS CHILLER ROOM A — DESEMBER 2023
                    </span>
                    <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-bold">
                      DEVIASI 19°C (14 JAM)
                    </span>
                  </div>
                  <svg viewBox="0 0 600 170" className="w-full h-40 bg-slate-900/80 rounded-lg border border-slate-800">
                    <rect x="40" y="105" width="540" height="42" fill="rgba(16,185,129,0.16)" />
                    <line x1="40" y1="105" x2="580" y2="105" stroke="#10b981" strokeDasharray="5 4" strokeWidth="1.5" />
                    <text x="48" y="120" fill="#6ee7b7" fontSize="10" fontFamily="monospace">
                      Batas Aman CDOB: 2°C – 8°C
                    </text>
                    <polyline
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="3"
                      points="45,128 150,126 210,128 240,28 360,28 395,125 570,127"
                    />
                    <circle cx="240" cy="28" r="4" fill="#ef4444" />
                    <circle cx="360" cy="28" r="4" fill="#ef4444" />
                    <text x="220" y="18" fill="#fca5a5" fontSize="11" fontWeight="bold" fontFamily="monospace">
                      22 Des (01.00–15.00 WIB): 19°C
                    </text>
                  </svg>
                </div>
              )}

              {artifact.id === 'ev_do_7704' && (
                <div className="bg-slate-100 text-slate-900 rounded-xl p-5 border-2 border-slate-300 font-mono text-xs relative overflow-hidden">
                  <div className="flex justify-between border-b border-slate-300 pb-2 mb-3">
                    <div>
                      <div className="font-bold text-sm">PT MEDIKA PRIMA FARMA — SURAT JALAN (DO)</div>
                      <div>No. Dokumen: DO-23-7704 | Ref SO: SO-23-9941 | Faktur: INV-23-8813</div>
                    </div>
                    <div className="text-right font-bold">SYARAT: FOB DESTINATION</div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div>Pelanggan: RSUD Harapan Bangsa</div>
                      <div>Nilai Penjualan: Rp 1.650.000.000</div>
                      <div>HPP Tercatat: Rp 1.155.000.000</div>
                    </div>
                    <div>
                      <div>Tanggal Faktur &amp; Jurnal: 31 Des 2023</div>
                      <div>Keluar Gudang: 30 Des 2023 (21.00 WIB)</div>
                      <div className="font-bold text-red-700">Tiba di Pelanggan: 02 Jan 2024 (09.15 WIB)</div>
                    </div>
                  </div>
                  <div className="mt-4 inline-block border-4 border-red-600 text-red-600 px-3 py-1 font-bold text-sm -rotate-2">
                    STEMPEL PENERIMAAN RSUD HARAPAN BANGSA — 02 JAN 2024
                  </div>
                </div>
              )}

              {artifact.id === 'ev_consignment_tag' && (
                <div className="bg-yellow-400 text-slate-950 rounded-xl p-4 border-4 border-slate-900 font-mono">
                  <div className="text-base font-extrabold tracking-wide">
                    ⚠ CONSIGNMENT STOCK — PROPERTY OF PT BIOPHARMA GLOBAL
                  </div>
                  <div className="text-xs font-bold mt-1">
                    SKU-002: OncoMab 100mg (Batch #ONC-19) · 500 Boks · Nilai Rp 850.000.000
                  </div>
                  <div className="mt-2 bg-red-700 text-white text-xs font-bold px-2.5 py-1 inline-block rounded">
                    SURAT JALAN KTR-KONS-09: &ldquo;BARANG TITIPAN KONSINYASI - TIDAK UNTUK DITAGIH SEBELUM TERJUAL&rdquo;
                  </div>
                </div>
              )}

              {artifact.id === 'ev_sales_contract' && (
                <div className="bg-slate-950 border border-amber-500/40 rounded-xl p-4 text-xs space-y-2">
                  <div className="font-bold text-amber-300">
                    KONTRAK UTAMA: KTR-SLS-2023/ASS-01 — Jaringan Apotek Sehat Sentosa (50 Cabang)
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-slate-300 tabular-nums">
                    <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                      <div className="text-slate-400">Total Penjualan OTC 2023</div>
                      <div className="text-sm font-bold text-white">Rp 11.200.000.000</div>
                      <div className="text-[11px] text-emerald-300 mt-1">HPP Rata-rata 70% = Rp 7.840.000.000</div>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                      <div className="text-slate-400">Klausul Rabat &amp; Hak Retur</div>
                      <div className="text-sm font-bold text-amber-300">Rabat 4% (&gt;Rp 10 M) + Full Refund</div>
                      <div className="text-[11px] text-slate-400 mt-1">Retur maks. 3 bulan sebelum ED</div>
                    </div>
                  </div>
                </div>
              )}

              {artifact.id === 'ev_sop_qa' && (
                <div className="bg-slate-950 border border-indigo-500/40 rounded-xl p-4 text-xs space-y-2">
                  <div className="font-bold text-indigo-300">
                    SOP-QA-014 // PEDOMAN PENANGANAN COLD CHAIN (BPOM &amp; CDOB)
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Produk biologis/vaksin (rentang simpan 2°C–8°C) yang mengalami ekskursi suhu di atas 8°C
                    selama lebih dari 4 jam mengalami denaturasi protein permanen, dilarang diedarkan,
                    wajib dimusnahkan, dan memiliki Nilai Realisasi Neto (NRV) sebesar{' '}
                    <strong className="text-red-300">Rp 0</strong>.
                  </p>
                </div>
              )}

              {artifact.id === 'ev_return_history' && (
                <div className="bg-slate-950 border border-pink-500/40 rounded-xl p-4 text-xs space-y-2 tabular-nums">
                  <div className="font-bold text-pink-300">
                    REKAP DATA HISTORIS RETUR (2020–2022) &amp; KARTU UTANG PEMASOK
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <div className="text-slate-400">Rata-Rata Retur ASS</div>
                      <div className="text-sm font-bold text-white">8,0% / tahun</div>
                    </div>
                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <div className="text-slate-400">Pemulihan Produk Retur</div>
                      <div className="text-sm font-bold text-emerald-300">100% (70% HPP)</div>
                    </div>
                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <div className="text-slate-400">Invoice PT BioPharma</div>
                      <div className="text-sm font-bold text-amber-300">Rp 0 (Belum Ditagih)</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  Bukti Tercatat dalam Berkas Audit (Dapat Dilampirkan Saat Wawancara NPC)
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{artifact.summary}</p>
                <div className="pt-2 border-t border-slate-700/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" /> {artifact.keyFact}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-sky-300 font-mono">
                    <ShieldAlert className="w-3.5 h-3.5" /> {artifact.psakRef}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
