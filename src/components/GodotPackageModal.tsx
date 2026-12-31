import { CheckCircle2, Download, FileArchive, Info, X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

const MODULES = [
  'project.godot (4.8 GL Compatibility · Android Landscape 1280×720)',
  'CharacterManager · CombatManager · AnimationManager',
  'AudioManager · EffectsManager · StageManager',
  'TeamManager · SaveManager · FighterEditor · Fighter · Main',
  'Characters/rook & Characters/vanta (original 1536×1920 PNG + HD portraits)',
  'Assets/Stages (clocktower.jpg · sky_temple.jpg · iron_foundry.jpg · keyart.jpg)',
  'Assets/Audio (13 real 16-bit PCM WAV SFX + arcade_bgm.wav)',
  'Scenes (TitleScreen · CharacterSelect · Main · Fighter · FighterEditor)',
];

export function GodotPackageModal({ onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="chrome-panel rounded-2xl max-w-2xl w-full p-6 border border-amber-400/50 text-slate-50 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <FileArchive className="w-8 h-8 text-amber-300 shrink-0" />
            <div>
              <h2 className="font-arcade font-extrabold text-2xl sm:text-3xl text-amber-300 leading-none" dir="ltr">
                IRON FIST ARENA — GODOT 4.8 ZIP
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                50 ملفاً متحققاً منها (CRC verified) · 7.67 MB · جاهز للاستيراد مباشرة في Godot 4.8 Android
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          {/* Primary Direct Download */}
          <a
            href="/Iron_Fist_Arena_Godot_4_8.zip"
            download="Iron_Fist_Arena_Godot_4_8.zip"
            className="flex items-center justify-center gap-2.5 w-full py-3.5 rounded-xl bg-gradient-to-b from-amber-300 to-orange-500 hover:brightness-110 text-slate-950 font-extrabold text-lg shadow-lg transition-all"
          >
            <Download className="w-5 h-5" />
            <span>تحميل Iron_Fist_Arena_Godot_4_8.zip</span>
          </a>

          {/* Included Contents */}
          <div className="bg-slate-950/60 rounded-xl p-4 border border-white/10">
            <h3 className="text-sm font-bold text-sky-300 mb-2">محتويات الحزمة الهندسية</h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200" dir="ltr">
              {MODULES.map((m) => (
                <li key={m} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Honest APK Limitation & Export Steps */}
          <div className="bg-amber-500/10 rounded-xl p-4 border border-amber-400/35 text-xs sm:text-sm leading-relaxed text-amber-100">
            <div className="flex items-center gap-2 font-bold text-amber-300 mb-1.5">
              <Info className="w-4 h-4" />
              <span>ملاحظة صادقة حول تصدير APK</span>
            </div>
            <p>
              بيئة الإنشاء لا تحتوي على محرك Godot 4.8 التنفيذي أو Android SDK/Export Templates، لذلك لا يمكن تجميع ملف <strong>.apk</strong> مباشرة هنا. لتحويل المشروع إلى APK على هاتفك أو حاسوبك:
            </p>
            <ol className="list-decimal list-inside mt-2 space-y-1 text-slate-100">
              <li>فك ضغط <strong>Iron_Fist_Arena_Godot_4_8.zip</strong>.</li>
              <li>افتح تطبيق <strong>Godot 4.8 Android</strong> واختر <strong>Import</strong> ثم حدد ملف <code>project.godot</code>.</li>
              <li>من القائمة افتح <strong>Project &gt; Export</strong> وأضف قالب <strong>Android</strong> المطابق لإصدار 4.8.</li>
              <li>اضغط <strong>Export Project</strong> لإنتاج ملف <code>IronFistArena.apk</code> وتثبيته مباشرة.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
