import * as THREE from 'three';

function finalizeColorTexture(canvas: HTMLCanvasElement, maxAniso: number, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createOfficeTileTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 2.2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(100,116,139,0.22)' : 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, maxAniso, 4, 4);
}

export function createWarehouseEpoxyTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5b6b80';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 256) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 2);
  }

  return finalizeColorTexture(canvas, maxAniso, 3, 3);
}

export function createHazardStripeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#1e293b';
  for (let i = -256; i < 512; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i + 280, 256);
    ctx.lineTo(i + 256, 256);
    ctx.closePath();
    ctx.fill();
  }

  return finalizeColorTexture(canvas, maxAniso, 6, 1);
}

export function createChillerPanelTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 304);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(12, 12, 488, 48);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('CHILLER ROOM A // SKU-001', 24, 42);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(355, 20, 134, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('ALERT 19°C', 370, 41);

  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.fillRect(42, 200, 440, 54);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(42, 200);
  ctx.lineTo(482, 200);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(48, 228);
  ctx.lineTo(130, 224);
  ctx.lineTo(190, 226);
  ctx.lineTo(225, 92);
  ctx.lineTo(315, 92);
  ctx.lineTo(355, 222);
  ctx.lineTo(474, 226);
  ctx.stroke();

  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('22 DES: 19°C (14 JAM)', 195, 82);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px monospace';
  ctx.fillText('BATAS AMAN CDOB: 2°C - 8°C', 48, 286);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createChillerBPanelTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 304);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(12, 12, 488, 48);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('CHILLER ROOM B // SKU-006', 24, 42);

  ctx.fillStyle = '#059669';
  ctx.fillRect(355, 20, 134, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('NORMAL 4.2°C', 362, 41);

  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.fillRect(42, 175, 440, 70);

  ctx.lineWidth = 4;
  ctx.strokeStyle = '#34d399';
  ctx.beginPath();
  ctx.moveTo(48, 212);
  ctx.lineTo(140, 208);
  ctx.lineTo(240, 214);
  ctx.lineTo(350, 210);
  ctx.lineTo(474, 212);
  ctx.stroke();

  ctx.fillStyle = '#6ee7b7';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('UPS BACKUP AKTIF · INSULIN GLARGINE', 64, 130);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px monospace';
  ctx.fillText('STABIL 4.0°C - 4.5°C SEPANJANG DES 2023', 48, 286);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createErpMonitorTexture(
  maxAniso: number,
  title: string,
  accent: string,
  lines: string[]
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b1324';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#13203b';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 8, 320);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`PHARMAFLOW ERP v4.2 // ${title}`, 20, 30);

  ctx.font = '15px monospace';
  lines.forEach((line, idx) => {
    const y = 84 + idx * 36;
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(30, 41, 59, 0.7)' : 'rgba(15, 23, 42, 0.7)';
    ctx.fillRect(20, y - 22, 472, 30);
    ctx.fillStyle = idx === 0 ? accent : '#cbd5e1';
    ctx.fillText(line, 30, y - 2);
  });

  return finalizeColorTexture(canvas, maxAniso);
}

export function createConsignmentStickerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('CONSIGNMENT STOCK', 56, 86);
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PROPERTY OF PT BIOPHARMA GLOBAL', 38, 134);
  ctx.font = '18px monospace';
  ctx.fillText('SKU-002: ONCOMAB 100MG (500 BOKS)', 54, 184);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('TIDAK UNTUK DITAGIH SEBELUM TERJUAL', 36, 218);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createRackLabelTexture(
  maxAniso: number,
  code: string,
  sku: string,
  product: string,
  accent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 16);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(`${code} // ${sku}`, 26, 74);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(product, 26, 122);

  ctx.fillStyle = '#34d399';
  ctx.font = '18px monospace';
  ctx.fillText('STATUS ERP: RELEASED · KLIK STOCK OPNAME', 26, 164);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createDeliveryOrderTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 384, 512);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('SURAT JALAN / DO', 32, 48);
  ctx.font = 'bold 18px monospace';
  ctx.fillText('NO: DO-23-7704', 32, 84);
  ctx.font = '16px monospace';
  ctx.fillText('SO: SO-23-9941', 32, 114);
  ctx.fillText('RSUD HARAPAN BANGSA', 32, 144);
  ctx.fillText('SYARAT: FOB DESTINATION', 32, 174);
  ctx.fillText('KELUAR: 30 DES 2023', 32, 204);

  ctx.save();
  ctx.translate(192, 340);
  ctx.rotate(-0.18);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.strokeRect(-130, -52, 260, 104);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('DITERIMA RSUD', -95, -12);
  ctx.font = 'bold 22px monospace';
  ctx.fillText('02 JAN 2024', -86, 24);
  ctx.restore();

  return finalizeColorTexture(canvas, maxAniso);
}

export function createCompanyMonumentTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 182, 512, 10);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('PT MEDIKA PRIMA FARMA', 62, 82);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('PBF & DISTRIBUTOR ALKES · GEMINISLAND', 58, 124);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px monospace';
  ctx.fillText('AUDIT FIELDWORK KAP HENDRA, WIJAYA & REKAN', 56, 156);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createTruckLiveryTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 178, 512, 78);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 166, 512, 12);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('PT MEDIKA PRIMA FARMA', 34, 78);
  ctx.fillStyle = '#0284c7';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PHARMA LOGISTICS · COLD CHAIN', 34, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('ARMADA DO-23-7704 · FOB DESTINATION', 34, 224);

  return finalizeColorTexture(canvas, maxAniso);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.22)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createZoneSignTexture(
  maxAniso: number,
  title: string,
  subtitle: string,
  accent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 14, 144);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(title, 32, 62);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText(subtitle, 32, 106);

  return finalizeColorTexture(canvas, maxAniso);
}
