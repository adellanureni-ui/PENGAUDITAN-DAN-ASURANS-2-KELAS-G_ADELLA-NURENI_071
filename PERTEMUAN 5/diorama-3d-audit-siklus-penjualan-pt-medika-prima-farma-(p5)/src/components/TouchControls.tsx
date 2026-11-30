import React, { useRef, useState } from 'react';

interface TouchControlsProps {
  visible: boolean;
  canInspect: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onInspect: () => void;
  onJump: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  canInspect,
  onJoystickMove,
  onInspect,
  onJump,
}) => {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const zone = zoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Left Virtual Joystick */}
      <div
        ref={zoneRef}
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto fixed left-5 bottom-24 w-28 h-28 rounded-full bg-[#101a22]/85 border border-slate-600/80 touch-none flex items-center justify-center"
      >
        <div
          style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
          className="w-11 h-11 rounded-full bg-sky-400/90 shadow-md"
        />
      </div>

      {/* Right Action Pad */}
      <div className="pointer-events-auto fixed right-5 bottom-24 flex flex-col gap-3">
        <button
          type="button"
          onClick={onInspect}
          disabled={!canInspect}
          className={`w-16 h-16 rounded-full border font-mono-tabular text-xs font-semibold transition-colors cursor-pointer ${
            canInspect
              ? 'bg-sky-500 border-sky-300 text-slate-950'
              : 'bg-[#101a22]/80 border-slate-700 text-slate-500 cursor-not-allowed'
          }`}
        >
          PERIKSA
          <br />
          [E]
        </button>
        <button
          type="button"
          onClick={onJump}
          className="w-16 h-16 rounded-full bg-[#101a22]/90 border border-slate-600 text-slate-200 font-mono-tabular text-xs font-semibold hover:border-sky-400 cursor-pointer"
        >
          LOMPAT
        </button>
      </div>
    </div>
  );
};
