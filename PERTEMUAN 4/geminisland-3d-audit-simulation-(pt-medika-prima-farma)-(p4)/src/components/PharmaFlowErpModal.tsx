import { useState } from 'react';
import {
  BookOpen,
  Database,
  Flag,
  Layers,
  MapPin,
  PackageCheck,
  ReceiptText,
  Search,
  Truck,
  X,
} from 'lucide-react';
import {
  ACCOUNTING_POLICIES,
  AP_SUPPLIER_CARDS,
  COMPANY_INFO,
  GRN_TRANSACTIONS,
  INVENTORY_SUBLEDGER,
  SALES_TRANSACTIONS,
  SPECIAL_CONTRACT_ASS,
  UNADJUSTED_TRIAL_BALANCE,
  formatRupiah,
  type InspectableObjectId,
} from '../data/auditDataset';
import { soundEngine } from '../game/sound';

export type ErpTab = 'tb' | 'inventory' | 'sales' | 'grn' | 'ap_policy';

interface PharmaFlowErpModalProps {
  initialTab?: ErpTab;
  flaggedErpIds: string[];
  onToggleFlag: (id: string) => void;
  onInspectSkuIn3D: (objectId: InspectableObjectId) => void;
  onClose: () => void;
}

export function PharmaFlowErpModal({
  initialTab = 'tb',
  flaggedErpIds,
  onToggleFlag,
  onInspectSkuIn3D,
  onClose,
}: PharmaFlowErpModalProps) {
  const [tab, setTab] = useState<ErpTab>(initialTab);
  const [query, setQuery] = useState('');

  const switchTab = (next: ErpTab) => {
    soundEngine.playUiClick();
    setTab(next);
    setQuery('');
  };

  const q = query.trim().toLowerCase();
  const totalDebit = UNADJUSTED_TRIAL_BALANCE.reduce((s, r) => s + r.debit, 0);
  const totalCredit = UNADJUSTED_TRIAL_BALANCE.reduce((s, r) => s + r.credit, 0);
  const totalInventory = INVENTORY_SUBLEDGER.reduce((s, r) => s + r.bookValue, 0);

  const filteredTb = UNADJUSTED_TRIAL_BALANCE.filter(
    (r) => !q || r.code.includes(q) || r.name.toLowerCase().includes(q)
  );
  const filteredInv = INVENTORY_SUBLEDGER.filter(
    (r) =>
      !q ||
      r.sku.toLowerCase().includes(q) ||
      r.name.toLowerCase().includes(q) ||
      r.location.toLowerCase().includes(q)
  );
  const filteredSales = SALES_TRANSACTIONS.filter(
    (r) =>
      !q ||
      r.soNo.toLowerCase().includes(q) ||
      r.customer.toLowerCase().includes(q) ||
      r.doNo.toLowerCase().includes(q)
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="w-full max-w-6xl h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* ERP Top Bar */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm md:text-base font-bold text-white tracking-tight">
                {COMPANY_INFO.erpName} — {COMPANY_INFO.entityName}
              </h2>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                Tahun Buku: {COMPANY_INFO.fiscalYear} | OM: {formatRupiah(COMPANY_INFO.overallMateriality)} | PM:{' '}
                {formatRupiah(COMPANY_INFO.performanceMateriality)} | Ditandai Audit: {flaggedErpIds.length}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ERP Navigation Tabs + Search */}
        <div className="px-5 py-2.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => switchTab('tb')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === 'tb' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> General Ledger &amp; TB
            </button>
            <button
              onClick={() => switchTab('inventory')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === 'inventory' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" /> Inventory (6 SKU + Reguler)
            </button>
            <button
              onClick={() => switchTab('sales')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === 'sales' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <ReceiptText className="w-3.5 h-3.5" /> Order Mgmt &amp; Kontrak
            </button>
            <button
              onClick={() => switchTab('grn')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === 'grn' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Truck className="w-3.5 h-3.5" /> Warehouse GRN
            </button>
            <button
              onClick={() => switchTab('ap_policy')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === 'ap_policy' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Kartu Utang &amp; Kebijakan
            </button>
          </div>

          {tab !== 'ap_policy' && tab !== 'grn' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari akun, SKU, SO..."
                className="bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 w-52"
              />
            </div>
          )}
        </div>

        {/* ERP Table Content */}
        <div className="flex-1 overflow-auto p-5">
          {tab === 'tb' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  Neraca Saldo (Unadjusted Trial Balance) per 31 Desember 2023
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  Klik ikon bendera untuk menandai akun berisiko audit (Tickmark)
                </span>
              </div>
              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left tabular-nums">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-mono">
                    <tr>
                      <th className="px-3 py-3 w-10">Mark</th>
                      <th className="px-4 py-3">Kode</th>
                      <th className="px-4 py-3">Nama Akun</th>
                      <th className="px-4 py-3 text-right">Debit (Rp)</th>
                      <th className="px-4 py-3 text-right">Kredit (Rp)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredTb.map((row) => {
                      const flagKey = `tb_${row.code}`;
                      const isFlagged = flaggedErpIds.includes(flagKey);
                      return (
                        <tr
                          key={row.code}
                          className={isFlagged ? 'bg-amber-950/30' : 'hover:bg-slate-800/40'}
                        >
                          <td className="px-3 py-2.5 text-center">
                            <button
                              onClick={() => {
                                soundEngine.playUiClick();
                                onToggleFlag(flagKey);
                              }}
                              className={`p-1 rounded cursor-pointer ${
                                isFlagged ? 'text-amber-400' : 'text-slate-600 hover:text-slate-300'
                              }`}
                              title="Tandai Akun Audit"
                            >
                              <Flag className="w-3.5 h-3.5 fill-current" />
                            </button>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-sky-300">{row.code}</td>
                          <td className="px-4 py-2.5 font-medium text-slate-200">{row.name}</td>
                          <td className="px-4 py-2.5 text-right text-slate-200">
                            {row.debit > 0 ? row.debit.toLocaleString('id-ID') : '-'}
                          </td>
                          <td className="px-4 py-2.5 text-right text-slate-200">
                            {row.credit > 0 ? row.credit.toLocaleString('id-ID') : '-'}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-950 font-bold text-white">
                      <td className="px-4 py-3" colSpan={3}>
                        TOTAL NERACA SALDO UNADJUSTED (Total Aset = Rp 120.000.000.000)
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-300">
                        {totalDebit.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-300">
                        {totalCredit.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'inventory' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  Sub-Ledger Persediaan Barang Dagang (Akun 1140) — Seluruh 6 SKU Utama + Agregat
                </h3>
                <span className="text-xs font-mono text-emerald-300 tabular-nums">
                  Total Nilai Buku: {formatRupiah(totalInventory)}
                </span>
              </div>
              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left tabular-nums">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-mono">
                    <tr>
                      <th className="px-3 py-3 w-10">Mark</th>
                      <th className="px-3 py-3">SKU</th>
                      <th className="px-3 py-3">Nama Barang &amp; Batch</th>
                      <th className="px-3 py-3">Kategori / Lokasi Rak</th>
                      <th className="px-3 py-3 text-right">Qty</th>
                      <th className="px-3 py-3 text-right">HPP/Unit</th>
                      <th className="px-3 py-3 text-right">Nilai Buku (Rp)</th>
                      <th className="px-3 py-3">ED</th>
                      <th className="px-3 py-3">Inspeksi 3D</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredInv.map((item) => {
                      const flagKey = `sku_${item.sku}`;
                      const isFlagged = flaggedErpIds.includes(flagKey);
                      return (
                        <tr
                          key={item.sku}
                          className={isFlagged ? 'bg-amber-950/30' : 'hover:bg-slate-800/40'}
                        >
                          <td className="px-3 py-2.5 text-center">
                            <button
                              onClick={() => {
                                soundEngine.playUiClick();
                                onToggleFlag(flagKey);
                              }}
                              className={`p-1 rounded cursor-pointer ${
                                isFlagged ? 'text-amber-400' : 'text-slate-600 hover:text-slate-300'
                              }`}
                            >
                              <Flag className="w-3.5 h-3.5 fill-current" />
                            </button>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-sky-300 font-bold">{item.sku}</td>
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-white">{item.name}</div>
                            <div className="text-[11px] text-slate-400">{item.batch}</div>
                          </td>
                          <td className="px-3 py-2.5 text-slate-300">{item.category}</td>
                          <td className="px-3 py-2.5 text-right text-slate-200">
                            {item.qty !== null ? `${item.qty.toLocaleString('id-ID')} ${item.unit}` : '-'}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-300">
                            {item.unitCost !== null ? item.unitCost.toLocaleString('id-ID') : '-'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-white">
                            {item.bookValue.toLocaleString('id-ID')}
                          </td>
                          <td className="px-3 py-2.5 text-slate-300">{item.expiryDate}</td>
                          <td className="px-3 py-2.5">
                            {item.linkedObjectId ? (
                              <button
                                onClick={() => {
                                  soundEngine.playUiClick();
                                  onInspectSkuIn3D(item.linkedObjectId!);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-600/20 hover:bg-sky-600/40 border border-sky-500/40 text-sky-300 font-mono text-[11px] cursor-pointer"
                              >
                                <MapPin className="w-3 h-3" /> Cek Fisik
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-500 font-mono">{item.erpStatus}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'sales' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-white mb-2">
                  Sampel Transaksi Penjualan &amp; Pengiriman Akhir Tahun (Cut-off Testing)
                </h3>
                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-xs text-left tabular-nums">
                    <thead className="bg-slate-950 text-slate-400 uppercase font-mono">
                      <tr>
                        <th className="px-3 py-3 w-10">Mark</th>
                        <th className="px-3 py-3">SO / Faktur / DO</th>
                        <th className="px-3 py-3">Pelanggan</th>
                        <th className="px-3 py-3">Syarat Kontrak</th>
                        <th className="px-3 py-3">Tgl Jurnal</th>
                        <th className="px-3 py-3">Tgl Keluar</th>
                        <th className="px-3 py-3">Tgl Tiba (Fisik DO)</th>
                        <th className="px-3 py-3 text-right">Nilai Jual</th>
                        <th className="px-3 py-3 text-right">HPP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredSales.map((tx) => {
                        const flagKey = `so_${tx.soNo}`;
                        const isFlagged = flaggedErpIds.includes(flagKey);
                        return (
                          <tr
                            key={tx.soNo}
                            className={isFlagged ? 'bg-amber-950/30' : 'hover:bg-slate-800/40'}
                          >
                            <td className="px-3 py-2.5 text-center">
                              <button
                                onClick={() => {
                                  soundEngine.playUiClick();
                                  onToggleFlag(flagKey);
                                }}
                                className={`p-1 rounded cursor-pointer ${
                                  isFlagged ? 'text-amber-400' : 'text-slate-600 hover:text-slate-300'
                                }`}
                              >
                                <Flag className="w-3.5 h-3.5 fill-current" />
                              </button>
                            </td>
                            <td className="px-3 py-2.5 font-mono">
                              <div className="text-sky-300 font-bold">{tx.soNo}</div>
                              <div className="text-[11px] text-slate-400">
                                {tx.invoiceNo} · {tx.doNo}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 font-medium text-white">{tx.customer}</td>
                            <td className="px-3 py-2.5 text-amber-300">{tx.terms}</td>
                            <td className="px-3 py-2.5 text-slate-200">{tx.invoiceDate}</td>
                            <td className="px-3 py-2.5 text-slate-300">{tx.warehouseOutDate}</td>
                            <td className="px-3 py-2.5 text-slate-200">{tx.receivedDate}</td>
                            <td className="px-3 py-2.5 text-right font-semibold text-white">
                              {tx.salesAmount.toLocaleString('id-ID')}
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-300">
                              {tx.cogsAmount.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2 tabular-nums">
                <div className="text-xs font-mono text-sky-400 uppercase">
                  Akumulasi Kontrak Pelanggan Utama — {SPECIAL_CONTRACT_ASS.contractNo}
                </div>
                <div className="text-sm font-bold text-white">{SPECIAL_CONTRACT_ASS.customer}</div>
                <p className="text-xs text-slate-400">
                  Klausul: Rabat Volume Retroaktif 4% jika pembelian 2023 &gt; Rp 10 Miliar; Hak Retur penuh (full refund) obat OTC maks. 3 bulan sebelum ED.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1 text-xs">
                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-slate-400">Penjualan 2023 (OTC)</div>
                    <div className="font-bold text-white mt-0.5">
                      {formatRupiah(SPECIAL_CONTRACT_ASS.totalSales2023)}
                    </div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-slate-400">HPP Tercatat (70%)</div>
                    <div className="font-bold text-slate-200 mt-0.5">
                      {formatRupiah(SPECIAL_CONTRACT_ASS.totalCogs2023)}
                    </div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-slate-400">Liabilitas Rabat Tercatat</div>
                    <div className="font-bold text-amber-300 mt-0.5">Rp 0</div>
                  </div>
                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                    <div className="text-slate-400">Refund Liability Tercatat</div>
                    <div className="font-bold text-amber-300 mt-0.5">Rp 0</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'grn' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">
                Transaksi Penerimaan Barang Akhir Tahun (Goods Receipt Note / GRN)
              </h3>
              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left tabular-nums">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-mono">
                    <tr>
                      <th className="px-3 py-3 w-10">Mark</th>
                      <th className="px-4 py-3">No. GRN</th>
                      <th className="px-4 py-3">PO / Kontrak</th>
                      <th className="px-4 py-3">Pemasok</th>
                      <th className="px-4 py-3">SKU &amp; Qty</th>
                      <th className="px-4 py-3 text-right">Nilai Tercatat (Rp)</th>
                      <th className="px-4 py-3">Catatan Dokumen Sumber</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {GRN_TRANSACTIONS.map((g) => {
                      const flagKey = `grn_${g.grnNo}`;
                      const isFlagged = flaggedErpIds.includes(flagKey);
                      return (
                        <tr
                          key={g.grnNo}
                          className={isFlagged ? 'bg-amber-950/30' : 'hover:bg-slate-800/40'}
                        >
                          <td className="px-3 py-3 text-center">
                            <button
                              onClick={() => {
                                soundEngine.playUiClick();
                                onToggleFlag(flagKey);
                              }}
                              className={`p-1 rounded cursor-pointer ${
                                isFlagged ? 'text-amber-400' : 'text-slate-600 hover:text-slate-300'
                              }`}
                            >
                              <Flag className="w-3.5 h-3.5 fill-current" />
                            </button>
                          </td>
                          <td className="px-4 py-3 font-mono text-sky-300 font-bold">{g.grnNo}</td>
                          <td className="px-4 py-3 font-mono text-slate-200">{g.poOrContract}</td>
                          <td className="px-4 py-3 font-medium text-white">{g.supplier}</td>
                          <td className="px-4 py-3 text-slate-300">
                            {g.sku} — {g.qtyText}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-white">
                            {g.recordedValue.toLocaleString('id-ID')}
                          </td>
                          <td className="px-4 py-3 text-slate-300">{g.sourceDocNote}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'ap_policy' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-white mb-2">
                  Kartu Utang Pemasok (Akun 2110 — Accounts Payable Sub-Ledger)
                </h3>
                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-xs text-left tabular-nums">
                    <thead className="bg-slate-950 text-slate-400 uppercase font-mono">
                      <tr>
                        <th className="px-3 py-3">Pemasok</th>
                        <th className="px-3 py-3">Dokumen Ref</th>
                        <th className="px-3 py-3 text-right">Nilai GRN Tercatat</th>
                        <th className="px-3 py-3 text-right">Tagihan / Invoice Pemasok</th>
                        <th className="px-3 py-3">Status Tagihan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {AP_SUPPLIER_CARDS.map((card) => (
                        <tr key={card.supplierCode} className="hover:bg-slate-800/40">
                          <td className="px-3 py-3">
                            <div className="font-bold text-white">{card.supplierName}</div>
                            <div className="text-[11px] font-mono text-slate-400">{card.supplierCode}</div>
                          </td>
                          <td className="px-3 py-3 font-mono text-sky-300">{card.referenceDoc}</td>
                          <td className="px-3 py-3 text-right font-semibold text-white">
                            {card.goodsReceivedValue.toLocaleString('id-ID')}
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-amber-300">
                            {card.supplierInvoiceValue.toLocaleString('id-ID')}
                          </td>
                          <td className="px-3 py-3 text-slate-300">
                            <div className="font-semibold">{card.paymentStatus}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{card.auditNote}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white mb-2">
                  Kebijakan Akuntansi Utama PT Medika Prima Farma &amp; Ambang Materialitas
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ACCOUNTING_POLICIES.map((p, idx) => (
                    <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
                      <div className="text-xs font-bold text-sky-300">{p.title}</div>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{p.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
