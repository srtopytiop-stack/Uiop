import { SaveData, TouchLayoutSettings } from '../types/game';

const STORAGE_KEY = 'iron_fist_arena_save_v1';

export const DEFAULT_TOUCH_LAYOUT: TouchLayoutSettings = {
  enabled: true,
  opacity: 0.88,
  joystickX: 11,
  joystickY: 22,
  joystickSize: 122,
  buttons: {
    light: { xPct: 24, yPct: 16, size: 60 },
    heavy: { xPct: 16, yPct: 24, size: 64 },
    special: { xPct: 8, yPct: 30, size: 64 },
    super: { xPct: 15, yPct: 40, size: 68 },
    block: { xPct: 26, yPct: 32, size: 56 },
    jump: { xPct: 8, yPct: 14, size: 58 },
    dash: { xPct: 34, yPct: 16, size: 54 },
    tag: { xPct: 34, yPct: 31, size: 54 },
    assist: { xPct: 26, yPct: 47, size: 54 },
  },
};

export const DEFAULT_SAVE: SaveData = {
  difficulty: 1,
  selectedStage: 'clocktower',
  playerTeam: ['rook', 'kronos', 'solara'],
  cpuTeam: ['vanta', 'titan', 'mirage'],
  sfxEnabled: true,
  bgmEnabled: true,
  wins: 0,
  losses: 0,
  highScore: 0,
  touchLayout: DEFAULT_TOUCH_LAYOUT,
  customFighters: [],
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      touchLayout: {
        ...structuredClone(DEFAULT_TOUCH_LAYOUT),
        ...(parsed.touchLayout ?? {}),
        buttons: {
          ...structuredClone(DEFAULT_TOUCH_LAYOUT.buttons),
          ...(parsed.touchLayout?.buttons ?? {}),
        },
      },
      customFighters: Array.isArray(parsed.customFighters) ? parsed.customFighters : [],
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Handle storage quota gracefully when huge images are imported
    try {
      const lean = { ...data, customFighters: data.customFighters.slice(-4) };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lean));
    } catch {
      // ignore
    }
  }
}
