export type ZoneId = 'campus' | 'sales' | 'warehouse' | 'qa' | 'accounting';

export type NpcId = 'rina' | 'budi' | 'hendra' | 'siti';

export type EvidenceId =
  | 'ev_chiller_log'
  | 'ev_consignment_tag'
  | 'ev_do_7704'
  | 'ev_sales_contract'
  | 'ev_sop_qa'
  | 'ev_return_history';

export type CleanSkuInspectionId =
  | 'sku_003_cef'
  | 'sku_004_infus'
  | 'sku_005_vita'
  | 'sku_006_insulin';

export type InspectableObjectId = EvidenceId | CleanSkuInspectionId;

export type FindingCaseId = 'case_a' | 'case_b' | 'case_c' | 'case_d';

export type NpcInsightId =
  | 'insight_rina_cutoff_rebate'
  | 'insight_budi_chiller_confess'
  | 'insight_budi_consignment'
  | 'insight_hendra_nrv_zero'
  | 'insight_siti_return_ap';

export interface TrialBalanceRow {
  code: string;
  name: string;
  debit: number;
  credit: number;
  category: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
}

export interface InventorySku {
  sku: string;
  name: string;
  batch: string;
  category: string;
  location: string;
  qty: number | null;
  unit: string;
  unitCost: number | null;
  bookValue: number;
  expiryDate: string;
  erpStatus: string;
  physicalTemp?: string;
  physicalObservation: string;
  auditCondition: 'clean' | 'anomaly';
  linkedObjectId?: InspectableObjectId;
}

export interface SalesTransaction {
  soNo: string;
  invoiceNo: string;
  doNo: string;
  customer: string;
  terms: 'FOB Shipping Point' | 'FOB Destination';
  invoiceDate: string;
  warehouseOutDate: string;
  receivedDate: string;
  salesAmount: number;
  cogsAmount: number;
  isFlagged?: boolean;
}

export interface GrnTransaction {
  grnNo: string;
  poOrContract: string;
  supplier: string;
  sku: string;
  qtyText: string;
  recordedValue: number;
  sourceDocNote: string;
  isFlagged?: boolean;
}

export interface ApSupplierCard {
  supplierCode: string;
  supplierName: string;
  referenceDoc: string;
  goodsReceivedValue: number;
  supplierInvoiceValue: number;
  paymentStatus: string;
  auditNote: string;
}

export interface ZoneInfo {
  id: ZoneId;
  code: string;
  name: string;
  floor: string;
  description: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  playerSpawn: [number, number, number];
  accentColor: string;
}

export interface NpcProfile {
  id: NpcId;
  name: string;
  role: string;
  zoneId: ZoneId;
  badgeColor: string;
  initials: string;
  personality: string;
  biasNote: string;
  greeting: string;
  suggestedQuestions: string[];
  position: [number, number, number];
  rotationY: number;
}

export interface EvidenceArtifact {
  id: EvidenceId;
  title: string;
  shortLabel: string;
  zoneId: ZoneId;
  relatedCase: FindingCaseId;
  sourceObjectLabel: string;
  summary: string;
  keyFact: string;
  psakRef: string;
  objectPosition: [number, number, number];
}

export interface CleanSkuInspection {
  id: CleanSkuInspectionId;
  sku: string;
  title: string;
  shortLabel: string;
  zoneId: ZoneId;
  sourceObjectLabel: string;
  batch: string;
  qtyText: string;
  bookValue: number;
  expiryDate: string;
  tempReading: string;
  summary: string;
  auditConclusion: string;
}

export interface JournalLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

export interface CaseBlueprint {
  id: FindingCaseId;
  code: string;
  title: string;
  psak: string;
  assertion: string;
  description: string;
  expectedNetImpact: string;
  idealEntries: JournalLine[];
}

export const COMPANY_INFO = {
  entityName: 'PT Medika Prima Farma (MPF)',
  businessType: 'Pedagang Besar Farmasi (PBF) & Distributor Alat Kesehatan',
  fiscalYear: '1 Januari – 31 Desember 2023',
  fieldworkDate: 'Januari 2024',
  auditorFirm: 'KAP Hendra, Wijaya & Rekan',
  erpName: 'PharmaFlow ERP v4.2',
  overallMateriality: 1_850_000_000,
  performanceMateriality: 1_387_500_000,
  totalUnadjustedAssets: 120_000_000_000,
};

export const ACCOUNTING_POLICIES = [
  {
    title: 'Pencatatan Persediaan (PSAK 14)',
    detail: 'Sistem Perpetual dengan metode arus biaya FIFO / FEFO (First-Expired, First-Out).',
  },
  {
    title: 'Penilaian Persediaan (LCNRV)',
    detail:
      'Diukur pada mana yang lebih rendah antara biaya perolehan dan Nilai Realisasi Neto (Lower of Cost and Net Realizable Value).',
  },
  {
    title: 'Pengakuan Pendapatan (PSAK 72)',
    detail:
      'Diakui pada satu titik waktu (point in time) saat pengendalian barang berpindah ke pelanggan sesuai syarat pengiriman (FOB Shipping Point atau FOB Destination), dikurangi estimasi imbalan variabel (rabat volume & liabilitas retur).',
  },
  {
    title: 'Materialitas Audit (SA 320)',
    detail:
      'Overall Materiality = Rp 1.850.000.000 (1% dari Pendapatan Rp 185 Miliar) | Performance Materiality = Rp 1.387.500.000 (75% dari OM).',
  },
];

export const CHART_OF_ACCOUNTS: { code: string; name: string }[] = [
  { code: '1110', name: 'Kas dan Setara Kas' },
  { code: '1120', name: 'Piutang Usaha (Accounts Receivable)' },
  { code: '1130', name: 'Cadangan Kerugian Penurunan Nilai Piutang' },
  { code: '1140', name: 'Persediaan Barang Dagang (Inventory)' },
  { code: '1145', name: 'Aset Hak Pemulihan Persediaan (Right to Recover Asset)' },
  { code: '1150', name: 'Beban Dibayar di Muka' },
  { code: '1210', name: 'Aset Tetap (Neto)' },
  { code: '2110', name: 'Utang Usaha (Accounts Payable)' },
  { code: '2120', name: 'Liabilitas Pengembalian Dana (Refund Liability)' },
  { code: '2130', name: 'Liabilitas Rabat Pelanggan (Volume Rebate Liability)' },
  { code: '3100', name: 'Modal Saham & Saldo Laba' },
  { code: '4100', name: 'Pendapatan Usaha (Sales Revenue)' },
  { code: '4110', name: 'Retur & Potongan Penjualan' },
  { code: '5100', name: 'Beban Pokok Penjualan (COGS)' },
  { code: '6100', name: 'Beban Operasional & Administrasi' },
];

export const UNADJUSTED_TRIAL_BALANCE: TrialBalanceRow[] = [
  { code: '1110', name: 'Kas dan Setara Kas', debit: 14_200_000_000, credit: 0, category: 'asset' },
  { code: '1120', name: 'Piutang Usaha (Accounts Receivable)', debit: 28_400_000_000, credit: 0, category: 'asset' },
  { code: '1130', name: 'Cadangan Kerugian Penurunan Nilai Piutang', debit: 0, credit: 650_000_000, category: 'asset' },
  { code: '1140', name: 'Persediaan Barang Dagang (Inventory)', debit: 42_500_000_000, credit: 0, category: 'asset' },
  { code: '1145', name: 'Aset Hak Pemulihan Persediaan (Right to Recover Asset)', debit: 0, credit: 0, category: 'asset' },
  { code: '1150', name: 'Beban Dibayar di Muka', debit: 1_550_000_000, credit: 0, category: 'asset' },
  { code: '1210', name: 'Aset Tetap (Neto)', debit: 34_000_000_000, credit: 0, category: 'asset' },
  { code: '2110', name: 'Utang Usaha (Accounts Payable)', debit: 0, credit: 22_800_000_000, category: 'liability' },
  { code: '2120', name: 'Liabilitas Pengembalian Dana (Refund Liability)', debit: 0, credit: 0, category: 'liability' },
  { code: '2130', name: 'Liabilitas Rabat Pelanggan (Volume Rebate Liability)', debit: 0, credit: 0, category: 'liability' },
  { code: '3100', name: 'Modal Saham & Saldo Laba', debit: 0, credit: 57_200_000_000, category: 'equity' },
  { code: '4100', name: 'Pendapatan Usaha (Sales Revenue)', debit: 0, credit: 185_000_000_000, category: 'revenue' },
  { code: '4110', name: 'Retur & Potongan Penjualan', debit: 1_200_000_000, credit: 0, category: 'revenue' },
  { code: '5100', name: 'Beban Pokok Penjualan (COGS)', debit: 129_500_000_000, credit: 0, category: 'expense' },
  { code: '6100', name: 'Beban Operasional & Administrasi', debit: 14_300_000_000, credit: 0, category: 'expense' },
];

export const INVENTORY_SUBLEDGER: InventorySku[] = [
  {
    sku: 'SKU-001',
    name: 'Vaksin Influenza Quadrivalent',
    batch: 'Batch #VX-882',
    category: 'Cold Chain (2°C–8°C) – Chiller Room A',
    location: 'Gudang Utama - Chiller A',
    qty: 1200,
    unit: 'vial',
    unitCost: 450_000,
    bookValue: 540_000_000,
    expiryDate: '15 Okt 2024',
    erpStatus: 'Released',
    physicalTemp: '19°C (Deviasi 22 Des, 14 jam)',
    physicalObservation: 'Terpapar suhu 19°C selama 14 jam pada 22 Des 2023. Wajib dimusnahkan (NRV Rp 0).',
    auditCondition: 'anomaly',
    linkedObjectId: 'ev_chiller_log',
  },
  {
    sku: 'SKU-002',
    name: 'OncoMab 100mg (Imunoterapi)',
    batch: 'Batch #ONC-19',
    category: 'Obat Ethical – Rak Terkunci E-02',
    location: 'Gudang Utama - Rak E-02',
    qty: 500,
    unit: 'boks',
    unitCost: 1_700_000,
    bookValue: 850_000_000,
    expiryDate: '20 Des 2024',
    erpStatus: 'Released',
    physicalTemp: '21,5°C (Normal)',
    physicalObservation: 'Berstiker kuning CONSIGNMENT STOCK milik PT BioPharma Global (KTR-KONS-09).',
    auditCondition: 'anomaly',
    linkedObjectId: 'ev_consignment_tag',
  },
  {
    sku: 'SKU-003',
    name: 'Ceftriaxone 1g Injeksi',
    batch: 'Batch #CEF-404',
    category: 'Obat Ethical – Rak E-05',
    location: 'Gudang Utama - Rak E-05',
    qty: 15000,
    unit: 'vial',
    unitCost: 35_000,
    bookValue: 525_000_000,
    expiryDate: '30 Nov 2024',
    erpStatus: 'Released',
    physicalTemp: '22,0°C (Normal)',
    physicalObservation: 'Hitungan fisik cocok 15.000 vial; kemasan utuh, sesuai PO-23-1102 & GRN-23-4410.',
    auditCondition: 'clean',
    linkedObjectId: 'sku_003_cef',
  },
  {
    sku: 'SKU-004',
    name: 'Infus Set & Syringe Steril Pack',
    batch: 'Batch #ALK-77',
    category: 'Alat Kesehatan – Zona Kering K-01',
    location: 'Gudang Utama - K-01',
    qty: 20000,
    unit: 'set',
    unitCost: 22_000,
    bookValue: 440_000_000,
    expiryDate: '10 Mei 2026',
    erpStatus: 'Released',
    physicalTemp: '24,0°C / RH 48% (Normal)',
    physicalObservation: '20.000 set steril lengkap di palet kering K-01, ED panjang Mei 2026.',
    auditCondition: 'clean',
    linkedObjectId: 'sku_004_infus',
  },
  {
    sku: 'SKU-005',
    name: 'Vitaplex-C 500mg Strip',
    batch: 'Batch #OTC-112',
    category: 'Obat Bebas (OTC) – Rak R-10',
    location: 'Gudang Utama - R-10',
    qty: 80000,
    unit: 'boks',
    unitCost: 28_000,
    bookValue: 2_240_000_000,
    expiryDate: '12 Agu 2024',
    erpStatus: 'Released',
    physicalTemp: '23,5°C (Normal)',
    physicalObservation: '80.000 boks OTC cocok secara fisik; fast-moving untuk jaringan Apotek Sehat Sentosa.',
    auditCondition: 'clean',
    linkedObjectId: 'sku_005_vita',
  },
  {
    sku: 'SKU-006',
    name: 'Insulin Glargine Pen',
    batch: 'Batch #INS-309',
    category: 'Cold Chain (2°C–8°C) – Chiller Room B',
    location: 'Gudang Utama - Chiller B',
    qty: 4000,
    unit: 'pen',
    unitCost: 185_000,
    bookValue: 740_000_000,
    expiryDate: '18 Jan 2025',
    erpStatus: 'Released',
    physicalTemp: '4,2°C (Stabil 24/7)',
    physicalObservation: 'Backup UPS/Chiller B berfungsi normal saat 22 Des; 4.000 pen kondisi prima.',
    auditCondition: 'clean',
    linkedObjectId: 'sku_006_insulin',
  },
  {
    sku: 'SKU-999',
    name: 'Agregat Persediaan Reguler Lainnya (240 SKU)',
    batch: 'Various',
    category: 'Gudang Utama',
    location: 'Rak Reguler',
    qty: null,
    unit: '-',
    unitCost: null,
    bookValue: 37_165_000_000,
    expiryDate: 'Various',
    erpStatus: 'Released',
    physicalObservation: 'Sampling uji petik 240 SKU reguler tidak menunjukkan selisih material.',
    auditCondition: 'clean',
  },
];

export const SALES_TRANSACTIONS: SalesTransaction[] = [
  {
    soNo: 'SO-23-9938',
    invoiceNo: 'INV-23-8810',
    doNo: 'DO-23-7701',
    customer: 'RS Medistra Jaya',
    terms: 'FOB Shipping Point',
    invoiceDate: '29 Des 2023',
    warehouseOutDate: '29 Des 2023',
    receivedDate: '30 Des 2023',
    salesAmount: 820_000_000,
    cogsAmount: 574_000_000,
  },
  {
    soNo: 'SO-23-9939',
    invoiceNo: 'INV-23-8811',
    doNo: 'DO-23-7702',
    customer: 'Klinik Pratama Sehat',
    terms: 'FOB Shipping Point',
    invoiceDate: '30 Des 2023',
    warehouseOutDate: '30 Des 2023',
    receivedDate: '02 Jan 2024',
    salesAmount: 410_000_000,
    cogsAmount: 287_000_000,
  },
  {
    soNo: 'SO-23-9940',
    invoiceNo: 'INV-23-8812',
    doNo: 'DO-23-7703',
    customer: 'RSUP Dr. Kariadi',
    terms: 'FOB Destination',
    invoiceDate: '31 Des 2023',
    warehouseOutDate: '30 Des 2023',
    receivedDate: '31 Des 2023 (14.30)',
    salesAmount: 950_000_000,
    cogsAmount: 665_000_000,
  },
  {
    soNo: 'SO-23-9941',
    invoiceNo: 'INV-23-8813',
    doNo: 'DO-23-7704',
    customer: 'RSUD Harapan Bangsa',
    terms: 'FOB Destination',
    invoiceDate: '31 Des 2023',
    warehouseOutDate: '30 Des 2023 (21.00)',
    receivedDate: '02 Jan 2024 (09.15)',
    salesAmount: 1_650_000_000,
    cogsAmount: 1_155_000_000,
    isFlagged: true,
  },
  {
    soNo: 'SO-24-0001',
    invoiceNo: 'INV-24-0001',
    doNo: 'DO-24-0001',
    customer: 'Apotek Kimia Farma 12',
    terms: 'FOB Destination',
    invoiceDate: '03 Jan 2024',
    warehouseOutDate: '03 Jan 2024',
    receivedDate: '03 Jan 2024',
    salesAmount: 320_000_000,
    cogsAmount: 224_000_000,
  },
];

export const SPECIAL_CONTRACT_ASS = {
  customer: 'Jaringan Apotek Sehat Sentosa (50 cabang ritel)',
  contractNo: 'KTR-SLS-2023/ASS-01',
  totalSales2023: 11_200_000_000,
  cogsRatio: 0.7,
  totalCogs2023: 7_840_000_000,
  rebateThreshold: 10_000_000_000,
  rebateRate: 0.04,
  historicalReturnRate: 0.08,
  clientRecordedRebateLiability: 0,
  clientRecordedRefundLiability: 0,
};

export const GRN_TRANSACTIONS: GrnTransaction[] = [
  {
    grnNo: 'GRN-23-4410',
    poOrContract: 'PO-23-1102',
    supplier: 'PT Kalbe Farma Tbk',
    sku: 'SKU-003 (Ceftriaxone 1g)',
    qtyText: '5.000 vial',
    recordedValue: 175_000_000,
    sourceDocNote: 'Faktur pajak & PO resmi lengkap',
  },
  {
    grnNo: 'GRN-23-4411',
    poOrContract: 'KTR-KONS-09',
    supplier: 'PT BioPharma Global',
    sku: 'SKU-002 (OncoMab 100mg)',
    qtyText: '500 boks',
    recordedValue: 850_000_000,
    sourceDocNote: 'Surat Jalan bertuliskan "Barang Titipan Konsinyasi - Tidak Untuk Ditagih Sebelum Terjual"',
    isFlagged: true,
  },
];

export const AP_SUPPLIER_CARDS: ApSupplierCard[] = [
  {
    supplierCode: 'SUP-011',
    supplierName: 'PT Kalbe Farma Tbk',
    referenceDoc: 'PO-23-1102 / GRN-23-4410',
    goodsReceivedValue: 175_000_000,
    supplierInvoiceValue: 175_000_000,
    paymentStatus: 'Faktur Pajak & Tagihan Cocok (Jatuh Tempo 30 Hari)',
    auditNote: 'Wajar (Clean) — Kewajiban sah atas pembelian SKU-003.',
  },
  {
    supplierCode: 'SUP-029',
    supplierName: 'PT BioPharma Global',
    referenceDoc: 'KTR-KONS-09 / GRN-23-4411',
    goodsReceivedValue: 850_000_000,
    supplierInvoiceValue: 0,
    paymentStatus: 'TIDAK ADA TAGIHAN / FAKTUR PAJAK',
    auditNote: 'Konfirmasi Siti Aminah: Barang titipan konsinyasi, belum menjadi utang usaha MPF.',
  },
  {
    supplierCode: 'SUP-999',
    supplierName: 'Pemasok Farmasi & Alkes Reguler Lainnya (48 Vendor)',
    referenceDoc: 'Saldo Akumulasi AP Reguler',
    goodsReceivedValue: 21_775_000_000,
    supplierInvoiceValue: 21_775_000_000,
    paymentStatus: 'Cocok dengan Konfirmasi Eksternal & Rekening Koran',
    auditNote: 'Wajar (Clean). Total Utang Usaha Unadjusted = Rp 22.800.000.000.',
  },
];

export const ZONES: ZoneInfo[] = [
  {
    id: 'campus',
    code: 'OVERVIEW',
    name: 'Kampus PT Medika Prima Farma',
    floor: 'GeminIsland 3D',
    description: 'Tinjauan menyeluruh kompleks kantor pusat, loading dock & gudang farmasi PT MPF.',
    cameraPos: [21, 18, 25],
    cameraTarget: [0, 1.5, 0],
    playerSpawn: [0, 0, 7.5],
    accentColor: '#38bdf8',
  },
  {
    id: 'sales',
    code: 'ZONA 1',
    name: 'Sales & Credit Control',
    floor: 'Lantai 1 – Sayap Barat',
    description: 'Divisi Penjualan, Terminal Order Management ERP, dan arsip kontrak pelanggan utama.',
    cameraPos: [-12.0, 6.4, 9.0],
    cameraTarget: [-8.2, 1.2, 1.0],
    playerSpawn: [-7.2, 0, 4.0],
    accentColor: '#f59e0b',
  },
  {
    id: 'warehouse',
    code: 'ZONA 2',
    name: 'Warehouse & Cold Chain',
    floor: 'Gedung Gudang Utama',
    description: 'Chiller Room A & B, Rak E-02, E-05, K-01, R-10, Loading Dock & arsip fisik DO.',
    cameraPos: [12.5, 9.2, 13.5],
    cameraTarget: [7.0, 1.5, 1.5],
    playerSpawn: [3.8, 0, 5.2],
    accentColor: '#10b981',
  },
  {
    id: 'qa',
    code: 'ZONA 3',
    name: 'Quality Assurance (QA Lab)',
    floor: 'Lantai 2 – Laboratorium Mutu',
    description: 'Laboratorium Apoteker Penanggung Jawab, SOP-QA-014 CDOB, dan Terminal Status Mutu ERP.',
    cameraPos: [-11.5, 9.8, -1.0],
    cameraTarget: [-7.6, 4.5, -5.8],
    playerSpawn: [-5.4, 3.4, -4.1],
    accentColor: '#6366f1',
  },
  {
    id: 'accounting',
    code: 'ZONA 4',
    name: 'Billing, Accounting & Finance',
    floor: 'Lantai 2 – Sayap Timur',
    description: 'Departemen Akuntansi, General Ledger, data historis retur 2020–2023, dan kartu utang pemasok.',
    cameraPos: [11.5, 9.8, -1.0],
    cameraTarget: [7.6, 4.5, -5.8],
    playerSpawn: [5.4, 3.4, -4.1],
    accentColor: '#ec4899',
  },
];

export const NPCS: NpcProfile[] = [
  {
    id: 'rina',
    name: 'Rina Kartika',
    role: 'Sales & Marketing Manager',
    zoneId: 'sales',
    badgeColor: '#f59e0b',
    initials: 'RK',
    personality: 'Ambisius, berorientasi target Kuartal IV, agak defensif terkait kebijakan penjualan agresif.',
    biasNote: 'Cenderung menonjolkan pencapaian omzet Q4 dan meremehkan keterlambatan administrasi kontrak.',
    greeting:
      'Selamat pagi, Auditor dari KAP Hendra, Wijaya & Rekan. Saya Rina Kartika, Sales Manager PT MPF. Penjualan kami di Kuartal IV 2023 sangat kuat hingga menembus Rp 185 Miliar. Ada dokumen penjualan yang ingin Anda konfirmasi?',
    suggestedQuestions: [
      'Bagaimana syarat pengiriman untuk tender RSUD Harapan Bangsa (SO-23-9941)?',
      'Apakah ada perjanjian rabat volume atau hak retur khusus dengan Apotek Sehat Sentosa?',
      'Mengapa dokumen adendum kontrak KTR-SLS-2023/ASS-01 belum tercatat di bagian Akuntansi?',
    ],
    position: [-9.2, 0, 1.8],
    rotationY: 0.7,
  },
  {
    id: 'budi',
    name: 'Budi Santoso',
    role: 'Warehouse Supervisor',
    zoneId: 'warehouse',
    badgeColor: '#10b981',
    initials: 'BS',
    personality: 'Praktis, protektif terhadap tunjangan KPI tim gudang, awalnya menyangkal kelalaian operasional.',
    biasNote: 'Menutup-nutupi insiden Chiller Room A kecuali dihadapkan langsung dengan bukti log suhu digital.',
    greeting:
      'Halo Pak/Bu Auditor. Saya Budi, pengawas Gudang Utama PT MPF. Semua rak (Chiller A & B, Rak E-02, E-05, K-01, R-10) sudah kami rapikan untuk stock opname. Silakan cek saja, kondisi gudang kami normal dan aman.',
    suggestedQuestions: [
      'Apakah selama Desember 2023 pernah terjadi gangguan listrik atau suhu di Chiller Room A?',
      'Mengapa terdapat stiker kuning bertuliskan Consignment Stock pada 500 boks OncoMab di Rak E-02?',
      'Boleh saya lihat arsip fisik Surat Jalan DO-23-7704 untuk pengiriman ke RSUD Harapan Bangsa?',
    ],
    position: [4.2, 0, 1.6],
    rotationY: -0.5,
  },
  {
    id: 'hendra',
    name: 'apt. Dr. Hendra Wijaya',
    role: 'Apoteker Penanggung Jawab / QA Manager',
    zoneId: 'qa',
    badgeColor: '#6366f1',
    initials: 'HW',
    personality: 'Teliti, patuh regulasi BPOM & CDOB, sangat kooperatif bila ditunjukkan bukti teknis.',
    biasNote: 'Belum menerima laporan insiden cold chain dari gudang sehingga status ERP masih Released.',
    greeting:
      'Salam sejawat, silakan masuk ke Lab QA. Saya Dr. Hendra Wijaya. Sebagai Apoteker Penanggung Jawab, saya memastikan seluruh rilis produk mematuhi CDOB dan SOP-QA-014. Apa yang ingin Anda klarifikasi?',
    suggestedQuestions: [
      'Sesuai SOP-QA-014, bagaimana status mutu vaksin jika Chiller Room A naik hingga 19°C selama 14 jam?',
      'Apakah tim QA pernah menerima laporan deviasi suhu Chiller Room A pada 22 Desember 2023?',
      'Berapa nilai realisasi neto (NRV) vaksin influenza yang rusak akibat kegagalan cold chain?',
    ],
    position: [-8.2, 3.4, -5.8],
    rotationY: 0.5,
  },
  {
    id: 'siti',
    name: 'Siti Aminah, S.E., Ak.',
    role: 'Accounting & Finance Manager',
    zoneId: 'accounting',
    badgeColor: '#ec4899',
    initials: 'SA',
    personality: 'Profesional, kooperatif, bersedia memproses usulan jurnal penyesuaian jika bukti dan PSAK kuat.',
    biasNote: 'Mengandalkan input ERP dari gudang & sales; belum menerima informasi retur/rabat maupun insiden gudang.',
    greeting:
      'Selamat datang di Departemen Accounting & Finance. Saya Siti Aminah. Neraca Saldo unadjusted per 31 Desember 2023 sudah siap di PharmaFlow ERP. Jika Anda menemukan selisih atau bukti koreksi PSAK, silakan sampaikan kepada saya.',
    suggestedQuestions: [
      'Berapa rata-rata tingkat retur historis jaringan Apotek Sehat Sentosa tahun 2020–2022?',
      'Apakah PT BioPharma Global sudah menagih faktur untuk 500 boks OncoMab senilai Rp 850 juta?',
      'Apakah manajemen bersedia mencatat jurnal penyesuaian audit sesuai PSAK 14 dan PSAK 72?',
    ],
    position: [8.0, 3.4, -5.8],
    rotationY: -0.5,
  },
];

export const EVIDENCE_ARTIFACTS: EvidenceArtifact[] = [
  {
    id: 'ev_chiller_log',
    title: 'Log Digital Chiller Room A (22 Des 2023) — SKU-001',
    shortLabel: 'Log Chiller A (19°C)',
    zoneId: 'warehouse',
    relatedCase: 'case_a',
    sourceObjectLabel: 'Panel Digital Chiller Room A',
    summary:
      'Sensor otomatis merekam lonjakan suhu Chiller Room A menjadi 19°C pada 22 Des 2023 pukul 01.00–15.00 WIB (14 jam) akibat genset gagal menyala saat pemadaman listrik.',
    keyFact: '1.200 vial Vaksin Influenza (SKU-001, Rp 540.000.000) terpapar suhu >8°C selama 14 jam.',
    psakRef: 'PSAK 14 (LCNRV: Biaya Rp 540 jt vs NRV Rp 0)',
    objectPosition: [9.8, 1.5, -1.6],
  },
  {
    id: 'ev_sop_qa',
    title: 'SOP-QA-014 Penanganan Cold Chain (BPOM/CDOB)',
    shortLabel: 'SOP-QA-014 Cold Chain',
    zoneId: 'qa',
    relatedCase: 'case_a',
    sourceObjectLabel: 'Terminal Status Mutu & Dokumen SOP-QA-014',
    summary:
      'Pedoman resmi QA menyatakan produk vaksin cold chain yang terpapar suhu di atas 8°C selama >4 jam mengalami denaturasi protein total, wajib dimusnahkan, dan bernilai jual Rp 0.',
    keyFact: 'Status ERP SKU-001 masih "Released" karena gudang tidak melapor ke QA.',
    psakRef: 'PSAK 14 Par. 28–34 (Penurunan Nilai ke NRV)',
    objectPosition: [-6.4, 4.3, -6.4],
  },
  {
    id: 'ev_do_7704',
    title: 'Fisik Surat Jalan DO-23-7704 (RSUD Harapan Bangsa)',
    shortLabel: 'Surat Jalan DO-23-7704',
    zoneId: 'warehouse',
    relatedCase: 'case_b',
    sourceObjectLabel: 'Meja Administrasi Gudang (Arsip DO)',
    summary:
      'Bukti fisik DO-23-7704 (SO-23-9941 / INV-23-8813) menunjukkan barang keluar gudang 30 Des 2023 pukul 21.00 WIB dan memiliki stempel penerimaan RSUD Harapan Bangsa tertanggal 2 Januari 2024 (09.15).',
    keyFact: 'Nilai Jual Rp 1.650.000.000 & HPP Rp 1.155.000.000 sudah dijurnal 31 Des 2023.',
    psakRef: 'PSAK 72 Par. 38 (Pengendalian FOB Destination)',
    objectPosition: [2.8, 1.0, 4.4],
  },
  {
    id: 'ev_sales_contract',
    title: 'Map Kontrak Pelanggan (KTR-SLS-2023/ASS-01 & Tender RSUD)',
    shortLabel: 'Kontrak ASS-01 & RSUD',
    zoneId: 'sales',
    relatedCase: 'case_c',
    sourceObjectLabel: 'Lemari Arsip & Map Kontrak Sales',
    summary:
      'Kontrak Apotek Sehat Sentosa (penjualan 2023 Rp 11,2 Miliar) memuat klausul rabat volume retroaktif 4% jika pembelian > Rp 10 Miliar, serta hak retur penuh maksimal 3 bulan sebelum ED. Juga mengonfirmasi syarat FOB Destination RSUD Harapan Bangsa.',
    keyFact: 'Rabat 4% = Rp 448.000.000; syarat > Rp 10 Miliar telah terpenuhi.',
    psakRef: 'PSAK 72 Par. 50–55 (Imbalan Variabel & Hak Retur)',
    objectPosition: [-7.5, 1.1, -0.6],
  },
  {
    id: 'ev_return_history',
    title: 'Data Historis Retur 2020–2023 & Kartu Utang Pemasok',
    shortLabel: 'Historis Retur 8% & AP',
    zoneId: 'accounting',
    relatedCase: 'case_c',
    sourceObjectLabel: 'Meja General Ledger & Arsip Accounting',
    summary:
      'Data historis 2020–2022 menunjukkan tingkat retur Apotek Sehat Sentosa konsisten sebesar 8% (produk retur masih dapat dijual ke distributor sekunder dengan nilai pemulihan penuh; rasio HPP 70%). Selain itu, belum ada tagihan dari PT BioPharma Global atas OncoMab.',
    keyFact: 'Estimasi Liabilitas Retur = Rp 896 jt; Aset Hak Pemulihan = Rp 627,2 jt.',
    psakRef: 'PSAK 72 Par. B20–B27 (Refund Liability & Right to Recover Asset)',
    objectPosition: [6.4, 4.3, -6.4],
  },
  {
    id: 'ev_consignment_tag',
    title: 'Stiker Konsinyasi Rak E-02 & Surat Jalan GRN-23-4411 — SKU-002',
    shortLabel: 'Label Konsinyasi OncoMab',
    zoneId: 'warehouse',
    relatedCase: 'case_d',
    sourceObjectLabel: 'Rak Terkunci E-02 (500 Boks OncoMab)',
    summary:
      '500 boks OncoMab 100mg (SKU-002, Rp 850.000.000) berstiker kuning "CONSIGNMENT STOCK – PROPERTY OF PT BIOPHARMA GLOBAL". Surat Jalan KTR-KONS-09 bertuliskan "Barang Titipan Konsinyasi - Tidak Untuk Ditagih Sebelum Terjual", namun salah diinput sebagai GRN pembelian.',
    keyFact: 'Persediaan & Utang Usaha tercatat lebih saji (overstated) Rp 850.000.000.',
    psakRef: 'Kerangka Konseptual / PSAK 14 (Asersi Rights & Obligations)',
    objectPosition: [9.8, 1.5, 2.3],
  },
];

export const CLEAN_SKU_INSPECTIONS: CleanSkuInspection[] = [
  {
    id: 'sku_006_insulin',
    sku: 'SKU-006',
    title: 'Stock Opname Chiller Room B — Insulin Glargine Pen',
    shortLabel: 'Chiller B (SKU-006)',
    zoneId: 'warehouse',
    sourceObjectLabel: 'Chiller Room B (4.000 Pen Insulin)',
    batch: 'Batch #INS-309',
    qtyText: '4.000 pen @ Rp 185.000',
    bookValue: 740_000_000,
    expiryDate: '18 Jan 2025',
    tempReading: '4,2°C (Stabil dalam rentang 2°C–8°C)',
    summary:
      'Chiller Room B menggunakan sistem cadangan UPS independen sehingga tidak terdampak pemadaman 22 Desember. Grafik log suhu menunjukkan kurva hijau stabil 4,0°C–4,5°C sepanjang Desember 2023.',
    auditConclusion: 'WAJAR (CLEAN) — Tidak diperlukan penyesuaian penurunan nilai untuk SKU-006.',
  },
  {
    id: 'sku_003_cef',
    sku: 'SKU-003',
    title: 'Stock Opname Rak E-05 — Ceftriaxone 1g Injeksi',
    shortLabel: 'Rak E-05 (SKU-003)',
    zoneId: 'warehouse',
    sourceObjectLabel: 'Rak Ethical E-05 (15.000 Vial)',
    batch: 'Batch #CEF-404',
    qtyText: '15.000 vial @ Rp 35.000',
    bookValue: 525_000_000,
    expiryDate: '30 Nov 2024',
    tempReading: '22,0°C (Ruang Ethical Terkontrol)',
    summary:
      'Perhitungan fisik 15.000 vial cocok dengan sub-ledger ERP. Penerimaan terakhir 5.000 vial (GRN-23-4410 dari PT Kalbe Farma Tbk senilai Rp 175 juta) didukung PO-23-1102 dan Faktur Pajak lengkap.',
    auditConclusion: 'WAJAR (CLEAN) — Asersi eksistensi, hak kepemilikan, dan penilaian terpenuhi.',
  },
  {
    id: 'sku_004_infus',
    sku: 'SKU-004',
    title: 'Stock Opname Zona Kering K-01 — Infus Set & Syringe Steril',
    shortLabel: 'Zona K-01 (SKU-004)',
    zoneId: 'warehouse',
    sourceObjectLabel: 'Zona Kering K-01 (20.000 Set)',
    batch: 'Batch #ALK-77',
    qtyText: '20.000 set @ Rp 22.000',
    bookValue: 440_000_000,
    expiryDate: '10 Mei 2026',
    tempReading: '24,0°C / RH 48% (Kering & Steril)',
    summary:
      'Seluruh 20.000 set alat kesehatan tersimpan rapi di palet kering bebas lembap dengan kemasan steril utuh dan tanggal kedaluwarsa masih sangat panjang (Mei 2026).',
    auditConclusion: 'WAJAR (CLEAN) — Tidak ditemukan kerusakan fisik maupun keusangan.',
  },
  {
    id: 'sku_005_vita',
    sku: 'SKU-005',
    title: 'Stock Opname Rak R-10 — Vitaplex-C 500mg Strip (OTC)',
    shortLabel: 'Rak R-10 (SKU-005)',
    zoneId: 'warehouse',
    sourceObjectLabel: 'Rak Obat Bebas R-10 (80.000 Boks)',
    batch: 'Batch #OTC-112',
    qtyText: '80.000 boks @ Rp 28.000',
    bookValue: 2_240_000_000,
    expiryDate: '12 Agu 2024',
    tempReading: '23,5°C (Gudang Reguler)',
    summary:
      'Stok fisik 80.000 boks OTC sesuai catatan ERP. Produk ini merupakan lini utama yang dipasok ke Jaringan Apotek Sehat Sentosa (perhatikan kontrak retur & rabat di Zona 1 & Zona 4).',
    auditConclusion: 'WAJAR (CLEAN) SECARA FISIK — Periksa perlakuan retur & rabat kontrak ASS-01 di PSAK 72.',
  },
];

export const CASE_BLUEPRINTS: CaseBlueprint[] = [
  {
    id: 'case_a',
    code: 'KASUS A',
    title: 'Penurunan Nilai Persediaan Vaksin Rusak (Chiller Room A)',
    psak: 'PSAK 14 (LCNRV)',
    assertion: 'Valuation & Allocation',
    description:
      '1.200 vial Vaksin Influenza (SKU-001) terpapar suhu 19°C selama 14 jam pada 22 Des 2023. Sesuai SOP-QA-014, vaksin rusak total dan NRV = Rp 0, sehingga harus diturunkan nilainya sebesar Rp 540.000.000.',
    expectedNetImpact: 'COGS / Kerugian +Rp 540.000.000 | Persediaan -Rp 540.000.000',
    idealEntries: [
      { accountCode: '5100', accountName: 'Beban Pokok Penjualan (COGS)', debit: 540_000_000, credit: 0 },
      { accountCode: '1140', accountName: 'Persediaan Barang Dagang (Inventory)', debit: 0, credit: 540_000_000 },
    ],
  },
  {
    id: 'case_b',
    code: 'KASUS B',
    title: 'Koreksi Cut-off Penjualan FOB Destination (SO-23-9941)',
    psak: 'PSAK 72 Par. 38',
    assertion: 'Cut-off & Occurrence',
    description:
      'Penjualan ke RSUD Harapan Bangsa (SO-23-9941) bersyarat FOB Destination dan baru diterima pelanggan pada 2 Januari 2024. Pendapatan Rp 1.650.000.000 dan HPP Rp 1.155.000.000 harus dibalik dari tahun buku 2023.',
    expectedNetImpact:
      'Pendapatan -Rp 1.650.000.000 | Piutang -Rp 1.650.000.000 | Persediaan +Rp 1.155.000.000 | COGS -Rp 1.155.000.000',
    idealEntries: [
      { accountCode: '4100', accountName: 'Pendapatan Usaha (Sales Revenue)', debit: 1_650_000_000, credit: 0 },
      { accountCode: '1120', accountName: 'Piutang Usaha (Accounts Receivable)', debit: 0, credit: 1_650_000_000 },
      { accountCode: '1140', accountName: 'Persediaan Barang Dagang (Inventory)', debit: 1_155_000_000, credit: 0 },
      { accountCode: '5100', accountName: 'Beban Pokok Penjualan (COGS)', debit: 0, credit: 1_155_000_000 },
    ],
  },
  {
    id: 'case_c',
    code: 'KASUS C',
    title: 'Rabat Volume 4% & Liabilitas Hak Retur 8% (Apotek Sehat Sentosa)',
    psak: 'PSAK 72 Par. 50–55',
    assertion: 'Accuracy, Valuation & Completeness',
    description:
      'Penjualan Rp 11,2 Miliar melampaui batas >Rp 10 Miliar sehingga timbul Rabat Volume 4% (Rp 448.000.000) dan Estimasi Hak Retur 8% bruto (Rp 896.000.000; atau neto Rp 860.160.000), beserta Aset Hak Pemulihan Persediaan 70% × Rp 896 jt = Rp 627.200.000.',
    expectedNetImpact:
      'Pendapatan -Rp 1.344.000.000 | Liab. Rabat +Rp 448.000.000 | Refund Liab. +Rp 896.000.000 | Aset Hak Pemulihan +Rp 627.200.000 | COGS -Rp 627.200.000',
    idealEntries: [
      { accountCode: '4100', accountName: 'Pendapatan Usaha (Sales Revenue)', debit: 1_344_000_000, credit: 0 },
      { accountCode: '2130', accountName: 'Liabilitas Rabat Pelanggan (Volume Rebate Liability)', debit: 0, credit: 448_000_000 },
      { accountCode: '2120', accountName: 'Liabilitas Pengembalian Dana (Refund Liability)', debit: 0, credit: 896_000_000 },
      { accountCode: '1145', accountName: 'Aset Hak Pemulihan Persediaan (Right to Recover Asset)', debit: 627_200_000, credit: 0 },
      { accountCode: '5100', accountName: 'Beban Pokok Penjualan (COGS)', debit: 0, credit: 627_200_000 },
    ],
  },
  {
    id: 'case_d',
    code: 'KASUS D',
    title: 'Reklasifikasi Persediaan Konsinyasi OncoMab (GRN-23-4411)',
    psak: 'PSAK 14 / Kerangka Konseptual',
    assertion: 'Rights & Obligations',
    description:
      '500 boks OncoMab 100mg (SKU-002, Rp 850.000.000) adalah barang titipan konsinyasi milik PT BioPharma Global yang salah dicatat sebagai pembelian kredit, sehingga harus dikeluarkan dari Persediaan dan Utang Usaha.',
    expectedNetImpact: 'Utang Usaha -Rp 850.000.000 | Persediaan -Rp 850.000.000',
    idealEntries: [
      { accountCode: '2110', accountName: 'Utang Usaha (Accounts Payable)', debit: 850_000_000, credit: 0 },
      { accountCode: '1140', accountName: 'Persediaan Barang Dagang (Inventory)', debit: 0, credit: 850_000_000 },
    ],
  },
];

export const AUDITED_BALANCE_SUMMARY = [
  { code: '1140', name: 'Persediaan Barang Dagang', unadjusted: 42_500_000_000, adjustment: -235_000_000, audited: 42_265_000_000 },
  { code: '1145', name: 'Aset Hak Pemulihan Persediaan', unadjusted: 0, adjustment: 627_200_000, audited: 627_200_000 },
  { code: '1120', name: 'Piutang Usaha', unadjusted: 28_400_000_000, adjustment: -1_650_000_000, audited: 26_750_000_000 },
  { code: '2110', name: 'Utang Usaha', unadjusted: 22_800_000_000, adjustment: -850_000_000, audited: 21_950_000_000 },
  { code: '2120+2130', name: 'Liabilitas Rabat & Pengembalian Dana', unadjusted: 0, adjustment: 1_344_000_000, audited: 1_344_000_000 },
  { code: '4100', name: 'Pendapatan Usaha', unadjusted: 185_000_000_000, adjustment: -2_994_000_000, audited: 182_006_000_000 },
  { code: '5100', name: 'Beban Pokok Penjualan (COGS)', unadjusted: 129_500_000_000, adjustment: -1_242_200_000, audited: 128_257_800_000 },
];

export const NPC_INSIGHTS: { id: NpcInsightId; npcId: NpcId; label: string }[] = [
  { id: 'insight_rina_cutoff_rebate', npcId: 'rina', label: 'Pengakuan Rina: FOB Dest RSUD & Adendum Rabat 4%' },
  { id: 'insight_budi_chiller_confess', npcId: 'budi', label: 'Pengakuan Budi: Genset Gagal & Suhu 19°C Chiller A' },
  { id: 'insight_budi_consignment', npcId: 'budi', label: 'Pengakuan Budi: Staf Salah Input Konsinyasi OncoMab' },
  { id: 'insight_hendra_nrv_zero', npcId: 'hendra', label: 'Konfirmasi QA: Vaksin Rusak Total (NRV Rp 0)' },
  { id: 'insight_siti_return_ap', npcId: 'siti', label: 'Konfirmasi Siti: Retur 8% & BioPharma Belum Tagih' },
];

export function formatRupiah(value: number): string {
  const abs = Math.abs(Math.round(value));
  const formatted = abs.toLocaleString('id-ID');
  return value < 0 ? `(Rp ${formatted})` : `Rp ${formatted}`;
}
