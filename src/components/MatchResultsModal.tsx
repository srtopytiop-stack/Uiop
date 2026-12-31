import { Home, RotateCcw, Trophy, Users } from 'lucide-react';
import { getFighterById } from '../data/roster';
import { FighterConfig, HudSnapshot } from '../types/game';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  hud: HudSnapshot;
  customFighters: FighterConfig[];
  onRematch: () => void;
  onSelectFighters: () => void;
  onHome: () => void;
}

export function MatchResultsModal({ hud, customFighters, onRematch, onSelectFighters, onHome }: Props) {
  const playerWon = hud.winnerSide === 0;
  const winTeam = playerWon ? hud.p1Team : hud.p2Team;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="chrome-panel rounded-2xl max-w-xl w-full p-6 border-2 border-amber-400/70 text-center shadow-2xl">
        <div className="flex justify-center mb-2">
          <Trophy className={`w-12 h-12 ${playerWon ? 'text-amber-300' : 'text-rose-400'}`} />
        </div>
        <h2
          className={`font-arcade font-extrabold text-5xl sm:text-6xl leading-none arcade-stroke-gold ${
            playerWon ? 'text-amber-300' : 'text-rose-400'
          }`}
          dir="ltr"
        >
          {playerWon ? 'VICTORY!' : 'DEFEAT'}
        </h2>
        <p className="text-sm text-slate-200 mt-1.5">
          {playerWon ? 'انتصر فريقك في معركة 3 ضد 3!' : 'تفوق فريق CPU هذه الجولة، حاول مجدداً!'}
        </p>

        {/* Winning Team Portraits */}
        <div className="mt-5 flex items-center justify-center gap-3">
          {winTeam.map((m, i) => {
            const cfg = getFighterById(m.fighterId, customFighters);
            return (
              <div key={i} className="flex flex-col items-center gap-1">
                <FighterPortrait fighter={cfg} dimmed={m.ko} className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg" />
                <span className="font-arcade font-bold text-base text-white">{cfg.name}</span>
              </div>
            );
          })}
        </div>

        {/* Clean Tabular Match Stats */}
        <div className="mt-5 grid grid-cols-3 gap-3 py-3 border-y border-white/10 text-center">
          <div>
            <div className="text-[11px] text-slate-300">النتيجة</div>
            <div className="font-mono text-lg font-bold text-amber-300 tabular-nums">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-300">أطول كومبو</div>
            <div className="font-mono text-lg font-bold text-cyan-300 tabular-nums">
              {hud.maxComboP1} HIT
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-300">الضرر الإجمالي</div>
            <div className="font-mono text-lg font-bold text-emerald-300 tabular-nums">
              {hud.damageDealtP1}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onRematch}
            className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة القتال</span>
          </button>
          <button
            onClick={onSelectFighters}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm cursor-pointer"
          >
            <Users className="w-4 h-4 text-sky-300" />
            <span>تغيير الفريق</span>
          </button>
          <button
            onClick={onHome}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm cursor-pointer"
          >
            <Home className="w-4 h-4 text-slate-300" />
            <span>الرئيسية</span>
          </button>
        </div>
      </div>
    </div>
  );
}
