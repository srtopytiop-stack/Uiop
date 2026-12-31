import React, { useRef, useState } from 'react';
import { RotateCcw, Check } from 'lucide-react';
import { DEFAULT_TOUCH_LAYOUT } from '../engine/StorageManager';
import { TouchLayoutSettings } from '../types/game';

interface Props {
  layout: TouchLayoutSettings;
  customizing: boolean;
  superReady: boolean;
  assistCooldown: number;
  onMoveInput: (left: boolean, right: boolean, up: boolean, down: boolean) => void;
  onBlockInput: (blocking: boolean) => void;
  onAction: (action: 'light' | 'heavy' | 'special' | 'super' | 'dash' | 'tag' | 'assist' | 'jump') => void;
  onSaveLayout: (next: TouchLayoutSettings) => void;
  onCloseCustomize: () => void;
}

const BUTTON_META: Array<{
  id: 'light' | 'heavy' | 'special' | 'super' | 'block' | 'jump' | 'dash' | 'tag' | 'assist';
  label: string;
  sub: string;
  bg: string;
}> = [
  { id: 'light', label: 'L', sub: 'LIGHT', bg: 'from-sky-500 to-blue-700 border-sky-200' },
  { id: 'heavy', label: 'H', sub: 'HEAVY', bg: 'from-amber-400 to-orange-600 border-amber-200' },
  { id: 'special', label: 'SP', sub: 'SPECIAL', bg: 'from-violet-500 to-purple-800 border-violet-200' },
  { id: 'super', label: 'SUP', sub: 'HYPER', bg: 'from-rose-500 to-red-800 border-yellow-300' },
  { id: 'block', label: 'BLK', sub: 'GUARD', bg: 'from-slate-500 to-slate-800 border-slate-300' },
  { id: 'jump', label: 'JMP', sub: 'JUMP', bg: 'from-emerald-500 to-teal-800 border-emerald-200' },
  { id: 'dash', label: 'DSH', sub: 'DASH', bg: 'from-cyan-500 to-sky-800 border-cyan-200' },
  { id: 'tag', label: 'TAG', sub: 'SWAP', bg: 'from-indigo-500 to-blue-900 border-indigo-200' },
  { id: 'assist', label: 'AST', sub: 'HELP', bg: 'from-yellow-500 to-amber-700 border-yellow-200' },
];

export function TouchControls({
  layout,
  customizing,
  superReady,
  assistCooldown,
  onMoveInput,
  onBlockInput,
  onAction,
  onSaveLayout,
  onCloseCustomize,
}: Props) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const joyActiveRef = useRef(false);
  const joyCenterRef = useRef({ x: 0, y: 0 });
  const dragTargetRef = useRef<string | null>(null);

  if (!layout.enabled && !customizing) return null;

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (customizing) {
      dragTargetRef.current = 'joystick';
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    joyActiveRef.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (customizing && dragTargetRef.current === 'joystick') {
      const xPct = Math.max(5, Math.min(35, (e.clientX / window.innerWidth) * 100));
      const yPct = Math.max(10, Math.min(60, ((window.innerHeight - e.clientY) / window.innerHeight) * 100));
      onSaveLayout({ ...layout, joystickX: xPct, joystickY: yPct });
      return;
    }
    if (!joyActiveRef.current) return;
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyEnd = () => {
    dragTargetRef.current = null;
    joyActiveRef.current = false;
    setKnob({ x: 0, y: 0 });
    onMoveInput(false, false, false, false);
  };

  const updateJoy = (cx: number, cy: number) => {
    const dx = cx - joyCenterRef.current.x;
    const dy = cy - joyCenterRef.current.y;
    const maxR = layout.joystickSize * 0.36;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    setKnob({ x: Math.cos(ang) * clamped, y: Math.sin(ang) * clamped });
    const dead = 14;
    onMoveInput(dx < -dead, dx > dead, dy < -dead * 1.45, dy > dead * 1.3);
  };

  const handleBtnDragMove = (id: string, e: React.PointerEvent<HTMLButtonElement>) => {
    if (!customizing || dragTargetRef.current !== id) return;
    const xPct = Math.max(4, Math.min(50, ((window.innerWidth - e.clientX) / window.innerWidth) * 100));
    const yPct = Math.max(6, Math.min(65, ((window.innerHeight - e.clientY) / window.innerHeight) * 100));
    const cur = layout.buttons[id] ?? { xPct: 16, yPct: 20, size: 60 };
    onSaveLayout({
      ...layout,
      buttons: { ...layout.buttons, [id]: { ...cur, xPct, yPct } },
    });
  };

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none select-none touch-none"
      style={{ opacity: customizing ? 1 : layout.opacity }}
      dir="ltr"
    >
      {/* Customize Mode Toolbar */}
      {customizing && (
        <div className="pointer-events-auto fixed top-20 left-1/2 -translate-x-1/2 bg-slate-950/95 border border-amber-400/70 rounded-lg px-4 py-2.5 flex items-center gap-3 shadow-2xl">
          <span className="text-xs sm:text-sm font-bold text-amber-300">
            Drag buttons to customize Android layout
          </span>
          <label className="flex items-center gap-1.5 text-xs text-slate-200">
            Opacity
            <input
              type="range"
              min="0.35"
              max="1"
              step="0.05"
              value={layout.opacity}
              onChange={(e) => onSaveLayout({ ...layout, opacity: parseFloat(e.target.value) })}
              className="w-20 accent-amber-400"
            />
          </label>
          <button
            onClick={() => onSaveLayout(structuredClone(DEFAULT_TOUCH_LAYOUT))}
            className="flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            onClick={onCloseCustomize}
            className="flex items-center gap-1 px-3 py-1 text-xs font-bold rounded bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Done
          </button>
        </div>
      )}

      {/* Virtual 8-Way Analog Joystick */}
      <div
        className={`pointer-events-auto absolute -translate-x-1/2 translate-y-1/2 rounded-full border-2 ${
          customizing ? 'border-amber-400 border-dashed' : 'border-white/45'
        } bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center shadow-lg`}
        style={{
          left: `${layout.joystickX}%`,
          bottom: `${layout.joystickY}%`,
          width: layout.joystickSize,
          height: layout.joystickSize,
        }}
        onPointerDown={handleJoyStart}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyEnd}
        onPointerCancel={handleJoyEnd}
      >
        {/* Crosshair guides */}
        <div className="absolute inset-x-4 h-px bg-white/15" />
        <div className="absolute inset-y-4 w-px bg-white/15" />
        <div
          className="w-12 h-12 rounded-full chrome-bevel border border-white/70 shadow-xl"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Action Buttons Cluster */}
      {BUTTON_META.map((btn) => {
        const cfg = layout.buttons[btn.id] ?? { xPct: 16, yPct: 20, size: 60 };
        const isSuper = btn.id === 'super';
        const isAssist = btn.id === 'assist';
        const disabledLook = (isSuper && !superReady) || (isAssist && assistCooldown > 0);
        return (
          <button
            key={btn.id}
            type="button"
            className={`pointer-events-auto absolute translate-x-1/2 translate-y-1/2 rounded-full border-2 bg-gradient-to-b ${
              btn.bg
            } ${customizing ? 'ring-2 ring-amber-400 cursor-move' : 'active:scale-90 cursor-pointer'} ${
              isSuper && superReady ? 'energy-glow shadow-[0_0_24px_rgba(250,204,21,0.85)]' : 'shadow-lg'
            } ${disabledLook && !customizing ? 'opacity-50' : ''} flex flex-col items-center justify-center text-white font-arcade transition-transform`}
            style={{
              right: `${cfg.xPct}%`,
              bottom: `${cfg.yPct}%`,
              width: cfg.size,
              height: cfg.size,
            }}
            onPointerDown={(e) => {
              if (customizing) {
                dragTargetRef.current = btn.id;
                e.currentTarget.setPointerCapture(e.pointerId);
                return;
              }
              if (btn.id === 'block') onBlockInput(true);
              else onAction(btn.id);
            }}
            onPointerMove={(e) => handleBtnDragMove(btn.id, e)}
            onPointerUp={() => {
              dragTargetRef.current = null;
              if (btn.id === 'block') onBlockInput(false);
            }}
            onPointerCancel={() => {
              dragTargetRef.current = null;
              if (btn.id === 'block') onBlockInput(false);
            }}
          >
            <span className="text-lg sm:text-xl font-extrabold leading-none drop-shadow">
              {isAssist && assistCooldown > 0 ? Math.ceil(assistCooldown) : btn.label}
            </span>
            <span className="text-[7px] font-bold tracking-wider opacity-90 leading-none mt-0.5">
              {btn.sub}
            </span>
          </button>
        );
      })}
    </div>
  );
}
