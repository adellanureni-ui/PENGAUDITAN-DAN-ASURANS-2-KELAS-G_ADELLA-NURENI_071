import { useEffect } from 'react';
import { Play, ShieldCheck } from 'lucide-react';
import { COMPANY_INFO } from '../data/auditDataset';

interface TitleScreenProps {
  onStart: () => void;
}

export function TitleScreen({ onStart }: TitleScreenProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-10 pointer-events-none bg-gradient-to-r from-slate-950/90 via-slate-950/50 to-transparent">
      {/* Top Assignment Badge */}
      <div className="flex items-center justify-between pointer-events-auto">
        <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-slate-900/95 border border-slate-700/80 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="font-semibold text-white">{COMPANY_INFO.auditorFirm}</span>
          <span className="text-slate-500">|</span>
          <span>Fieldwork {COMPANY_INFO.fieldworkDate}</span>
        </div>
      </div>

      {/* Main Title Lockup over calm left-side negative space */}
      <div className="max-w-xl my-auto pointer-events-auto space-y-5">
        {/* Bespoke inline SVG Title Lockup */}
        <svg
          viewBox="0 0 540 124"
          className="w-full max-w-md h-auto overflow-visible"
          aria-label="GeminIsland 3D Audit Simulator"
        >
          <defs>
            <linearGradient id="auditGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect x="0" y="6" width="6" height="96" rx="3" fill="url(#auditGrad)" />
          <text
            x="22"
            y="28"
            fill="#94a3b8"
            fontSize="13"
            fontWeight="700"
            letterSpacing="3.5"
            fontFamily="monospace"
          >
            PRAKTIKUM AUDITING LAPANGAN
          </text>
          <text
            x="22"
            y="72"
            fill="#f8fafc"
            fontSize="44"
            fontWeight="800"
            letterSpacing="-1"
          >
            GEMINISLAND 3D
          </text>
          <text
            x="22"
            y="102"
            fill="url(#auditGrad)"
            fontSize="16"
            fontWeight="700"
            letterSpacing="1.2"
          >
            PT MEDIKA PRIMA FARMA · PHARMAFLOW ERP v4.2
          </text>
        </svg>

        <p className="text-sm md:text-base text-slate-300 leading-relaxed bg-slate-950/75 p-4 rounded-xl border border-slate-800">
          Lakukan pemeriksaan fisik di 4 zona operasional PT Medika Prima Farma, wawancarai
          manajemen dengan bukti lapangan, audit data <span className="text-sky-300 font-medium">PharmaFlow ERP v4.2</span>,
          dan susun Kertas Kerja Pemeriksaan (KKP) sesuai <span className="text-emerald-300 font-medium">PSAK 14 &amp; PSAK 72</span>.
        </p>

        <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
          <div className="bg-slate-900/95 border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">Total Aset Unadjusted</div>
            <div className="text-sm font-bold text-white mt-0.5">Rp 120,0 M</div>
          </div>
          <div className="bg-slate-900/95 border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">Overall Materiality</div>
            <div className="text-sm font-bold text-amber-300 mt-0.5">Rp 1,85 M</div>
          </div>
          <div className="bg-slate-900/95 border border-slate-800 rounded-lg p-3">
            <div className="text-slate-400">Performance Mat.</div>
            <div className="text-sm font-bold text-sky-300 mt-0.5">Rp 1,3875 M</div>
          </div>
        </div>

        <div className="pt-1 flex items-center gap-4">
          <button
            onClick={onStart}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.99] text-slate-950 font-bold text-sm tracking-wide transition cursor-pointer shadow-lg shadow-sky-500/20"
          >
            <Play className="w-4 h-4 fill-current" />
            Mulai Pemeriksaan Lapangan
          </button>
          <span className="text-xs text-slate-400 font-mono">Tekan Enter / Spasi</span>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="pointer-events-auto text-xs text-slate-400 font-mono tracking-wide bg-slate-950/85 border border-slate-800/90 px-4 py-2 rounded-lg w-fit">
        WASD Gerak · Drag Orbit · Klik / Spasi Interaksi · E PharmaFlow ERP · K Kertas Kerja · L Label 3D · H Dock
      </div>
    </div>
  );
}
