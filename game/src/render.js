// Everything the eye sees: the starfield and nebulae, the glowing wisps, the spiked void
// mines, the lantern skiff with its light trail, the HUD (score across the top, lives in the
// top-left corner, wave in the top-right), and the title, pause and game-over screens. The
// playfield is a fixed 1280x720 logical area scaled to the canvas, so the picture is the
// same at any window size.
import { FIELD, FONT, PALETTE } from './config.js';
import { KIND_EMBER, KIND_MINE, KIND_WISP } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function mulberry(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = mulberry(20261201);
  // A fixed starfield: 170 stars with depth, so the backdrop never changes between frames.
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({ x: rand() * FIELD.width, y: rand() * FIELD.height, r: 0.5 + rand() * 1.6, tw: rand() * Math.PI * 2, sp: 0.4 + rand() * 1.2 });
  }
  const nebulae = [
    { x: 260, y: 170, r: 300, c: PALETTE.nebulaA },
    { x: 1060, y: 540, r: 340, c: PALETTE.nebulaB },
    { x: 980, y: 130, r: 240, c: PALETTE.nebulaC },
    { x: 180, y: 600, r: 220, c: PALETTE.nebulaC },
  ];
  // The skiff's fading light trail: positions it has just been, oldest first.
  const trail = [];
  let time = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.deep2);
    grad.addColorStop(1, PALETTE.deep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const neb of nebulae) {
      const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
      g.addColorStop(0, neb.c + '55');
      g.addColorStop(1, neb.c + '00');
      ctx.fillStyle = g;
      ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
    }
    for (const star of stars) {
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * star.sp + star.tw));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWisp(item) {
    const pulse = 0.75 + 0.25 * Math.sin(item.age * 4 + item.phase);
    const isEmber = item.kind === KIND_EMBER;
    const colour = isEmber ? PALETTE.ember : PALETTE.wisp;
    const core = isEmber ? '#ffe1b0' : PALETTE.wispCore;
    const fade = item.age > item.life - 2 ? Math.max(0.15, (item.life - item.age) / 2) : 1;
    const glow = ctx.createRadialGradient(item.x, item.y, 0, item.x, item.y, item.radius * 3.2);
    glow.addColorStop(0, colour + 'cc');
    glow.addColorStop(0.4, colour + '44');
    glow.addColorStop(1, colour + '00');
    ctx.globalAlpha = fade * pulse;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.radius * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    if (isEmber) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.radius * 0.95, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawMine(item) {
    const spin = item.age * 0.9 + item.phase;
    const spikes = 8;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(spin);
    ctx.fillStyle = PALETTE.mine;
    ctx.strokeStyle = PALETTE.mineSpike;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i += 1) {
      const ang = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? item.radius + 7 : item.radius - 3;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    const corePulse = 0.6 + 0.4 * Math.sin(item.age * 5 + item.phase);
    ctx.globalAlpha = corePulse;
    ctx.fillStyle = PALETTE.mineCore;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawShip(ship, dashing) {
    // Trail: a fading ribbon of light behind the skiff.
    trail.push({ x: ship.x, y: ship.y });
    if (trail.length > 22) trail.shift();
    for (let i = 0; i < trail.length; i += 1) {
      const p = trail[i];
      const a = (i / trail.length) * 0.28;
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.trail;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + (i / trail.length) * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const blink = ship.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (blink) ctx.globalAlpha = 0.35;
    // The lantern's glow.
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
    glow.addColorStop(0, PALETTE.shipGlow + 'aa');
    glow.addColorStop(1, PALETTE.shipGlow + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.fill();
    // Hull: a little skiff pointing along its motion.
    ctx.fillStyle = '#274b63';
    ctx.strokeStyle = PALETTE.ship;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // The lantern itself, bright at the bow.
    ctx.fillStyle = PALETTE.wispCore;
    ctx.beginPath();
    ctx.arc(8, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(8, 0, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (dashing) {
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = PALETTE.shipGlow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawFlame(x, y, lit, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 14, size / 14);
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.bezierCurveTo(7, -4, 8, 3, 4, 8);
    ctx.bezierCurveTo(2, 11, -2, 11, -4, 8);
    ctx.bezierCurveTo(-8, 3, -7, -4, 0, -12);
    ctx.closePath();
    ctx.fillStyle = lit ? PALETTE.gold : '#2a3040';
    ctx.fill();
    if (lit) {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(0, 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(state, best) {
    // Top bar: a soft panel behind the score so it reads over any backdrop.
    ctx.fillStyle = PALETTE.panel;
    roundRect(0, 0, FIELD.width, 64, 0);
    ctx.fill();
    // Lives: lantern flames in the top-left corner.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('LIVES', 24, 24);
    for (let i = 0; i < 3; i += 1) drawFlame(52 + i * 30, 46, i < state.lives, 13);
    // Score: big, centred across the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 26);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width / 2, 50);
    // Combo, when it is running.
    if (state.combo > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 84);
    }
    // Wave: top-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 24);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`${state.gathered} WISPS GATHERED`, FIELD.width - 24, 48);
    // Dash readiness, bottom-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = state.dashReady ? PALETTE.ship : PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(state.dashReady ? 'DASH READY  [SHIFT]' : 'DASH RECHARGING...', 24, FIELD.height - 20);
  }

  function dim() {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(state, best) {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 84px ${FONT}`;
    ctx.fillText('LUMEN DRIFT', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 24px ${FONT}`;
    ctx.fillText('Steer the lantern skiff. Gather the wisps. Dodge the void mines.', FIELD.width / 2, 296);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 19px ${FONT}`;
    ctx.fillText('Mouse or arrow keys / WASD to steer  ·  SHIFT to dash  ·  P to pause', FIELD.width / 2, 340);
    ctx.fillText('A wisp is 10 points, an ember 50 — each one in a row raises your combo.', FIELD.width / 2, 372);
    ctx.fillStyle = PALETTE.shipGlow;
    ctx.font = `700 26px ${FONT}`;
    const pulse = 0.65 + 0.35 * Math.sin(time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS SPACE OR CLICK TO BEGIN', FIELD.width / 2, 448);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 18px ${FONT}`;
      ctx.fillText(`BEST DRIFT  ${best}`, FIELD.width / 2, 500);
    }
  }

  function drawPaused() {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 20px ${FONT}`;
    ctx.fillText('Press P or Space to keep drifting', FIELD.width / 2, 384);
  }

  function drawOver(state, best) {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.mineCore;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('THE LIGHT FADES', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText('The void mines took the last lantern flame.', FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText(`FINAL SCORE  ${state.score}`, FIELD.width / 2, 388);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText(`BEST  ${Math.max(best, state.score)}    ·    WAVE ${state.wave}    ·    ${state.gathered} WISPS`, FIELD.width / 2, 442);
    ctx.fillStyle = PALETTE.shipGlow;
    ctx.font = `700 24px ${FONT}`;
    const pulse = 0.65 + 0.35 * Math.sin(time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('PRESS SPACE OR CLICK TO DRIFT AGAIN', FIELD.width / 2, 512);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    resize();
    time += 1 / 60;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
    void dpr;
    drawBackground();
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_MINE) drawMine(item);
      else drawWisp(item);
    }
    drawShip(state.ship, state.ship.dashTime > 0);
    drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
