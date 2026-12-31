import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Home, SlidersHorizontal } from 'lucide-react';
import { ArcadeHUD } from './components/ArcadeHUD';
import { CharacterSelect } from './components/CharacterSelect';
import { FighterEditor } from './components/FighterEditor';
import { GodotPackageModal } from './components/GodotPackageModal';
import { MatchResultsModal } from './components/MatchResultsModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { AudioManager } from './engine/AudioManager';
import { CombatEngine } from './engine/CombatEngine';
import { loadSaveData, persistSaveData } from './engine/StorageManager';
import { Difficulty, FighterConfig, GameScreen, HudSnapshot, SaveData, TouchLayoutSettings } from './types/game';

type ActiveView = GameScreen | 'EDITOR';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [view, setView] = useState<ActiveView>('TITLE');
  const [showGodotModal, setShowGodotModal] = useState(false);
  const [customizingTouch, setCustomizingTouch] = useState(false);
  const [matchKey, setMatchKey] = useState(0);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<CombatEngine | null>(null);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  useEffect(() => {
    AudioManager.sfxEnabled = save.sfxEnabled;
    AudioManager.bgmEnabled = save.bgmEnabled;
  }, [save.sfxEnabled, save.bgmEnabled]);

  const toggleAudio = () => {
    AudioManager.unlock();
    updateSave((prev) => {
      const nextState = !prev.sfxEnabled;
      AudioManager.sfxEnabled = nextState;
      AudioManager.bgmEnabled = nextState;
      if (!nextState) AudioManager.stopBgm();
      else if (view === 'PLAYING') AudioManager.startBgm();
      return { ...prev, sfxEnabled: nextState, bgmEnabled: nextState };
    });
  };

  // Mount and manage 60fps CombatEngine during PLAYING / RESULTS
  useEffect(() => {
    if (view !== 'PLAYING' && view !== 'RESULTS') {
      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    if (view === 'RESULTS' && engineRef.current) return;

    const engine = new CombatEngine(
      canvas,
      save.playerTeam,
      save.cpuTeam,
      save.selectedStage,
      save.difficulty,
      save.customFighters,
      (snap) => setHud(snap),
      (winnerSide, finalSnap) => {
        setHud(finalSnap);
        updateSave((prev) => ({
          ...prev,
          wins: prev.wins + (winnerSide === 0 ? 1 : 0),
          losses: prev.losses + (winnerSide === 1 ? 1 : 0),
          highScore: Math.max(prev.highScore, finalSnap.score),
        }));
        setView('RESULTS');
      }
    );
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // Re-create engine only on explicit new match or exiting battle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view === 'PLAYING' || view === 'RESULTS', matchKey]);

  // Keyboard bindings for classic Arcade testing on Desktop & Bluetooth controllers
  useEffect(() => {
    if (view !== 'PLAYING') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      AudioManager.unlock();
      if (e.repeat) return;

      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          eng.setInput({ left: true });
          break;
        case 'KeyD':
        case 'ArrowRight':
          eng.setInput({ right: true });
          break;
        case 'KeyW':
        case 'ArrowUp':
        case 'Space':
          eng.setInput({ up: true });
          break;
        case 'KeyS':
        case 'ArrowDown':
          eng.setInput({ down: true });
          break;
        case 'KeyL':
          eng.setInput({ block: true });
          break;
        case 'KeyJ':
          eng.triggerAction('light');
          break;
        case 'KeyK':
          eng.triggerAction('heavy');
          break;
        case 'KeyI':
          eng.triggerAction('special');
          break;
        case 'KeyU':
          eng.triggerAction('super');
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          eng.triggerAction('dash');
          break;
        case 'KeyQ':
          eng.triggerAction('tag');
          break;
        case 'KeyE':
          eng.triggerAction('assist');
          break;
        case 'KeyT':
          eng.triggerAction('taunt');
          break;
        case 'Escape':
        case 'KeyP':
          eng.togglePause();
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          eng.setInput({ left: false });
          break;
        case 'KeyD':
        case 'ArrowRight':
          eng.setInput({ right: false });
          break;
        case 'KeyW':
        case 'ArrowUp':
        case 'Space':
          eng.setInput({ up: false });
          break;
        case 'KeyS':
        case 'ArrowDown':
          eng.setInput({ down: false });
          break;
        case 'KeyL':
          eng.setInput({ block: false });
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [view]);

  const startMatch = () => {
    AudioManager.unlock();
    AudioManager.playSelect();
    setCustomizingTouch(false);
    setMatchKey((k) => k + 1);
    setView('PLAYING');
  };

  const handleSaveCustomFighter = (fighter: FighterConfig) => {
    updateSave((prev) => {
      const exists = prev.customFighters.some((c) => c.id === fighter.id);
      const nextList = exists
        ? prev.customFighters.map((c) => (c.id === fighter.id ? fighter : c))
        : [...prev.customFighters, fighter];
      return { ...prev, customFighters: nextList };
    });
  };

  const handleDeleteCustomFighter = (id: string) => {
    updateSave((prev) => ({
      ...prev,
      customFighters: prev.customFighters.filter((c) => c.id !== id),
      playerTeam: prev.playerTeam.map((fid) => (fid === id ? 'rook' : fid)) as [string, string, string],
      cpuTeam: prev.cpuTeam.map((fid) => (fid === id ? 'vanta' : fid)) as [string, string, string],
    }));
  };

  const handleSaveTouchLayout = (touchLayout: TouchLayoutSettings) => {
    updateSave((prev) => ({ ...prev, touchLayout }));
  };

  return (
    <div className="min-h-screen w-full bg-[#091224] text-slate-50">
      {view === 'TITLE' && (
        <TitleScreen
          difficulty={save.difficulty}
          wins={save.wins}
          losses={save.losses}
          highScore={save.highScore}
          sfxEnabled={save.sfxEnabled}
          customCount={save.customFighters.length}
          onQuickPlay={startMatch}
          onOpenSelect={() => {
            AudioManager.playSelect();
            setView('CHARACTER_SELECT');
          }}
          onOpenEditor={() => {
            AudioManager.playSelect();
            setView('EDITOR');
          }}
          onOpenGodotModal={() => setShowGodotModal(true)}
          onToggleAudio={toggleAudio}
          onChangeDifficulty={(d: Difficulty) => {
            AudioManager.playSelect();
            updateSave((prev) => ({ ...prev, difficulty: d }));
          }}
        />
      )}

      {view === 'CHARACTER_SELECT' && (
        <CharacterSelect
          playerTeam={save.playerTeam}
          cpuTeam={save.cpuTeam}
          selectedStage={save.selectedStage}
          difficulty={save.difficulty}
          customFighters={save.customFighters}
          onChangePlayerTeam={(next) => updateSave((prev) => ({ ...prev, playerTeam: next }))}
          onChangeCpuTeam={(next) => updateSave((prev) => ({ ...prev, cpuTeam: next }))}
          onChangeStage={(id) => {
            AudioManager.playSelect();
            updateSave((prev) => ({ ...prev, selectedStage: id }));
          }}
          onChangeDifficulty={(d) => updateSave((prev) => ({ ...prev, difficulty: d }))}
          onStartMatch={startMatch}
          onBack={() => setView('TITLE')}
        />
      )}

      {view === 'EDITOR' && (
        <FighterEditor
          customFighters={save.customFighters}
          onSaveFighter={handleSaveCustomFighter}
          onDeleteFighter={handleDeleteCustomFighter}
          onBack={() => setView('TITLE')}
        />
      )}

      {(view === 'PLAYING' || view === 'RESULTS') && (
        <div className="fixed inset-0 bg-[#050b18] overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="w-full h-full object-cover sm:object-contain"
          />

          {hud && (
            <ArcadeHUD
              hud={hud}
              customFighters={save.customFighters}
              sfxEnabled={save.sfxEnabled}
              onTogglePause={() => engineRef.current?.setPaused(!hud.paused)}
              onToggleAudio={toggleAudio}
              onToggleCustomizeTouch={() => {
                const next = !customizingTouch;
                setCustomizingTouch(next);
                engineRef.current?.setPaused(next);
              }}
              onExit={() => setView('TITLE')}
            />
          )}

          {view === 'PLAYING' && (
            <TouchControls
              layout={save.touchLayout}
              customizing={customizingTouch}
              superReady={(hud?.p1Meter ?? 0) >= 100}
              assistCooldown={hud?.p1AssistCooldown ?? 0}
              onMoveInput={(left, right, up, down) =>
                engineRef.current?.setInput({ left, right, up, down })
              }
              onBlockInput={(block) => engineRef.current?.setInput({ block })}
              onAction={(act) => engineRef.current?.triggerAction(act)}
              onSaveLayout={handleSaveTouchLayout}
              onCloseCustomize={() => {
                setCustomizingTouch(false);
                engineRef.current?.setPaused(false);
              }}
            />
          )}

          {/* Pause Overlay */}
          {view === 'PLAYING' && hud?.paused && !customizingTouch && (
            <div className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="chrome-panel rounded-2xl p-6 max-w-sm w-full text-center border border-amber-400/50">
                <h2 className="font-arcade font-extrabold text-4xl text-amber-300 arcade-stroke">
                  PAUSED
                </h2>
                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    onClick={() => engineRef.current?.setPaused(false)}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    <span>استكمال القتال</span>
                  </button>
                  <button
                    onClick={() => {
                      setCustomizingTouch(true);
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-amber-300" />
                    <span>تخصيص أزرار اللمس</span>
                  </button>
                  <button
                    onClick={startMatch}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-sky-300" />
                    <span>إعادة الجولة</span>
                  </button>
                  <button
                    onClick={() => setView('TITLE')}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold cursor-pointer"
                  >
                    <Home className="w-4 h-4" />
                    <span>القائمة الرئيسية</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Match Results */}
          {view === 'RESULTS' && hud && (
            <MatchResultsModal
              hud={hud}
              customFighters={save.customFighters}
              onRematch={startMatch}
              onSelectFighters={() => setView('CHARACTER_SELECT')}
              onHome={() => setView('TITLE')}
            />
          )}
        </div>
      )}

      {showGodotModal && <GodotPackageModal onClose={() => setShowGodotModal(false)} />}
    </div>
  );
}
