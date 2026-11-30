import { useState } from 'react';
import {
  Award,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ListPlus,
  Plus,
  Scale,
  Send,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  AUDITED_BALANCE_SUMMARY,
  CASE_BLUEPRINTS,
  CHART_OF_ACCOUNTS,
  COMPANY_INFO,
  UNADJUSTED_TRIAL_BALANCE,
  formatRupiah,
  type FindingCaseId,
  type JournalLine,
} from '../data/auditDataset';
import { soundEngine } from '../game/sound';

export interface EvaluationResult {
  score: number;
  isBalanced: boolean;
  totalDebit: number;
  totalCredit: number;
  opinionOk: boolean;
  caseChecks: {
    id: string;
    title: string;
    identified: boolean;
    journalCorrect: boolean;
  }[];
  partnerFeedback: string;
  answerKey: typeof CASE_BLUEPRINTS;
}

interface WorkingPaperModalProps {
  identifiedCases: FindingCaseId[];
  entries: JournalLine[];
  opinionIfUnadjusted: string;
  rationale: string;
  evaluation: EvaluationResult | null;
  onToggleCase: (id: FindingCaseId) => void;
  onChangeEntries: (entries: JournalLine[]) => void;
  onChangeOpinion: (op: string) => void;
  onChangeRationale: (text: string) => void;
  onSetEvaluation: (res: EvaluationResult) => void;
  onClose: () => void;
}

type KkpTab = 'findings' | 'adjusted_tb' | 'submit';

export function WorkingPaperModal({
  identifiedCases,
  entries,
  opinionIfUnadjusted,
  rationale,
  evaluation,
  onToggleCase,
  onChangeEntries,
  onChangeOpinion,
  onChangeRationale,
  onSetEvaluation,
  onClose,
}: WorkingPaperModalProps) {
  const [tab, setTab] = useState<KkpTab>(evaluation ? 'submit' : 'findings');
  const [submitting, setSubmitting] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [copied, setCopied] = useState(false);

  // Interactive Audit Calculator states
  const [calcSalesAss, setCalcSalesAss] = useState(11_200_000_000);
  const [calcRebatePct, setCalcRebatePct] = useState(4);
  const [calcReturnPct, setCalcReturnPct] = useState(8);
  const [calcCogsPct, setCalcCogsPct] = useState(70);

  const calcRebate = Math.round((calcSalesAss * calcRebatePct) / 100);
  const calcRefundGross = Math.round((calcSalesAss * calcReturnPct) / 100);
  const calcRecoverGross = Math.round((calcRefundGross * calcCogsPct) / 100);
  const calcRefundNet = Math.round(((calcSalesAss - calcRebate) * calcReturnPct) / 100);
  const calcRecoverNet = Math.round((calcRefundNet * calcCogsPct) / 100);

  const totalDebit = entries.reduce((s, r) => s + (Number(r.debit) || 0), 0);
  const totalCredit = entries.reduce((s, r) => s + (Number(r.credit) || 0), 0);
  const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 1;

  const netAdjustmentByCode = new Map<string, number>();
  for (const line of entries) {
    const prev = netAdjustmentByCode.get(line.accountCode) ?? 0;
    netAdjustmentByCode.set(
      line.accountCode,
      prev + (Number(line.debit) || 0) - (Number(line.credit) || 0)
    );
  }

  const addJournalRow = () => {
    soundEngine.playUiClick();
    const acc = CHART_OF_ACCOUNTS[1];
    onChangeEntries([
      ...entries,
      { accountCode: acc.code, accountName: acc.name, debit: 0, credit: 0 },
    ]);
  };

  const loadAccountTemplate = () => {
    soundEngine.playUiClick();
    const templateCodes = ['5100', '1140', '4100', '1120', '1140', '5100', '4100', '2130', '2120', '1145', '5100', '2110', '1140'];
    const rows: JournalLine[] = templateCodes.map((code) => {
      const acc = CHART_OF_ACCOUNTS.find((a) => a.code === code) ?? CHART_OF_ACCOUNTS[0];
      return { accountCode: acc.code, accountName: acc.name, debit: 0, credit: 0 };
    });
    onChangeEntries(rows);
  };

  const updateRow = (index: number, patch: Partial<JournalLine>) => {
    const next = entries.map((row, idx) => {
      if (idx !== index) return row;
      const updated = { ...row, ...patch };
      if (patch.accountCode) {
        const found = CHART_OF_ACCOUNTS.find((a) => a.code === patch.accountCode);
        if (found) updated.accountName = found.name;
      }
      return updated;
    });
    onChangeEntries(next);
  };

  const removeRow = (index: number) => {
    soundEngine.playUiClick();
    onChangeEntries(entries.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    soundEngine.playUiClick();
    try {
      const res = await fetch('/api/audit/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifiedCases,
          entries,
          opinionIfUnadjusted,
          rationale,
        }),
      });
      const data = await res.json();
      onSetEvaluation(data);
      soundEngine.playSubmitSuccess();
    } catch {
      // ignore
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReport = () => {
    if (!evaluation) return;
    const lines = [
      `KERTAS KERJA PEMERIKSAAN (KKP) — ${COMPANY_INFO.entityName}`,
      `KAP: ${COMPANY_INFO.auditorFirm} | Tahun Buku: ${COMPANY_INFO.fiscalYear}`,
      `Skor Evaluasi Partner: ${evaluation.score}/100`,
      `Status Jurnal: ${evaluation.isBalanced ? 'Seimbang' : 'Tidak Seimbang'} (D: ${formatRupiah(evaluation.totalDebit)} | K: ${formatRupiah(evaluation.totalCredit)})`,
      `Opini Jika Manajemen Menolak: ${opinionIfUnadjusted}`,
      ``,
      `USULAN JURNAL PENYESUAIAN:`,
      ...entries.map(
        (e) => `- ${e.accountCode} ${e.accountName} | Dr ${e.debit.toLocaleString('id-ID')} | Cr ${e.credit.toLocaleString('id-ID')}`
      ),
      ``,
      `REVIEW PARTNER:`,
      evaluation.partnerFeedback,
    ];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const revenueMisstatement = Math.abs(netAdjustmentByCode.get('4100') ?? 0);
  const materialityPct = Math.min(100, Math.round((revenueMisstatement / COMPANY_INFO.overallMateriality) * 100));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="w-full max-w-5xl h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm md:text-base font-bold text-white">
                Kertas Kerja Pemeriksaan (KKP) — {COMPANY_INFO.auditorFirm}
              </h2>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                Klien: {COMPANY_INFO.entityName} | OM: {formatRupiah(COMPANY_INFO.overallMateriality)} | PM:{' '}
                {formatRupiah(COMPANY_INFO.performanceMateriality)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setShowCalc((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                showCalc
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-slate-900 text-sky-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" /> Kalkulator PSAK 72
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Interactive PSAK 72 Audit Calculator Bar */}
        {showCalc && (
          <div className="px-5 py-3 bg-slate-950/95 border-b border-sky-800/60 text-xs space-y-2 tabular-nums">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono font-bold text-sky-300">
                KALKULATOR ESTIMASI IMBALAN VARIABEL &amp; HAK RETUR (PSAK 72 PAR. 50–55)
              </span>
              <span className="text-slate-400">
                LCNRV Vaksin: 1.200 vial × Rp 450.000 = <strong className="text-amber-300">Rp 540.000.000</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <label className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 block">
                <span className="text-[10px] text-slate-400 block">Penjualan Kontrak (Rp)</span>
                <input
                  type="number"
                  value={calcSalesAss}
                  onChange={(e) => setCalcSalesAss(Number(e.target.value) || 0)}
                  className="w-full bg-transparent text-white font-bold focus:outline-none"
                />
              </label>
              <label className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 block">
                <span className="text-[10px] text-slate-400 block">Rabat Volume (%)</span>
                <input
                  type="number"
                  value={calcRebatePct}
                  onChange={(e) => setCalcRebatePct(Number(e.target.value) || 0)}
                  className="w-full bg-transparent text-amber-300 font-bold focus:outline-none"
                />
              </label>
              <label className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 block">
                <span className="text-[10px] text-slate-400 block">Historis Retur (%)</span>
                <input
                  type="number"
                  value={calcReturnPct}
                  onChange={(e) => setCalcReturnPct(Number(e.target.value) || 0)}
                  className="w-full bg-transparent text-pink-300 font-bold focus:outline-none"
                />
              </label>
              <label className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 block">
                <span className="text-[10px] text-slate-400 block">Rasio HPP OTC (%)</span>
                <input
                  type="number"
                  value={calcCogsPct}
                  onChange={(e) => setCalcCogsPct(Number(e.target.value) || 0)}
                  className="w-full bg-transparent text-emerald-300 font-bold focus:outline-none"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] pt-1">
              <span className="text-slate-300">
                Rabat ({calcRebatePct}%): <strong className="text-amber-300">{formatRupiah(calcRebate)}</strong>
              </span>
              <span className="text-slate-300">
                Refund (Bruto): <strong className="text-pink-300">{formatRupiah(calcRefundGross)}</strong> · Aset Pemulihan:{' '}
                <strong className="text-emerald-300">{formatRupiah(calcRecoverGross)}</strong>
              </span>
              <span className="text-slate-400">
                (Alternatif Basis Neto: Refund {formatRupiah(calcRefundNet)} · Pemulihan {formatRupiah(calcRecoverNet)})
              </span>
            </div>
          </div>
        )}

        {/* Sub-navigation */}
        <div className="px-5 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('findings')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'findings' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              1. Temuan &amp; Jurnal Penyesuaian ({entries.length} Baris)
            </button>
            <button
              onClick={() => setTab('adjusted_tb')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'adjusted_tb' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              2. Dampak Neraca Saldo Audited
            </button>
            <button
              onClick={() => setTab('submit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'submit' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              3. Opini Audit &amp; Review Partner
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
            <Scale className="w-3.5 h-3.5 text-slate-400" />
            <span className={isBalanced ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
              D: {totalDebit.toLocaleString('id-ID')} | K: {totalCredit.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'findings' && (
            <>
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2.5">
                  Daftar Temuan Lapangan (Centang Temuan yang Telah Anda Verifikasi)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {CASE_BLUEPRINTS.map((c) => {
                    const checked = identifiedCases.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        onClick={() => {
                          soundEngine.playUiClick();
                          onToggleCase(c.id);
                        }}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                          checked
                            ? 'bg-emerald-950/40 border-emerald-500/60'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono text-amber-300 font-bold">
                            {c.code} · {c.psak}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              checked ? 'text-emerald-300' : 'text-slate-500'
                            }`}
                          >
                            {checked ? '✓ Tercatat' : 'Belum Dipilih'}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white mt-1">{c.title}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Asersi: {c.assertion}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Proposed Audit Adjusting Entries (PAJE) */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Usulan Jurnal Penyesuaian Audit (Proposed Audit Adjustments)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Input nominal dalam Rupiah penuh (contoh: 540000000). Anda dapat memakai kerangka akun kosong atau menambah baris manual.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={loadAccountTemplate}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                      title="Muat 13 baris akun untuk 4 kasus dengan nominal 0"
                    >
                      <ListPlus className="w-3.5 h-3.5 text-amber-400" /> Kerangka Akun 4 Kasus (Rp 0)
                    </button>
                    <button
                      onClick={addJournalRow}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Tambah Baris
                    </button>
                  </div>
                </div>

                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-xs text-left tabular-nums">
                    <thead className="bg-slate-950 text-slate-400 uppercase font-mono">
                      <tr>
                        <th className="px-3 py-2.5">Akun</th>
                        <th className="px-3 py-2.5 text-right w-44">Debit (Rp)</th>
                        <th className="px-3 py-2.5 text-right w-44">Kredit (Rp)</th>
                        <th className="px-2 py-2.5 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {entries.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                            Belum ada baris jurnal. Klik &ldquo;Tambah Baris&rdquo; atau &ldquo;Kerangka Akun 4 Kasus (Rp 0)&rdquo;.
                          </td>
                        </tr>
                      ) : (
                        entries.map((row, idx) => (
                          <tr key={idx} className="bg-slate-900/60">
                            <td className="px-3 py-2">
                              <select
                                value={row.accountCode}
                                onChange={(e) => updateRow(idx, { accountCode: e.target.value })}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                              >
                                {CHART_OF_ACCOUNTS.map((acc) => (
                                  <option key={acc.code} value={acc.code}>
                                    {acc.code} — {acc.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                step={100000}
                                value={row.debit || ''}
                                placeholder="0"
                                onChange={(e) =>
                                  updateRow(idx, {
                                    debit: Number(e.target.value) || 0,
                                    credit: Number(e.target.value) > 0 ? 0 : row.credit,
                                  })
                                }
                                className="w-full text-right bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                step={100000}
                                value={row.credit || ''}
                                placeholder="0"
                                onChange={(e) =>
                                  updateRow(idx, {
                                    credit: Number(e.target.value) || 0,
                                    debit: Number(e.target.value) > 0 ? 0 : row.debit,
                                  })
                                }
                                className="w-full text-right bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                              />
                            </td>
                            <td className="px-2 py-2 text-center">
                              <button
                                onClick={() => removeRow(idx)}
                                className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                                title="Hapus Baris"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'adjusted_tb' && (
            <div className="space-y-4">
              {/* Materiality Gauge */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2 tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white">
                    Evaluasi Ambang Materialitas Salah Saji Pendapatan (Akun 4100)
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      revenueMisstatement > COMPANY_INFO.overallMateriality
                        ? 'text-red-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {formatRupiah(revenueMisstatement)} / Overall Materiality{' '}
                    {formatRupiah(COMPANY_INFO.overallMateriality)}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      revenueMisstatement > COMPANY_INFO.overallMateriality
                        ? 'bg-red-500'
                        : 'bg-sky-500'
                    }`}
                    style={{ width: `${materialityPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-400">
                  {revenueMisstatement > COMPANY_INFO.overallMateriality
                    ? '⚠ MELAMPAUI OVERALL MATERIALITY: Wajib dilakukan penyesuaian atau terbitkan Opini Wajar dengan Pengecualian (Qualified Opinion).'
                    : 'Masukkan seluruh koreksi pendapatan (Kasus B Cut-off + Kasus C Rabat & Retur) untuk membandingkan terhadap batas Rp 1.850.000.000.'}
                </div>
              </div>

              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left tabular-nums">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-mono">
                    <tr>
                      <th className="px-3 py-2.5">Kode</th>
                      <th className="px-3 py-2.5">Nama Akun</th>
                      <th className="px-3 py-2.5 text-right">Saldo Unadjusted</th>
                      <th className="px-3 py-2.5 text-right">Penyesuaian (Net)</th>
                      <th className="px-3 py-2.5 text-right">Saldo Audited</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {UNADJUSTED_TRIAL_BALANCE.map((row) => {
                      const isCreditNormal =
                        row.category === 'liability' ||
                        row.category === 'equity' ||
                        row.code === '4100' ||
                        row.code === '1130';
                      const unadjSigned = isCreditNormal
                        ? row.credit - row.debit
                        : row.debit - row.credit;
                      const netDc = netAdjustmentByCode.get(row.code) ?? 0;
                      const adjEffect = isCreditNormal ? -netDc : netDc;
                      const audited = unadjSigned + adjEffect;
                      return (
                        <tr key={row.code} className={adjEffect !== 0 ? 'bg-amber-950/20' : ''}>
                          <td className="px-3 py-2 font-mono text-sky-300">{row.code}</td>
                          <td className="px-3 py-2 text-slate-200 font-medium">{row.name}</td>
                          <td className="px-3 py-2 text-right text-slate-300">
                            {unadjSigned.toLocaleString('id-ID')}
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-semibold ${
                              adjEffect !== 0 ? 'text-amber-300' : 'text-slate-500'
                            }`}
                          >
                            {adjEffect !== 0 ? formatRupiah(adjEffect) : '-'}
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-white">
                            {audited.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'submit' && (
            <div className="space-y-5">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-white mb-2">
                    Jika manajemen PT MPF MENOLAK mencatat usulan penyesuaian di atas, opini audit apa yang wajib diterbitkan?
                  </label>
                  <select
                    value={opinionIfUnadjusted}
                    onChange={(e) => onChangeOpinion(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">-- Pilih Opini Audit (SA 700 / SA 705) --</option>
                    <option value="unmodified">Opini Wajar Tanpa Pengecualian (Unmodified)</option>
                    <option value="qualified">Opini Wajar dengan Pengecualian (Qualified Opinion)</option>
                    <option value="adverse">Opini Tidak Wajar (Adverse Opinion)</option>
                    <option value="disclaimer">Tidak Memberikan Pendapat (Disclaimer of Opinion)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-white mb-2">
                    Ringkasan Memo Audit &amp; Justifikasi Materialitas (PSAK 14 &amp; PSAK 72)
                  </label>
                  <textarea
                    rows={3}
                    value={rationale}
                    onChange={(e) => onChangeRationale(e.target.value)}
                    placeholder="Jelaskan perbandingan total salah saji pendapatan/aset terhadap Overall Materiality Rp 1.850.000.000 dan dasar PSAK..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="text-xs text-slate-400">
                    Status Jurnal:{' '}
                    {isBalanced ? (
                      <span className="text-emerald-400 font-semibold">Seimbang</span>
                    ) : (
                      <span className="text-red-400 font-semibold">Belum Seimbang / Kosong</span>
                    )}
                  </div>
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || !opinionIfUnadjusted}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-sm cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Mengevaluasi KKP...' : 'Kirim KKP ke Partner KAP'}
                  </button>
                </div>
              </div>

              {evaluation && (
                <div className="bg-slate-950 border border-sky-500/50 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Award className="w-8 h-8 text-amber-400" />
                      <div>
                        <div className="text-xs font-mono uppercase text-slate-400">
                          Hasil Review Partner KAP Hendra, Wijaya &amp; Rekan
                        </div>
                        <div className="text-xl font-extrabold text-white tabular-nums">
                          Skor KKP: {evaluation.score} / 100
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyReport}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copied ? 'Tersalin!' : 'Salin Laporan KKP'}
                      </button>
                      <button
                        onClick={() => setShowKey((v) => !v)}
                        className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 cursor-pointer"
                      >
                        {showKey ? 'Sembunyikan Kunci Jawaban' : 'Lihat Kunci Jawaban Auditor'}
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-slate-200 leading-relaxed bg-slate-900 p-3.5 rounded-lg border border-slate-800">
                    {evaluation.partnerFeedback}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {evaluation.caseChecks.map((c) => (
                      <div key={c.id} className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs space-y-1">
                        <div className="font-bold text-white">{c.title}</div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`inline-flex items-center gap-1 ${
                              c.identified ? 'text-emerald-400' : 'text-slate-500'
                            }`}
                          >
                            {c.identified ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            Identifikasi
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              c.journalCorrect ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {c.journalCorrect ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            Jurnal &amp; Nilai
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {showKey && (
                    <div className="pt-3 border-t border-slate-800 space-y-4">
                      <div className="text-xs font-mono uppercase text-amber-300 font-bold">
                        Kunci Jawaban Resmi Auditor &amp; Saldo Audited
                      </div>
                      <div className="space-y-2.5">
                        {evaluation.answerKey.map((k) => (
                          <div key={k.id} className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs space-y-1.5">
                            <div className="font-bold text-white">
                              {k.code} — {k.title} ({k.psak})
                            </div>
                            <div className="text-slate-400">{k.description}</div>
                            <div className="font-mono text-emerald-300">{k.expectedNetImpact}</div>
                          </div>
                        ))}
                      </div>
                      <div className="border border-slate-800 rounded-lg overflow-hidden">
                        <table className="w-full text-xs text-left tabular-nums">
                          <thead className="bg-slate-900 text-slate-400 font-mono">
                            <tr>
                              <th className="px-3 py-2">Akun Terdampak</th>
                              <th className="px-3 py-2 text-right">Unadjusted</th>
                              <th className="px-3 py-2 text-right">Penyesuaian</th>
                              <th className="px-3 py-2 text-right">Audited</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {AUDITED_BALANCE_SUMMARY.map((row) => (
                              <tr key={row.code}>
                                <td className="px-3 py-2 text-white font-medium">{row.name}</td>
                                <td className="px-3 py-2 text-right text-slate-300">
                                  {row.unadjusted.toLocaleString('id-ID')}
                                </td>
                                <td className="px-3 py-2 text-right text-amber-300">
                                  {formatRupiah(row.adjustment)}
                                </td>
                                <td className="px-3 py-2 text-right font-bold text-emerald-300">
                                  {row.audited.toLocaleString('id-ID')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
