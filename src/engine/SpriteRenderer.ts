import { FighterConfig, FighterState } from '../types/game';

const imageCache = new Map<string, HTMLImageElement>();

export function getLoadedImage(url?: string): HTMLImageElement | null {
  if (!url) return null;
  let img = imageCache.get(url);
  if (!img) {
    img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    imageCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  config: FighterConfig,
  x: number,
  y: number,
  facingRight: boolean,
  state: FighterState,
  animTime: number,
  options?: { alpha?: number; tint?: string; scaleMult?: number; drawShadow?: boolean; floorY?: number }
) {
  const alpha = options?.alpha ?? 1;
  const scaleMult = options?.scaleMult ?? 1;
  const floorY = options?.floorY ?? y;

  // Ground contact shadow
  if (options?.drawShadow !== false && alpha > 0.7) {
    const heightOffGround = Math.max(0, floorY - y);
    const shadowScale = Math.max(0.35, 1 - heightOffGround / 420);
    ctx.save();
    ctx.fillStyle = 'rgba(7, 14, 28, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, floorY + 6, 56 * shadowScale * scaleMult, 14 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // Slight super aura glow behind fighter
  if ((state === 'super' || state === 'special') && alpha > 0.7) {
    const grad = ctx.createRadialGradient(0, -108, 12, 0, -108, 125);
    grad.addColorStop(0, `${config.accentColor}99`);
    grad.addColorStop(0.5, `${config.primaryColor}44`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -108, 125, 0, Math.PI * 2);
    ctx.fill();
  }

  if (config.renderMode === 'spritesheet' && config.spriteSheetUrl) {
    const img = getLoadedImage(config.spriteSheetUrl);
    if (img) {
      drawSpriteSheetFrame(ctx, img, config, state, animTime, scaleMult);
    } else {
      drawProceduralHDFighter(ctx, config, state, animTime, scaleMult);
    }
  } else {
    drawProceduralHDFighter(ctx, config, state, animTime, scaleMult);
  }

  // Tint flash overlay for afterimages or hit flash
  if (options?.tint) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = options.tint;
    ctx.fillRect(-180, -280, 360, 320);
  }

  ctx.restore();
}

function drawSpriteSheetFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  config: FighterConfig,
  state: FighterState,
  animTime: number,
  scaleMult: number
) {
  const anim = config.animations[state] ?? config.animations.idle;
  const cols = Math.max(1, config.columns || 8);
  const rows = Math.max(1, config.rows || 10);
  const row = Math.max(0, Math.min(rows - 1, anim.row));
  const start = Math.max(0, Math.min(cols - 1, anim.start));
  const end = Math.max(0, Math.min(cols - 1, anim.end));
  const span = Math.abs(end - start) + 1;
  const rawIdx = Math.floor(animTime * Math.max(1, anim.fps));
  const stepIdx = anim.loop ? rawIdx % span : Math.min(span - 1, rawIdx);
  const col = end >= start ? start + stepIdx : start - stepIdx;

  const cw = img.naturalWidth / cols;
  const ch = img.naturalHeight / rows;

  // Dynamic arcade breathing & attack squash/stretch for extra punch
  let sx = 1;
  let sy = 1;
  let ox = 0;
  let oy = 0;
  let rot = 0;

  if (state === 'idle') {
    sy = 1 + Math.sin(animTime * 5) * 0.025;
    sx = 1 - Math.sin(animTime * 5) * 0.018;
  } else if (state === 'run') {
    rot = 0.14;
    sy = 0.96;
    sx = 1.05;
  } else if (state === 'crouch') {
    sy = 0.78;
    sx = 1.12;
  } else if (state === 'light') {
    ox = Math.sin(Math.min(1, animTime * 10) * Math.PI) * 18;
    sx = 1.08;
  } else if (state === 'heavy') {
    ox = Math.sin(Math.min(1, animTime * 7) * Math.PI) * 28;
    rot = 0.08;
    sx = 1.12;
    sy = 0.96;
  } else if (state === 'hit') {
    ox = -14;
    rot = -0.16;
  } else if (state === 'super' || state === 'special') {
    const pulse = 1 + Math.sin(animTime * 22) * 0.05;
    sx = pulse * 1.1;
    sy = pulse * 1.05;
  }

  const drawW = cw * config.scale * scaleMult;
  const drawH = ch * config.scale * scaleMult;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.drawImage(
    img,
    col * cw,
    row * ch,
    cw,
    ch,
    -drawW * 0.5,
    -drawH + 14,
    drawW,
    drawH
  );

  // Add energy gauntlet slash arc during attacks so ROOK & VANTA feel extra Arcade HD!
  if (state === 'light' || state === 'heavy' || state === 'special' || state === 'super') {
    const p = Math.min(1, animTime * (state === 'light' ? 7 : state === 'heavy' ? 5 : 4));
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p * 0.9);
    ctx.strokeStyle = config.accentColor;
    ctx.lineWidth = state === 'super' ? 14 : state === 'heavy' ? 10 : 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(38, -108, state === 'super' ? 108 : state === 'heavy' ? 84 : 62, -Math.PI * 0.55, Math.PI * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = state === 'super' ? 5 : 3;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Crisp articulated cel-shaded Arcade HD fighter renderer with comic ink outlines,
 * matching the classic early-2000s Xbox fighting game silhouette & kinetic poses.
 */
function drawProceduralHDFighter(
  ctx: CanvasRenderingContext2D,
  config: FighterConfig,
  state: FighterState,
  animTime: number,
  scaleMult: number
) {
  const s = config.scale * scaleMult;
  const t = animTime;
  const outline = '#091124';

  // Articulation angles & offsets based on current state
  let bodyY = 0;
  let torsoTilt = 0;
  let frontArmAngle = 0.5;
  let backArmAngle = -0.35;
  let frontLegAngle = 0.25;
  let backLegAngle = -0.25;
  let headTilt = 0;
  let punchExtend = 0;
  let kickMode = false;
  let crouchDrop = 0;
  let fallen = false;

  switch (state) {
    case 'idle':
      bodyY = Math.sin(t * 5.2) * 5;
      frontArmAngle = 0.35 + Math.sin(t * 5.2) * 0.1;
      backArmAngle = -0.55 - Math.sin(t * 5.2) * 0.1;
      frontLegAngle = 0.26;
      backLegAngle = -0.26;
      break;
    case 'walk':
      bodyY = Math.abs(Math.sin(t * 10)) * -8;
      torsoTilt = 0.12;
      frontLegAngle = Math.sin(t * 10) * 0.55;
      backLegAngle = -Math.sin(t * 10) * 0.55;
      frontArmAngle = -Math.sin(t * 10) * 0.45 + 0.3;
      backArmAngle = Math.sin(t * 10) * 0.45 - 0.2;
      break;
    case 'run':
      bodyY = Math.abs(Math.sin(t * 16)) * -12;
      torsoTilt = 0.36;
      frontLegAngle = Math.sin(t * 16) * 0.8;
      backLegAngle = -Math.sin(t * 16) * 0.8;
      frontArmAngle = -0.8;
      backArmAngle = -1.2;
      break;
    case 'jump':
      torsoTilt = 0.18;
      frontLegAngle = -0.55;
      backLegAngle = 0.65;
      frontArmAngle = -0.9;
      backArmAngle = -0.35;
      break;
    case 'crouch':
      crouchDrop = 46;
      torsoTilt = 0.2;
      frontLegAngle = 0.9;
      backLegAngle = -0.7;
      frontArmAngle = 0.65;
      break;
    case 'light':
      torsoTilt = 0.18;
      punchExtend = 48;
      frontArmAngle = -0.05;
      backArmAngle = -0.9;
      frontLegAngle = 0.36;
      backLegAngle = -0.38;
      break;
    case 'heavy':
      kickMode = true;
      torsoTilt = -0.18;
      frontLegAngle = -1.28;
      backLegAngle = 0.28;
      frontArmAngle = -0.8;
      backArmAngle = 0.65;
      break;
    case 'special':
      torsoTilt = 0.25;
      punchExtend = 58;
      frontArmAngle = -0.15;
      backArmAngle = -0.25;
      frontLegAngle = 0.45;
      backLegAngle = -0.45;
      break;
    case 'super':
      torsoTilt = 0.12;
      punchExtend = 66;
      frontArmAngle = -0.3;
      backArmAngle = -0.35;
      frontLegAngle = 0.48;
      backLegAngle = -0.52;
      bodyY = Math.sin(t * 24) * 3;
      break;
    case 'block':
      torsoTilt = -0.1;
      frontArmAngle = -0.95;
      backArmAngle = -0.8;
      crouchDrop = 14;
      break;
    case 'hit':
      torsoTilt = -0.42;
      headTilt = -0.32;
      frontArmAngle = -1.2;
      backArmAngle = 0.9;
      frontLegAngle = -0.25;
      backLegAngle = 0.42;
      break;
    case 'knockdown':
    case 'defeat':
      fallen = true;
      break;
    case 'getup':
      crouchDrop = 34;
      torsoTilt = 0.25;
      break;
    case 'victory':
    case 'taunt':
      frontArmAngle = -2.25;
      backArmAngle = -1.9 + Math.sin(t * 9) * 0.25;
      bodyY = -Math.abs(Math.sin(t * 6)) * 6;
      break;
  }

  ctx.save();
  ctx.scale(s, s);
  if (fallen) {
    ctx.translate(0, -22);
    ctx.rotate(-Math.PI * 0.48);
  } else {
    ctx.translate(0, bodyY + crouchDrop);
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Flowing scarf / cape behind torso
  ctx.save();
  ctx.translate(-12, -138);
  ctx.fillStyle = config.accentColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const wave = Math.sin(t * 9) * 14;
  ctx.quadraticCurveTo(-48, 8 + wave, -78, 36 + wave * 0.6);
  ctx.lineTo(-56, 52 + wave * 0.4);
  ctx.quadraticCurveTo(-30, 22, 2, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Back leg
  drawLimb(ctx, -12, -78, backLegAngle, 66, 22, config.secondaryColor, config.accentColor, outline);

  // Back arm
  drawLimb(ctx, -16, -134, backArmAngle, 52, 18, config.secondaryColor, config.accentColor, outline);

  // Torso armor
  ctx.save();
  ctx.translate(0, -90);
  ctx.rotate(torsoTilt);
  ctx.fillStyle = config.primaryColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-26, 12);
  ctx.lineTo(-34, -54);
  ctx.lineTo(34, -54);
  ctx.lineTo(24, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chest crest highlight
  ctx.fillStyle = config.accentColor;
  ctx.beginPath();
  ctx.moveTo(-16, -42);
  ctx.lineTo(16, -42);
  ctx.lineTo(8, -14);
  ctx.lineTo(-8, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Belt buckle
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-26, 4, 52, 14);
  ctx.strokeRect(-26, 4, 52, 14);
  ctx.fillStyle = config.accentColor;
  ctx.fillRect(-10, 2, 20, 18);
  ctx.strokeRect(-10, 2, 20, 18);

  // Head / Helmet
  ctx.save();
  ctx.translate(4, -68);
  ctx.rotate(headTilt);
  ctx.fillStyle = config.skinColor ?? '#e2b890';
  ctx.beginPath();
  ctx.arc(0, -10, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Helmet / hair crown
  ctx.fillStyle = config.primaryColor;
  ctx.beginPath();
  ctx.arc(-2, -16, 24, Math.PI * 0.9, Math.PI * 2.05);
  ctx.lineTo(18, -10);
  ctx.lineTo(-18, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing visor / fierce eye
  ctx.fillStyle = config.accentColor;
  ctx.beginPath();
  ctx.moveTo(2, -15);
  ctx.lineTo(22, -12);
  ctx.lineTo(18, -4);
  ctx.lineTo(2, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Heavy shoulder pauldron
  ctx.fillStyle = config.accentColor;
  ctx.beginPath();
  ctx.arc(-20, -48, 19, Math.PI * 0.7, Math.PI * 2.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front leg (kick swings out prominently)
  drawLimb(
    ctx,
    12,
    -78,
    frontLegAngle,
    kickMode ? 90 : 68,
    kickMode ? 24 : 22,
    config.primaryColor,
    config.accentColor,
    outline
  );

  // Front arm / gauntlet
  ctx.save();
  ctx.translate(16, -132);
  ctx.rotate(frontArmAngle);
  ctx.fillStyle = config.primaryColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  const armLen = 56 + punchExtend;
  ctx.beginPath();
  ctx.roundRect(-10, -11, armLen, 22, 10);
  ctx.fill();
  ctx.stroke();

  // Oversized arcade Iron Fist gauntlet
  ctx.fillStyle = config.accentColor;
  ctx.beginPath();
  ctx.roundRect(armLen - 18, -18, 36, 36, 11);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Block energy shield dome
  if (state === 'block') {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(38, -108, 66, -Math.PI * 0.58, Math.PI * 0.58);
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  // Dramatic cel-shaded attack slash arcs
  if (state === 'light' || state === 'heavy' || state === 'special' || state === 'super') {
    ctx.save();
    const r = state === 'super' ? 128 : state === 'special' ? 98 : state === 'heavy' ? 88 : 66;
    ctx.strokeStyle = config.accentColor;
    ctx.lineWidth = state === 'super' ? 16 : 10;
    ctx.beginPath();
    ctx.arc(36, -104, r, -Math.PI * 0.52, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  thickness: number,
  color: string,
  bootColor: string,
  outline: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-thickness * 0.5, 0, thickness, length, thickness * 0.45);
  ctx.fill();
  ctx.stroke();

  // Boot / cuff highlight
  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.roundRect(-thickness * 0.6, length - 22, thickness * 1.45, 24, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
