// The game's rules and state, with no drawing and no browser in it: the lantern skiff, the
// pool of drifting wisps and void mines, spawning, collisions, score, combo, lives and waves.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens or sound. Nothing here allocates after
// createWorld returns.
import { COMBO_MAX, FIELD, LIVES, MINE, POOL_SIZE, SHIP, WAVE, WISP } from './config.js';

export const KIND_WISP = 0;
export const KIND_EMBER = 1;
export const KIND_MINE = 2;

export const EVENT_WISP = 1;
export const EVENT_EMBER = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_DASH = 32;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const ship = {
    x: FIELD.width / 2,
    y: FIELD.height / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    invulnerable: 0,
    dashTime: 0,
    dashCooldown: 0,
  };
  // The pool holds wisps, embers and mines alike; trail motes live in the renderer.
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_WISP, x: 0, y: 0, vx: 0, vy: 0, radius: 0, age: 0, life: 0, phase: 0 });
  }
  const state = {
    ship,
    items,
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    comboBest: 0,
    gathered: 0,
    elapsed: 0,
    wispTimer: 0.4,
    mineTimer: 2.2,
    dashReady: true,
  };

  function reset() {
    ship.x = FIELD.width / 2;
    ship.y = FIELD.height / 2;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.invulnerable = 0;
    ship.dashTime = 0;
    ship.dashCooldown = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.comboBest = 0;
    state.gathered = 0;
    state.elapsed = 0;
    state.wispTimer = 0.4;
    state.mineTimer = 2.2;
    state.dashReady = true;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function edgePoint(margin) {
    const side = Math.floor(random() * 4);
    if (side === 0) return { x: margin + random() * (FIELD.width - margin * 2), y: -margin };
    if (side === 1) return { x: FIELD.width + margin, y: margin + random() * (FIELD.height - margin * 2) };
    if (side === 2) return { x: margin + random() * (FIELD.width - margin * 2), y: FIELD.height + margin };
    return { x: -margin, y: margin + random() * (FIELD.height - margin * 2) };
  }

  function spawnWisp() {
    const item = freeItem();
    if (item === null) return;
    const at = edgePoint(24);
    item.active = true;
    item.kind = random() < WISP.emberChance ? KIND_EMBER : KIND_WISP;
    item.x = at.x;
    item.y = at.y;
    const drift = random() * Math.PI * 2;
    item.vx = Math.cos(drift) * WISP.speed * (0.5 + random() * 0.8);
    item.vy = Math.sin(drift) * WISP.speed * (0.5 + random() * 0.8);
    item.radius = WISP.radius;
    item.age = 0;
    item.life = WISP.lifetime * (0.8 + random() * 0.4);
    item.phase = random() * Math.PI * 2;
  }

  function spawnMine() {
    const item = freeItem();
    if (item === null) return;
    const at = edgePoint(30);
    item.active = true;
    item.kind = KIND_MINE;
    item.x = at.x;
    item.y = at.y;
    item.vx = 0;
    item.vy = 0;
    item.radius = MINE.radius;
    item.age = 0;
    item.life = 60;
    item.phase = random() * Math.PI * 2;
  }

  function wispInterval() {
    return Math.max(WISP.minInterval, WISP.interval * 0.94 ** (state.wave - 1));
  }

  function mineInterval() {
    return Math.max(MINE.minInterval, MINE.interval * 0.9 ** (state.wave - 1));
  }

  /**
   * One fixed step. `steer` is the wanted velocity direction {x, y} (unit-ish, 0 when idle)
   * and `dash` asks for a dash. With `harmless` set (the title screen's backdrop) things
   * drift but nothing touches the ship and nothing scores.
   */
  function step(dt, steer, dash, harmless) {
    let events = 0;
    state.elapsed += dt;
    const wave = Math.min(WAVE.max, 1 + Math.floor(state.elapsed / WAVE.seconds));
    if (wave !== state.wave) {
      state.wave = wave;
      if (!harmless) {
        state.score += WAVE.bonus;
        events |= EVENT_WAVE;
      }
    }

    // --- the skiff: accelerate toward the steering, ease to a stop when idle ---
    const wantX = steer.x * SHIP.speed;
    const wantY = steer.y * SHIP.speed;
    ship.vx += (wantX - ship.vx) * Math.min(1, (SHIP.accel / SHIP.speed) * dt);
    ship.vy += (wantY - ship.vy) * Math.min(1, (SHIP.accel / SHIP.speed) * dt);
    if (dash && ship.dashCooldown <= 0 && (steer.x !== 0 || steer.y !== 0)) {
      ship.dashTime = SHIP.dashTime;
      ship.dashCooldown = SHIP.dashCooldown;
      ship.invulnerable = Math.max(ship.invulnerable, SHIP.dashTime + 0.15);
      events |= EVENT_DASH;
    }
    if (ship.dashTime > 0) {
      ship.dashTime -= dt;
      const len = Math.hypot(ship.vx, ship.vy) || 1;
      ship.vx = (ship.vx / len) * SHIP.dashSpeed;
      ship.vy = (ship.vy / len) * SHIP.dashSpeed;
    }
    if (ship.dashCooldown > 0) {
      ship.dashCooldown -= dt;
      if (ship.dashCooldown <= 0) state.dashReady = true;
    }
    if (ship.dashTime > 0) state.dashReady = false;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Soft walls: the skiff bounces gently off the field's edges.
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.4; }
    if (Math.hypot(ship.vx, ship.vy) > 40) ship.angle = Math.atan2(ship.vy, ship.vx);
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // --- spawning ---
    state.wispTimer -= dt;
    if (state.wispTimer <= 0) {
      spawnWisp();
      state.wispTimer += wispInterval() + random() * WISP.intervalJitter;
    }
    state.mineTimer -= dt;
    if (state.mineTimer <= 0) {
      spawnMine();
      state.mineTimer += mineInterval() + random() * MINE.intervalJitter;
    }

    // --- drifting things, and what they do when they meet the skiff ---
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.age += dt;
      if (item.age > item.life) { item.active = false; continue; }
      if (item.kind === KIND_MINE) {
        const speed = MINE.speed + MINE.speedPerWave * (state.wave - 1);
        const dx = ship.x - item.x;
        const dy = ship.y - item.y;
        const len = Math.hypot(dx, dy) || 1;
        item.vx += ((dx / len) * speed * MINE.homing - item.vx) * Math.min(1, 1.6 * dt);
        item.vy += ((dy / len) * speed * MINE.homing - item.vy) * Math.min(1, 1.6 * dt);
      } else {
        item.x += Math.cos(item.phase + item.age * 1.7) * WISP.wobble * dt;
        item.y += Math.sin(item.phase * 1.3 + item.age * 1.3) * WISP.wobble * dt;
      }
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      if (item.x < -60 || item.x > FIELD.width + 60 || item.y < -60 || item.y > FIELD.height + 60) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      const reach = item.kind === KIND_MINE ? item.radius + SHIP.radius - 2 : WISP.collectRadius;
      if (dist2(item.x, item.y, ship.x, ship.y) > reach * reach) continue;
      if (item.kind === KIND_MINE) {
        if (ship.invulnerable > 0) continue;
        item.active = false;
        state.lives -= 1;
        state.combo = 0;
        ship.invulnerable = SHIP.invulnerable;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
      } else {
        item.active = false;
        state.gathered += 1;
        state.combo = Math.min(COMBO_MAX, state.combo + 1);
        if (state.combo > state.comboBest) state.comboBest = state.combo;
        const base = item.kind === KIND_EMBER ? WISP.emberPoints : WISP.points;
        state.score += base * state.combo;
        events |= item.kind === KIND_EMBER ? EVENT_EMBER : EVENT_WISP;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
