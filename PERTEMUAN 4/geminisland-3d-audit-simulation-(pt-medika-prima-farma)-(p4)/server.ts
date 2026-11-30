import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import {
  COMPANY_INFO,
  CASE_BLUEPRINTS,
  EVIDENCE_ARTIFACTS,
  GRN_TRANSACTIONS,
  INVENTORY_SUBLEDGER,
  NPCS,
  SALES_TRANSACTIONS,
  SPECIAL_CONTRACT_ASS,
  UNADJUSTED_TRIAL_BALANCE,
  type JournalLine,
  type NpcId,
  type NpcInsightId,
  type EvidenceId,
} from './src/data/auditDataset.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MASTER_KNOWLEDGE_CONTEXT = `
ENTITAS: ${COMPANY_INFO.entityName} (${COMPANY_INFO.businessType})
PERIODE AUDIT: ${COMPANY_INFO.fiscalYear} | FIELDWORK: ${COMPANY_INFO.fieldworkDate}
AUDITOR: ${COMPANY_INFO.auditorFirm} | ERP: ${COMPANY_INFO.erpName}
MATERIALITAS: Overall Rp 1.850.000.000 | Performance Materiality Rp 1.387.500.000

NERACA SALDO UNADJUSTED (AKUN KUNCI):
- 1120 Piutang Usaha: Rp 28.400.000.000 (D)
- 1140 Persediaan Barang Dagang: Rp 42.500.000.000 (D)
- 1145 Aset Hak Pemulihan Persediaan: Rp 0
- 2110 Utang Usaha: Rp 22.800.000.000 (K)
- 2120 Refund Liability: Rp 0 | 2130 Volume Rebate Liability: Rp 0
- 4100 Pendapatan Usaha: Rp 185.000.000.000 (K)
- 5100 COGS: Rp 129.500.000.000 (D)

FAKTA TEMUAN (RAHASIA KECUALI DITANYA / DIKONFRONTASI BUKTI):
1. KASUS A (Chiller Room A - SKU-001 Vaksin Influenza 1.200 vial @ Rp 450.000 = Rp 540.000.000):
   - Pada 22 Des 2023 pukul 01.00-15.00 WIB suhu melonjak ke 19°C (batas aman 2-8°C) karena genset gagal menyala saat mati lampu.
   - Chiller Room B (SKU-006 Insulin Glargine, 4.000 pen, Rp 740 jt) AMAN (4,2°C) karena memakai UPS independen.
   - Budi Santoso (Gudang) takut lapor ke QA agar tunjangan kinerja tidak dipotong. Jika ditunjukkan bukti Log Chiller A, ia mengaku.
   - dr. Hendra Wijaya (QA) menegaskan sesuai SOP-QA-014 (BPOM/CDOB), vaksin >8°C selama >4 jam rusak total, wajib dimusnahkan, NRV = Rp 0. Status ERP masih Released karena tidak ada laporan masuk.
2. KASUS B (Cut-off SO-23-9941 / INV-23-8813 / DO-23-7704 - RSUD Harapan Bangsa):
   - Syarat kontrak: FOB Destination (tender pemda). Nilai Jual Rp 1.650.000.000, HPP Rp 1.155.000.000.
   - Keluar gudang 30 Des 2023 (21.00), dijurnal 31 Des 2023, namun stempel fisik DO-23-7704 diterima RSUD tanggal 2 Jan 2024 (09.15).
3. KASUS C (Kontrak KTR-SLS-2023/ASS-01 - Jaringan Apotek Sehat Sentosa):
   - Penjualan 2023 Rp 11.200.000.000 (produk OTC termasuk SKU-005 Vitaplex-C, HPP 70% = Rp 7.840.000.000).
   - Klausul Rabat Volume: pembelian > Rp 10 Miliar dapat rabat 4% = Rp 448.000.000. Rina Kartika lupa kirim adendum ke Akuntansi.
   - Klausul Hak Retur: full refund max 3 bulan sebelum ED. Data historis 2020-2022 dari Siti Aminah menunjukkan retur rata-rata 8% (bruto 8% x 11,2M = Rp 896.000.000; Aset Hak Pemulihan 70% x 896jt = Rp 627.200.000).
4. KASUS D (Konsinyasi GRN-23-4411 / KTR-KONS-09 - PT BioPharma Global):
   - 500 boks OncoMab 100mg (SKU-002) senilai Rp 850.000.000 di Rak E-02 berstiker kuning "CONSIGNMENT STOCK".
   - Budi mengaku staf baru gudang salah input surat jalan titipan sebagai GRN pembelian biasa. Siti Aminah konfirmasi belum ada invoice dari PT BioPharma Global.
`;

function detectUnlockedInsight(
  npcId: NpcId,
  message: string,
  reply: string,
  collectedEvidence: EvidenceId[],
  presentedEvidenceId?: EvidenceId
): NpcInsightId | undefined {
  const combined = `${message} ${reply}`.toLowerCase();
  if (npcId === 'rina') {
    if (
      presentedEvidenceId === 'ev_sales_contract' ||
      combined.includes('rabat') ||
      combined.includes('adendum') ||
      combined.includes('fob destination')
    ) {
      return 'insight_rina_cutoff_rebate';
    }
  } else if (npcId === 'budi') {
    if (
      presentedEvidenceId === 'ev_chiller_log' ||
      ((combined.includes('genset') || combined.includes('19') || combined.includes('tunjangan')) &&
        combined.includes('chiller'))
    ) {
      return 'insight_budi_chiller_confess';
    }
    if (
      presentedEvidenceId === 'ev_consignment_tag' ||
      combined.includes('konsinyasi') ||
      combined.includes('oncomab') ||
      combined.includes('staf baru')
    ) {
      return 'insight_budi_consignment';
    }
  } else if (npcId === 'hendra') {
    if (
      presentedEvidenceId === 'ev_chiller_log' ||
      collectedEvidence.includes('ev_chiller_log') ||
      combined.includes('dimusnahkan') ||
      combined.includes('rp 0')
    ) {
      return 'insight_hendra_nrv_zero';
    }
  } else if (npcId === 'siti') {
    if (
      combined.includes('8%') ||
      combined.includes('biopharma') ||
      combined.includes('belum') ||
      combined.includes('historis')
    ) {
      return 'insight_siti_return_ap';
    }
  }
  return undefined;
}

function buildNpcSystemInstruction(
  npcId: NpcId,
  collectedEvidence: EvidenceId[],
  presentedEvidenceId?: EvidenceId
): string {
  const npc = NPCS.find((n) => n.id === npcId)!;
  const collectedTitles = collectedEvidence
    .map((id) => EVIDENCE_ARTIFACTS.find((e) => e.id === id)?.shortLabel)
    .filter(Boolean)
    .join(', ');
  const presentedArtifact = presentedEvidenceId
    ? EVIDENCE_ARTIFACTS.find((e) => e.id === presentedEvidenceId)
    : null;

  let npcDirectives = '';
  if (npcId === 'rina') {
    npcDirectives = `
KARAKTER: Rina Kartika (Sales & Marketing Manager, Zona 1).
SIKAP: Antusias dengan performa penjualan Kuartal IV (Rp 185 Miliar), agak defensif jika disinggung soal keterlambatan administrasi atau target agresif.
ATURAN RAHASIA:
- Jika ditanya soal RSUD Harapan Bangsa (SO-23-9941), akui bahwa syarat tender pemda tersebut memang FOB Destination, dan tim Anda mengejar target penagihan akhir tahun pada 31 Desember.
- Jika ditanya soal Apotek Sehat Sentosa (KTR-SLS-2023/ASS-01) atau ditunjukkan bukti Kontrak ASS-01, akui adanya rabat 4% (jika >Rp 10M) dan hak retur OTC, serta akui bahwa Anda belum sempat menyerahkan salinan adendum rabat 4% ke Bu Siti (Akuntansi) karena kesibukan tutup tahun.
- Jangan membocorkan soal gudang/chiller/konsinyasi karena bukan wewenang Sales.`;
  } else if (npcId === 'budi') {
    npcDirectives = `
KARAKTER: Budi Santoso (Warehouse Supervisor, Zona 2).
SIKAP: Protektif terhadap tim gudang & tunjangan KPI, awalnya defensif/menyangkal masalah suhu.
ATURAN RAHASIA:
- KECUALI auditor secara spesifik menanyakan kejadian 22 Desember / menunjukkan bukti "Log Digital Chiller Room A", JANGAN langsung mengaku bahwa genset gagal dan suhu naik ke 19°C! Awalnya jawab bahwa kondisi chiller aman dan terpantau rutin (dan sebutkan Chiller B juga stabil di 4,2°C).
- BILA auditor menunjukkan bukti "ev_chiller_log" atau menyebut data lonjakan suhu 19°C tanggal 22 Desember, barulah Budi mengaku terus terang bahwa genset gagal menyala saat mati lampu 01.00–15.00 WIB dan ia takut melapor ke QA karena tunjangan kinerja tim gudang bisa dipotong.
- Jika ditanya soal Rak E-02 / OncoMab (SKU-002) atau ditunjukkan bukti konsinyasi, akui bahwa staf baru gudang keliru menginput surat jalan titipan konsinyasi PT BioPharma Global (KTR-KONS-09) sebagai GRN-23-4411 pembelian biasa.
- Jika ditanya soal DO-23-7704 (RSUD Harapan Bangsa), arahkan/konfirmasi bahwa truk keluar malam 30 Des 2023 pukul 21.00 dan arsip fisik DO bertanda terima RSUD ada di meja administrasi gudang.`;
  } else if (npcId === 'hendra') {
    npcDirectives = `
KARAKTER: apt. Dr. Hendra Wijaya (Apoteker Penanggung Jawab / QA Manager, Zona 3).
SIKAP: Ilmiah, patuh BPOM & CDOB, sangat kooperatif saat diberi bukti objektif.
ATURAN RAHASIA:
- Jelaskan SOP-QA-014 bahwa vaksin cold chain (2–8°C) yang terpapar suhu >8°C selama >4 jam mengalami denaturasi protein total, wajib dimusnahkan, dan nilai jualnya (NRV) Rp 0.
- Jika auditor menyampaikan atau menunjukkan bukti Log Chiller Room A (19°C selama 14 jam pada 22 Des 2023), ekspresikan keterkejutan karena tidak ada laporan deviasi yang masuk ke QA, sehingga status SKU-001 di PharmaFlow ERP masih "Released" dan belum diubah ke "Rejected/Expired".`;
  } else {
    npcDirectives = `
KARAKTER: Siti Aminah, S.E., Ak. (Accounting & Finance Manager, Zona 4).
SIKAP: Profesional, objektif, kooperatif terhadap standar PSAK 14 dan PSAK 72.
ATURAN RAHASIA:
- Berikan data historis retur jaringan Apotek Sehat Sentosa tahun 2020–2022 yang konsisten sebesar 8% (dan barang retur OTC masih bisa dijual ke distributor sekunder dengan pemulihan penuh, HPP 70%).
- Konfirmasi bahwa PT BioPharma Global belum pernah mengirim tagihan/invoice untuk 500 boks OncoMab senilai Rp 850.000.000 karena memang barang titipan konsinyasi.
- Nyatakan bersedia mempertimbangkan & membukukan jurnal penyesuaian audit jika auditor menyajikan bukti fisik dan dasar PSAK 14 / PSAK 72 yang tepat pada Kertas Kerja Pemeriksaan (KKP).`;
  }

  return `Anda adalah Game Master & pemeran NPC dalam simulasi audit GeminIsland 3D untuk PT Medika Prima Farma (MPF).
Jawablah HANYA sebagai ${npc.name} (${npc.role}) dalam Bahasa Indonesia yang natural, ringkas (maksimal 3-4 kalimat per balasan), sesuai karakter dan aturan rahasia.
Jangan membocorkan temuan dari departemen lain di luar pengetahuan karakter ini, dan jangan pernah menyebutkan "Kasus A/B/C/D" atau kunci jawaban auditor secara eksplisit.

BUKTI YANG SUDAH DIKUMPULKAN AUDITOR SEJAUH INI: ${collectedTitles || 'Belum ada bukti fisik yang dikumpulkan.'}
${presentedArtifact ? `AUDITOR SEDANG MENUNJUKKAN BUKTI SPESIFIK KEPADA ANDA: "${presentedArtifact.title}" (${presentedArtifact.summary})` : ''}

${npcDirectives}

REFERENSI FAKTA PERUSAHAAN:
${MASTER_KNOWLEDGE_CONTEXT}`;
}

interface EvaluatePayload {
  identifiedCases: string[];
  entries: JournalLine[];
  opinionIfUnadjusted: string;
  rationale: string;
}

function deterministicScoreWorkingPaper(payload: EvaluatePayload) {
  const { identifiedCases, entries, opinionIfUnadjusted } = payload;

  const netByAccount = new Map<string, number>(); // debit positive, credit negative
  let totalDebit = 0;
  let totalCredit = 0;

  for (const line of entries) {
    const d = Math.round(Number(line.debit) || 0);
    const c = Math.round(Number(line.credit) || 0);
    totalDebit += d;
    totalCredit += c;
    const prev = netByAccount.get(line.accountCode) ?? 0;
    netByAccount.set(line.accountCode, prev + d - c);
  }

  const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 1000;

  const approx = (actual: number, target: number, tol = 45_000_000) =>
    Math.abs(actual - target) <= tol;

  // Supports both Gross basis (8% x 11.2B = 896M; Recover = 627.2M) and Net-of-Rebate basis (8% x 10.752B = 860.16M; Recover = 602.112M)
  const refundActual = -(netByAccount.get('2120') ?? 0);
  const recoverActual = netByAccount.get('1145') ?? 0;
  const refundValid =
    approx(refundActual, 896_000_000, 10_000_000) ||
    approx(refundActual, 860_160_000, 10_000_000);
  const recoverValid =
    approx(recoverActual, 627_200_000, 10_000_000) ||
    approx(recoverActual, 602_112_000, 10_000_000);

  const caseChecks = [
    {
      id: 'case_a',
      title: 'Kasus A: Penurunan Nilai Vaksin Rusak (PSAK 14)',
      identified: identifiedCases.includes('case_a'),
      journalCorrect:
        entries.some((e) => e.accountCode === '1140' && Math.abs(e.credit - 540_000_000) <= 5_000_000) &&
        entries.some((e) => (e.accountCode === '5100' || e.accountCode === '6100') && Math.abs(e.debit - 540_000_000) <= 5_000_000),
    },
    {
      id: 'case_b',
      title: 'Kasus B: Koreksi Cut-off FOB Destination SO-23-9941 (PSAK 72)',
      identified: identifiedCases.includes('case_b'),
      journalCorrect:
        (entries.some((e) => e.accountCode === '4100' && Math.abs(e.debit - 1_650_000_000) <= 5_000_000) ||
          approx(netByAccount.get('1120') ?? 0, -1_650_000_000, 10_000_000)) &&
        entries.some((e) => e.accountCode === '1140' && Math.abs(e.debit - 1_155_000_000) <= 5_000_000),
    },
    {
      id: 'case_c',
      title: 'Kasus C: Rabat Volume 4% & Hak Retur 8% (PSAK 72)',
      identified: identifiedCases.includes('case_c'),
      journalCorrect:
        approx(netByAccount.get('2130') ?? 0, -448_000_000, 5_000_000) &&
        refundValid &&
        recoverValid,
    },
    {
      id: 'case_d',
      title: 'Kasus D: Reklasifikasi Persediaan Konsinyasi OncoMab',
      identified: identifiedCases.includes('case_d'),
      journalCorrect:
        approx(netByAccount.get('2110') ?? 0, 850_000_000, 5_000_000) &&
        entries.some((e) => e.accountCode === '1140' && Math.abs(e.credit - 850_000_000) <= 5_000_000),
    },
  ];

  const netInventoryOk = approx(netByAccount.get('1140') ?? 0, -235_000_000, 10_000_000);
  const netRevenueOk =
    approx(netByAccount.get('4100') ?? 0, 2_994_000_000, 15_000_000) ||
    approx(netByAccount.get('4100') ?? 0, 2_958_160_000, 15_000_000);

  let score = 0;
  for (const c of caseChecks) {
    if (c.identified) score += 8;
    if (c.journalCorrect) score += 13;
  }
  if (isBalanced) score += 6;
  if (netInventoryOk) score += 4;
  if (netRevenueOk) score += 4;

  const opinionOk = opinionIfUnadjusted === 'qualified';
  if (opinionOk) score += 10;

  score = Math.min(100, score);

  return {
    score,
    isBalanced,
    totalDebit,
    totalCredit,
    opinionOk,
    caseChecks,
    netInventoryActual: netByAccount.get('1140') ?? 0,
    netRevenueActual: -(netByAccount.get('4100') ?? 0),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/npc/chat', async (req, res) => {
    try {
      const { npcId, message, history, collectedEvidence, presentedEvidenceId } = req.body as {
        npcId: NpcId;
        message: string;
        history?: { role: 'user' | 'model'; text: string }[];
        collectedEvidence?: EvidenceId[];
        presentedEvidenceId?: EvidenceId;
      };

      const npc = NPCS.find((n) => n.id === npcId);
      if (!npc) {
        res.status(400).json({ error: 'NPC tidak ditemukan.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        const replyObj = generateFallbackNpcReply(
          npcId,
          message,
          collectedEvidence ?? [],
          presentedEvidenceId
        );
        const unlockedInsight = detectUnlockedInsight(
          npcId,
          message,
          replyObj.reply,
          collectedEvidence ?? [],
          presentedEvidenceId
        );
        res.json({ ...replyObj, unlockedInsight });
        return;
      }

      const systemInstruction = buildNpcSystemInstruction(
        npcId,
        collectedEvidence ?? [],
        presentedEvidenceId
      );

      const historyText = (history ?? [])
        .slice(-8)
        .map((h) => `${h.role === 'user' ? 'Auditor' : npc.name}: ${h.text}`)
        .join('\n');

      const prompt = `${historyText ? `RIWAYAT PERCAKAPAN:\n${historyText}\n\n` : ''}PERTANYAAN AUDITOR TERBARU: "${message}"`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Balasan dialog in-character NPC dalam Bahasa Indonesia (2-4 kalimat).',
              },
              mood: {
                type: Type.STRING,
                description: 'Sikap NPC saat ini: defensif, netral, terkejut, atau kooperatif.',
              },
              hintZone: {
                type: Type.STRING,
                description: 'Petunjuk singkat objek/dokumen/zona terkait jika relevan (atau string kosong).',
              },
            },
            required: ['reply', 'mood', 'hintZone'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const finalReply = parsed.reply || npc.greeting;
      const unlockedInsight = detectUnlockedInsight(
        npcId,
        message,
        finalReply,
        collectedEvidence ?? [],
        presentedEvidenceId
      );

      res.json({
        reply: finalReply,
        mood: parsed.mood || 'netral',
        hintZone: parsed.hintZone || '',
        unlockedInsight,
      });
    } catch (err) {
      console.error('NPC chat error:', err);
      const { npcId, message, collectedEvidence, presentedEvidenceId } = req.body;
      const fallback = generateFallbackNpcReply(
        npcId,
        message ?? '',
        collectedEvidence ?? [],
        presentedEvidenceId
      );
      const unlockedInsight = detectUnlockedInsight(
        npcId,
        message ?? '',
        fallback.reply,
        collectedEvidence ?? [],
        presentedEvidenceId
      );
      res.json({ ...fallback, unlockedInsight });
    }
  });

  app.post('/api/audit/evaluate', async (req, res) => {
    try {
      const payload = req.body as EvaluatePayload;
      const mathResult = deterministicScoreWorkingPaper(payload);

      const ai = getAiClient();
      let partnerFeedback = '';
      if (ai) {
        try {
          const prompt = `Anda adalah Partner Audit Senior (Hendra, Ak., CPA) dari KAP Hendra, Wijaya & Rekan yang me-review Kertas Kerja Pemeriksaan (KKP) tim auditor atas PT Medika Prima Farma per 31 Desember 2023.

HASIL PENILAIAN DETERMINISTIK SISTEM:
- Skor Total: ${mathResult.score}/100
- Jurnal Seimbang: ${mathResult.isBalanced ? 'Ya' : 'Tidak'} (Debit Rp ${mathResult.totalDebit.toLocaleString('id-ID')}, Kredit Rp ${mathResult.totalCredit.toLocaleString('id-ID')})
- Opini Jika Manajemen Menolak Penyesuaian: Auditor memilih "${payload.opinionIfUnadjusted}" (Seharusnya: "qualified" / Wajar dengan Pengecualian karena total salah saji pendapatan Rp 2.994.000.000 > Overall Materiality Rp 1.850.000.000).
- Evaluasi Per Kasus:
${mathResult.caseChecks.map((c) => `  * ${c.title}: Teridentifikasi=${c.identified}, Jurnal Akurat=${c.journalCorrect}`).join('\n')}
- Catatan Rasionalitas Auditor: "${payload.rationale || '(Tidak diisi)'}"

Berikan ulasan Partner KAP dalam Bahasa Indonesia yang ringkas, konstruktif, dan profesional (maksimal 120 kata), soroti hal yang sudah tepat dan perbaikan PSAK 14 / PSAK 72 yang perlu diperhatikan.`;

          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
          });
          partnerFeedback = (response.text ?? '').trim();
        } catch (aiErr) {
          console.error('Partner AI review fallback:', aiErr);
        }
      }

      if (!partnerFeedback) {
        partnerFeedback =
          mathResult.score >= 85
            ? 'Kertas Kerja Pemeriksaan Anda sangat komprehensif. Seluruh salah saji material terkait PSAK 14 (penurunan nilai vaksin & reklasifikasi konsinyasi) serta PSAK 72 (cut-off FOB Destination, rabat volume 4%, dan liabilitas retur 8%) telah teridentifikasi dan diukur secara akurat. Karena total salah saji pendapatan Rp 2,994 Miliar melampaui Materialitas Keseluruhan Rp 1,85 Miliar, opini Wajar dengan Pengecualian wajib diterbitkan bila manajemen menolak penyesuaian.'
            : 'Tinjauan Partner: Pastikan seluruh empat temuan utama (Penurunan Nilai Vaksin Chiller A Rp 540 jt, Cut-off SO-23-9941 Rp 1,65 M & HPP Rp 1,155 M, Rabat & Hak Retur Apotek Sehat Sentosa Rp 1,344 M + Aset Pemulihan Rp 627,2 jt, serta Konsinyasi OncoMab Rp 850 jt) telah dijurnal dengan seimbang dan dibandingkan dengan Overall Materiality Rp 1,85 Miliar.';
      }

      res.json({
        ...mathResult,
        partnerFeedback,
        answerKey: CASE_BLUEPRINTS,
        referenceMeta: {
          unadjustedCount: UNADJUSTED_TRIAL_BALANCE.length,
          inventoryCount: INVENTORY_SUBLEDGER.length,
          salesCount: SALES_TRANSACTIONS.length,
          grnCount: GRN_TRANSACTIONS.length,
          contractCustomer: SPECIAL_CONTRACT_ASS.customer,
        },
      });
    } catch (err) {
      console.error('Audit evaluation error:', err);
      res.status(500).json({ error: 'Gagal mengevaluasi Kertas Kerja Pemeriksaan.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GeminIsland 3D Audit Server running on http://0.0.0.0:${PORT}`);
  });
}

function generateFallbackNpcReply(
  npcId: NpcId,
  message: string,
  collectedEvidence: EvidenceId[],
  presentedEvidenceId?: EvidenceId
): { reply: string; mood: string; hintZone: string } {
  const q = message.toLowerCase();
  if (npcId === 'rina') {
    if (q.includes('harapan bangsa') || q.includes('9941') || q.includes('fob') || q.includes('pengiriman')) {
      return {
        reply:
          'Untuk tender RSUD Harapan Bangsa (SO-23-9941), kontraknya memang mensyaratkan FOB Destination karena aturan pemerintah daerah. Memang faktur diterbitkan 31 Desember agar masuk pencapaian target Kuartal IV.',
        mood: 'defensif',
        hintZone: 'Cek stempel penerimaan fisik DO-23-7704 di Meja Administrasi Gudang (Zona 2).',
      };
    }
    if (
      q.includes('apotek') ||
      q.includes('sehat sentosa') ||
      q.includes('rabat') ||
      q.includes('retur') ||
      q.includes('adendum') ||
      presentedEvidenceId === 'ev_sales_contract'
    ) {
      return {
        reply:
          'Benar, sesuai kontrak KTR-SLS-2023/ASS-01, Apotek Sehat Sentosa berhak atas rabat volume 4% jika akumulasi pembelian 2023 di atas Rp 10 Miliar, plus hak retur obat OTC. Terus terang saya belum sempat mengirim adendum tersebut ke bagian Akuntansi karena kesibukan tutup tahun.',
        mood: 'kooperatif',
        hintZone: 'Konfirmasi data historis retur ke Ibu Siti Aminah di Accounting (Zona 4).',
      };
    }
    return {
      reply:
        'Penjualan kami di Kuartal IV sangat tinggi hingga mencapai Rp 185 Miliar. Silakan cek Map Kontrak Pelanggan di meja saya atau tanyakan transaksi tertentu seperti RSUD Harapan Bangsa atau Apotek Sehat Sentosa.',
      mood: 'netral',
      hintZone: 'Periksa Map Kontrak Pelanggan di Zona 1.',
    };
  }

  if (npcId === 'budi') {
    if (
      presentedEvidenceId === 'ev_chiller_log' ||
      q.includes('19') ||
      q.includes('22 des') ||
      q.includes('mati lampu') ||
      q.includes('genset')
    ) {
      return {
        reply:
          'Baik Pak/Bu Auditor, karena Anda sudah melihat grafik log digital Chiller Room A, saya jujur saja. Pada 22 Desember pukul 01.00–15.00 WIB terjadi mati lampu dan genset gagal menyala sehingga suhu naik ke 19°C. Saya takut melapor ke QA karena khawatir tunjangan kinerja tim gudang dipotong.',
        mood: 'terkejut',
        hintZone: 'Konsultasikan dampak kerusakan vaksin SKU-001 ke apt. Dr. Hendra di QA Lab (Zona 3).',
      };
    }
    if (q.includes('suhu') || q.includes('chiller') || q.includes('vaksin')) {
      return {
        reply:
          'Setahu saya Chiller Room A dan Chiller Room B (Insulin) berjalan normal di kisaran 2°C–8°C sepanjang Desember, tidak ada masalah listrik kok. Anda bisa lihat sendiri panel digital Chiller Room A di pojok utara gudang kalau mau memastikan.',
        mood: 'defensif',
        hintZone: 'Periksa langsung Panel Digital Chiller Room A di Zona 2!',
      };
    }
    if (
      q.includes('oncomab') ||
      q.includes('konsinyasi') ||
      q.includes('e-02') ||
      presentedEvidenceId === 'ev_consignment_tag'
    ) {
      return {
        reply:
          'Soal 500 boks OncoMab di Rak E-02 itu memang barang titipan konsinyasi dari PT BioPharma Global. Staf baru gudang saya kemarin keliru menginput surat jalannya sebagai GRN-23-4411 pembelian biasa.',
        mood: 'kooperatif',
        hintZone: 'Pastikan status tagihan PT BioPharma Global di Accounting (Zona 4).',
      };
    }
    if (q.includes('do') || q.includes('surat jalan') || q.includes('7704')) {
      return {
        reply:
          'Truk pengiriman untuk SO-23-9941 baru berangkat dari gudang tanggal 30 Desember malam pukul 21.00 WIB. Arsip fisik DO-23-7704 dengan stempel terima RSUD Harapan Bangsa ada di meja administrasi gudang.',
        mood: 'netral',
        hintZone: 'Inspeksi arsip DO-23-7704 di Meja Administrasi Gudang.',
      };
    }
    return {
      reply:
        'Semua stok gudang sudah sesuai kartu stok. Silakan periksa Panel Chiller Room A, Chiller Room B, Rak Terkunci E-02, Rak E-05, K-01, R-10, atau Meja Administrasi Gudang jika ada yang ingin diverifikasi.',
      mood: 'defensif',
      hintZone: 'Periksa objek fisik di Gudang Utama (Zona 2).',
    };
  }

  if (npcId === 'hendra') {
    if (
      presentedEvidenceId === 'ev_chiller_log' ||
      collectedEvidence.includes('ev_chiller_log') ||
      q.includes('19') ||
      q.includes('22 des') ||
      q.includes('rusak') ||
      q.includes('nrv')
    ) {
      return {
        reply:
          'Astaga! Suhu Chiller Room A melonjak ke 19°C selama 14 jam tanpa laporan ke QA? Sesuai SOP-QA-014 dan standar BPOM/CDOB, vaksin yang terpapar di atas 8°C selama lebih dari 4 jam mengalami kerusakan struktur protein total, wajib dimusnahkan, dan nilai jualnya Rp 0! Status SKU-001 di ERP harus segera diubah dari Released menjadi Rejected.',
        mood: 'terkejut',
        hintZone: 'Catat penurunan nilai SKU-001 Rp 540.000.000 sesuai PSAK 14 di KKP.',
      };
    }
    return {
      reply:
        'Berdasarkan SOP-QA-014 (CDOB), vaksin Cold Chain harus dijaga ketat pada suhu 2°C–8°C. Jika terpapar >8°C selama lebih dari 4 jam, vaksin rusak total dan bernilai Rp 0. Sejauh ini belum ada laporan penyimpangan suhu dari gudang sehingga semua batch masih berstatus Released di ERP.',
      mood: 'kooperatif',
      hintZone: 'Bandingkan dengan log suhu fisik di Chiller Room A (Zona 2).',
    };
  }

  if (q.includes('retur') || q.includes('historis') || q.includes('sehat sentosa')) {
    return {
      reply:
        'Berdasarkan rekap data historis tahun 2020–2022 di meja saya, tingkat retur jaringan Apotek Sehat Sentosa sangat konsisten di angka 8% dari total penjualan. Produk retur OTC tersebut masih dapat dijual kembali ke distributor sekunder dengan nilai pemulihan penuh (rasio HPP 70%).',
      mood: 'kooperatif',
      hintZone: 'Hitung Liabilitas Rabat 4%, Refund Liability 8%, dan Right to Recover Asset 70%.',
    };
  }
  if (q.includes('biopharma') || q.includes('oncomab') || q.includes('utang') || q.includes('invoice')) {
    return {
      reply:
        'Benar, saya sudah cek Kartu Utang Pemasok—PT BioPharma Global belum pernah mengirimkan tagihan maupun faktur pajak untuk 500 boks OncoMab senilai Rp 850.000.000 karena itu memang barang konsinyasi.',
      mood: 'kooperatif',
      hintZone: 'Reklasifikasi Utang Usaha & Persediaan Rp 850.000.000 di KKP.',
    };
  }
  return {
    reply:
      'Kami telah menyajikan Neraca Saldo unadjusted di PharmaFlow ERP. Jika Anda menemukan bukti salah saji terkait PSAK 14 atau PSAK 72 seperti retur historis, rabat, cut-off, atau konsinyasi, kami siap meninjau usulan jurnal penyesuaian Anda.',
    mood: 'kooperatif',
    hintZone: 'Periksa Buku Besar & Data Historis Retur di meja Accounting (Zona 4).',
  };
}

startServer();
