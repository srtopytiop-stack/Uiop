import { FighterConfig, FighterState } from '../types/game';

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'ray' | 'ember' | 'shard' | 'smoke';
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

interface Callout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Afterimage {
  x: number;
  y: number;
  facingRight: boolean;
  config: FighterConfig;
  state: FighterState;
  animTime: number;
  tint: string;
  life: number;
  maxLife: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  phase: number;
}

export class EffectsManager {
  public sparks: SparkParticle[] = [];
  public waves: Shockwave[] = [];
  public callouts: Callout[] = [];
  public afterimages: Afterimage[] = [];
  public ambient: AmbientMote[] = [];
  public shakeStrength = 0;
  public flashAlpha = 0;
  public flashColor = '#ffffff';
  public speedLinesAlpha = 0;
  public time = 0;

  constructor() {
    for (let i = 0; i < 28; i++) {
      this.ambient.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        vx: -25 - Math.random() * 30,
        vy: 15 + Math.random() * 28,
        size: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3,
        alpha: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public clear() {
    this.sparks = [];
    this.waves = [];
    this.callouts = [];
    this.afterimages = [];
    this.shakeStrength = 0;
    this.flashAlpha = 0;
    this.speedLinesAlpha = 0;
  }

  public spawnHitSpark(x: number, y: number, color: string, count = 16, power = 1) {
    // Classic MvC2 sharp comic starburst + flying sparks
    this.waves.push({
      x,
      y,
      radius: 10,
      maxRadius: 56 * power,
      life: 0.22,
      maxLife: 0.22,
      color,
      lineWidth: 6 * power,
    });
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = (170 + Math.random() * 340) * power;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38,
        size: (5 + Math.random() * 9) * power,
        color: i % 3 === 0 ? '#ffffff' : color,
        kind: i % 2 === 0 ? 'ray' : 'shard',
      });
    }
  }

  public spawnShockwave(x: number, y: number, color: string, maxRadius = 150) {
    this.waves.push({
      x,
      y,
      radius: 18,
      maxRadius,
      life: 0.34,
      maxLife: 0.34,
      color,
      lineWidth: 9,
    });
    this.waves.push({
      x,
      y,
      radius: 8,
      maxRadius: maxRadius * 0.72,
      life: 0.24,
      maxLife: 0.24,
      color: '#ffffff',
      lineWidth: 4,
    });
  }

  public spawnBurst(x: number, y: number, color: string, count = 26) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 480;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 6 + Math.random() * 12,
        color: i % 3 === 0 ? '#ffffff' : color,
        kind: 'ember',
      });
    }
  }

  public spawnCallout(x: number, y: number, text: string, color: string, scale = 1) {
    this.callouts.push({
      x,
      y,
      vy: -78,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
      scale,
    });
  }

  public spawnAfterimage(
    x: number,
    y: number,
    facingRight: boolean,
    config: FighterConfig,
    state: FighterState,
    animTime: number,
    tint: string
  ) {
    this.afterimages.push({
      x,
      y,
      facingRight,
      config,
      state,
      animTime,
      tint,
      life: 0.22,
      maxLife: 0.22,
    });
    if (this.afterimages.length > 20) {
      this.afterimages.shift();
    }
  }

  public triggerShake(strength: number) {
    this.shakeStrength = Math.max(this.shakeStrength, strength);
  }

  public triggerFlash(color = '#ffffff', alpha = 0.5) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  public triggerSpeedLines(alpha = 0.8) {
    this.speedLinesAlpha = Math.max(this.speedLinesAlpha, alpha);
  }

  public update(dt: number, realDt: number, effectType: 'clockwork' | 'petals' | 'embers') {
    this.time += realDt;
    this.shakeStrength = Math.max(0, this.shakeStrength - realDt * 62);
    this.flashAlpha = Math.max(0, this.flashAlpha - realDt * 2.8);
    this.speedLinesAlpha = Math.max(0, this.speedLinesAlpha - realDt * 2.0);

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy += (p.kind === 'ember' ? -80 : 320) * dt;
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      if (w.life <= 0) {
        this.waves.splice(i, 1);
        continue;
      }
      const p = 1 - w.life / w.maxLife;
      w.radius = 12 + (w.maxRadius - 12) * Math.pow(p, 0.6);
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= realDt;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
        continue;
      }
      c.y += c.vy * realDt;
      c.vy *= 0.92;
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) this.afterimages.splice(i, 1);
    }

    // Update ambient stage motes
    for (const m of this.ambient) {
      m.rot += m.vrot * realDt;
      if (effectType === 'embers') {
        m.y -= (38 + m.size * 6) * realDt;
        m.x += Math.sin(this.time * 2 + m.phase) * 28 * realDt;
        if (m.y < -20) { m.y = 735; m.x = Math.random() * 1280; }
      } else if (effectType === 'petals') {
        m.x += (m.vx + Math.sin(this.time * 1.5 + m.phase) * 25) * realDt;
        m.y += m.vy * realDt;
        if (m.y > 740 || m.x < -20) { m.y = -20; m.x = 180 + Math.random() * 1200; }
      } else {
        m.x += Math.sin(this.time * 0.7 + m.phase) * 14 * realDt;
        m.y -= (14 + m.size * 1.8) * realDt;
        if (m.y < -20) { m.y = 720; m.x = Math.random() * 1280; }
      }
    }
  }

  public drawStageProps(ctx: CanvasRenderingContext2D, w: number, h: number, effectType: 'clockwork' | 'petals' | 'embers') {
    if (effectType === 'clockwork') {
      // Subtle translucent golden sunbeams & gently turning accent gear overlay
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, w * 0.65, h * 0.85);
      grad.addColorStop(0, 'rgba(255, 240, 165, 0.22)');
      grad.addColorStop(0.55, 'rgba(255, 220, 120, 0.06)');
      grad.addColorStop(1, 'rgba(255, 220, 120, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.52, 0);
      ctx.lineTo(w * 0.82, h);
      ctx.lineTo(w * 0.14, h);
      ctx.closePath();
      ctx.fill();

      // Rotating translucent brass clockwork silhouette near left tower
      this.drawGear(ctx, w * 0.22, h * 0.44, 78, 12, this.time * 0.28, 'rgba(253, 224, 71, 0.16)');
      this.drawGear(ctx, w * 0.28, h * 0.58, 52, 8, -this.time * 0.44, 'rgba(245, 158, 11, 0.18)');
      ctx.restore();
    }

    // Ambient motes
    ctx.save();
    for (const m of this.ambient) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.globalAlpha = m.alpha;
      if (effectType === 'petals') {
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.ellipse(0, 0, m.size * 1.4, m.size * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (effectType === 'embers') {
        ctx.fillStyle = m.size > 5 ? '#fef08a' : '#fb923c';
        ctx.fillRect(-m.size * 0.4, -m.size * 0.8, m.size * 0.8, m.size * 1.6);
      } else {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, m.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawGear(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, teeth: number, angle: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (Math.PI * i) / teeth;
      const rad = i % 2 === 0 ? r : r * 0.82;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  public drawForegroundFX(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Speed lines on Super / Counter / Dash bursts
    if (this.speedLinesAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.speedLinesAlpha * 0.55;
      ctx.strokeStyle = '#ffffff';
      const cx = w * 0.5;
      const cy = h * 0.45;
      for (let i = 0; i < 32; i++) {
        const a = (Math.PI * 2 * i) / 32 + this.time * 0.8;
        const inner = 190 + (i % 4) * 55;
        const outer = Math.max(w, h);
        ctx.lineWidth = i % 3 === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Shockwave rings
    for (const wv of this.waves) {
      const alpha = Math.max(0, wv.life / wv.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = wv.color;
      ctx.lineWidth = wv.lineWidth * alpha;
      ctx.beginPath();
      ctx.arc(wv.x, wv.y, wv.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Hit sparks & rays
    for (const p of this.sparks) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.kind === 'ray') {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-p.size * 1.4, 0);
        ctx.lineTo(0, -p.size * 0.35);
        ctx.lineTo(p.size * 2.2, 0);
        ctx.lineTo(0, p.size * 0.35);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5 * alpha + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating combat callouts
    for (const c of this.callouts) {
      const alpha = Math.min(1, (c.life / c.maxLife) * 2.2);
      const pop = c.life > c.maxLife * 0.8 ? 1.25 : 1.0;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale * pop, c.scale * pop);
      ctx.font = 'italic 800 32px "Barlow Condensed", "Cairo", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#071124';
      ctx.strokeText(c.text, 0, 0);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
      ctx.restore();
    }

    // Impact screen flash
    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
}
