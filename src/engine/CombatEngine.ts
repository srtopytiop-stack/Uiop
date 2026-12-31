import { getFighterById } from '../data/roster';
import { getStageById } from '../data/stages';
import {
  Difficulty,
  FighterConfig,
  FighterState,
  HudSnapshot,
  InputState,
  StageConfig,
  TeamMemberState,
} from '../types/game';
import { AudioManager } from './AudioManager';
import { EffectsManager } from './EffectsManager';
import { drawFighter, getLoadedImage } from './SpriteRenderer';

const WORLD_W = 1280;
const WORLD_H = 720;
const GRAVITY = 2100;
const WALL_PAD = 78;

interface ActiveFighter {
  side: 0 | 1;
  config: FighterConfig;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingRight: boolean;
  state: FighterState;
  stateTimer: number;
  animTime: number;
  hasHitCurrentMove: boolean;
  airDashUsed: boolean;
  jumpsUsed: number;
  aiThinkTimer: number;
  aiIntent: 'idle' | 'approach' | 'retreat' | 'block' | 'attack';
  trailTimer: number;
  hitFlash: number;
}

interface AssistRunner {
  side: 0 | 1;
  config: FighterConfig;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingRight: boolean;
  phase: 'in' | 'attack' | 'out';
  timer: number;
  hasHit: boolean;
}

interface Projectile {
  side: 0 | 1;
  x: number;
  y: number;
  vx: number;
  radius: number;
  damage: number;
  color: string;
  accent: string;
  life: number;
  isSuper: boolean;
  hitIds: Set<number>;
}

export class CombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private effects = new EffectsManager();
  private customFighters: FighterConfig[];
  private stage: StageConfig;
  private difficulty: Difficulty;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onMatchEnd: (winnerSide: 0 | 1, snap: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private hudThrottle = 0;
  private floorY = 618;

  private p1Team: TeamMemberState[] = [];
  private p2Team: TeamMemberState[] = [];
  private p1ActiveIdx = 0;
  private p2ActiveIdx = 0;
  private meter: [number, number] = [50, 50];
  private assistCd: [number, number] = [0, 0];
  private combos: [number, number] = [0, 0];
  private comboTimers: [number, number] = [0, 0];

  private p1!: ActiveFighter;
  private p2!: ActiveFighter;
  private assists: AssistRunner[] = [];
  private projectiles: Projectile[] = [];

  private roundTime = 99;
  private score = 0;
  private maxComboP1 = 0;
  private damageDealtP1 = 0;
  private kosP1 = 0;
  private kosP2 = 0;
  private announcement = 'FIGHT!';
  private announcementSub = '3 vs 3 TAG BATTLE';
  private announceTimer = 1.6;
  private winnerSide: 0 | 1 | null = null;
  private matchEndedNotified = false;
  private paused = false;

  private hitstopTimer = 0;
  private timeScale = 1;
  private superFlashTimer = 0;
  private superFlashName = '';
  private superFlashColor = '#facc15';

  private input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    block: false,
    lightPressed: false,
    heavyPressed: false,
    specialPressed: false,
    superPressed: false,
    dashPressed: false,
    tagPressed: false,
    assistPressed: false,
    tauntPressed: false,
  };

  constructor(
    canvas: HTMLCanvasElement,
    playerTeamIds: [string, string, string],
    cpuTeamIds: [string, string, string],
    stageId: string,
    difficulty: Difficulty,
    customFighters: FighterConfig[],
    onHudUpdate: (snap: HudSnapshot) => void,
    onMatchEnd: (winnerSide: 0 | 1, snap: HudSnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not initialize 2D context');
    this.ctx = context;
    this.customFighters = customFighters;
    this.stage = getStageById(stageId);
    this.difficulty = difficulty;
    this.onHudUpdate = onHudUpdate;
    this.onMatchEnd = onMatchEnd;
    this.floorY = Math.round(WORLD_H * this.stage.floorYRatio);

    this.initTeams(playerTeamIds, cpuTeamIds);
  }

  private initTeams(p1Ids: [string, string, string], p2Ids: [string, string, string]) {
    this.p1Team = p1Ids.map((id) => {
      const cfg = getFighterById(id, this.customFighters);
      return { fighterId: cfg.id, hp: cfg.stats.maxHp, maxHp: cfg.stats.maxHp, redHp: cfg.stats.maxHp, ko: false };
    });
    this.p2Team = p2Ids.map((id) => {
      const cfg = getFighterById(id, this.customFighters);
      return { fighterId: cfg.id, hp: cfg.stats.maxHp, maxHp: cfg.stats.maxHp, redHp: cfg.stats.maxHp, ko: false };
    });
    this.p1ActiveIdx = 0;
    this.p2ActiveIdx = 0;
    this.meter = [100, 50]; // Start player with Level 1 ready for immediate excitement!
    this.assistCd = [0, 0];
    this.combos = [0, 0];
    this.comboTimers = [0, 0];
    this.assists = [];
    this.projectiles = [];
    this.effects.clear();

    this.p1 = this.createActiveFighter(0, getFighterById(this.p1Team[0].fighterId, this.customFighters), 340, true);
    this.p2 = this.createActiveFighter(1, getFighterById(this.p2Team[0].fighterId, this.customFighters), 940, false);

    this.roundTime = 99;
    this.score = 0;
    this.maxComboP1 = 0;
    this.damageDealtP1 = 0;
    this.kosP1 = 0;
    this.kosP2 = 0;
    this.winnerSide = null;
    this.matchEndedNotified = false;
    this.paused = false;
    this.setAnnouncement('FIGHT!', '3 vs 3 ARCADE TAG', 1.4);
  }

  private createActiveFighter(side: 0 | 1, config: FighterConfig, x: number, facingRight: boolean): ActiveFighter {
    return {
      side,
      config,
      x,
      y: this.floorY,
      vx: 0,
      vy: 0,
      facingRight,
      state: 'idle',
      stateTimer: 0,
      animTime: 0,
      hasHitCurrentMove: false,
      airDashUsed: false,
      jumpsUsed: 0,
      aiThinkTimer: 0.25,
      aiIntent: 'idle',
      trailTimer: 0,
      hitFlash: 0,
    };
  }

  public start() {
    this.lastTs = performance.now();
    AudioManager.startBgm();
    this.pushHudSnapshot();
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;
      if (!this.paused) {
        this.update(rawDt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    AudioManager.stopBgm();
  }

  public setPaused(p: boolean) {
    this.paused = p;
    this.pushHudSnapshot();
  }

  public togglePause() {
    this.paused = !this.paused;
    this.pushHudSnapshot();
  }

  public setInput(partial: Partial<InputState>) {
    this.input = { ...this.input, ...partial };
  }

  public triggerAction(action: 'light' | 'heavy' | 'special' | 'super' | 'dash' | 'tag' | 'assist' | 'taunt' | 'jump') {
    AudioManager.unlock();
    if (this.paused || this.winnerSide !== null) return;
    if (action === 'jump') {
      this.performJump(this.p1);
    } else if (action === 'light') {
      this.input.lightPressed = true;
    } else if (action === 'heavy') {
      this.input.heavyPressed = true;
    } else if (action === 'special') {
      this.input.specialPressed = true;
    } else if (action === 'super') {
      this.input.superPressed = true;
    } else if (action === 'dash') {
      this.input.dashPressed = true;
    } else if (action === 'tag') {
      this.input.tagPressed = true;
    } else if (action === 'assist') {
      this.input.assistPressed = true;
    } else if (action === 'taunt') {
      this.input.tauntPressed = true;
    }
  }

  private setAnnouncement(main: string, sub = '', dur = 1.2) {
    this.announcement = main;
    this.announcementSub = sub;
    this.announceTimer = dur;
  }

  private update(realDt: number) {
    if (this.announceTimer > 0) {
      this.announceTimer -= realDt;
      if (this.announceTimer <= 0 && this.winnerSide === null) {
        this.announcement = '';
        this.announcementSub = '';
      }
    }

    if (this.superFlashTimer > 0) {
      this.superFlashTimer -= realDt;
      this.effects.update(realDt * 0.12, realDt, this.stage.effectType);
      this.hudThrottle -= realDt;
      if (this.hudThrottle <= 0) {
        this.pushHudSnapshot();
        this.hudThrottle = 0.04;
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= realDt;
      this.timeScale = 0.12;
    } else {
      this.timeScale = 1.0;
    }

    const dt = realDt * this.timeScale;

    if (this.winnerSide === null) {
      this.roundTime = Math.max(0, this.roundTime - realDt);
      if (this.roundTime <= 0) {
        this.finishByTimeOver();
      }
    }

    // Cooldowns & combo timers
    for (const s of [0, 1] as const) {
      if (this.assistCd[s] > 0) this.assistCd[s] = Math.max(0, this.assistCd[s] - realDt);
      if (this.comboTimers[s] > 0) {
        this.comboTimers[s] -= realDt;
        if (this.comboTimers[s] <= 0) this.combos[s] = 0;
      }
    }

    // Recover red health for bench teammates (classic MvC2 mechanic)
    this.healBench(this.p1Team, this.p1ActiveIdx, dt);
    this.healBench(this.p2Team, this.p2ActiveIdx, dt);

    // Process controls
    if (this.winnerSide === null) {
      this.processPlayerControls(this.p1, this.p2);
      this.processCpuAI(this.p2, this.p1, dt);
    }

    // Update fighters physics & hit detection
    this.updateFighter(this.p1, this.p2, dt);
    this.updateFighter(this.p2, this.p1, dt);

    // Pushbox separation so fighters don't stack on top of each other
    this.resolvePushbox();

    // Update assists
    this.updateAssists(dt);

    // Update projectiles
    this.updateProjectiles(dt);

    // Update effects
    this.effects.update(dt, realDt, this.stage.effectType);

    // Consume one-shot button flags
    this.input.lightPressed = false;
    this.input.heavyPressed = false;
    this.input.specialPressed = false;
    this.input.superPressed = false;
    this.input.dashPressed = false;
    this.input.tagPressed = false;
    this.input.assistPressed = false;
    this.input.tauntPressed = false;

    // Check KO / Win
    this.checkKosAndWin();

    // Push HUD snapshot ~30fps
    this.hudThrottle -= realDt;
    if (this.hudThrottle <= 0) {
      this.pushHudSnapshot();
      this.hudThrottle = 0.033;
    }
  }

  private healBench(team: TeamMemberState[], activeIdx: number, dt: number) {
    team.forEach((m, idx) => {
      if (idx !== activeIdx && !m.ko && m.hp < m.redHp) {
        m.hp = Math.min(m.redHp, m.hp + 20 * dt);
      }
    });
  }

  private isAttacking(state: FighterState): boolean {
    return state === 'light' || state === 'heavy' || state === 'special' || state === 'super';
  }

  private isInvulnerable(state: FighterState): boolean {
    return state === 'knockdown' || state === 'getup' || state === 'defeat';
  }

  private processPlayerControls(f: ActiveFighter, opp: ActiveFighter) {
    // Handle tag / assist even while standing/walking
    if (this.input.tagPressed && !['hit', 'knockdown', 'defeat'].includes(f.state)) {
      this.performTag(0);
      return;
    }
    if (this.input.assistPressed) {
      this.callAssist(0);
    }

    if (['hit', 'knockdown', 'getup', 'defeat', 'victory'].includes(f.state)) return;

    // Cancel windows during attacks!
    if (this.isAttacking(f.state)) {
      const cancels = f.config.animations[f.state].cancelInto ?? [];
      if (this.input.superPressed && cancels.includes('super') && this.meter[0] >= 100) {
        this.startAttack(f, 'super');
      } else if (this.input.specialPressed && cancels.includes('special')) {
        this.startAttack(f, 'special');
      } else if (this.input.heavyPressed && cancels.includes('heavy')) {
        this.startAttack(f, 'heavy');
      }
      return;
    }

    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const onFloor = f.y >= this.floorY - 2;

    if (this.input.block) {
      f.state = 'block';
      f.vx *= 0.7;
      return;
    }
    if (this.input.dashPressed) {
      this.performDash(f, dir !== 0 ? dir : f.facingRight ? 1 : -1);
      return;
    }
    if (this.input.superPressed && this.meter[0] >= 100) {
      this.startAttack(f, 'super');
      return;
    }
    if (this.input.specialPressed) {
      this.startAttack(f, 'special');
      return;
    }
    if (this.input.heavyPressed) {
      this.startAttack(f, 'heavy');
      return;
    }
    if (this.input.lightPressed) {
      this.startAttack(f, 'light');
      return;
    }
    if (this.input.tauntPressed && onFloor) {
      f.state = 'taunt';
      f.stateTimer = 0.65;
      f.vx = 0;
      return;
    }
    if (this.input.up) {
      if (onFloor || f.jumpsUsed < 2) {
        this.performJump(f);
        this.input.up = false;
      }
    }
    if (this.input.down && onFloor) {
      f.state = 'crouch';
      f.vx *= 0.72;
      return;
    }

    f.vx = dir * f.config.stats.walkSpeed;
    if (onFloor && f.state !== 'run') {
      f.state = dir !== 0 ? 'walk' : 'idle';
      // Holding back while opponent attacks auto-blocks like classic arcade fighters!
      const holdingBack = (f.facingRight && dir < 0) || (!f.facingRight && dir > 0);
      if (holdingBack && (this.isAttacking(opp.state) || this.projectiles.some((p) => p.side === 1))) {
        f.state = 'block';
      }
    }
  }

  private performJump(f: ActiveFighter) {
    if (['hit', 'knockdown', 'getup', 'defeat'].includes(f.state)) return;
    if (f.y < this.floorY - 2 && f.jumpsUsed >= 2) return;
    f.vy = -f.config.stats.jumpForce;
    f.jumpsUsed++;
    f.state = 'jump';
    AudioManager.playWhoosh();
    this.effects.spawnShockwave(f.x, f.y - 6, '#e2e8f0', 48);
  }

  private performDash(f: ActiveFighter, dir: number) {
    const onFloor = f.y >= this.floorY - 2;
    if (!onFloor) {
      if (f.airDashUsed) return;
      f.airDashUsed = true;
      f.vy = Math.min(f.vy, -80);
    }
    f.vx = dir * f.config.stats.dashSpeed;
    f.state = 'run';
    f.stateTimer = 0.22;
    AudioManager.playDash();
    this.effects.triggerSpeedLines(0.35);
    this.effects.spawnAfterimage(f.x, f.y, f.facingRight, f.config, f.state, f.animTime, `${f.config.accentColor}88`);
  }

  private startAttack(f: ActiveFighter, move: 'light' | 'heavy' | 'special' | 'super') {
    if (move === 'super') {
      if (this.meter[f.side] < 100) return;
      this.meter[f.side] -= 100;
      this.superFlashTimer = 0.42;
      this.superFlashName = `${f.config.name} HYPER!`;
      this.superFlashColor = f.config.accentColor;
      this.effects.triggerFlash(f.config.accentColor, 0.55);
      this.effects.triggerSpeedLines(0.95);
      this.effects.spawnShockwave(f.x, f.y - 105, f.config.accentColor, 260);
      AudioManager.playSuperFlash();
    } else {
      AudioManager.playWhoosh();
    }

    f.state = move;
    f.animTime = 0;
    f.hasHitCurrentMove = false;
    f.vx *= 0.2;
    const durMap = { light: 0.27, heavy: 0.44, special: 0.54, super: 0.85 };
    f.stateTimer = durMap[move];

    const anim = f.config.animations[move];
    if (anim.projectile && (move === 'special' || move === 'super')) {
      const dir = f.facingRight ? 1 : -1;
      const projSpeed = move === 'super' ? 860 : 620;
      this.projectiles.push({
        side: f.side,
        x: f.x + dir * 72,
        y: f.y - 106,
        vx: dir * projSpeed,
        radius: move === 'super' ? 54 : 28,
        damage: move === 'super' ? f.config.stats.superDamage * 0.65 : f.config.stats.specialDamage * 0.72,
        color: f.config.primaryColor,
        accent: f.config.accentColor,
        life: 1.5,
        isSuper: move === 'super',
        hitIds: new Set<number>(),
      });
    }
  }

  private processCpuAI(cpu: ActiveFighter, target: ActiveFighter, dt: number) {
    if (['hit', 'knockdown', 'getup', 'defeat', 'victory'].includes(cpu.state)) return;
    if (this.isAttacking(cpu.state)) return;

    const dist = Math.abs(target.x - cpu.x);
    const dir = target.x > cpu.x ? 1 : -1;
    const cpuMember = this.p2Team[this.p2ActiveIdx];

    cpu.aiThinkTimer -= dt;
    if (cpu.aiThinkTimer <= 0) {
      const reactionBase = this.difficulty === 0 ? 0.55 : this.difficulty === 1 ? 0.3 : 0.16;
      cpu.aiThinkTimer = reactionBase + Math.random() * 0.18;
      const aggr = this.difficulty === 0 ? 0.32 : this.difficulty === 1 ? 0.58 : 0.82;

      // Smart tag-out when CPU fighter gets low HP
      if (cpuMember.hp < cpuMember.maxHp * 0.28 && this.p2Team.filter((m) => !m.ko).length > 1 && Math.random() < 0.25 + this.difficulty * 0.18) {
        this.performTag(1);
        return;
      }

      // Call assist occasionally at medium/far range
      if (this.assistCd[1] <= 0 && dist > 180 && dist < 520 && Math.random() < 0.15 + this.difficulty * 0.15) {
        this.callAssist(1);
      }

      if ((this.isAttacking(target.state) || this.projectiles.some((p) => p.side === 0)) && dist < 240 && Math.random() < aggr * 0.82) {
        cpu.aiIntent = 'block';
      } else if (dist < 160 && Math.random() < aggr) {
        if (this.meter[1] >= 100 && Math.random() < 0.28 + this.difficulty * 0.16) {
          this.startAttack(cpu, 'super');
          return;
        }
        const roll = Math.random();
        if (roll < 0.38) this.startAttack(cpu, 'light');
        else if (roll < 0.72) this.startAttack(cpu, 'heavy');
        else this.startAttack(cpu, 'special');
        return;
      } else if (dist > 280 && Math.random() < 0.24 * aggr) {
        this.startAttack(cpu, 'special');
        return;
      } else if (dist > 340 && Math.random() < 0.18 * aggr) {
        this.performDash(cpu, dir);
        return;
      } else if (dist > 140) {
        cpu.aiIntent = 'approach';
      } else {
        cpu.aiIntent = Math.random() < 0.35 ? 'retreat' : 'idle';
      }
    }

    const speedMult = this.difficulty === 0 ? 0.65 : this.difficulty === 1 ? 0.88 : 1.08;
    if (cpu.aiIntent === 'block') {
      cpu.state = 'block';
      cpu.vx *= 0.6;
    } else if (cpu.aiIntent === 'approach') {
      cpu.vx = dir * cpu.config.stats.walkSpeed * speedMult;
      if (cpu.y >= this.floorY - 2) cpu.state = 'walk';
    } else if (cpu.aiIntent === 'retreat') {
      cpu.vx = -dir * cpu.config.stats.walkSpeed * 0.75 * speedMult;
      if (cpu.y >= this.floorY - 2) cpu.state = 'walk';
    } else {
      cpu.vx *= 0.7;
      if (cpu.y >= this.floorY - 2) cpu.state = 'idle';
    }
  }

  private updateFighter(f: ActiveFighter, opp: ActiveFighter, dt: number) {
    f.animTime += dt;
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt * 6);

    // Face opponent automatically when grounded & neutral
    if (['idle', 'walk', 'run', 'crouch', 'block'].includes(f.state)) {
      f.facingRight = opp.x >= f.x;
    }

    // Dash / Super motion trail afterimages
    if (f.state === 'run' || f.state === 'super' || (f.state === 'special' && Math.abs(f.vx) > 20)) {
      f.trailTimer -= dt;
      if (f.trailTimer <= 0) {
        f.trailTimer = 0.045;
        this.effects.spawnAfterimage(
          f.x,
          f.y,
          f.facingRight,
          f.config,
          f.state,
          f.animTime,
          f.state === 'super' ? `${f.config.accentColor}99` : `${f.config.primaryColor}77`
        );
      }
    }

    if (f.stateTimer > 0) {
      f.stateTimer -= dt;
      if (f.stateTimer <= 0) {
        this.endTimedState(f);
      }
    }

    // Melee hit detection during active attack window
    if (this.isAttacking(f.state) && !f.hasHitCurrentMove) {
      const anim = f.config.animations[f.state];
      const range = anim.range ?? f.config.stats.attackRange;
      const dx = (opp.x - f.x) * (f.facingRight ? 1 : -1);
      const dy = Math.abs(opp.y - f.y);
      if (dx >= -25 && dx <= range + 28 && dy <= 145) {
        f.hasHitCurrentMove = true;
        this.resolveHit(f, opp, f.state, anim.damage ?? 65, anim.knockbackX ?? 190, anim.knockbackY ?? 0, anim.hitStun ?? 0.25, anim.blockStun ?? 0.14, anim.meterGain ?? 10);
      }
    }

    // Gravity & floor integration
    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.x < WALL_PAD) { f.x = WALL_PAD; f.vx = Math.max(0, f.vx); }
    if (f.x > WORLD_W - WALL_PAD) { f.x = WORLD_W - WALL_PAD; f.vx = Math.min(0, f.vx); }

    if (f.y >= this.floorY) {
      f.y = this.floorY;
      if (f.vy > 480 && f.state === 'hit') {
        this.effects.spawnShockwave(f.x, this.floorY, '#fde047', 65);
        this.effects.triggerShake(6);
      }
      f.vy = 0;
      f.airDashUsed = false;
      f.jumpsUsed = 0;
      if (f.state === 'jump') {
        f.state = 'idle';
      }
    }
    // Friction when stunned on ground
    if (f.y >= this.floorY - 2 && ['hit', 'block', 'knockdown'].includes(f.state)) {
      f.vx *= 0.88;
    }
  }

  private endTimedState(f: ActiveFighter) {
    const member = f.side === 0 ? this.p1Team[this.p1ActiveIdx] : this.p2Team[this.p2ActiveIdx];
    if (f.state === 'knockdown') {
      if (member.ko) {
        f.state = 'defeat';
      } else {
        f.state = 'getup';
        f.stateTimer = 0.34;
      }
    } else if (f.state !== 'defeat' && f.state !== 'victory') {
      f.state = 'idle';
    }
  }

  private resolvePushbox() {
    const minSep = 74;
    const dx = this.p2.x - this.p1.x;
    const dy = Math.abs(this.p2.y - this.p1.y);
    if (Math.abs(dx) < minSep && dy < 120) {
      const push = (minSep - Math.abs(dx)) * 0.5;
      const sign = dx >= 0 ? 1 : -1;
      this.p1.x = Math.max(WALL_PAD, this.p1.x - sign * push);
      this.p2.x = Math.min(WORLD_W - WALL_PAD, this.p2.x + sign * push);
    }
  }

  private resolveHit(
    attacker: ActiveFighter,
    defender: ActiveFighter,
    move: FighterState,
    baseDamage: number,
    kbX: number,
    kbY: number,
    hitStun: number,
    blockStun: number,
    meterGain: number
  ) {
    if (this.isInvulnerable(defender.state)) return;

    const dir = attacker.facingRight ? 1 : -1;
    const hitX = (attacker.x + defender.x) * 0.5;
    const hitY = Math.min(attacker.y, defender.y) - 96;
    const isCounter = this.isAttacking(defender.state);
    const isBlocked = defender.state === 'block' && !isCounter;

    if (isBlocked) {
      const chip = Math.round(baseDamage * 0.14);
      this.applyDamage(defender.side, chip, true);
      this.meter[attacker.side] = Math.min(300, this.meter[attacker.side] + meterGain * 0.45);
      this.meter[defender.side] = Math.min(300, this.meter[defender.side] + 7);
      defender.state = 'block';
      defender.stateTimer = blockStun;
      defender.vx = dir * kbX * 0.48;
      this.effects.spawnHitSpark(hitX, hitY, '#38bdf8', 10, 0.78);
      this.effects.spawnCallout(hitX, hitY - 40, 'GUARD!', '#7dd3fc', 0.8);
      this.effects.triggerShake(4);
      AudioManager.playBlock();
      return;
    }

    // Real combo scaling & counter-attack bonus
    this.combos[attacker.side]++;
    this.comboTimers[attacker.side] = 1.75;
    const count = this.combos[attacker.side];
    const scaling = Math.max(0.32, 1 - (count - 1) * 0.08);
    const counterBonus = isCounter ? 1.25 : 1.0;
    const dmg = Math.max(8, Math.round(baseDamage * scaling * counterBonus));

    const ko = this.applyDamage(defender.side, dmg, false);
    this.meter[attacker.side] = Math.min(300, this.meter[attacker.side] + meterGain);
    this.meter[defender.side] = Math.min(300, this.meter[defender.side] + meterGain * 0.55);

    if (attacker.side === 0) {
      this.damageDealtP1 += dmg;
      this.score += dmg * 10 + count * 150 + (isCounter ? 500 : 0);
      this.maxComboP1 = Math.max(this.maxComboP1, count);
    }

    // Launch & air juggle physics
    const inAir = defender.y < this.floorY - 6;
    defender.vx = dir * kbX;
    defender.vy = inAir ? Math.min(kbY, -340) : kbY;
    defender.state = ko ? 'knockdown' : 'hit';
    defender.stateTimer = ko ? 1.35 : hitStun * (isCounter ? 1.25 : 1.0);
    defender.hitFlash = 1;

    // Dramatic Arcade FX & Audio
    const sparkColor =
      move === 'super' ? '#fb7185' : move === 'special' ? '#38bdf8' : isCounter ? '#fde047' : '#facc15';
    const power = move === 'super' ? 1.75 : move === 'special' ? 1.35 : move === 'heavy' ? 1.15 : 0.85;
    this.effects.spawnHitSpark(hitX, hitY, sparkColor, move === 'super' ? 24 : 15, power);

    if (move === 'super') {
      this.effects.spawnShockwave(hitX, hitY, attacker.config.accentColor, 220);
      this.effects.triggerShake(22);
      this.effects.triggerFlash('#ffffff', 0.45);
      this.hitstopTimer = 0.14;
      AudioManager.playHitSpecial(attacker.config.sounds?.super);
    } else if (move === 'special') {
      this.effects.spawnShockwave(hitX, hitY, attacker.config.accentColor, 145);
      this.effects.triggerShake(13);
      this.hitstopTimer = 0.08;
      AudioManager.playHitSpecial(attacker.config.sounds?.special);
    } else if (move === 'heavy') {
      this.effects.triggerShake(9);
      this.hitstopTimer = 0.065;
      AudioManager.playHitHeavy(attacker.config.sounds?.heavy);
    } else {
      this.effects.triggerShake(5);
      this.hitstopTimer = 0.032;
      AudioManager.playHitLight(attacker.config.sounds?.light);
    }

    if (isCounter) {
      this.effects.spawnCallout(hitX, hitY - 56, 'COUNTER!', '#fde047', 1.18);
      AudioManager.playCounter();
    } else if (move === 'heavy' && kbY < -200) {
      this.effects.spawnCallout(hitX, hitY - 52, 'LAUNCHER!', '#fb923c', 0.95);
    }
  }

  private applyDamage(side: 0 | 1, dmg: number, isChip: boolean): boolean {
    const team = side === 0 ? this.p1Team : this.p2Team;
    const idx = side === 0 ? this.p1ActiveIdx : this.p2ActiveIdx;
    const member = team[idx];
    const minHp = isChip ? 1 : 0;
    member.hp = Math.max(minHp, member.hp - dmg);
    member.redHp = Math.max(member.hp, member.redHp - dmg * 0.45);
    if (member.hp <= 0) {
      member.ko = true;
      if (side === 1) this.kosP1++;
      else this.kosP2++;
      return true;
    }
    return false;
  }

  private performTag(side: 0 | 1) {
    const team = side === 0 ? this.p1Team : this.p2Team;
    const curIdx = side === 0 ? this.p1ActiveIdx : this.p2ActiveIdx;
    let nextIdx = -1;
    for (let step = 1; step < team.length; step++) {
      const cand = (curIdx + step) % team.length;
      if (!team[cand].ko) {
        nextIdx = cand;
        break;
      }
    }
    if (nextIdx === -1) return;

    if (side === 0) this.p1ActiveIdx = nextIdx;
    else this.p2ActiveIdx = nextIdx;

    const current = side === 0 ? this.p1 : this.p2;
    const opp = side === 0 ? this.p2 : this.p1;
    const nextCfg = getFighterById(team[nextIdx].fighterId, this.customFighters);
    const entryX = Math.max(WALL_PAD, Math.min(WORLD_W - WALL_PAD, current.x + (current.facingRight ? -40 : 40)));

    const incoming = this.createActiveFighter(side, nextCfg, entryX, opp.x >= entryX);
    incoming.y = this.floorY - 120;
    incoming.vy = -220;
    incoming.vx = incoming.facingRight ? 380 : -380;
    incoming.state = 'heavy';
    incoming.stateTimer = 0.35;

    if (side === 0) this.p1 = incoming;
    else this.p2 = incoming;

    this.effects.spawnShockwave(incoming.x, incoming.y - 80, nextCfg.accentColor, 130);
    this.effects.spawnCallout(incoming.x, incoming.y - 160, 'TAG IN!', nextCfg.accentColor, 1.08);
    AudioManager.playTag();
  }

  private callAssist(side: 0 | 1) {
    if (this.assistCd[side] > 0) return;
    const team = side === 0 ? this.p1Team : this.p2Team;
    const curIdx = side === 0 ? this.p1ActiveIdx : this.p2ActiveIdx;
    const partner = team.find((m, i) => i !== curIdx && !m.ko);
    if (!partner) return;

    this.assistCd[side] = 4.8;
    const owner = side === 0 ? this.p1 : this.p2;
    const cfg = getFighterById(partner.fighterId, this.customFighters);
    const dir = owner.facingRight ? 1 : -1;
    const spawnX = owner.x - dir * 180;

    this.assists.push({
      side,
      config: cfg,
      x: Math.max(WALL_PAD, Math.min(WORLD_W - WALL_PAD, spawnX)),
      y: this.floorY - 90,
      vx: dir * 560,
      vy: -140,
      facingRight: owner.facingRight,
      phase: 'in',
      timer: 0.42,
      hasHit: false,
    });
    AudioManager.playAssist();
    this.effects.spawnCallout(owner.x, owner.y - 185, 'ASSIST!', cfg.accentColor, 0.95);
  }

  private updateAssists(dt: number) {
    for (let i = this.assists.length - 1; i >= 0; i--) {
      const a = this.assists[i];
      const target = a.side === 0 ? this.p2 : this.p1;
      a.vy += GRAVITY * dt;
      a.x += a.vx * dt;
      a.y = Math.min(this.floorY, a.y + a.vy * dt);
      a.timer -= dt;

      if (a.phase === 'in') {
        if (!a.hasHit && Math.abs(a.x - target.x) < 125 && Math.abs(a.y - target.y) < 140) {
          a.hasHit = true;
          const tempAttacker = this.createActiveFighter(a.side, a.config, a.x, a.facingRight);
          this.resolveHit(tempAttacker, target, 'special', 92, 260, -280, 0.34, 0.18, 12);
        }
        if (a.timer <= 0) {
          a.phase = 'out';
          a.timer = 0.36;
          a.vx = -(a.facingRight ? 1 : -1) * 520;
          a.vy = -520;
        }
      } else if (a.timer <= 0) {
        this.assists.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      if (p.life <= 0 || p.x < -120 || p.x > WORLD_W + 120) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const target = p.side === 0 ? this.p2 : this.p1;
      const dist = Math.hypot(p.x - target.x, p.y - (target.y - 96));
      if (dist < p.radius + 54 && !p.hitIds.has(target.side)) {
        p.hitIds.add(target.side);
        const owner = p.side === 0 ? this.p1 : this.p2;
        this.resolveHit(
          owner,
          target,
          p.isSuper ? 'super' : 'special',
          p.damage,
          p.isSuper ? 460 : 280,
          p.isSuper ? -360 : -160,
          p.isSuper ? 0.55 : 0.34,
          0.22,
          14
        );
        if (!p.isSuper) {
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private checkKosAndWin() {
    if (this.winnerSide !== null) return;
    const p1Member = this.p1Team[this.p1ActiveIdx];
    const p2Member = this.p2Team[this.p2ActiveIdx];

    if (p1Member.ko) {
      if (this.p1Team.every((m) => m.ko)) {
        this.declareWinner(1, 'K.O.!', 'DEFEAT');
      } else if (this.p1.state === 'defeat') {
        this.performTag(0);
      }
    }
    if (p2Member.ko) {
      if (this.p2Team.every((m) => m.ko)) {
        this.declareWinner(0, 'K.O.!', 'VICTORY!');
      } else if (this.p2.state === 'defeat') {
        this.performTag(1);
      }
    }
  }

  private finishByTimeOver() {
    const p1Total = this.p1Team.reduce((acc, m) => acc + Math.max(0, m.hp), 0);
    const p2Total = this.p2Team.reduce((acc, m) => acc + Math.max(0, m.hp), 0);
    if (p1Total >= p2Total) this.declareWinner(0, 'TIME OVER', 'PLAYER 1 WINS!');
    else this.declareWinner(1, 'TIME OVER', 'CPU WINS');
  }

  private declareWinner(winner: 0 | 1, title: string, sub: string) {
    if (this.winnerSide !== null) return;
    this.winnerSide = winner;
    this.setAnnouncement(title, sub, 3.0);
    this.effects.spawnBurst(winner === 0 ? this.p2.x : this.p1.x, this.floorY - 110, '#facc15', 38);
    this.effects.triggerShake(24);
    this.effects.triggerFlash('#ffffff', 0.6);
    AudioManager.playKO();
    setTimeout(() => {
      if (winner === 0) {
        this.p1.state = 'victory';
        this.score += Math.round(this.roundTime * 120);
        AudioManager.playVictory();
      } else {
        this.p2.state = 'victory';
      }
      if (!this.matchEndedNotified) {
        this.matchEndedNotified = true;
        this.onMatchEnd(winner, this.getSnapshot());
      }
    }, 950);
  }

  private getSnapshot(): HudSnapshot {
    return {
      timer: this.roundTime,
      score: this.score,
      p1Team: this.p1Team.map((m) => ({ ...m })),
      p2Team: this.p2Team.map((m) => ({ ...m })),
      p1ActiveIdx: this.p1ActiveIdx,
      p2ActiveIdx: this.p2ActiveIdx,
      p1Meter: this.meter[0],
      p2Meter: this.meter[1],
      p1AssistCooldown: this.assistCd[0],
      p2AssistCooldown: this.assistCd[1],
      p1Combo: this.combos[0],
      p2Combo: this.combos[1],
      maxComboP1: this.maxComboP1,
      damageDealtP1: this.damageDealtP1,
      kosP1: this.kosP1,
      kosP2: this.kosP2,
      announcement: this.announcement,
      announcementSub: this.announcementSub,
      winnerSide: this.winnerSide,
      paused: this.paused,
      superFlashActive: this.superFlashTimer > 0,
      superFlashName: this.superFlashName,
      superFlashColor: this.superFlashColor,
    };
  }

  private pushHudSnapshot() {
    this.onHudUpdate(this.getSnapshot());
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();

    // Camera tracking + shake
    const sx = (Math.random() - 0.5) * this.effects.shakeStrength;
    const sy = (Math.random() - 0.5) * this.effects.shakeStrength;
    ctx.translate(sx, sy);

    // 1. HD Stage background with subtle fighter-tracked parallax
    const camOffset = ((this.p1.x + this.p2.x) * 0.5 - WORLD_W * 0.5) * -0.05;
    const bgImg = getLoadedImage(this.stage.imageUrl);
    if (bgImg) {
      const imgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
      const canvasAspect = WORLD_W / WORLD_H;
      let drawW = WORLD_W * 1.1;
      let drawH = drawW / imgAspect;
      if (imgAspect < canvasAspect) {
        drawH = WORLD_H * 1.1;
        drawW = drawH * imgAspect;
      }
      ctx.drawImage(bgImg, (WORLD_W - drawW) * 0.5 + camOffset, (WORLD_H - drawH) * 0.5, drawW, drawH);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.7, '#bae6fd');
      sky.addColorStop(1, '#78716c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    // Subtle sunlit ambient overlay & animated stage clockwork/petals/embers
    ctx.fillStyle = this.stage.ambientOverlay;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    this.effects.drawStageProps(ctx, WORLD_W, WORLD_H, this.stage.effectType);

    // Dramatic dark spotlight during Super Flash
    if (this.superFlashTimer > 0) {
      ctx.fillStyle = 'rgba(7, 13, 30, 0.72)';
      ctx.fillRect(-40, -40, WORLD_W + 80, WORLD_H + 80);
    }

    // 2. Motion trail afterimages
    for (const a of this.effects.afterimages) {
      drawFighter(ctx, a.config, a.x, a.y, a.facingRight, a.state, a.animTime, {
        alpha: (a.life / a.maxLife) * 0.45,
        tint: a.tint,
        drawShadow: false,
      });
    }

    // 3. Assist runners
    for (const a of this.assists) {
      drawFighter(ctx, a.config, a.x, a.y, a.facingRight, a.phase === 'in' ? 'special' : 'jump', 0.2, {
        alpha: 0.94,
        floorY: this.floorY,
      });
    }

    // 4. Main active fighters
    drawFighter(ctx, this.p1.config, this.p1.x, this.p1.y, this.p1.facingRight, this.p1.state, this.p1.animTime, {
      floorY: this.floorY,
      tint: this.p1.hitFlash > 0.2 ? 'rgba(255,255,255,0.65)' : undefined,
    });
    drawFighter(ctx, this.p2.config, this.p2.x, this.p2.y, this.p2.facingRight, this.p2.state, this.p2.animTime, {
      floorY: this.floorY,
      tint: this.p2.hitFlash > 0.2 ? 'rgba(255,255,255,0.65)' : undefined,
    });

    // 5. Energy projectiles
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const grad = ctx.createRadialGradient(0, 0, p.radius * 0.15, 0, 0, p.radius * 1.45);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, p.accent);
      grad.addColorStop(0.75, p.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Trailing energy core
      const dir = p.vx >= 0 ? -1 : 1;
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = p.isSuper ? 12 : 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dir * p.radius * 2.4, 0);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Foreground FX (sparks, shockwaves, speed lines, callouts, flashes)
    this.effects.drawForegroundFX(ctx, WORLD_W, WORLD_H);

    ctx.restore();
  }
}
