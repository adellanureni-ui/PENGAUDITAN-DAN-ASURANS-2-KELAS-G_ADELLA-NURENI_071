import React, { useEffect } from 'react';
import { ArrowRight, Compass, Eye } from 'lucide-react';

interface TitleScreenProps {
  onStart: (mode: 'investigate' | 'explore') => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart('investigate');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-auto"
      style={{
        background:
          'linear-gradient(105deg, rgba(10, 16, 22, 0.9) 0%, rgba(10, 16, 22, 0.62) 44%, rgba(10, 16, 22, 0.12) 100%)',
      }}
    >
      {/* Top quiet attribution */}
      <div className="flex items-center gap-3 text-xs text-slate-300 font-mono-tabular">
        <span>KAP Kanaka &amp; Rekan</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>SA 500 &amp; SA 330</span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span>Arens Bab 14 &amp; 16</span>
      </div>

      {/* Main Title Lockup with Bespoke SVG Emblem */}
      <div className="max-w-xl my-auto">
        <div className="mb-5">
          <svg
            width="56"
            height="56"
            viewBox="0 0 56 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Emblem Diorama Audit KAP Kanaka"
          >
            <rect x="2" y="2" width="52" height="52" rx="10" fill="#13212c" stroke="#38bdf8" strokeWidth="1.5" />
            <polygon points="28,11 43,19.5 28,28 13,19.5" fill="#1e3a52" stroke="#38bdf8" strokeWidth="1.5" />
            <polygon points="13,19.5 28,28 28,44.5 13,36" fill="#0f2536" stroke="#38bdf8" strokeWidth="1.5" />
            <polygon points="43,19.5 28,28 28,44.5 43,36" fill="#173247" stroke="#34d399" strokeWidth="1.5" />
            <path d="M21 31L26 35.5L36 25" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <p className="text-xs font-mono-tabular text-sky-300 tracking-wide mb-2">
          Diorama 3D Isometris Interaktif · 31 Desember 2023
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
          Audit Siklus Penjualan PT Medika Prima Farma
        </h1>
        <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
          Telusuri empat zona fasilitas, verifikasi enam temuan substantif dan kecurangan kas,
          visualisasikan alur Siklus Akuntansi vs. Siklus Audit, dan validasi empat Usulan Jurnal
          Penyesuaian (AJE) senilai neto Rp 139.000.000.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onStart('investigate')}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Mulai Investigasi Audit</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onStart('explore')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#14222d] hover:bg-[#1c2f3e] border border-slate-600/70 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-4 h-4 text-sky-300" />
            <span>Jelajah Diorama &amp; Alur</span>
          </button>
        </div>
      </div>

      {/* Single Flat Control-Hint Line */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-tabular text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-sky-400" />
          WASD Gerak Auditor · Shift Lari · Spasi Lompat
        </span>
        <span aria-hidden="true">·</span>
        <span>E Periksa Objek</span>
        <span aria-hidden="true">·</span>
        <span>Drag Orbit · Klik Objek 3D · H Sembunyikan Kontrol</span>
      </div>
    </div>
  );
};
