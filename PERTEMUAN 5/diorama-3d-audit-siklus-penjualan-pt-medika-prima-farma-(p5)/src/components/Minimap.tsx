import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Map } from 'lucide-react';
import { AUDIT_HOTSPOTS, ZONES } from '../data/auditData';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  solvedCases: Record<string, boolean>;
  ajeSolvedCount: number;
  compassTarget: { x: number; z: number } | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onClickMap: (worldX: number, worldZ: number) => void;
}

export const Minimap: React.FC<MinimapProps> = ({
  playerX,
  playerZ,
  playerYaw,
  solvedCases,
  ajeSolvedCount,
  compassTarget,
  collapsed,
  onToggleCollapse,
  onClickMap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (collapsed) return;
    const mc = canvasRef.current;
    if (!mc) return;
    const ctx = mc.getContext('2d');
    if (!ctx) return;

    const w = mc.width;
    const h = mc.height;
    ctx.clearRect(0, 0, w, h);

    const mapX = (wx: number) => ((wx + 11.2) / 22.4) * w;
    const mapZ = (wz: number) => ((wz + 8.0) / 16.0) * h;

    // Background
    ctx.fillStyle = '#0c1318';
    ctx.fillRect(0, 0, w, h);

    // Draw 4 Zones
    for (const zn of ZONES) {
      const x0 = mapX(zn.x0);
      const z0 = mapZ(zn.z0);
      const zw = mapX(zn.x1) - x0;
      const zh = mapZ(zn.z1) - z0;
      ctx.fillStyle = zn.mapColor;
      ctx.fillRect(x0, z0, zw, zh);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, z0, zw, zh);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.fillText(zn.code, x0 + 4, z0 + 11);
    }

    // Compass line
    if (compassTarget) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(mapX(playerX), mapZ(playerZ));
      ctx.lineTo(mapX(compassTarget.x), mapZ(compassTarget.z));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw 7 audit stations
    for (const hs of AUDIT_HOTSPOTS) {
      const done = hs.id === 'aje_board' ? ajeSolvedCount >= 4 : Boolean(solvedCases[hs.id]);
      const px = mapX(hs.standPoint[0]);
      const pz = mapZ(hs.standPoint[1]);
      ctx.fillStyle = done ? '#34d399' : hs.id === 'aje_board' ? '#38bdf8' : '#f59e0b';
      if (hs.id === 'aje_board') {
        ctx.fillRect(px - 4, pz - 4, 8, 8);
      } else {
        ctx.beginPath();
        ctx.arc(px, pz, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw player directional arrow
    const px = mapX(playerX);
    const pz = mapZ(playerZ);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [playerX, playerZ, playerYaw, solvedCases, ajeSolvedCount, compassTarget, collapsed]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * 22.4 - 11.2;
    const wz = ((e.clientY - rect.top) / rect.height) * 16.0 - 8.0;
    onClickMap(wx, wz);
  };

  return (
    <div className="pointer-events-auto rounded-lg bg-[#101a22]/95 border border-slate-700/80 shadow-lg overflow-hidden">
      <button
        type="button"
        onClick={onToggleCollapse}
        className="w-full flex items-center justify-between gap-3 px-3 py-2 text-xs font-mono-tabular text-slate-200 hover:bg-[#172530] transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Map className="w-3.5 h-3.5 text-sky-400" />
          <span>Denah 4 Zona</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span>
            {playerX.toFixed(1)}, {playerZ.toFixed(1)}
          </span>
          {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </span>
      </button>

      {!collapsed && (
        <div className="p-2 pt-0">
          <canvas
            ref={canvasRef}
            width={196}
            height={140}
            onClick={handleCanvasClick}
            title="Klik titik pada denah untuk mengarahkan kompas auditor"
            className="block w-[184px] h-[132px] rounded border border-slate-700/80 cursor-crosshair"
          />
          <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono-tabular text-slate-400 px-0.5">
            <span>Biru: Auditor</span>
            <span>Kuning: Kasus</span>
            <span>Hijau: Selesai</span>
          </div>
        </div>
      )}
    </div>
  );
};
