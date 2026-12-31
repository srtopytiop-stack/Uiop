import { Pause, SlidersHorizontal, Volume2, VolumeX, Home } from 'lucide-react';
import { getFighterById } from '../data/roster';
import { FighterConfig, HudSnapshot } from '../types/game';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  hud: HudSnapshot;
  customFighters: FighterConfig[];
  sfxEnabled: boolean;
  onTogglePause: () => void;
  onToggleAudio: () => void;
  onToggleCustomizeTouch: () => void;
  onExit: () => void;
}

export function ArcadeHUD({
  hud,
  customFighters,
  sfxEnabled,
  onTogglePause,
  onToggleAudio,
  onToggleCustomizeTouch,
  onExit,
}: Props) {
  const p1ActiveMember = hud.p1Team[hud.p1ActiveIdx] ?? hud.p1Team[0];
  const p2ActiveMember = hud.p2Team[hud.p2ActiveIdx] ?? hud.p2Team[0];
  const p1ActiveCfg = getFighterById(p1ActiveMember.fighterId, customFighters);
  const p2ActiveCfg = getFighterById(p2ActiveMember.fighterId, customFighters);

  const p1HpPct = Math.max(0, Math.min(100, (p1ActiveMember.hp / p1ActiveMember.maxHp) * 100));
  const p1RedPct = Math.max(0, Math.min(100, (p1ActiveMember.redHp / p1ActiveMember.maxHp) * 100));
  const p2HpPct = Math.max(0, Math.min(100, (p2ActiveMember.hp / p2ActiveMember.maxHp) * 100));
  const p2RedPct = Math.max(0, Math.min(100, (p2ActiveMember.redHp / p2ActiveMember.maxHp) * 100));

  const p1Bench = hud.p1Team
    .map((m, idx) => ({ m, idx }))
    .filter(({ idx }) => idx !== hud.p1ActiveIdx);
  const p2Bench = hud.p2Team
    .map((m, idx) => ({ m, idx }))
    .filter(({ idx }) => idx !== hud.p2ActiveIdx);

  const p1Level = Math.floor(hud.p1Meter / 100);
  const p2Level = Math.floor(hud.p2Meter / 100);
  const p1FillPct = hud.p1Meter >= 300 ? 100 : hud.p1Meter % 100;
  const p2FillPct = hud.p2Meter >= 300 ? 100 : hud.p2Meter % 100;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-3" dir="ltr">
      {/* TOP BAR: Classic MvC2 Chrome Health Bars + Tilted Circular Time Dial */}
      <div className="w-full max-w-[1440px] mx-auto flex items-start justify-between gap-2 sm:gap-4">
        {/* PLAYER 1 TEAM PANEL */}
        <div className="flex-1 flex flex-col gap-1 max-w-[44%]">
          <div className="flex items-start gap-1.5 sm:gap-2">
            <FighterPortrait
              fighter={p1ActiveCfg}
              className="w-11 h-11 sm:w-14 sm:h-14 rounded-sm"
            />
            <div className="flex-1 min-w-0 pt-0.5">
              {/* Skewed Chrome Bevel HP Bar */}
              <div
                className="relative h-5 sm:h-6 chrome-bevel p-[2.5px] overflow-hidden"
                style={{ transform: 'skewX(-14deg)' }}
              >
                <div className="relative w-full h-full bg-[#1a0a24] overflow-hidden">
                  {/* Recoverable Red Health */}
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-600 to-rose-400 transition-all duration-150"
                    style={{ width: `${p1RedPct}%` }}
                  />
                  {/* Active HP Gradient (MvC2 classic yellow -> orange -> lime) */}
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-300 via-yellow-300 to-lime-400 transition-all duration-75"
                    style={{ width: `${p1HpPct}%` }}
                  />
                  <div className="absolute inset-x-0 top-0 h-[35%] bg-white/30" />
                </div>
              </div>
              <div className="flex items-center justify-between mt-0.5 px-1">
                <span className="font-arcade font-extrabold text-sm sm:text-lg text-white arcade-stroke uppercase leading-none">
                  {p1ActiveCfg.name}
                </span>
                <span className="font-mono text-[10px] sm:text-xs font-bold text-amber-200 arcade-stroke tabular-nums">
                  {Math.ceil(p1ActiveMember.hp)}/{p1ActiveMember.maxHp}
                </span>
              </div>
            </div>
          </div>

          {/* Stacked Teammate Mini Bars */}
          <div className="flex flex-col gap-0.5 pl-6 sm:pl-10">
            {p1Bench.map(({ m, idx }) => {
              const cfg = getFighterById(m.fighterId, customFighters);
              const pct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
              return (
                <div key={idx} className="flex items-center gap-1.5">
                  <FighterPortrait fighter={cfg} dimmed={m.ko} className="w-6 h-6 sm:w-7 sm:h-7 rounded-[2px]" />
                  <div className="w-28 sm:w-44 h-2.5 sm:h-3 chrome-bevel p-[1.5px]" style={{ transform: 'skewX(-14deg)' }}>
                    <div className="w-full h-full bg-[#190a24] relative overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-fuchsia-500 via-purple-400 to-cyan-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-arcade text-[10px] sm:text-xs text-slate-100 arcade-stroke uppercase">
                    {m.ko ? 'KO' : cfg.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER: SCORE + TILTED CIRCULAR METALLIC TIME DIAL */}
        <div className="flex flex-col items-center shrink-0 -mt-0.5">
          <div className="font-mono text-[10px] sm:text-xs font-bold text-amber-300 arcade-stroke tabular-nums tracking-wider">
            {String(hud.score).padStart(7, '0')}
          </div>
          <div className="relative w-14 h-14 sm:w-18 sm:h-18 rounded-full chrome-bevel p-[4px] flex items-center justify-center shadow-2xl">
            <div className="w-full h-full rounded-full bg-gradient-to-b from-slate-900 via-[#1f1035] to-slate-950 flex flex-col items-center justify-center border border-white/25">
              <span
                className={`font-arcade font-extrabold text-2xl sm:text-3xl leading-none tabular-nums ${
                  hud.timer <= 15 ? 'text-rose-400 animate-pulse' : 'text-fuchsia-300'
                }`}
                style={{ textShadow: '0 2px 6px rgba(0,0,0,0.9)' }}
              >
                {String(Math.ceil(hud.timer)).padStart(2, '0')}
              </span>
              <span className="text-[8px] sm:text-[9px] font-bold tracking-widest text-slate-300 leading-none">
                TIME
              </span>
            </div>
          </div>

          {/* Compact Utility Buttons directly below timer */}
          <div className="pointer-events-auto flex items-center gap-1 mt-1">
            <button
              onClick={onTogglePause}
              title="Pause"
              className="w-7 h-7 rounded bg-slate-950/70 hover:bg-slate-800 border border-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onToggleAudio}
              title="Audio"
              className="w-7 h-7 rounded bg-slate-950/70 hover:bg-slate-800 border border-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-rose-400" />}
            </button>
            <button
              onClick={onToggleCustomizeTouch}
              title="Customize Touch Controls"
              className="w-7 h-7 rounded bg-slate-950/70 hover:bg-slate-800 border border-white/25 text-amber-300 flex items-center justify-center cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onExit}
              title="Exit to Menu"
              className="w-7 h-7 rounded bg-slate-950/70 hover:bg-slate-800 border border-white/25 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* PLAYER 2 / CPU TEAM PANEL */}
        <div className="flex-1 flex flex-col gap-1 items-end max-w-[44%]">
          <div className="w-full flex items-start gap-1.5 sm:gap-2 flex-row-reverse">
            <FighterPortrait
              fighter={p2ActiveCfg}
              flip
              className="w-11 h-11 sm:w-14 sm:h-14 rounded-sm"
            />
            <div className="flex-1 min-w-0 pt-0.5">
              <div
                className="relative h-5 sm:h-6 chrome-bevel p-[2.5px] overflow-hidden"
                style={{ transform: 'skewX(14deg)' }}
              >
                <div className="relative w-full h-full bg-[#1a0a24] overflow-hidden">
                  <div
                    className="absolute inset-y-0 right-0 bg-gradient-to-l from-rose-600 to-rose-400 transition-all duration-150"
                    style={{ width: `${p2RedPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 right-0 bg-gradient-to-l from-amber-300 via-yellow-300 to-lime-400 transition-all duration-75"
                    style={{ width: `${p2HpPct}%` }}
                  />
                  <div className="absolute inset-x-0 top-0 h-[35%] bg-white/30" />
                </div>
              </div>
              <div className="flex items-center justify-between flex-row-reverse mt-0.5 px-1">
                <span className="font-arcade font-extrabold text-sm sm:text-lg text-white arcade-stroke uppercase leading-none">
                  {p2ActiveCfg.name}
                </span>
                <span className="font-mono text-[10px] sm:text-xs font-bold text-amber-200 arcade-stroke tabular-nums">
                  {Math.ceil(p2ActiveMember.hp)}/{p2ActiveMember.maxHp}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-0.5 pr-6 sm:pr-10 items-end">
            {p2Bench.map(({ m, idx }) => {
              const cfg = getFighterById(m.fighterId, customFighters);
              const pct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
              return (
                <div key={idx} className="flex items-center flex-row-reverse gap-1.5">
                  <FighterPortrait fighter={cfg} flip dimmed={m.ko} className="w-6 h-6 sm:w-7 sm:h-7 rounded-[2px]" />
                  <div className="w-28 sm:w-44 h-2.5 sm:h-3 chrome-bevel p-[1.5px]" style={{ transform: 'skewX(14deg)' }}>
                    <div className="w-full h-full bg-[#190a24] relative overflow-hidden">
                      <div
                        className="absolute inset-y-0 right-0 bg-gradient-to-l from-lime-400 via-emerald-400 to-cyan-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-arcade text-[10px] sm:text-xs text-slate-100 arcade-stroke uppercase">
                    {m.ko ? 'KO' : cfg.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* MID OVERLAYS: COMBO BURSTS & SUPER/KO ANNOUNCEMENTS */}
      <div className="relative flex-1 flex items-center justify-center">
        {hud.p1Combo >= 2 && (
          <div className="absolute left-4 sm:left-8 top-6 combo-pop">
            <div className="font-arcade font-extrabold text-5xl sm:text-7xl text-yellow-300 arcade-stroke-gold leading-none tabular-nums">
              {hud.p1Combo}
            </div>
            <div className="font-arcade font-extrabold text-lg sm:text-2xl text-white arcade-stroke -mt-1">
              HITS COMBO!
            </div>
          </div>
        )}
        {hud.p2Combo >= 2 && (
          <div className="absolute right-4 sm:right-8 top-6 text-right combo-pop">
            <div className="font-arcade font-extrabold text-5xl sm:text-7xl text-rose-400 arcade-stroke leading-none tabular-nums">
              {hud.p2Combo}
            </div>
            <div className="font-arcade font-extrabold text-lg sm:text-2xl text-white arcade-stroke -mt-1">
              HITS COMBO!
            </div>
          </div>
        )}

        {hud.superFlashActive && (
          <div className="flex flex-col items-center animate-pulse">
            <div
              className="font-arcade font-extrabold text-5xl sm:text-7xl italic uppercase arcade-stroke-gold tracking-wider"
              style={{ color: hud.superFlashColor }}
            >
              {hud.superFlashName}
            </div>
          </div>
        )}

        {!hud.superFlashActive && hud.announcement && (
          <div className="flex flex-col items-center text-center">
            <div className="font-arcade font-extrabold text-5xl sm:text-8xl text-amber-300 arcade-stroke-gold uppercase leading-none">
              {hud.announcement}
            </div>
            {hud.announcementSub && (
              <div className="font-arcade font-bold text-xl sm:text-3xl text-white arcade-stroke mt-1">
                {hud.announcementSub}
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM BAR: Classic MvC2 LEVEL 1/2/3 Hyper Combo Orbs & Tapered Energy Gauges */}
      <div className="w-full max-w-[1440px] mx-auto flex items-end justify-between gap-4 px-1 pb-0.5">
        {/* P1 HYPER METER */}
        <div className="flex items-center gap-2">
          <div
            className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-full chrome-bevel p-[3px] flex items-center justify-center ${
              p1Level >= 1 ? 'energy-glow' : ''
            }`}
          >
            <div className="w-full h-full rounded-full bg-gradient-to-b from-purple-700 via-indigo-950 to-slate-950 flex flex-col items-center justify-center">
              <span
                className={`font-arcade font-extrabold text-xl sm:text-2xl leading-none tabular-nums ${
                  p1Level >= 1 ? 'text-lime-300' : 'text-slate-400'
                }`}
              >
                {p1Level}
              </span>
              <span className="text-[7px] sm:text-[8px] font-bold text-slate-200 tracking-wider leading-none">
                LEVEL
              </span>
            </div>
          </div>
          <div className="w-36 sm:w-56 h-3.5 sm:h-4 chrome-bevel p-[2px]" style={{ transform: 'skewX(-16deg)' }}>
            <div className="w-full h-full bg-slate-950 relative overflow-hidden">
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-100 ${
                  p1Level >= 2
                    ? 'bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-300'
                    : p1Level >= 1
                      ? 'bg-gradient-to-r from-rose-500 via-amber-400 to-cyan-300'
                      : 'bg-gradient-to-r from-sky-500 to-cyan-300'
                }`}
                style={{ width: `${p1FillPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* P2 HYPER METER */}
        <div className="flex items-center flex-row-reverse gap-2">
          <div
            className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-full chrome-bevel p-[3px] flex items-center justify-center ${
              p2Level >= 1 ? 'energy-glow' : ''
            }`}
          >
            <div className="w-full h-full rounded-full bg-gradient-to-b from-purple-700 via-indigo-950 to-slate-950 flex flex-col items-center justify-center">
              <span
                className={`font-arcade font-extrabold text-xl sm:text-2xl leading-none tabular-nums ${
                  p2Level >= 1 ? 'text-cyan-300' : 'text-slate-400'
                }`}
              >
                {p2Level}
              </span>
              <span className="text-[7px] sm:text-[8px] font-bold text-slate-200 tracking-wider leading-none">
                LEVEL
              </span>
            </div>
          </div>
          <div className="w-36 sm:w-56 h-3.5 sm:h-4 chrome-bevel p-[2px]" style={{ transform: 'skewX(16deg)' }}>
            <div className="w-full h-full bg-slate-950 relative overflow-hidden">
              <div
                className="absolute inset-y-0 right-0 bg-gradient-to-l from-amber-400 via-cyan-400 to-blue-500 transition-all duration-100"
                style={{ width: `${p2FillPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
