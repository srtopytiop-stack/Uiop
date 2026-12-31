import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Save, Trash2, Upload, Volume2 } from 'lucide-react';
import { buildDefaultAnimations } from '../data/roster';
import { AudioManager } from '../engine/AudioManager';
import { drawFighter } from '../engine/SpriteRenderer';
import { FighterConfig, FighterState } from '../types/game';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  customFighters: FighterConfig[];
  onSaveFighter: (fighter: FighterConfig) => void;
  onDeleteFighter: (id: string) => void;
  onBack: () => void;
}

const ANIM_LIST: FighterState[] = [
  'idle', 'walk', 'run', 'jump', 'crouch',
  'light', 'heavy', 'special', 'super',
  'block', 'hit', 'knockdown', 'getup',
  'victory', 'defeat', 'taunt',
];

export function FighterEditor({ customFighters, onSaveFighter, onDeleteFighter, onBack }: Props) {
  const [name, setName] = useState('NOVA');
  const [nameAr, setNameAr] = useState('نوفا');
  const [archetype, setArchetype] = useState('Custom Striker');
  const [primaryColor, setPrimaryColor] = useState('#0ea5e9');
  const [accentColor, setAccentColor] = useState('#facc15');
  const [columns, setColumns] = useState(8);
  const [rows, setRows] = useState(10);
  const [scale, setScale] = useState(1.2);
  const [maxHp, setMaxHp] = useState(1050);
  const [walkSpeed, setWalkSpeed] = useState(330);
  const [lightDamage, setLightDamage] = useState(60);
  const [heavyDamage, setHeavyDamage] = useState(115);
  const [specialDamage, setSpecialDamage] = useState(165);
  const [superDamage, setSuperDamage] = useState(295);
  const [attackRange, setAttackRange] = useState(125);
  const [spriteSheetUrl, setSpriteSheetUrl] = useState<string | undefined>(undefined);
  const [portraitUrl, setPortraitUrl] = useState<string | undefined>(undefined);
  const [sounds, setSounds] = useState<Record<string, string>>({});
  const [previewAnim, setPreviewAnim] = useState<FighterState>('idle');
  const [animations, setAnimations] = useState(() =>
    buildDefaultAnimations(60, 115, 165, 295, 125)
  );
  const [feedback, setFeedback] = useState('');

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const draftFighter: FighterConfig = {
    id: `custom_${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'fighter'}`,
    name: name.trim().toUpperCase() || 'FIGHTER',
    nameAr: nameAr.trim() || name.trim(),
    archetype,
    primaryColor,
    secondaryColor: '#0f172a',
    accentColor,
    renderMode: spriteSheetUrl ? 'spritesheet' : 'procedural_hd',
    spriteSheetUrl,
    portraitUrl,
    columns,
    rows,
    scale,
    stats: {
      maxHp,
      walkSpeed,
      runSpeed: Math.round(walkSpeed * 1.6),
      jumpForce: 800,
      dashSpeed: Math.round(walkSpeed * 2.3),
      lightDamage,
      heavyDamage,
      specialDamage,
      superDamage,
      attackRange,
    },
    animations,
    sounds,
    isCustom: true,
  };

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#1e3a8a');
      grad.addColorStop(1, '#091124');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle floor grid
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(0, 265);
      ctx.lineTo(canvas.width, 265);
      ctx.stroke();

      drawFighter(ctx, draftFighter, canvas.width * 0.5, 262, true, previewAnim, t, {
        floorY: 262,
        scaleMult: 0.92,
      });
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  });

  const readFileAsDataUrl = (file: File, cb: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSheetUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readFileAsDataUrl(file, (url) => {
      setSpriteSheetUrl(url);
      setFeedback(`تم استيراد Sprite Sheet: ${file.name}`);
    });
  };

  const handlePortraitUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readFileAsDataUrl(file, (url) => {
      setPortraitUrl(url);
      setFeedback(`تم استيراد صورة الشخصية: ${file.name}`);
    });
  };

  const handleSoundUpload = (key: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readFileAsDataUrl(file, (url) => {
      setSounds((prev) => ({ ...prev, [key]: url }));
      setFeedback(`تم ربط الصوت (${key}): ${file.name}`);
    });
  };

  const updateAnimField = (field: 'row' | 'start' | 'end' | 'fps' | 'loop', value: number | boolean) => {
    setAnimations((prev) => ({
      ...prev,
      [previewAnim]: {
        ...prev[previewAnim],
        [field]: value,
      },
    }));
  };

  const handleSave = () => {
    onSaveFighter(draftFighter);
    setFeedback(`تم حفظ الشخصية "${draftFighter.name}" وإضافتها فوراً إلى قائمة المقاتلين.`);
    AudioManager.playSelect();
  };

  const handleExportGodotJson = () => {
    const godotPack = {
      schema_version: '2.0',
      id: draftFighter.id,
      name: draftFighter.name,
      archetype: draftFighter.archetype,
      colors: { primary: draftFighter.primaryColor, accent: draftFighter.accentColor },
      sprites: {
        sheet: 'sprites.png',
        portrait: 'portrait.jpg',
        columns: draftFighter.columns,
        rows: draftFighter.rows,
        scale: draftFighter.scale,
      },
      stats: {
        max_hp: draftFighter.stats.maxHp,
        walk_speed: draftFighter.stats.walkSpeed,
        jump_force: draftFighter.stats.jumpForce,
        dash_speed: draftFighter.stats.dashSpeed,
        attack_range: draftFighter.stats.attackRange,
      },
      animations: draftFighter.animations,
    };
    const blob = new Blob([JSON.stringify(godotPack, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${draftFighter.id}_character.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setFeedback(`تم تصدير ملف إعداد Godot 4.8: ${draftFighter.id}_character.json`);
  };

  const activeAnimCfg = animations[previewAnim];

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#0b1933] to-[#071022] text-slate-50 px-4 sm:px-6 py-5">
      <div className="max-w-[1280px] mx-auto">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm font-bold text-slate-200 hover:text-amber-300 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة</span>
          </button>
          <h1 className="font-arcade font-extrabold text-3xl text-amber-300 arcade-stroke" dir="ltr">
            FIGHTER EDITOR &amp; PACK CREATOR
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportGodotJson}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير Godot JSON</span>
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ الشخصية</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div className="mt-3 px-4 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-sm font-semibold">
            {feedback}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
          {/* LIVE PREVIEW COLUMN */}
          <div className="flex flex-col gap-4">
            <div className="chrome-panel rounded-xl p-4 border border-white/15">
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-sm text-amber-300">معاينة حية للحركة</span>
                <FighterPortrait fighter={draftFighter} className="w-10 h-10 rounded" />
              </div>
              <canvas
                ref={previewCanvasRef}
                width={320}
                height={300}
                className="w-full rounded-lg border border-white/15"
              />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ANIM_LIST.map((st) => (
                  <button
                    key={st}
                    onClick={() => setPreviewAnim(st)}
                    className={`px-2 py-1 rounded text-[11px] font-bold uppercase cursor-pointer ${
                      previewAnim === st
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Saved Custom Fighters */}
            {customFighters.length > 0 && (
              <div className="chrome-panel rounded-xl p-4 border border-white/15">
                <h2 className="text-sm font-bold text-sky-300 mb-2">حزم الشخصيات المحفوظة ({customFighters.length})</h2>
                <div className="flex flex-col gap-2">
                  {customFighters.map((cf) => (
                    <div key={cf.id} className="flex items-center justify-between bg-slate-950/60 px-3 py-2 rounded-lg">
                      <div className="flex items-center gap-2">
                        <FighterPortrait fighter={cf} className="w-8 h-8 rounded" />
                        <span className="font-arcade font-bold text-lg">{cf.name}</span>
                      </div>
                      <button
                        onClick={() => onDeleteFighter(cf.id)}
                        className="p-1.5 text-rose-400 hover:text-rose-300 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* EDITOR CONTROLS COLUMN */}
          <div className="flex flex-col gap-4">
            {/* Identity & Assets */}
            <div className="chrome-panel rounded-xl p-4 border border-white/15 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                الاسم الإنجليزي
                <input value={name} onChange={(e) => setName(e.target.value)} className="bg-slate-950 border border-white/20 rounded px-3 py-2 text-sm text-white" />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                الاسم العربي
                <input value={nameAr} onChange={(e) => setNameAr(e.target.value)} className="bg-slate-950 border border-white/20 rounded px-3 py-2 text-sm text-white" />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                الأسلوب القتالي
                <input value={archetype} onChange={(e) => setArchetype(e.target.value)} className="bg-slate-950 border border-white/20 rounded px-3 py-2 text-sm text-white" />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                اللون الأساسي
                <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="h-9 w-full bg-slate-950 border border-white/20 rounded cursor-pointer" />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                لون الطاقة والدرع
                <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-9 w-full bg-slate-950 border border-white/20 rounded cursor-pointer" />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                الحجم (Scale: {scale.toFixed(2)})
                <input type="range" min="0.7" max="1.9" step="0.05" value={scale} onChange={(e) => setScale(parseFloat(e.target.value))} className="accent-amber-400 mt-2" />
              </label>

              {/* Upload Sprite Sheet */}
              <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-sky-600/30 hover:bg-sky-600/45 border border-sky-400/50 text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4 text-sky-300" />
                <span>استيراد Sprite Sheet</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleSheetUpload} className="hidden" />
              </label>

              {/* Upload Portrait */}
              <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-purple-600/30 hover:bg-purple-600/45 border border-purple-400/50 text-xs font-bold cursor-pointer">
                <Upload className="w-4 h-4 text-purple-300" />
                <span>استيراد Portrait</span>
                <input type="file" accept="image/*" onChange={handlePortraitUpload} className="hidden" />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                  الأعمدة
                  <input type="number" min={1} max={32} value={columns} onChange={(e) => setColumns(Math.max(1, Number(e.target.value)))} className="bg-slate-950 border border-white/20 rounded px-2 py-1.5 text-sm text-white" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                  الصفوف
                  <input type="number" min={1} max={32} value={rows} onChange={(e) => setRows(Math.max(1, Number(e.target.value)))} className="bg-slate-950 border border-white/20 rounded px-2 py-1.5 text-sm text-white" />
                </label>
              </div>
            </div>

            {/* Frame Slicer for Selected Animation */}
            <div className="chrome-panel rounded-xl p-4 border border-white/15">
              <h2 className="text-sm font-bold text-amber-300 mb-3" dir="ltr">
                Animation Frame Controls: {previewAnim.toUpperCase()}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                  Row (الصف)
                  <input type="number" min={0} max={Math.max(0, rows - 1)} value={activeAnimCfg.row} onChange={(e) => updateAnimField('row', Number(e.target.value))} className="bg-slate-950 border border-white/20 rounded px-2 py-1.5 text-sm text-white" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                  Start Frame
                  <input type="number" min={0} max={Math.max(0, columns - 1)} value={activeAnimCfg.start} onChange={(e) => updateAnimField('start', Number(e.target.value))} className="bg-slate-950 border border-white/20 rounded px-2 py-1.5 text-sm text-white" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                  End Frame
                  <input type="number" min={0} max={Math.max(0, columns - 1)} value={activeAnimCfg.end} onChange={(e) => updateAnimField('end', Number(e.target.value))} className="bg-slate-950 border border-white/20 rounded px-2 py-1.5 text-sm text-white" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold text-slate-300">
                  Speed (FPS)
                  <input type="number" min={1} max={60} value={activeAnimCfg.fps} onChange={(e) => updateAnimField('fps', Number(e.target.value))} className="bg-slate-950 border border-white/20 rounded px-2 py-1.5 text-sm text-white" />
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-300 mt-5 cursor-pointer">
                  <input type="checkbox" checked={activeAnimCfg.loop} onChange={(e) => updateAnimField('loop', e.target.checked)} className="accent-amber-400 w-4 h-4" />
                  <span>Loop</span>
                </label>
              </div>
            </div>

            {/* Combat Stats */}
            <div className="chrome-panel rounded-xl p-4 border border-white/15">
              <h2 className="text-sm font-bold text-amber-300 mb-3">إحصائيات القتال والضرر والمدى</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-bold text-slate-300">
                <label className="flex flex-col gap-1">
                  HP ({maxHp})
                  <input type="range" min={600} max={1800} step={20} value={maxHp} onChange={(e) => setMaxHp(Number(e.target.value))} className="accent-emerald-400" />
                </label>
                <label className="flex flex-col gap-1">
                  Speed ({walkSpeed})
                  <input type="range" min={200} max={500} step={10} value={walkSpeed} onChange={(e) => setWalkSpeed(Number(e.target.value))} className="accent-sky-400" />
                </label>
                <label className="flex flex-col gap-1">
                  Range ({attackRange}px)
                  <input type="range" min={90} max={200} step={5} value={attackRange} onChange={(e) => setAttackRange(Number(e.target.value))} className="accent-cyan-400" />
                </label>
                <label className="flex flex-col gap-1">
                  Light ({lightDamage})
                  <input type="range" min={30} max={110} step={2} value={lightDamage} onChange={(e) => setLightDamage(Number(e.target.value))} className="accent-blue-400" />
                </label>
                <label className="flex flex-col gap-1">
                  Heavy ({heavyDamage})
                  <input type="range" min={60} max={200} step={5} value={heavyDamage} onChange={(e) => setHeavyDamage(Number(e.target.value))} className="accent-amber-400" />
                </label>
                <label className="flex flex-col gap-1">
                  Special ({specialDamage})
                  <input type="range" min={100} max={260} step={5} value={specialDamage} onChange={(e) => setSpecialDamage(Number(e.target.value))} className="accent-purple-400" />
                </label>
                <label className="flex flex-col gap-1">
                  Super ({superDamage})
                  <input type="range" min={180} max={450} step={5} value={superDamage} onChange={(e) => setSuperDamage(Number(e.target.value))} className="accent-rose-400" />
                </label>
              </div>
            </div>

            {/* Custom Sound Clips */}
            <div className="chrome-panel rounded-xl p-4 border border-white/15">
              <h2 className="text-sm font-bold text-amber-300 mb-3">استيراد أصوات مخصصة للشخصية (WAV / OGG / MP3)</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(['light', 'heavy', 'special', 'super'] as const).map((k) => (
                  <div key={k} className="flex items-center gap-1 bg-slate-950/70 p-2 rounded-lg border border-white/10">
                    <label className="flex-1 text-xs font-bold uppercase cursor-pointer truncate">
                      {sounds[k] ? `✓ ${k}` : `+ ${k}`}
                      <input type="file" accept="audio/*" onChange={(e) => handleSoundUpload(k, e)} className="hidden" />
                    </label>
                    {sounds[k] && (
                      <button
                        type="button"
                        onClick={() => AudioManager.playCustomUrl(sounds[k])}
                        className="p-1 text-amber-300 hover:text-amber-200 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
