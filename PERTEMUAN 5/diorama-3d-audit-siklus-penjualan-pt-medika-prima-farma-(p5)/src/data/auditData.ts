// Grounded Audit Data for PT Medika Prima Farma (31 Desember 2023)
// KAP Kanaka & Rekan — Standar Audit (SA 500 & SA 330) / Arens Bab 14 & 16

export type SeverityType = 'over' | 'under' | 'toc' | 'fraud' | 'summary';
export type CameraPresetId = 'hero' | 'z1' | 'z2' | 'z3' | 'z4';
export type FlowMode = 'off' | 'accounting' | 'audit' | 'both';

export interface ZoneSpec {
  id: 'z1' | 'z2' | 'z3' | 'z4';
  code: string;
  name: string;
  shortName: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  cx: number;
  cz: number;
  mapColor: string;
  accentHex: string;
}

export interface MinigameQuestion {
  id: string;
  label: string;
  options: { val: string; text: string }[];
  answer: string;
}

export interface DuplicateLedgerRow {
  id: string;
  date: string;
  inv: string;
  bol: string;
  cust: string;
  amt: string;
}

export interface CaseMinigame {
  type: 'vouching' | 'cutoff' | 'recompute' | 'toc' | 'duplicate_pick' | 'lapping';
  instruction: string;
  numericTarget?: {
    id: string;
    label: string;
    placeholder: string;
    answer: number;
  };
  ledgerRows?: DuplicateLedgerRow[];
  targetRowId?: string;
  questions: MinigameQuestion[];
  conclusion: string;
}

export interface AuditHotspot {
  id: string;
  code: string;
  shortTitle: string;
  zoneId: 'z1' | 'z2' | 'z3' | 'z4';
  zoneName: string;
  title: string;
  severity: SeverityType;
  severityLabel: string;
  cameraPreset: CameraPresetId;
  direction: 'Backward Vouching' | 'Forward Tracing' | 'Tests of Controls' | 'Simpulan & AJE';
  customer: string;
  invoice: string;
  bookValue: number;
  auditValue: number;
  misstatement: number; // positive = overstatement, negative = understatement
  assertion: string;
  procedure: string;
  findingDetail: string;
  ajeCode: string | null;
  ajeText: string;
  docs: string[];
  /** World position of the floating 3D pin anchor [x, y, z] */
  anchor: [number, number, number];
  /** Walkable stand point on floor [x, z] for proximity check & waypoint */
  standPoint: [number, number];
  accentHex: number;
  minigame?: CaseMinigame;
}

export interface AjeSpec {
  id: 'AJE-01' | 'AJE-02' | 'AJE-03' | 'AJE-04';
  caseHotspotId: string;
  sample: string;
  label: string;
  drAccount: 'Penjualan' | 'Piutang Usaha';
  crAccount: 'Penjualan' | 'Piutang Usaha';
  debitAccLabel: string;
  creditAccLabel: string;
  amount: number;
  amountMillion: number;
  salesDelta: number;
  arDelta: number;
  note: string;
}

export interface DocumentArtifact {
  tab: string;
  title: string;
  org: string;
  sub: string;
  stamp: string;
  stampOk: boolean;
  headers: string[];
  rows: string[][];
  note: string;
  noteOk: boolean;
}

export interface LappingRow {
  bkm: string;
  date: string;
  cust: string;
  crj: number;
  bank: number;
  ref: string;
  status: string;
  flag: 'ok' | 'err';
}

export interface StotRow {
  id: string;
  hotspotId: string;
  inv: string;
  date: string;
  customer: string;
  docsRef: string;
  book: number;
  audit: number;
  diff: number;
  assertion: string;
  ajeRef: string;
}

export interface ColliderBox {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export const WORLD_BOUNDS = {
  minX: -10.5,
  maxX: 10.6,
  minZ: -7.5,
  maxZ: 7.5,
};

export const ZONES: ZoneSpec[] = [
  {
    id: 'z1',
    code: 'ZONA 1',
    name: 'Kantor Penjualan & Otorisasi Kredit (ERP)',
    shortName: 'Sales & ERP',
    x0: -10.7,
    x1: -0.15,
    z0: -7.7,
    z1: -0.12,
    cx: -5.4,
    cz: -3.9,
    mapColor: '#1b3852',
    accentHex: '#38bdf8',
  },
  {
    id: 'z2',
    code: 'ZONA 2',
    name: 'Gudang Persediaan & Loading Dock',
    shortName: 'Gudang & Dock',
    x0: 0.15,
    x1: 10.9,
    z0: -7.7,
    z1: -0.12,
    cx: 5.5,
    cz: -3.9,
    mapColor: '#3a301c',
    accentHex: '#f59e0b',
  },
  {
    id: 'z3',
    code: 'ZONA 3',
    name: 'Penagihan (Billing) & Loket Kasir',
    shortName: 'Billing & Kasir',
    x0: -10.7,
    x1: -0.15,
    z0: 0.12,
    z1: 7.7,
    cx: -5.4,
    cz: 3.9,
    mapColor: '#17373a',
    accentHex: '#2dd4bf',
  },
  {
    id: 'z4',
    code: 'ZONA 4',
    name: 'Meja Inspeksi Auditor KAP Kanaka & Rekan',
    shortName: 'Meja Auditor',
    x0: 0.15,
    x1: 10.9,
    z0: 0.12,
    z1: 7.7,
    cx: 5.5,
    cz: 3.9,
    mapColor: '#1c2b36',
    accentHex: '#34d399',
  },
];

export const BASE_TB = {
  kas: 365_000_000,
  piutang: 1_095_000_000,
  ckpn: 48_000_000,
  persediaan: 680_000_000,
  penjualan: 3_670_000_000,
  retur: 35_000_000,
  hpp: 2_450_000_000,
  bebanOps: 537_000_000,
};

export const TRIAL_BALANCE_ROWS = [
  { code: '1-1100', name: 'Kas dan Setara Kas (Bank BCA & Mandiri)', debit: 365_000_000, credit: 0, ref: 'GL-1100/CRJ' },
  { code: '1-1200', name: 'Piutang Usaha (Trade AR)', debit: 1_095_000_000, credit: 0, ref: 'GL-1200/AR-SUB' },
  { code: '1-1250', name: 'Cadangan Penurunan Nilai Piutang (CKPN)', debit: 0, credit: 48_000_000, ref: 'Memo CKPN' },
  { code: '4-1100', name: 'Penjualan Barang Dagang (Sales Revenue)', debit: 0, credit: 3_670_000_000, ref: 'GL-4100/SJ' },
  { code: '4-1200', name: 'Retur & Potongan Penjualan', debit: 35_000_000, credit: 0, ref: 'CM-Log' },
  { code: '5-1000', name: 'Beban Pokok Penjualan (HPP)', debit: 2_450_000_000, credit: 0, ref: 'Inventory-Tie' },
];

export const AUDIT_HOTSPOTS: AuditHotspot[] = [
  {
    id: 'trx101_102',
    code: 'TRX-101 / 102',
    shortTitle: 'Terminal ERP Bypass',
    zoneId: 'z1',
    zoneName: 'Zona 1 · Penjualan & Otorisasi Kredit',
    title: 'Terminal PharmaFlow ERP v4.2 (Otorisasi Kredit & Bypass Limit)',
    severity: 'toc',
    severityLabel: 'Kelemahan TOC · Salah Saji Rp 0',
    cameraPreset: 'z1',
    direction: 'Tests of Controls',
    customer: 'RS Sehat Sentosa & Apotek Medika Sejahtera',
    invoice: 'INV-6011 & INV-6012',
    bookValue: 95_000_000,
    auditValue: 95_000_000,
    misstatement: 0,
    assertion: 'Otorisasi Kredit & Realizable Value (TOC)',
    procedure: 'Inspeksi log approval PharmaFlow ERP (SO-9011 & SO-9012) dan verifikasi paraf Credit Manager.',
    findingDetail:
      'Pada TRX-101 (RS Sehat Sentosa, Rp50 Jt), order disetujui meski melewati plafon tanpa paraf Credit Manager. Pada TRX-102 (Apotek Medika Sejahtera), saldo awal Rp140 Jt + SO-9012 Rp45 Jt = Rp185 Jt melampaui plafon Rp150 Jt. Sistem memunculkan peringatan "WARNING (Over Limit)", namun transaksi tetap lolos cetak INV-6012 karena kelemahan automated block pada ERP.',
    ajeCode: null,
    ajeText:
      'Tidak ada AJE moneter (Rp 0). Rekomendasi: aktifkan automated hard-block plafon kredit pada PharmaFlow ERP dan wajibkan otorisasi berjenjang Credit Manager.',
    docs: ['po_101_102', 'so_101_102', 'bol_101_102', 'inv_101_102', 'kkp_101_102'],
    anchor: [-5.8, 2.35, -4.6],
    standPoint: [-5.8, -2.5],
    accentHex: 0x38bdf8,
    minigame: {
      type: 'toc',
      instruction:
        'Evaluasi hasil Tests of Controls (TOC) pada PharmaFlow ERP v4.2 dan dampaknya terhadap strategi audit lanjutan (Arens Bab 16):',
      questions: [
        {
          id: 'control_risk',
          label: '1. Penilaian Risiko Pengendalian (Control Risk)',
          options: [
            { val: 'high', text: 'TINGGI (High) — Kegagalan otorisasi kredit & bypass ERP' },
            { val: 'low', text: 'RENDAH (Low) — Pengendalian berjalan efektif' },
          ],
          answer: 'high',
        },
        {
          id: 'monetary',
          label: '2. Dampak Koreksi Jurnal Penjualan (AJE)',
          options: [
            { val: 'zero', text: 'Rp 0 (Barang terkirim valid; catat deviasi pengendalian)' },
            { val: '95over', text: 'Overstatement Rp 95.000.000' },
          ],
          answer: 'zero',
        },
        {
          id: 'next_proc',
          label: '3. Implikasi Prosedur Lanjutan (Arens Bab 16)',
          options: [
            { val: 'expand', text: 'Perluas sampel konfirmasi positif piutang & uji pisah batas' },
            { val: 'reduce', text: 'Kurangi sampel konfirmasi karena pengiriman valid' },
          ],
          answer: 'expand',
        },
      ],
      conclusion:
        'Terverifikasi! Pengiriman TRX-101 & 102 sah (salah saji Rp 0), tetapi kegagalan automated block ERP menetapkan Control Risk = TINGGI sehingga auditor wajib memperluas konfirmasi positif piutang.',
    },
  },
  {
    id: 'trx103',
    code: 'TRX-103',
    shortTitle: 'Peti USG Bill & Hold',
    zoneId: 'z2',
    zoneName: 'Zona 2 · Gudang Persediaan',
    title: 'Peti Kayu USG "RS HUSADA BUNDA" (Penjualan Fiktif Bill & Hold)',
    severity: 'over',
    severityLabel: 'Overstatement +Rp 150.000.000',
    cameraPreset: 'z2',
    direction: 'Backward Vouching',
    customer: 'RS Husada Bunda (Jakarta Selatan)',
    invoice: 'INV-6013 (26/12/2023)',
    bookValue: 150_000_000,
    auditValue: 0,
    misstatement: 150_000_000,
    assertion: 'Keterjadian (Occurrence) — PSAK 72',
    procedure: 'Backward Vouching dari Jurnal Penjualan SJ-1203 & INV-6013 menuju Surat Jalan (BOL) serta inspeksi fisik gudang.',
    findingDetail:
      'Faktur INV-6013 sebesar Rp150.000.000 (1 unit alat USG) telah dibukukan di Jurnal Penjualan SJ-1203 berdasarkan SO-9013 (Approved Manual Sales). Namun, pemeriksaan fisik di Zona 2 membuktikan peti kayu "USG FRAGILE - HUSADA BUNDA" masih tersegel utuh di gudang dan BOL-7703 TIDAK PERNAH TERBIT (NIHIL).',
    ajeCode: 'AJE-01',
    ajeText: '(Dr.) Penjualan Rp 150.000.000 / (Cr.) Piutang Usaha Rp 150.000.000 [Koreksi Penjualan Fiktif TRX-103]',
    docs: ['po_103', 'so_103', 'bol_103', 'inv_103', 'kkp_103'],
    anchor: [2.6, 2.25, -3.9],
    standPoint: [2.6, -2.1],
    accentHex: 0xef4444,
    minigame: {
      type: 'vouching',
      instruction:
        'Cocokkan dokumen faktur INV-6013 dengan bukti fisik peti USG di gudang. Tentukan metode pengujian, asersi yang dilanggar, dan nominal salah saji:',
      questions: [
        {
          id: 'method',
          label: '1. Arah Pengujian Audit (Arens Bab 14)',
          options: [
            { val: 'vouching', text: 'Backward Vouching (Jurnal/Faktur -> BOL & Fisik)' },
            { val: 'tracing', text: 'Forward Tracing (BOL -> Jurnal Penjualan)' },
          ],
          answer: 'vouching',
        },
        {
          id: 'assertion',
          label: '2. Asersi & Tujuan Audit Terlanggar',
          options: [
            { val: 'occurrence', text: 'Keterjadian (Occurrence) — Penjualan Fiktif Bill & Hold' },
            { val: 'cutoff', text: 'Pisah Batas (Cutoff)' },
            { val: 'accuracy', text: 'Keakurasian (Accuracy)' },
          ],
          answer: 'occurrence',
        },
        {
          id: 'misstatement',
          label: '3. Dampak Salah Saji Moneter',
          options: [
            { val: '150over', text: 'Overstatement Rp 150.000.000' },
            { val: '150under', text: 'Understatement Rp 150.000.000' },
            { val: '0', text: 'Tidak ada salah saji moneter (Rp 0)' },
          ],
          answer: '150over',
        },
      ],
      conclusion:
        'Terverifikasi! INV-6013 adalah penjualan fiktif (Bill & Hold) tanpa pengiriman BOL-7703. Usulkan AJE-01: (Dr.) Penjualan Rp 150.000.000 / (Cr.) Piutang Usaha Rp 150.000.000.',
    },
  },
  {
    id: 'trx104',
    code: 'TRX-104',
    shortTitle: 'Palet Paracetamol',
    zoneId: 'z2',
    zoneName: 'Zona 2 · Gudang Persediaan',
    title: 'Palet Paracetamol Cair (Selisih Kuantitas 70 vs 100 Botol)',
    severity: 'over',
    severityLabel: 'Overstatement +Rp 24.000.000',
    cameraPreset: 'z2',
    direction: 'Backward Vouching',
    customer: 'Klinik Pratama Sehat (Tangerang)',
    invoice: 'INV-6014 (29/12/2023)',
    bookValue: 80_000_000,
    auditValue: 56_000_000,
    misstatement: 24_000_000,
    assertion: 'Keakurasian (Accuracy)',
    procedure: 'Rekonsiliasi kuantitas fisik terkirim pada BOL-7704 (Sicepat Cargo) dengan kuantitas tertagih pada Faktur INV-6014.',
    findingDetail:
      'Customer memesan 100 botol (PO-KL-008), namun gudang hanya mengirimkan 70 botol sesuai catatan fisik BOL-7704 ("Kirim 70 btl"). Bagian billing menagih penuh 100 botol @ Rp800.000 = Rp80.000.000 (seharusnya 70 × Rp800.000 = Rp56.000.000), menyebabkan lebih catat Rp24.000.000.',
    ajeCode: 'AJE-02',
    ajeText: '(Dr.) Penjualan Rp 24.000.000 / (Cr.) Piutang Usaha Rp 24.000.000 [Koreksi Kelebihan Tagih 30 Botol TRX-104]',
    docs: ['po_104', 'bol_104', 'inv_104', 'kkp_104'],
    anchor: [5.7, 2.0, -3.5],
    standPoint: [5.5, -1.7],
    accentHex: 0xf59e0b,
    minigame: {
      type: 'recompute',
      instruction:
        'Hitung ulang nilai audit yang sah dari 70 botol Paracetamol Cair × Rp 800.000 dan identifikasi asersi yang terdampak:',
      numericTarget: {
        id: 'auditVal',
        label: 'Nilai Audit Sah (dalam Juta Rp, contoh: 56)',
        placeholder: 'Masukkan angka dalam juta (contoh: 56)',
        answer: 56,
      },
      questions: [
        {
          id: 'assertion',
          label: 'Asersi Terdampak & Selisih Salah Saji',
          options: [
            { val: 'acc24', text: 'Keakurasian (Accuracy) · Overstatement Rp 24.000.000' },
            { val: 'occ80', text: 'Keterjadian (Occurrence) · Overstatement Rp 80.000.000' },
            { val: 'cut24', text: 'Pisah Batas (Cutoff) · Understatement Rp 24.000.000' },
          ],
          answer: 'acc24',
        },
      ],
      conclusion:
        'Tepat! 70 botol × Rp 800.000 = Rp 56.000.000. Kelebihan tagih 30 botol = Overstatement Rp 24.000.000. Usulkan AJE-02.',
    },
  },
  {
    id: 'trx105',
    code: 'TRX-105',
    shortTitle: 'Truk Indah Logistik',
    zoneId: 'z2',
    zoneName: 'Zona 2 · Loading Dock',
    title: 'Truk Ekspedisi Indah Logistik (Uji Pisah Batas / Cutoff)',
    severity: 'under',
    severityLabel: 'Understatement -Rp 60.000.000',
    cameraPreset: 'z2',
    direction: 'Forward Tracing',
    customer: 'RS Ibu & Anak Bunda (Bogor)',
    invoice: 'INV-6015 (Tgl 04/01/2024)',
    bookValue: 0,
    auditValue: 60_000_000,
    misstatement: -60_000_000,
    assertion: 'Pisah Batas (Cutoff) & Kelengkapan',
    procedure:
      'Forward Tracing dari dokumen pengiriman akhir tahun BOL-7705 (31/12/2023 pk 14.30, FOB Shipping Point) ke Jurnal Penjualan Desember 2023.',
    findingDetail:
      'Sebanyak 200 strip Antibiotik Cefixime (@ Rp300.000 = Rp60.000.000) telah diserahkan kepada ekspedisi independen Indah Logistik pada 31/12/2023 pukul 14.30 dengan syarat FOB Shipping Point. Namun faktur INV-6015 baru diterbitkan 04/01/2024 sehingga penjualan 2023 kurang catat Rp60.000.000.',
    ajeCode: 'AJE-03',
    ajeText: '(Dr.) Piutang Usaha Rp 60.000.000 / (Cr.) Penjualan Rp 60.000.000 [Pengakuan Penjualan Cutoff 2023 TRX-105]',
    docs: ['po_105', 'bol_105', 'inv_105', 'kkp_105'],
    anchor: [9.2, 3.05, -2.5],
    standPoint: [7.6, -2.5],
    accentHex: 0x0ea5e9,
    minigame: {
      type: 'cutoff',
      instruction:
        'Analisis kronologi serah terima FOB Shipping Point 31 Desember 2023 pk 14.30 WIB pada truk Indah Logistik:',
      questions: [
        {
          id: 'method',
          label: '1. Prosedur Mendeteksi Kurang Saji (Understatement)',
          options: [
            { val: 'tracing', text: 'Forward Tracing (BOL-7705 -> Jurnal Penjualan)' },
            { val: 'vouching', text: 'Backward Vouching (Laporan Keuangan -> PO)' },
          ],
          answer: 'tracing',
        },
        {
          id: 'assertion',
          label: '2. Asersi Audit yang Terlanggar',
          options: [
            { val: 'cutoff', text: 'Pisah Batas (Cutoff) & Kelengkapan Periode 2023' },
            { val: 'credit', text: 'Otorisasi Plafon Kredit' },
          ],
          answer: 'cutoff',
        },
        {
          id: 'misstatement',
          label: '3. Dampak terhadap Penjualan 2023',
          options: [
            { val: '60under', text: 'Understatement Rp 60.000.000 (Tambah Penjualan 2023)' },
            { val: '60over', text: 'Overstatement Rp 60.000.000 (Kurangi Penjualan 2023)' },
          ],
          answer: '60under',
        },
      ],
      conclusion:
        'Terverifikasi! Penyerahan 31/12/2023 FOB Shipping Point wajib diakui di 2023. Usulkan AJE-03: (Dr.) Piutang Usaha Rp 60.000.000 / (Cr.) Penjualan Rp 60.000.000.',
    },
  },
  {
    id: 'trx106',
    code: 'TRX-106',
    shortTitle: 'Printer Faktur Ganda',
    zoneId: 'z3',
    zoneName: 'Zona 3 · Ruang Penagihan (Billing)',
    title: 'Mesin Cetak Faktur & Jurnal (Pencatatan Ganda / Duplicate)',
    severity: 'over',
    severityLabel: 'Overstatement +Rp 25.000.000',
    cameraPreset: 'z3',
    direction: 'Backward Vouching',
    customer: 'Apotek Cemerlang (Jakarta Timur)',
    invoice: 'INV-6016 (Tercatat 2x)',
    bookValue: 50_000_000,
    auditValue: 25_000_000,
    misstatement: 25_000_000,
    assertion: 'Keterjadian & Posting / Peringkasan',
    procedure: 'Inspeksi urutan nomor faktur pada Jurnal Penjualan SJ-1205 & SJ-1206 serta kartu piutang subledger [CUST-006].',
    findingDetail:
      'Faktur tunggal INV-6016 (BOL-7706, 30 set Alat Perban Steril senilai Rp25.000.000) diposting dua kali berturut-turut pada baris Jurnal Penjualan SJ-1205 dan SJ-1206 tanggal 31/12/2023 serta masuk ganda pada kartu piutang Apotek Cemerlang.',
    ajeCode: 'AJE-04',
    ajeText: '(Dr.) Penjualan Rp 25.000.000 / (Cr.) Piutang Usaha Rp 25.000.000 [Eliminasi Duplikat Faktur TRX-106]',
    docs: ['bol_106', 'inv_106', 'sj_106', 'kkp_106'],
    anchor: [-6.8, 2.05, 2.8],
    standPoint: [-6.8, 4.7],
    accentHex: 0xf97316,
    minigame: {
      type: 'duplicate_pick',
      instruction:
        'Pilih baris Jurnal Penjualan yang merupakan entri duplikat (pencatatan ganda) pada tabel di bawah ini, lalu pilih asersi yang terdampak:',
      ledgerRows: [
        { id: 'SJ-1204', date: '29/12/23', inv: 'INV-6014', bol: 'BOL-7704', cust: 'Klinik Pratama Sehat', amt: '80.000.000' },
        { id: 'SJ-1205', date: '31/12/23', inv: 'INV-6016', bol: 'BOL-7706', cust: 'Apotek Cemerlang', amt: '25.000.000' },
        { id: 'SJ-1206', date: '31/12/23', inv: 'INV-6016', bol: 'BOL-7706', cust: 'Apotek Cemerlang', amt: '25.000.000' },
        { id: 'SJ-1207', date: '31/12/23', inv: 'INV-6017', bol: 'BOL-7707', cust: 'RS Melati Sehat', amt: '45.000.000' },
      ],
      targetRowId: 'SJ-1206',
      questions: [
        {
          id: 'assertion',
          label: 'Asersi & Koreksi Salah Saji',
          options: [
            { val: 'occ_post_25', text: 'Keterjadian & Posting · Overstatement Rp 25.000.000' },
            { val: 'cutoff_25', text: 'Pisah Batas · Understatement Rp 25.000.000' },
          ],
          answer: 'occ_post_25',
        },
      ],
      conclusion:
        'Teridentifikasi! Baris SJ-1206 adalah posting ganda atas INV-6016. Usulkan AJE-04: (Dr.) Penjualan Rp 25.000.000 / (Cr.) Piutang Usaha Rp 25.000.000.',
    },
  },
  {
    id: 'lapping',
    code: 'LAPPING KAS',
    shortTitle: 'Brankas & Loket Kasir',
    zoneId: 'z3',
    zoneName: 'Zona 3 · Loket Kasir & Brankas',
    title: 'Brankas & Loket Kasir (Skema Lapping & Skimming BKM)',
    severity: 'fraud',
    severityLabel: 'Fraud · Lapping & Skimming Rp 20 Jt',
    cameraPreset: 'z3',
    direction: 'Backward Vouching',
    customer: 'Klinik Sehat, Apotek Sejahtera & RS Mitra Mulia',
    invoice: 'BKM-8803, BKM-8804, BKM-8805',
    bookValue: 45_000_000,
    auditValue: 65_000_000,
    misstatement: -20_000_000,
    assertion: 'Keberadaan Kas & Akurasi Subledger Piutang',
    procedure: 'Proof of Cash & rekonsiliasi Jurnal Penerimaan Kas (CRJ) terhadap Mutasi Rekening Koran BCA No. 882-0192-881.',
    findingDetail:
      'Setoran cek Klinik Sehat Rp20 Jt (18/12, CLR-CHK-11029) dikreditkan ke Apotek Sejahtera (BKM-8803). Pada 30/12, dana RS Mitra dipakai menutup piutang Klinik Sehat (BKM-8804). Transfer masuk RS Mitra Mulia di Rekening Koran BCA (TRF-BCA-99411) Rp25 Jt hanya dibukukan Rp5 Jt pada BKM-8805; selisih Rp20 Jt terindikasi digelapkan.',
    ajeCode: null,
    ajeText:
      'Investigasi forensik khusus, konfirmasi positif saldo seluruh piutang pelanggan terdampak, dan pemisahan tugas (Segregation of Duties) antara kasir dan pemegang subledger piutang.',
    docs: ['bkm_lapping', 'rek_koran_bca', 'kkp_lapping'],
    anchor: [-2.6, 2.25, 4.4],
    standPoint: [-2.6, 6.2],
    accentHex: 0xe11d48,
    minigame: {
      type: 'lapping',
      instruction:
        'Berdasarkan rekonsiliasi BKM dengan mutasi rekening koran Bank BCA (882-0192-881), klasifikasikan jenis kecurangan kas dan respons audit wajib:',
      questions: [
        {
          id: 'scheme_8803',
          label: '1. Pola BKM-8803 & BKM-8804 (Dana Klinik Sehat -> Apotek Sejahtera, ditutup dana RS Mitra)',
          options: [
            { val: 'lapping', text: 'Lapping Penerimaan Piutang Usaha' },
            { val: 'kitting', text: 'Kiting Antar-Rekening Bank' },
          ],
          answer: 'lapping',
        },
        {
          id: 'shortage_8805',
          label: '2. Selisih Dana pada BKM-8805 (Bank masuk Rp 25Jt, dicatat Rp 5Jt)',
          options: [
            { val: '20jt', text: 'Rp 20.000.000 (Skimming / Penggelapan Kas)' },
            { val: '5jt', text: 'Rp 5.000.000' },
          ],
          answer: '20jt',
        },
        {
          id: 'audit_resp',
          label: '3. Prosedur Audit Wajib Mengungkap Lapping',
          options: [
            { val: 'proof_conf', text: 'Konfirmasi positif piutang + Proof of Cash & komparasi slip setoran' },
            { val: 'ignore', text: 'Terima rekonsiliasi saldo akhir bulan klien' },
          ],
          answer: 'proof_conf',
        },
      ],
      conclusion:
        'Terungkap! Skema Lapping (BKM-8803/8804) dan penggelapan kas Rp 20.000.000 (BKM-8805) wajib dieskalasi ke Komite Audit dan diverifikasi dengan konfirmasi positif & Proof of Cash.',
    },
  },
  {
    id: 'aje_board',
    code: 'REKAP & AJE',
    shortTitle: 'Meja Auditor & AJE',
    zoneId: 'z4',
    zoneName: 'Zona 4 · Meja Inspeksi KAP Kanaka & Rekan',
    title: 'Meja Auditor & Papan Rekap AJE (Net Overstatement Rp 139 Jt)',
    severity: 'summary',
    severityLabel: 'Simpulan Audit · Control Risk TINGGI',
    cameraPreset: 'z4',
    direction: 'Simpulan & AJE',
    customer: 'PT Medika Prima Farma (Laporan Keuangan FY 2023)',
    invoice: 'Neraca Saldo & Laporan Laba Rugi',
    bookValue: 3_670_000_000,
    auditValue: 3_531_000_000,
    misstatement: 139_000_000,
    assertion: 'Penyajian & Pengungkapan Laporan Keuangan',
    procedure: 'Kompilasi seluruh temuan STOT, penyusunan ringkasan AJE-01..04, dan evaluasi ulang Control Risk (Arens Bab 16).',
    findingDetail:
      'Akumulasi salah saji dari TRX-103 (+150 Jt), TRX-104 (+24 Jt), TRX-105 (-60 Jt), dan TRX-106 (+25 Jt) menghasilkan lebih catat (Overstatement) neto atas Penjualan dan Piutang Usaha sebesar Rp139.000.000. Control Risk ditetapkan TINGGI sehingga auditor wajib memperluas konfirmasi positif piutang usaha.',
    ajeCode: 'AJE-01..04',
    ajeText:
      'Susun, validasi, atau uji penerapan AJE-01 s.d. AJE-04 di tab Sandbox AJE & Neraca untuk menyaksikan pembaruan langsung pada Papan Tulis 3D.',
    docs: ['kkp_summary', 'tb_unaudited', 'aje_schedule'],
    anchor: [4.8, 2.75, 3.4],
    standPoint: [4.4, 5.6],
    accentHex: 0x34d399,
  },
];

export const AJE_ITEMS: AjeSpec[] = [
  {
    id: 'AJE-01',
    caseHotspotId: 'trx103',
    sample: 'TRX-103',
    label: 'Koreksi Penjualan Fiktif (Bill & Hold RS Husada Bunda)',
    drAccount: 'Penjualan',
    crAccount: 'Piutang Usaha',
    debitAccLabel: '4-1100 Penjualan (Sales Revenue)',
    creditAccLabel: '1-1200 Piutang Usaha (Trade AR)',
    amount: 150_000_000,
    amountMillion: 150,
    salesDelta: -150_000_000,
    arDelta: -150_000_000,
    note: 'BOL-7703 nihil; peti alat USG masih di gudang Zona 2.',
  },
  {
    id: 'AJE-02',
    caseHotspotId: 'trx104',
    sample: 'TRX-104',
    label: 'Koreksi Selisih Kuantitas Tagihan (Klinik Pratama Sehat)',
    drAccount: 'Penjualan',
    crAccount: 'Piutang Usaha',
    debitAccLabel: '4-1100 Penjualan (Sales Revenue)',
    creditAccLabel: '1-1200 Piutang Usaha (Trade AR)',
    amount: 24_000_000,
    amountMillion: 24,
    salesDelta: -24_000_000,
    arDelta: -24_000_000,
    note: 'BOL-7704 mengirim 70 btl, INV-6014 menagih 100 btl (@ Rp800rb).',
  },
  {
    id: 'AJE-03',
    caseHotspotId: 'trx105',
    sample: 'TRX-105',
    label: 'Pengakuan Penjualan Pisah Batas 2023 (RSIA Bunda)',
    drAccount: 'Piutang Usaha',
    crAccount: 'Penjualan',
    debitAccLabel: '1-1200 Piutang Usaha (Trade AR)',
    creditAccLabel: '4-1100 Penjualan (Sales Revenue)',
    amount: 60_000_000,
    amountMillion: 60,
    salesDelta: 60_000_000,
    arDelta: 60_000_000,
    note: 'BOL-7705 diserahkan 31/12/23 (FOB SP), baru difakturkan 04/01/24.',
  },
  {
    id: 'AJE-04',
    caseHotspotId: 'trx106',
    sample: 'TRX-106',
    label: 'Eliminasi Pencatatan Faktur Ganda (Apotek Cemerlang)',
    drAccount: 'Penjualan',
    crAccount: 'Piutang Usaha',
    debitAccLabel: '4-1100 Penjualan (Sales Revenue)',
    creditAccLabel: '1-1200 Piutang Usaha (Trade AR)',
    amount: 25_000_000,
    amountMillion: 25,
    salesDelta: -25_000_000,
    arDelta: -25_000_000,
    note: 'INV-6016 tercetak ganda pada baris Jurnal SJ-1205 dan SJ-1206.',
  },
];

export const LAPPING_ROWS: LappingRow[] = [
  {
    bkm: 'BKM-8801',
    date: '20/12/23',
    cust: 'RS Sehat Sentosa',
    crj: 80_000_000,
    bank: 80_000_000,
    ref: 'TRF-BCA-99120',
    status: 'Valid sesuai mutasi rekening koran',
    flag: 'ok',
  },
  {
    bkm: 'BKM-8802',
    date: '30/12/23',
    cust: 'Apotek Medika Sejahtera',
    crj: 50_000_000,
    bank: 50_000_000,
    ref: 'TRF-MDR-44102',
    status: 'Valid sesuai mutasi rekening koran',
    flag: 'ok',
  },
  {
    bkm: 'BKM-8803',
    date: '18/12/23',
    cust: 'Apotek Sejahtera (Lapping)',
    crj: 20_000_000,
    bank: 20_000_000,
    ref: 'CLR-CHK-11029 (Cek Klinik Sehat)',
    status: 'Setoran cek Klinik Sehat dikreditkan ke Apotek Sejahtera',
    flag: 'err',
  },
  {
    bkm: 'BKM-8804',
    date: '30/12/23',
    cust: 'Klinik Sehat (Lapping)',
    crj: 20_000_000,
    bank: 0,
    ref: 'Dana RS Mitra Mulia',
    status: 'Dana RS Mitra dipakai menutup piutang Klinik Sehat',
    flag: 'err',
  },
  {
    bkm: 'BKM-8805',
    date: '30/12/23',
    cust: 'RS Mitra Mulia',
    crj: 5_000_000,
    bank: 25_000_000,
    ref: 'TRF-BCA-99411',
    status: 'Hanya dibukukan Rp 5 Jt; selisih Rp 20 Jt digelapkan',
    flag: 'err',
  },
];

export const STOT_ROWS: StotRow[] = [
  {
    id: 'TRX-101',
    hotspotId: 'trx101_102',
    inv: 'INV-6011',
    date: '12/11/2023',
    customer: 'RS Sehat Sentosa',
    docsRef: 'PO-RS-091, SO-9011, BOL-7701',
    book: 50_000_000,
    audit: 50_000_000,
    diff: 0,
    assertion: 'Otorisasi Kredit (TOC)',
    ajeRef: '—',
  },
  {
    id: 'TRX-102',
    hotspotId: 'trx101_102',
    inv: 'INV-6012',
    date: '19/12/2023',
    customer: 'Apotek Medika Sejahtera',
    docsRef: 'PO-AP-441, SO-9012, BOL-7702',
    book: 45_000_000,
    audit: 45_000_000,
    diff: 0,
    assertion: 'Otorisasi Kredit / ERP Bypass',
    ajeRef: '—',
  },
  {
    id: 'TRX-103',
    hotspotId: 'trx103',
    inv: 'INV-6013',
    date: '26/12/2023',
    customer: 'RS Husada Bunda',
    docsRef: 'PO-RS-102, SO-9013, BOL-7703 (NIHIL)',
    book: 150_000_000,
    audit: 0,
    diff: 150_000_000,
    assertion: 'Keterjadian (Occurrence)',
    ajeRef: 'AJE-01',
  },
  {
    id: 'TRX-104',
    hotspotId: 'trx104',
    inv: 'INV-6014',
    date: '29/12/2023',
    customer: 'Klinik Pratama Sehat',
    docsRef: 'PO-KL-008, SO-9014, BOL-7704 (70 btl)',
    book: 80_000_000,
    audit: 56_000_000,
    diff: 24_000_000,
    assertion: 'Keakurasian (Accuracy)',
    ajeRef: 'AJE-02',
  },
  {
    id: 'TRX-105',
    hotspotId: 'trx105',
    inv: 'INV-6015',
    date: '31/12/2023',
    customer: 'RS Ibu & Anak Bunda',
    docsRef: 'PO-RS-115, SO-9015, BOL-7705 (FOB SP)',
    book: 0,
    audit: 60_000_000,
    diff: -60_000_000,
    assertion: 'Pisah Batas (Cutoff)',
    ajeRef: 'AJE-03',
  },
  {
    id: 'TRX-106',
    hotspotId: 'trx106',
    inv: 'INV-6016',
    date: '31/12/2023',
    customer: 'Apotek Cemerlang',
    docsRef: 'PO-AP-552, BOL-7706, SJ-1205 & SJ-1206',
    book: 50_000_000,
    audit: 25_000_000,
    diff: 25_000_000,
    assertion: 'Keterjadian & Posting',
    ajeRef: 'AJE-04',
  },
];

export const DOCUMENTS_DATA: Record<string, DocumentArtifact> = {
  po_101_102: {
    tab: '1. Customer PO',
    title: 'Customer Purchase Order (PO-RS-091 & PO-AP-441)',
    org: 'RS Sehat Sentosa / Apotek Medika Sejahtera',
    sub: 'Dokumen Eksternal Pelanggan · Sumber Transaksi Penjualan',
    stamp: 'DOKUMEN SUMBER SAH',
    stampOk: true,
    headers: ['No. PO', 'Tanggal', 'Pelanggan', 'Rincian Barang', 'Nilai Pesanan'],
    rows: [
      ['PO-RS-091', '10/11/2023', 'RS Sehat Sentosa (Jakarta Pusat)', '100 Box Spuit & Infus Set', 'Rp 50.000.000'],
      ['PO-AP-441', '15/12/2023', 'Apotek Medika Sejahtera (Bekasi)', '40 Unit Tensimeter Digital', 'Rp 45.000.000'],
    ],
    note: 'Keberadaan PO sah secara eksternal, namun staf sales tetap wajib mematuhi kontrol plafon kredit sebelum menerbitkan Sales Order.',
    noteOk: true,
  },
  so_101_102: {
    tab: '2. Sales Order ERP',
    title: 'Log Sales Order PharmaFlow ERP v4.2 (SO-9011 & SO-9012)',
    org: 'PT Medika Prima Farma — Divisi Penjualan',
    sub: 'Modul Evaluasi Plafon Kredit & Otorisasi Order',
    stamp: 'TEMUAN TOC: BYPASS LIMIT',
    stampOk: false,
    headers: ['No. SO', 'Pelanggan', 'Plafon Kredit', 'Saldo Piutang', 'Nilai SO', 'Status Approval'],
    rows: [
      ['SO-9011', 'RS Sehat Sentosa', 'Rp 300.000.000', 'Rp 120.000.000', 'Rp 50.000.000', 'Approved (Tanpa Paraf CM)'],
      ['SO-9012', 'Apotek Medika Sejahtera', 'Rp 150.000.000', 'Rp 140.000.000', 'Rp 45.000.000', 'WARNING (Over Limit -> Rp185 Jt)'],
    ],
    note: 'Audit Tickmark (✗): SO-9012 memicu peringatan sistem karena total eksposur Rp185 Jt > plafon Rp150 Jt, tetapi ERP gagal memblokir penerbitan faktur.',
    noteOk: false,
  },
  bol_101_102: {
    tab: '3. Surat Jalan (BOL)',
    title: 'Surat Jalan Ekspedisi (BOL-7701 & BOL-7702)',
    org: 'Logistik PT Medika Prima Farma',
    sub: 'Bukti Serah Terima Barang ke Kurir Independen',
    stamp: 'BARANG TERKIRIM',
    stampOk: true,
    headers: ['No. BOL', 'Tgl Kirim', 'Ekspedisi', 'Kuantitas Fisik', 'Tanda Terima'],
    rows: [
      ['BOL-7701', '11/11/2023', 'PT Pos Logistik', '100 Box Spuit & Infus Set', 'Lengkap (TTD & Cap Pos)'],
      ['BOL-7702', '18/12/2023', 'JNE Express Cargo', '40 Unit Tensimeter Digital', 'Lengkap (TTD Supir B 9123)'],
    ],
    note: 'Barang benar-benar dikirim dan diterima kurir independen, sehingga asersi Keterjadian terpenuhi (tidak ada salah saji moneter).',
    noteOk: true,
  },
  inv_101_102: {
    tab: '4. Faktur Penjualan',
    title: 'Faktur Penjualan (INV-6011 & INV-6012)',
    org: 'PT Medika Prima Farma — Bagian Billing',
    sub: 'Dokumen Penagihan Komersial',
    stamp: 'NILAI WAJAR (TOC LEMAH)',
    stampOk: true,
    headers: ['No. Faktur', 'Tgl Faktur', 'Pelanggan', 'Kuantitas', 'Harga Satuan', 'Total Tagihan'],
    rows: [
      ['INV-6011', '12/11/2023', 'RS Sehat Sentosa', '100 Box', 'Rp 500.000', 'Rp 50.000.000'],
      ['INV-6012', '19/12/2023', 'Apotek Medika Sejahtera', '40 Unit', 'Rp 1.125.000', 'Rp 45.000.000'],
    ],
    note: 'Nilai tagihan sesuai dengan fisik terkirim; pengendalian persetujuan kredit perlu diperbaiki agar risiko piutang tak tertagih terkendali.',
    noteOk: true,
  },
  kkp_101_102: {
    tab: '5. KKP Audit',
    title: 'Kertas Kerja Pengujian Pengendalian (TOC) — TRX-101 & TRX-102',
    org: 'KAP Kanaka & Rekan',
    sub: 'Evaluasi Risiko Pengendalian Siklus Penjualan (Arens Bab 14)',
    stamp: 'DEVIASI PENGENDALIAN',
    stampOk: false,
    headers: ['Sampel', 'Prosedur Uji TOC', 'Hasil Inspeksi', 'Dampak Moneter', 'Simpulan'],
    rows: [
      ['TRX-101', 'Vouching paraf Credit Manager pd SO', 'Plafon terlampaui tanpa paraf CM', 'Rp 0', 'Kelemahan TOC'],
      ['TRX-102', 'Test automated limit block ERP', 'Order Rp45 Jt lolos bypass limit Rp150 Jt', 'Rp 0', 'Kelemahan Sistemik ERP'],
    ],
    note: 'Temuan TOC ini berkontribusi langsung pada penetapan Control Risk: TINGGI (High) oleh KAP Kanaka & Rekan.',
    noteOk: false,
  },
  po_103: {
    tab: '1. Customer PO',
    title: 'Customer Purchase Order — PO-RS-102',
    org: 'RS Husada Bunda (Jakarta Selatan)',
    sub: 'Pesanan Pembelian Alat Kesehatan',
    stamp: 'PO DITERIMA',
    stampOk: true,
    headers: ['No. PO', 'Tanggal PO', 'Pelanggan', 'Produk', 'Nilai Pesanan'],
    rows: [['PO-RS-102', '24/12/2023', 'RS Husada Bunda', '1 Unit Alat USG Diagnostik', 'Rp 150.000.000']],
    note: 'PO diterima menjelang akhir tahun buku, namun barang belum diserahkan kepada pelanggan hingga 31 Desember 2023.',
    noteOk: true,
  },
  so_103: {
    tab: '2. Sales Order ERP',
    title: 'Sales Order ERP — SO-9013',
    org: 'PT Medika Prima Farma (PharmaFlow ERP v4.2)',
    sub: 'Evaluasi Plafon & Approval Penjualan',
    stamp: 'APPROVED MANUAL SALES',
    stampOk: false,
    headers: ['No. SO', 'Pelanggan', 'Plafon Kredit', 'Saldo Sebelumnya', 'Nilai SO', 'Otorisasi'],
    rows: [['SO-9013', 'RS Husada Bunda', 'Rp 500.000.000', 'Rp 100.000.000', 'Rp 150.000.000', 'Approved Manual Sales']],
    note: 'Di-approve secara manual oleh tim sales di penghujung tahun untuk mengejar target pendapatan Desember 2023.',
    noteOk: false,
  },
  bol_103: {
    tab: '3. Surat Jalan (BOL)',
    title: 'Surat Jalan / Bill of Lading — BOL-7703',
    org: 'Gudang Persediaan Zona 2 — PT Medika Prima Farma',
    sub: 'Trigger Pemenuhan Kewajiban Pelaksanaan (PSAK 72)',
    stamp: 'NIHIL · TIDAK PERNAH TERBIT',
    stampOk: false,
    headers: ['No. Surat Jalan', 'Tgl Kirim', 'Ekspedisi', 'Kuantitas Fisik Terkirim', 'Status Fisik Gudang'],
    rows: [['BOL-7703 (NIHIL)', 'TIDAK ADA', 'TIDAK ADA', '0 Unit', 'Peti "USG FRAGILE - HUSADA BUNDA" masih di Gudang']],
    note: 'Temuan Kritis: Tidak ada penyerahan fisik barang ke kurir maupun pelanggan. Pengakuan pendapatan melanggar PSAK 72 (Bill & Hold Fiktif).',
    noteOk: false,
  },
  inv_103: {
    tab: '4. Faktur Penjualan',
    title: 'Faktur Penjualan — INV-6013 (SJ-1203)',
    org: 'PT Medika Prima Farma — Billing',
    sub: 'Dasar Entri Jurnal Penjualan Desember 2023',
    stamp: 'PENJUALAN FIKTIF / VOID',
    stampOk: false,
    headers: ['No. Faktur', 'No. Jurnal', 'Tgl Faktur', 'Item Ditagih', 'Total Tagihan'],
    rows: [['INV-6013', 'SJ-1203', '26/12/2023', '1 Unit Alat USG', 'Rp 150.000.000']],
    note: 'Faktur diterbitkan tanpa Surat Jalan (BOL). Harus dibalik seluruhnya melalui AJE-01.',
    noteOk: false,
  },
  kkp_103: {
    tab: '5. KKP & AJE-01',
    title: 'Kertas Kerja Vouching TRX-103 & Usulan AJE-01',
    org: 'KAP Kanaka & Rekan',
    sub: 'Uji Keterjadian (Backward Vouching)',
    stamp: 'OVERSTATEMENT Rp 150 Jt',
    stampOk: false,
    headers: ['Sampel', 'Nilai Buku', 'Nilai Audit', 'Salah Saji', 'Usulan Jurnal Penyesuaian (AJE-01)'],
    rows: [['TRX-103', 'Rp 150.000.000', 'Rp 0', 'Rp 150.000.000', '(Dr.) Penjualan Rp150 Jt / (Cr.) Piutang Usaha Rp150 Jt']],
    note: 'Tickmark (✗): Tidak ditemukan BOL pendukung; aset fisik terkonfirmasi masih berada di Zona 2 Gudang.',
    noteOk: false,
  },
  po_104: {
    tab: '1. PO & SO-9014',
    title: 'Purchase Order PO-KL-008 & Sales Order SO-9014',
    org: 'Klinik Pratama Sehat (Tangerang)',
    sub: 'Pesanan Paracetamol Cair',
    stamp: 'ORDER 100 BOTOL',
    stampOk: true,
    headers: ['Dokumen', 'Tanggal', 'Pelanggan', 'Plafon / Saldo', 'Nilai Pesanan'],
    rows: [['PO-KL-008 / SO-9014', '27/12/2023', 'Klinik Pratama Sehat', 'Plafon Rp200 Jt / Saldo Rp50 Jt', 'Rp 80.000.000 (100 Botol)']],
    note: 'Customer memesan 100 botol, namun stok pengiriman pada 28 Desember 2023 hanya mencukupi 70 botol.',
    noteOk: true,
  },
  bol_104: {
    tab: '2. Surat Jalan BOL-7704',
    title: 'Surat Jalan Ekspedisi — BOL-7704',
    org: 'Sicepat Cargo · Gudang PT MPF',
    sub: 'Bukti Pengiriman Fisik Sebenarnya',
    stamp: 'TERKIRIM 70 BOTOL',
    stampOk: true,
    headers: ['No. BOL', 'Tgl Kirim', 'Ekspedisi', 'Kuantitas Fisik Terkirim', 'Catatan Gudang'],
    rows: [['BOL-7704', '28/12/2023', 'Sicepat Cargo', '70 Botol Paracetamol Cair', 'Catatan Gudang: Kirim 70 btl']],
    note: 'Bukti pengiriman independen menunjukkan hanya 70 botol yang keluar dari gudang.',
    noteOk: true,
  },
  inv_104: {
    tab: '3. Faktur INV-6014',
    title: 'Faktur Penjualan — INV-6014 (SJ-1204)',
    org: 'PT Medika Prima Farma — Bagian Billing',
    sub: 'Kesalahan Penagihan Kuantitas',
    stamp: 'SELISIH +30 BOTOL',
    stampOk: false,
    headers: ['No. Faktur', 'Tgl Faktur', 'Kuantitas Ditagih', 'Harga Satuan', 'Total Tertagih', 'Seharusnya (70 Btl)'],
    rows: [['INV-6014', '29/12/2023', '100 Botol', 'Rp 800.000', 'Rp 80.000.000', 'Rp 56.000.000']],
    note: 'Bagian billing menyalin kuantitas dari PO (100 btl), bukan dari Surat Jalan BOL-7704 (70 btl). Selisih tagihan Rp 24.000.000.',
    noteOk: false,
  },
  kkp_104: {
    tab: '4. KKP & AJE-02',
    title: 'Kertas Kerja Keakurasian TRX-104 & Usulan AJE-02',
    org: 'KAP Kanaka & Rekan',
    sub: 'Uji Asersi Keakurasian (Accuracy)',
    stamp: 'OVERSTATEMENT Rp 24 Jt',
    stampOk: false,
    headers: ['Sampel', 'Nilai Buku', 'Nilai Audit', 'Salah Saji', 'Usulan Jurnal Penyesuaian (AJE-02)'],
    rows: [['TRX-104', 'Rp 80.000.000', 'Rp 56.000.000', 'Rp 24.000.000', '(Dr.) Penjualan Rp24 Jt / (Cr.) Piutang Usaha Rp24 Jt']],
    note: 'Tickmark (✗): Kelebihan tagih 30 botol × Rp800.000 = Rp24.000.000 wajib dikoreksi melalui AJE-02.',
    noteOk: false,
  },
  po_105: {
    tab: '1. PO & SO-9015',
    title: 'Purchase Order PO-RS-115 & SO-9015',
    org: 'RS Ibu & Anak Bunda (Bogor)',
    sub: 'Pesanan Akhir Tahun 2023',
    stamp: 'APPROVED 30/12/2023',
    stampOk: true,
    headers: ['Dokumen', 'Tanggal', 'Pelanggan', 'Barang', 'Nilai'],
    rows: [['PO-RS-115 / SO-9015', '30/12/2023', 'RS Ibu & Anak Bunda', '200 Strip Antibiotik Cefixime', 'Rp 60.000.000']],
    note: 'Pesanan disetujui dan diproses gudang untuk pengiriman di hari terakhir tahun buku 2023.',
    noteOk: true,
  },
  bol_105: {
    tab: '2. Surat Jalan BOL-7705',
    title: 'Surat Jalan Ekspedisi Indah Logistik — BOL-7705',
    org: 'Indah Logistik · Loading Dock Zona 2',
    sub: 'Syarat Pengiriman: FOB Shipping Point',
    stamp: 'SERAH TERIMA 31/12/23',
    stampOk: true,
    headers: ['No. BOL', 'Waktu Serah Terima', 'Ekspedisi', 'Kuantitas', 'Syarat Penyerahan'],
    rows: [['BOL-7705', '31/12/2023 pk 14.30', 'Indah Logistik', '200 Strip Antibiotik Cefixime', 'FOB Shipping Point']],
    note: 'Karena syarat FOB Shipping Point, hak & risiko telah berpindah ke pembeli saat barang dimuat ke truk Indah Logistik pada 31/12/2023.',
    noteOk: true,
  },
  inv_105: {
    tab: '3. Faktur INV-6015',
    title: 'Faktur Penjualan — INV-6015 (Terlambat Terbit)',
    org: 'PT Medika Prima Farma — Billing',
    sub: 'Kesalahan Pisah Batas Periode (Cutoff)',
    stamp: 'SALAH PERIODE (2024)',
    stampOk: false,
    headers: ['No. Faktur', 'Tgl Faktur', 'Pelanggan', 'Jurnal Des 2023', 'Nilai Seharusnya 2023'],
    rows: [['INV-6015', '04/01/2024', 'RS Ibu & Anak Bunda', 'Rp 0 (Tidak Tercatat)', 'Rp 60.000.000']],
    note: 'Penjualan yang sah terjadi pada 31/12/2023 baru dibukukan di Januari 2024, menyebabkan pendapatan 2023 kurang saji (understated) Rp60 Jt.',
    noteOk: false,
  },
  kkp_105: {
    tab: '4. KKP & AJE-03',
    title: 'Kertas Kerja Cutoff Tracing TRX-105 & Usulan AJE-03',
    org: 'KAP Kanaka & Rekan',
    sub: 'Forward Tracing (BOL -> Jurnal Penjualan)',
    stamp: 'UNDERSTATEMENT Rp 60 Jt',
    stampOk: false,
    headers: ['Sampel', 'Nilai Buku 2023', 'Nilai Audit 2023', 'Selisih', 'Usulan Jurnal Penyesuaian (AJE-03)'],
    rows: [['TRX-105', 'Rp 0', 'Rp 60.000.000', '-Rp 60.000.000', '(Dr.) Piutang Usaha Rp60 Jt / (Cr.) Penjualan Rp60 Jt']],
    note: 'Tickmark (T): Penelusuran maju dari BOL-7705 membuktikan hak kepemilikan telah berpindah pada 31/12/2023.',
    noteOk: false,
  },
  bol_106: {
    tab: '1. PO & BOL-7706',
    title: 'PO-AP-552 & Surat Jalan BOL-7706',
    org: 'Apotek Cemerlang (Jakarta Timur)',
    sub: '1 Pengiriman Sah = 30 Set Alat Perban Steril',
    stamp: '1x PENGIRIMAN SAH',
    stampOk: true,
    headers: ['Dokumen', 'Tanggal', 'Kurir', 'Barang Terkirim', 'Nilai Sah'],
    rows: [['BOL-7706', '31/12/2023', 'Kurir Internal PT MPF', '30 Set Alat Perban Steril', 'Rp 25.000.000']],
    note: 'Hanya terdapat satu pengiriman fisik ke Apotek Cemerlang pada 31 Desember 2023.',
    noteOk: true,
  },
  inv_106: {
    tab: '2. Faktur INV-6016',
    title: 'Faktur Penjualan — INV-6016',
    org: 'PT Medika Prima Farma — Billing',
    sub: 'Faktur Tunggal yang Diposting Ganda',
    stamp: 'TERCATAT GANDA (2x)',
    stampOk: false,
    headers: ['No. Faktur', 'Tgl Faktur', 'Kuantitas', 'Harga Satuan', 'Nilai Faktur Sah'],
    rows: [['INV-6016', '31/12/2023', '30 Set', 'Rp 833.333', 'Rp 25.000.000']],
    note: 'Faktur tunggal senilai Rp25.000.000 ini diposting dua kali ke dalam sistem jurnal dan subledger piutang.',
    noteOk: false,
  },
  sj_106: {
    tab: '3. Jurnal SJ-1205/1206',
    title: 'Kutipan Jurnal Penjualan — Baris SJ-1205 & SJ-1206',
    org: 'PharmaFlow ERP — Sales Journal Desember 2023',
    sub: 'Bukti Duplikasi Posting',
    stamp: 'DUPLICATE POSTING',
    stampOk: false,
    headers: ['No. Entri', 'Tanggal', 'No. Faktur', 'No. BOL', 'Nominal', 'Catatan Auditor'],
    rows: [
      ['SJ-1205', '31/12/2023', 'INV-6016', 'BOL-7706', 'Rp 25.000.000', 'Faktur Sah Baris 1'],
      ['SJ-1206', '31/12/2023', 'INV-6016', 'BOL-7706', 'Rp 25.000.000', 'PENCATATAN GANDA (Duplicate)'],
    ],
    note: 'Total tercetak di jurnal dan buku pembantu [CUST-006] menjadi Rp50.000.000 untuk satu pengiriman Rp25.000.000.',
    noteOk: false,
  },
  kkp_106: {
    tab: '4. KKP & AJE-04',
    title: 'Kertas Kerja Audit TRX-106 & Usulan AJE-04',
    org: 'KAP Kanaka & Rekan',
    sub: 'Uji Keterjadian & Posting (Occurrence & Summarization)',
    stamp: 'OVERSTATEMENT Rp 25 Jt',
    stampOk: false,
    headers: ['Sampel', 'Nilai Buku', 'Nilai Audit', 'Salah Saji', 'Usulan Jurnal Penyesuaian (AJE-04)'],
    rows: [['TRX-106', 'Rp 50.000.000', 'Rp 25.000.000', 'Rp 25.000.000', '(Dr.) Penjualan Rp25 Jt / (Cr.) Piutang Usaha Rp25 Jt']],
    note: 'Tickmark (✗): Eliminasi baris jurnal duplikat SJ-1206 sebesar Rp25.000.000.',
    noteOk: false,
  },
  bkm_lapping: {
    tab: '1. Jurnal Kas (CRJ)',
    title: 'Jurnal Penerimaan Kas (BKM-8801 s.d. BKM-8805)',
    org: 'PT Medika Prima Farma — Loket Kasir Zona 3',
    sub: 'Pencatatan Pelunasan Piutang Desember 2023',
    stamp: 'INDIKASI LAPPING & SKIMMING',
    stampOk: false,
    headers: ['No. BKM', 'Tanggal', 'Pelanggan Dikreditkan', 'Kas/Bank (D)', 'Piutang (K)', 'Evaluasi'],
    rows: [
      ['BKM-8801', '20/12/23', 'RS Sehat Sentosa', 'Rp 80.000.000', 'Rp 80.000.000', 'Valid'],
      ['BKM-8802', '30/12/23', 'Apotek Medika Sejahtera', 'Rp 50.000.000', 'Rp 50.000.000', 'Valid'],
      ['BKM-8803', '18/12/23', 'Apotek Sejahtera', 'Rp 20.000.000', 'Rp 20.000.000', 'Lapping (Uang Klinik Sehat)'],
      ['BKM-8804', '30/12/23', 'Klinik Sehat', 'Rp 20.000.000', 'Rp 20.000.000', 'Lapping (Dana RS Mitra)'],
      ['BKM-8805', '30/12/23', 'RS Mitra Mulia', 'Rp 5.000.000', 'Rp 5.000.000', 'Dicatat sebagian (Rp20 Jt digelapkan)'],
    ],
    note: 'Kasir menunda dan mengalihkan pengkreditan pelunasan piutang antar-pelanggan ("gali lubang tutup lubang").',
    noteOk: false,
  },
  rek_koran_bca: {
    tab: '2. Rekening Koran BCA',
    title: 'Kutipan Mutasi Rekening Koran Bank BCA (No. Rek: 882-0192-881)',
    org: 'PT Bank Central Asia Tbk — Bukti Pihak Ketiga Independen',
    sub: 'Periode Desember 2023',
    stamp: 'BUKTI INDEPENDEN SA 500',
    stampOk: true,
    headers: ['Tgl Efektif', 'No. Ref Bank', 'Uraian Mutasi Kredit', 'Nominal Bank', 'Kesesuaian BKM'],
    rows: [
      ['20/12/2023', 'TRF-BCA-99120', 'TRF CR RS SEHAT SENTOSA', 'Rp 80.000.000', 'Cocok BKM-8801'],
      ['30/12/2023', 'TRF-MDR-44102', 'TRF CR APT MEDIKA SEJAHTERA', 'Rp 50.000.000', 'Cocok BKM-8802'],
      ['18/12/2023', 'CLR-CHK-11029', 'SETORAN CEK KLINIK SEHAT', 'Rp 20.000.000', 'Dikreditkan ke Apotek S.!'],
      ['30/12/2023', 'TRF-BCA-99411', 'TRF CR RS MITRA MULIA', 'Rp 25.000.000', 'Hanya dicatat Rp5.000.000!'],
    ],
    note: 'Rekening Koran membuktikan bahwa transfer masuk RS Mitra Mulia sebenarnya Rp25.000.000, bukan Rp5.000.000 seperti pada BKM-8805.',
    noteOk: false,
  },
  kkp_lapping: {
    tab: '3. KKP Lapping',
    title: 'Kertas Kerja Pengujian Kas & Piutang — Skema Lapping',
    org: 'KAP Kanaka & Rekan',
    sub: 'Audit Forensik Penerimaan Kas',
    stamp: 'ESKALASI KONFIRMASI POSITIF',
    stampOk: false,
    headers: ['Mekanisme Fraud', 'Tanggal', 'Sumber Dana Asli', 'Akun Dikreditkan', 'Dampak'],
    rows: [
      ['Lapping Tahap 1', '18/12/23', 'Klinik Sehat (Rp20 Jt)', 'Apotek Sejahtera', 'Piutang Apotek S. turun fiktif'],
      ['Lapping Tahap 2', '30/12/23', 'RS Mitra Mulia (Rp20 Jt)', 'Klinik Sehat', 'Menutup kekurangan Klinik Sehat'],
      ['Skimming Kas', '30/12/23', 'RS Mitra Mulia (Rp25 Jt)', 'RS Mitra Mulia (Rp5 Jt)', 'Selisih Rp20 Jt tidak masuk CRJ'],
    ],
    note: 'Sesuai Arens Bab 16, auditor memperluas konfirmasi positif piutang usaha secara langsung ke seluruh pelanggan terdampak.',
    noteOk: false,
  },
  kkp_summary: {
    tab: '1. Simpulan KKP',
    title: 'Ikhtisar Kertas Kerja Pemeriksaan Siklus Penjualan (KAP Kanaka & Rekan)',
    org: 'KAP Kanaka & Rekan — Audit Workpapers',
    sub: 'PT Medika Prima Farma · Tahun Buku 31 Desember 2023',
    stamp: 'CONTROL RISK: TINGGI',
    stampOk: false,
    headers: ['Komponen', 'Keterangan', 'Nilai / Status'],
    rows: [
      ['Arah Siklus Akuntansi', 'Dokumen Sumber -> Jurnal -> Buku Besar -> Laporan Keuangan', 'Forward Tracking'],
      ['Arah Siklus Audit (Keterjadian)', 'Laporan Keuangan & Jurnal -> Dokumen Sumber & Fisik', 'Backward Vouching'],
      ['Arah Siklus Audit (Kelengkapan)', 'Dokumen Pengiriman (BOL) -> Jurnal Penjualan', 'Forward Tracing'],
      ['Dampak Moneter Bersih', 'Penjualan & Piutang Usaha Lebih Catat (Overstated)', 'Rp 139.000.000'],
      ['Penilaian Control Risk', 'Bypass plafon ERP + Lapping Kas + Bill & Hold', 'TINGGI (High)'],
    ],
    note: 'Seluruh usulan AJE-01 s.d. AJE-04 bersifat material terhadap Laba Sebelum Pajak PT Medika Prima Farma.',
    noteOk: false,
  },
  tb_unaudited: {
    tab: '2. Neraca Saldo',
    title: 'Neraca Saldo Terkait Siklus Penjualan (31/12/2023)',
    org: 'PT Medika Prima Farma',
    sub: 'Rekonsiliasi Buku Besar & Kertas Kerja Audit',
    stamp: 'TIE-IN MATCH',
    stampOk: true,
    headers: ['No. Akun', 'Nama Akun Buku Besar', 'Debit (Rp)', 'Kredit (Rp)', 'Ref KKP'],
    rows: [
      ['1-1100', 'Kas dan Setara Kas (BCA & Mandiri)', '365.000.000', '-', 'GL-1100/CRJ'],
      ['1-1200', 'Piutang Usaha (Trade AR)', '1.095.000.000', '-', 'GL-1200/AR-SUB'],
      ['1-1250', 'Cadangan Penurunan Nilai Piutang', '-', '48.000.000', 'Memo CKPN'],
      ['4-1100', 'Penjualan Barang Dagang', '-', '3.670.000.000', 'GL-4100/SJ'],
      ['4-1200', 'Retur & Potongan Penjualan', '35.000.000', '-', 'CM-Log'],
      ['5-1000', 'Beban Pokok Penjualan (HPP)', '2.450.000.000', '-', 'Inventory-Tie'],
    ],
    note: 'Total Neraca Saldo terkait siklus tercatat Debit Rp 3.945.000.000 dan Kredit Rp 3.718.000.000 sebelum usulan AJE.',
    noteOk: true,
  },
  aje_schedule: {
    tab: '3. Daftar AJE-01..04',
    title: 'Ringkasan Usulan Jurnal Penyesuaian Audit (AJE) per 31/12/2023',
    org: 'KAP Kanaka & Rekan',
    sub: 'Rekomendasi Koreksi Wajib',
    stamp: 'NET OVERSTATEMENT Rp 139 Jt',
    stampOk: false,
    headers: ['Kode AJE', 'Ref Sampel', 'Akun Debit', 'Akun Kredit', 'Nominal (Rp)'],
    rows: [
      ['AJE-01', 'TRX-103', 'Penjualan (4-1100)', 'Piutang Usaha (1-1200)', '150.000.000'],
      ['AJE-02', 'TRX-104', 'Penjualan (4-1100)', 'Piutang Usaha (1-1200)', '24.000.000'],
      ['AJE-03', 'TRX-105', 'Piutang Usaha (1-1200)', 'Penjualan (4-1100)', '60.000.000'],
      ['AJE-04', 'TRX-106', 'Penjualan (4-1100)', 'Piutang Usaha (1-1200)', '25.000.000'],
    ],
    note: 'Dampak Bersih: Penjualan turun Rp139.000.000 dan Piutang Usaha turun Rp139.000.000.',
    noteOk: false,
  },
};

// Solid AABB colliders aligned with walls (leaving clear doorways!) and furniture
export const COLLIDERS: ColliderBox[] = [
  // Center vertical divider (x = 0) with doorway gaps at z in [-5.3, -2.1] and [2.1, 5.3]
  { x0: -0.18, x1: 0.18, z0: -7.9, z1: -5.3 },
  { x0: -0.18, x1: 0.18, z0: -2.1, z1: 2.1 },
  { x0: -0.18, x1: 0.18, z0: 5.3, z1: 7.9 },
  // Center horizontal divider (z = 0) with doorway gaps at x in [-7.1, -4.8] and [4.1, 8.1]
  { x0: -10.9, x1: -7.1, z0: -0.18, z1: 0.18 },
  { x0: -4.8, x1: 0.0, z0: -0.18, z1: 0.18 },
  { x0: 0.0, x1: 4.1, z0: -0.18, z1: 0.18 },
  { x0: 8.1, x1: 10.9, z0: -0.18, z1: 0.18 },
  // Loading dock wall with open bay z in [-5.4, -2.1]
  { x0: 7.3, x1: 7.6, z0: -7.8, z1: -5.4 },
  { x0: 7.3, x1: 7.6, z0: -2.1, z1: 0.0 },
  // Zona 1 furniture
  { x0: -7.55, x1: -4.05, z0: -5.4, z1: -3.8 }, // Sales desk
  { x0: -9.2, x1: -8.1, z0: -6.8, z1: -5.8 }, // Filing cabinet
  // Zona 2 furniture
  { x0: 1.8, x1: 5.8, z0: -7.0, z1: -5.8 }, // Steel pallet rack
  { x0: 1.65, x1: 3.55, z0: -4.65, z1: -3.15 }, // Peti USG TRX-103
  { x0: 4.95, x1: 6.65, z0: -4.25, z1: -2.75 }, // Palet Paracetamol TRX-104
  { x0: 8.15, x1: 10.35, z0: -4.85, z1: -0.35 }, // Truk Indah Logistik TRX-105
  // Zona 3 furniture
  { x0: -8.25, x1: -5.35, z0: 2.05, z1: 3.55 }, // Billing desk TRX-106
  { x0: -4.15, x1: -1.05, z0: 3.85, z1: 5.05 }, // Cashier counter
  { x0: -4.7, x1: -3.4, z0: 2.15, z1: 3.35 }, // Heavy Safe
  // Zona 4 furniture
  { x0: 2.6, x1: 6.2, z0: 2.85, z1: 4.75 }, // Auditor desk
  { x0: 5.9, x1: 9.0, z0: 1.9, z1: 2.35 }, // AJE Whiteboard
];

export const CAMERA_PRESETS: Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [21.5, 18.2, 21.5], target: [0.0, 0.8, 0.0] },
  z1: { pos: [-14.2, 11.2, 6.0], target: [-5.5, 1.0, -4.2] },
  z2: { pos: [15.5, 11.8, 7.6], target: [5.4, 1.2, -3.2] },
  z3: { pos: [-13.6, 10.6, 14.2], target: [-4.8, 1.0, 3.8] },
  z4: { pos: [14.2, 10.8, 13.6], target: [5.0, 1.1, 3.5] },
};

export function formatRp(val: number): string {
  const abs = Math.abs(Math.round(val));
  const str = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (val < 0 ? '-Rp ' : 'Rp ') + str;
}

export function formatJuta(val: number): string {
  const j = val / 1_000_000;
  return (j < 0 ? '-' : '') + Math.abs(j).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' Jt';
}
