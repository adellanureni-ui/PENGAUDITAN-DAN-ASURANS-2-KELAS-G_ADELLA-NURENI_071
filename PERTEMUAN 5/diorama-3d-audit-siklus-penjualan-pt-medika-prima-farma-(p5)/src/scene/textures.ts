import * as THREE from 'three';
import { AJE_ITEMS, BASE_TB, formatJuta, formatRp } from '../data/auditData';

export interface DynamicWhiteboardHandle {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  update: (appliedAjes: Record<string, boolean>, solvedCasesCount: number) => void;
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createFloorTexture(
  style: 'office' | 'warehouse' | 'billing' | 'auditor' | 'asphalt',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (style === 'office') {
    // Warm architectural wood-tile parquet
    ctx.fillStyle = '#ddd4c6';
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 64;
    for (let y = 0; y < 512; y += plankH) {
      ctx.fillStyle = (y / plankH) % 2 === 0 ? '#d8cebf' : '#e0d8cb';
      ctx.fillRect(0, y, 512, plankH - 2);
      ctx.strokeStyle = 'rgba(110, 96, 80, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      const offset = ((y / plankH) % 2) * 128;
      ctx.beginPath();
      ctx.moveTo(offset + 256, y);
      ctx.lineTo(offset + 256, y + plankH);
      ctx.stroke();
    }
  } else if (style === 'warehouse') {
    // Polished industrial concrete with expansion joints & subtle aggregate
    ctx.fillStyle = '#c5ced7';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      const rx = (i * 97) % 512;
      const ry = (i * 193) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(71, 85, 105, 0.08)' : 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(rx, ry, 3, 3);
    }
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.strokeRect(256, 2, 252, 252);
    ctx.strokeRect(2, 256, 252, 252);
    ctx.strokeRect(256, 256, 252, 252);
  } else if (style === 'billing') {
    // Cool slate ceramic tiles
    ctx.fillStyle = '#cbd5df';
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? '#cfd9e3' : '#c6d1dc';
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      }
    }
  } else if (style === 'auditor') {
    // Crisp architectural terrazzo
    ctx.fillStyle = '#dce4ec';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 510, 510);
    const flecks = ['#94a3b8', '#64748b', '#cbd5e1', '#38bdf8'];
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = flecks[i % flecks.length];
      ctx.globalAlpha = 0.22;
      ctx.fillRect((i * 73) % 500, (i * 137) % 500, 5, 4);
    }
    ctx.globalAlpha = 1;
  } else {
    // Loading dock asphalt with yellow hazard stripe on edge
    ctx.fillStyle = '#3b4553';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect((i * 53) % 512, (i * 127) % 512, 3, 3);
    }
    // Yellow safety border stripes
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 26, 512);
    ctx.fillStyle = '#1e293b';
    for (let sy = -512; sy < 512; sy += 44) {
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(26, sy + 22);
      ctx.lineTo(26, sy + 40);
      ctx.lineTo(0, sy + 18);
      ctx.closePath();
      ctx.fill();
    }
  }

  const repeat = style === 'asphalt' ? 1 : 3;
  return configureColorTexture(c, maxAnisotropy, repeat, repeat);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(6, 12, 18, 0.52)');
  grad.addColorStop(0.55, 'rgba(6, 12, 18, 0.22)');
  grad.addColorStop(1, 'rgba(6, 12, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createZonePlaqueTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 640, 128);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 16, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 636, 124);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 34, 48);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 21px "IBM Plex Mono", monospace';
  ctx.fillText(subtitle, 34, 90);

  return configureColorTexture(c, maxAnisotropy);
}

export function createErpScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 300;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0b1420';
  ctx.fillRect(0, 0, 512, 300);

  ctx.fillStyle = '#0f62fe';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 19px "IBM Plex Mono", monospace';
  ctx.fillText('PHARMAFLOW ERP v4.2 · CREDIT GATE', 18, 29);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(18, 64, 476, 82);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.fillText('WARNING: SO-9012 OVER LIMIT!', 30, 98);
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText('Plafon Rp 150 Jt | Eksposur Rp 185 Jt', 30, 128);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(18, 162, 476, 56);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  ctx.fillText('SO-9011 · RS Sehat Sentosa (Bypass CM)', 30, 187);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('AUTO-BLOCK: DISABLED · STATUS: BYPASS', 30, 208);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillText('INV-6011 & INV-6012 ISSUED · CONTROL RISK HIGH', 18, 266);

  return configureColorTexture(c, maxAnisotropy);
}

export function createUsgCrateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8ecd4';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '700 34px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('USG FRAGILE · TRX-103', 256, 68);

  ctx.fillStyle = '#1e293b';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('RS HUSADA BUNDA', 256, 126);

  ctx.fillStyle = '#991b1b';
  ctx.font = '700 21px "IBM Plex Mono", monospace';
  ctx.fillText('BILL & HOLD · BOL-7703 NIHIL', 256, 178);

  ctx.fillStyle = '#475569';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('INV-6013 Rp 150.000.000', 256, 218);

  return configureColorTexture(c, maxAnisotropy);
}

export function createTruckLiveryTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#0f62fe';
  ctx.fillRect(0, 0, 512, 74);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('INDAH LOGISTIK', 26, 49);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 25px "IBM Plex Mono", monospace';
  ctx.fillText('BOL-7705 · 31/12/23 14:30', 26, 126);

  ctx.fillStyle = '#dc2626';
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.fillText('FOB SHIPPING POINT · CUTOFF', 26, 170);

  ctx.fillStyle = '#334155';
  ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('200 Strip Cefixime -> RSIA Bunda (Rp 60 Jt)', 26, 218);

  return configureColorTexture(c, maxAnisotropy);
}

export function createDynamicWhiteboard(maxAnisotropy: number): DynamicWhiteboardHandle {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 448;
  const ctx = canvas.getContext('2d')!;
  const texture = configureColorTexture(canvas, maxAnisotropy);

  const update = (appliedAjes: Record<string, boolean>, solvedCasesCount: number) => {
    const salesAdj = AJE_ITEMS.reduce((acc, a) => acc + (appliedAjes[a.id] ? a.salesDelta : 0), 0);
    const arAdj = AJE_ITEMS.reduce((acc, a) => acc + (appliedAjes[a.id] ? a.arDelta : 0), 0);
    const curSales = BASE_TB.penjualan + salesAdj;
    const curAr = BASE_TB.piutang + arAdj;
    const remOver = 139_000_000 + salesAdj;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 768, 448);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 758, 438);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(14, 14, 740, 60);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px "IBM Plex Mono", monospace';
    ctx.fillText('KAP KANAKA & REKAN · PAPAN REKAP AJE', 30, 52);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 22px "IBM Plex Mono", monospace';
    ctx.fillText(`Penjualan (4-1100): ${formatRp(curSales)}`, 30, 114);
    ctx.fillText(`Piutang   (1-1200): ${formatRp(curAr)}`, 30, 150);

    ctx.fillStyle = remOver === 0 ? '#15803d' : '#b91c1c';
    ctx.fillRect(30, 170, 708, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 21px "IBM Plex Mono", monospace';
    ctx.fillText(
      remOver === 0
        ? 'STATUS: AUDITED · OVERSTATEMENT NIHIL (Rp 0)'
        : `SISA OVERSTATEMENT NETO: ${formatRp(remOver)}`,
      46,
      200
    );

    let y = 256;
    ctx.font = '600 19px "IBM Plex Mono", monospace';
    AJE_ITEMS.forEach((a) => {
      const on = Boolean(appliedAjes[a.id]);
      ctx.fillStyle = on ? '#15803d' : '#475569';
      const sign = a.salesDelta > 0 ? '+' : '-';
      ctx.fillText(
        `${on ? '[✓]' : '[ ]'} ${a.id} (${a.sample}): ${sign}${formatJuta(Math.abs(a.amount))}  ${a.drAccount} / ${a.crAccount}`,
        30,
        y
      );
      y += 35;
    });

    ctx.fillStyle = '#0369a1';
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    ctx.fillText(`BUKTI KASUS TERVERIFIKASI: ${solvedCasesCount} / 6 · CONTROL RISK: TINGGI`, 30, 412);

    texture.needsUpdate = true;
  };

  update({}, 0);
  return { canvas, ctx, texture, update };
}

export function createLaptopScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillStyle = '#04120c';
  ctx.font = '700 13px monospace';
  ctx.fillText('KKP AUDIT PT MPF 2023', 10, 17);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px monospace';
  ctx.fillText('TRX-103  +150 Jt  AJE-01', 10, 50);
  ctx.fillText('TRX-104   +24 Jt  AJE-02', 10, 72);
  ctx.fillText('TRX-105   -60 Jt  AJE-03', 10, 94);
  ctx.fillText('TRX-106   +25 Jt  AJE-04', 10, 116);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('NET OVERSTATEMENT: 139 Jt', 10, 144);
  return configureColorTexture(c, maxAnisotropy);
}
