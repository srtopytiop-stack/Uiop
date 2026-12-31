import { ArrowRight, Play, Shuffle, Swords } from 'lucide-react';
import { getAllFighters, getFighterById } from '../data/roster';
import { STAGES } from '../data/stages';
import { Difficulty, FighterConfig } from '../types/game';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  playerTeam: [string, string, string];
  cpuTeam: [string, string, string];
  selectedStage: string;
  difficulty: Difficulty;
  customFighters: FighterConfig[];
  onChangePlayerTeam: (next: [string, string, string]) => void;
  onChangeCpuTeam: (next: [string, string, string]) => void;
  onChangeStage: (id: string) => void;
  onChangeDifficulty: (d: Difficulty) => void;
  onStartMatch: () => void;
  onBack: () => void;
}

export function CharacterSelect({
  playerTeam,
  cpuTeam,
  selectedStage,
  difficulty,
  customFighters,
  onChangePlayerTeam,
  onChangeCpuTeam,
  onChangeStage,
  onChangeDifficulty,
  onStartMatch,
  onBack,
}: Props) {
  const roster = getAllFighters(customFighters);

  const cycleSlot = (slotIdx: 0 | 1 | 2, fighterId: string) => {
    const next = [...playerTeam] as [string, string, string];
    next[slotIdx] = fighterId;
    onChangePlayerTeam(next);
  };

  const assignNextAvailable = (fighterId: string) => {
    const idx = playerTeam.findIndex((id) => id === fighterId);
    if (idx !== -1) return;
    const next = [...playerTeam] as [string, string, string];
    next[0] = playerTeam[1];
    next[1] = playerTeam[2];
    next[2] = fighterId;
    onChangePlayerTeam(next);
  };

  const randomizeTeams = () => {
    const pool = [...roster];
    const pick = () => pool[Math.floor(Math.random() * pool.length)].id;
    onChangePlayerTeam([pick(), pick(), pick()]);
    onChangeCpuTeam([pick(), pick(), pick()]);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#0b1933] via-[#102247] to-[#070f21] text-slate-50 px-4 sm:px-8 py-5 flex flex-col">
      {/* Header */}
      <div className="w-full max-w-[1280px] mx-auto flex items-center justify-between gap-4 pb-4 border-b border-white/10">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm font-bold text-slate-200 hover:text-amber-300 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة للرئيسية</span>
        </button>

        <h1 className="font-arcade font-extrabold text-3xl sm:text-4xl text-amber-300 arcade-stroke tracking-wider" dir="ltr">
          3v3 TEAM &amp; STAGE SELECT
        </h1>

        <button
          onClick={randomizeTeams}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>فرق عشوائية</span>
        </button>
      </div>

      {/* Main Layout */}
      <div className="w-full max-w-[1280px] mx-auto flex-1 py-5 flex flex-col gap-6">
        {/* Teams Preview Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-center">
          {/* Player Team */}
          <div className="chrome-panel rounded-xl p-4 border border-sky-400/30">
            <div className="flex items-center justify-between mb-3">
              <span className="font-arcade font-bold text-xl text-sky-300" dir="ltr">PLAYER 1 TEAM</span>
              <span className="text-xs text-slate-300">انقر لاختيار أو استبدال المقاتلين</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {playerTeam.map((fid, slot) => {
                const cfg = getFighterById(fid, customFighters);
                return (
                  <div key={slot} className="flex flex-col items-center gap-1.5">
                    <FighterPortrait fighter={cfg} className="w-full aspect-square max-w-[100px] rounded-md" />
                    <span className="font-arcade font-extrabold text-lg text-white leading-none">{cfg.name}</span>
                    <span className="text-[11px] text-amber-200 tabular-nums">HP {cfg.stats.maxHp}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <Swords className="w-9 h-9 text-amber-400" />
            <span className="font-arcade font-extrabold text-3xl text-white arcade-stroke">VS</span>
          </div>

          {/* CPU Team */}
          <div className="chrome-panel rounded-xl p-4 border border-rose-400/30">
            <div className="flex items-center justify-between mb-3">
              <span className="font-arcade font-bold text-xl text-rose-300" dir="ltr">CPU TEAM</span>
              <div className="flex items-center gap-1 bg-slate-950/70 p-0.5 rounded-md">
                {(['سهل', 'متوسط', 'صعب'] as const).map((lbl, idx) => (
                  <button
                    key={lbl}
                    onClick={() => onChangeDifficulty(idx as Difficulty)}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                      difficulty === idx ? 'bg-rose-500 text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {cpuTeam.map((fid, slot) => {
                const cfg = getFighterById(fid, customFighters);
                return (
                  <div key={slot} className="flex flex-col items-center gap-1.5">
                    <FighterPortrait fighter={cfg} flip className="w-full aspect-square max-w-[100px] rounded-md" />
                    <span className="font-arcade font-extrabold text-lg text-white leading-none">{cfg.name}</span>
                    <span className="text-[11px] text-slate-300 tabular-nums">HP {cfg.stats.maxHp}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Roster Grid */}
        <section>
          <h2 className="text-sm font-bold text-amber-300 mb-3">
            قائمة المقاتلين ({roster.length}) — اضغط على المقاتل لإضافته، أو اختر الخانة 1 / 2 / 3
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {roster.map((f) => {
              const slotIdx = playerTeam.indexOf(f.id);
              const isSelected = slotIdx !== -1;
              return (
                <div
                  key={f.id}
                  onClick={() => assignNextAvailable(f.id)}
                  className={`chrome-panel rounded-lg p-2.5 border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 ring-2 ring-amber-400/50'
                      : 'border-white/15 hover:border-sky-400/60'
                  }`}
                >
                  <FighterPortrait fighter={f} className="w-full aspect-square rounded-md mb-2" />
                  <div className="font-arcade font-extrabold text-xl text-white leading-none text-center">
                    {f.name}
                  </div>
                  <div className="text-[11px] text-slate-300 text-center truncate mt-0.5">
                    {f.archetype}
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
                    {[0, 1, 2].map((s) => (
                      <button
                        key={s}
                        onClick={() => cycleSlot(s as 0 | 1 | 2, f.id)}
                        className={`w-6 h-5 rounded text-[10px] font-bold cursor-pointer ${
                          playerTeam[s] === f.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {s + 1}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Stage Selector */}
        <section>
          <h2 className="text-sm font-bold text-amber-300 mb-3">اختر ساحة القتال (Arcade HD)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STAGES.map((st) => {
              const active = selectedStage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChangeStage(st.id)}
                  className={`relative aspect-[16/9] rounded-xl overflow-hidden text-left border-2 transition-all cursor-pointer group ${
                    active ? 'border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.4)]' : 'border-white/15 hover:border-white/40'
                  }`}
                >
                  <img
                    src={st.imageUrl}
                    alt={st.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <div>
                      <div className="font-arcade font-extrabold text-xl text-white leading-none">{st.name}</div>
                      <div className="text-xs text-amber-200 mt-0.5">{st.nameAr}</div>
                    </div>
                    {active && (
                      <span className="text-xs font-bold text-amber-300">المحددة</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Start Action Bar */}
        <div className="flex justify-center pt-2">
          <button
            onClick={onStartMatch}
            className="flex items-center gap-3 px-10 py-4 rounded-xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 hover:brightness-110 active:scale-95 text-slate-950 font-arcade font-extrabold text-3xl shadow-2xl border-2 border-yellow-100 cursor-pointer"
          >
            <Play className="w-7 h-7 fill-slate-950" />
            <span>انطلق إلى الحلبة</span>
          </button>
        </div>
      </div>
    </div>
  );
}
