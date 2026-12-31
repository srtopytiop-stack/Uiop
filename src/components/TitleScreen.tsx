import { Download, Gamepad2, Palette, Play, Users, Volume2, VolumeX } from 'lucide-react';
import { KEYART_URL } from '../data/stages';
import { Difficulty } from '../types/game';

interface Props {
  difficulty: Difficulty;
  wins: number;
  losses: number;
  highScore: number;
  sfxEnabled: boolean;
  customCount: number;
  onQuickPlay: () => void;
  onOpenSelect: () => void;
  onOpenEditor: () => void;
  onOpenGodotModal: () => void;
  onToggleAudio: () => void;
  onChangeDifficulty: (d: Difficulty) => void;
}

export function TitleScreen({
  difficulty,
  wins,
  losses,
  highScore,
  sfxEnabled,
  customCount,
  onQuickPlay,
  onOpenSelect,
  onOpenEditor,
  onOpenGodotModal,
  onToggleAudio,
  onChangeDifficulty,
}: Props) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col bg-[#0d1b36]">
      {/* Sunlit Clocktower HD Keyart Backdrop */}
      <img
        src={KEYART_URL}
        alt="Iron Fist Arena Clocktower Courtyard"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Measured scrim for crisp contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#07142b]/45 via-[#07142b]/35 to-[#060f20]/90" />

      {/* Clean 3-Zone Top Bar */}
      <header className="relative z-10 w-full max-w-[1440px] mx-auto flex items-center justify-between gap-6 px-5 py-4" dir="ltr">
        <div className="font-arcade font-extrabold text-2xl text-amber-300 arcade-stroke tracking-wider whitespace-nowrap shrink-0">
          IRON FIST ARENA
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-100">
          <button onClick={onOpenSelect} className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            Fighters & Stages
          </button>
          <button onClick={onOpenEditor} className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            Fighter Editor
          </button>
          <button onClick={onOpenGodotModal} className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            Godot 4.8 ZIP
          </button>
          <button onClick={onToggleAudio} className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer">
            {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
            <span>{sfxEnabled ? 'Audio On' : 'Muted'}</span>
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onOpenGodotModal}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تحميل مشروع Godot ZIP</span>
          </button>
        </div>
      </header>

      {/* Main Focal Hero */}
      <main className="relative z-10 flex-1 w-full max-w-[1200px] mx-auto px-5 py-6 flex flex-col items-center justify-center text-center">
        <div className="font-mono text-xs sm:text-sm font-bold text-amber-200 arcade-stroke tracking-widest mb-2" dir="ltr">
          3 vs 3 TAG TEAM · ARCADE HD · ROOK &amp; VANTA
        </div>

        <h1 className="font-arcade font-extrabold text-[clamp(3.2rem,8.5vw,6.8rem)] leading-[0.88] text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-600 drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]" dir="ltr">
          IRON FIST ARENA
        </h1>

        <p className="mt-3 max-w-xl text-base sm:text-lg text-slate-100 font-semibold leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          لعبة قتال أركيد 3 ضد 3 بأسلوب ألعاب Xbox الكلاسيكية مع شخصيتي ROOK وVANTA، ساحات HD متحركة، محرر شخصيات متكامل، وأزرار لمس قابلة للتخصيص لهواتف Android، إضافة إلى حزمة Godot 4.8 الكاملة الجاهزة للتحميل.
        </p>

        {/* Primary Action Cluster */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            onClick={onQuickPlay}
            className="flex items-center gap-2.5 px-8 py-3.5 rounded-lg bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 hover:brightness-110 active:scale-95 text-slate-950 font-arcade font-extrabold text-2xl sm:text-3xl shadow-[0_8px_28px_rgba(245,158,11,0.45)] border-2 border-yellow-100 transition-all cursor-pointer"
          >
            <Play className="w-6 h-6 fill-slate-950" />
            <span>ابدأ القتال الآن</span>
          </button>

          <button
            onClick={onOpenSelect}
            className="flex items-center gap-2 px-6 py-3.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-white font-bold text-base border border-white/30 transition-colors cursor-pointer"
          >
            <Users className="w-5 h-5 text-cyan-300" />
            <span>اختيار الفريق والساحة</span>
          </button>

          <button
            onClick={onOpenEditor}
            className="flex items-center gap-2 px-6 py-3.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-white font-bold text-base border border-white/30 transition-colors cursor-pointer"
          >
            <Palette className="w-5 h-5 text-amber-300" />
            <span>محرر الشخصيات {customCount > 0 ? `(${customCount})` : ''}</span>
          </button>
        </div>

        {/* Difficulty Segmented Control */}
        <div className="mt-6 flex items-center gap-1 p-1 rounded-lg bg-slate-950/80 border border-white/20">
          {([
            { v: 0 as Difficulty, label: 'سهل' },
            { v: 1 as Difficulty, label: 'متوسط' },
            { v: 2 as Difficulty, label: 'صعب (Arcade)' },
          ]).map((opt) => (
            <button
              key={opt.v}
              onClick={() => onChangeDifficulty(opt.v)}
              className={`px-4 py-1.5 rounded-md text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                difficulty === opt.v
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Clean Unboxed Stats & Controls Row */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-200 font-semibold drop-shadow">
          <span className="tabular-nums">الفوز / الخسارة: {wins} - {losses}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">أعلى نتيجة: {highScore.toLocaleString()}</span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1.5" dir="ltr">
            <Gamepad2 className="w-4 h-4 text-amber-300" />
            <span>A/D Move · W Jump · J Light · K Heavy · I Special · U Super · L Block · Q Tag · E Assist</span>
          </span>
        </div>
      </main>
    </div>
  );
}
