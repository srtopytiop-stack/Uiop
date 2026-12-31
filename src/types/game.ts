export type FighterState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'crouch'
  | 'light'
  | 'heavy'
  | 'special'
  | 'super'
  | 'block'
  | 'hit'
  | 'knockdown'
  | 'getup'
  | 'victory'
  | 'defeat'
  | 'taunt';

export type GameScreen = 'TITLE' | 'CHARACTER_SELECT' | 'PLAYING' | 'RESULTS';

export type Difficulty = 0 | 1 | 2; // 0 = Easy, 1 = Normal, 2 = Arcade Hard

export interface AnimConfig {
  row: number;
  start: number;
  end: number;
  fps: number;
  loop: boolean;
  damage?: number;
  meterGain?: number;
  meterCost?: number;
  hitStun?: number;
  blockStun?: number;
  knockbackX?: number;
  knockbackY?: number;
  range?: number;
  launcher?: boolean;
  projectile?: boolean;
  cancelInto?: FighterState[];
}

export interface FighterSounds {
  light?: string;
  heavy?: string;
  special?: string;
  super?: string;
  hit?: string;
  block?: string;
  victory?: string;
  ko?: string;
  voice?: string;
}

export interface FighterConfig {
  id: string;
  name: string;
  nameAr: string;
  archetype: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinColor?: string;
  renderMode: 'spritesheet' | 'procedural_hd';
  spriteSheetUrl?: string;
  portraitUrl?: string;
  columns: number;
  rows: number;
  scale: number;
  stats: {
    maxHp: number;
    walkSpeed: number;
    runSpeed: number;
    jumpForce: number;
    dashSpeed: number;
    lightDamage: number;
    heavyDamage: number;
    specialDamage: number;
    superDamage: number;
    attackRange: number;
  };
  animations: Record<FighterState, AnimConfig>;
  sounds?: FighterSounds;
  isCustom?: boolean;
}

export interface StageConfig {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  imageUrl: string;
  floorYRatio: number;
  ambientOverlay: string;
  accentColor: string;
  effectType: 'clockwork' | 'petals' | 'embers';
}

export interface TeamMemberState {
  fighterId: string;
  hp: number;
  maxHp: number;
  redHp: number; // recoverable health (MvC2 style)
  ko: boolean;
}

export interface FighterSnapshot {
  id: string;
  name: string;
  portraitUrl?: string;
  primaryColor: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  redHp: number;
  state: FighterState;
  comboCount: number;
}

export interface HudSnapshot {
  timer: number;
  score: number;
  p1Team: TeamMemberState[];
  p2Team: TeamMemberState[];
  p1ActiveIdx: number;
  p2ActiveIdx: number;
  p1Meter: number; // 0..300
  p2Meter: number; // 0..300
  p1AssistCooldown: number;
  p2AssistCooldown: number;
  p1Combo: number;
  p2Combo: number;
  maxComboP1: number;
  damageDealtP1: number;
  kosP1: number;
  kosP2: number;
  announcement: string;
  announcementSub: string;
  winnerSide: 0 | 1 | null;
  paused: boolean;
  superFlashActive: boolean;
  superFlashName: string;
  superFlashColor: string;
}

export interface TouchButtonPos {
  id: string;
  label: string;
  subLabel?: string;
  xPct: number; // % from left
  yPct: number; // % from bottom
  size: number; // px diameter
  color: string;
}

export interface TouchLayoutSettings {
  enabled: boolean;
  opacity: number;
  joystickX: number;
  joystickY: number;
  joystickSize: number;
  buttons: Record<string, { xPct: number; yPct: number; size: number }>;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  block: boolean;
  lightPressed: boolean;
  heavyPressed: boolean;
  specialPressed: boolean;
  superPressed: boolean;
  dashPressed: boolean;
  tagPressed: boolean;
  assistPressed: boolean;
  tauntPressed: boolean;
}

export interface SaveData {
  difficulty: Difficulty;
  selectedStage: string;
  playerTeam: [string, string, string];
  cpuTeam: [string, string, string];
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  wins: number;
  losses: number;
  highScore: number;
  touchLayout: TouchLayoutSettings;
  customFighters: FighterConfig[];
}
