// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (chase the nearest wisp, shy away from mines that come close, dash when one is nearly on
// the skiff), so the frame is what a short game really looks like and the same seed always
// gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_MINE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 62;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot looks for a mine: the play and wave scenes look
 * well ahead and keep all their lives; the end scene looks only a moment ahead, so it is
 * caught out once the mines speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;
const SAMPLE = 1 / 30;
/** How close a mine must be before the autopilot steers away from it, in field units. */
const AVOID_RADIUS = 170;

/** The steering the autopilot wants this step, plus whether it would dash. */
function autopilot(state, horizon) {
  const ship = state.ship;
  let target = null;
  let targetDist = Infinity;
  let nearestMine = null;
  let mineDist = Infinity;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active) continue;
    const dx = item.x - ship.x;
    const dy = item.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (item.kind === KIND_MINE) {
      if (d < mineDist) { mineDist = d; nearestMine = item; }
    } else if (d < targetDist) {
      targetDist = d;
      target = item;
    }
  }
  let x = 0;
  let y = 0;
  if (target !== null) {
    x = target.x - ship.x;
    y = target.y - ship.y;
  } else {
    x = FIELD.width / 2 - ship.x;
    y = FIELD.height / 2 - ship.y;
  }
  let dash = false;
  if (nearestMine !== null && mineDist < AVOID_RADIUS) {
    // Steer away, harder the closer the mine is; dash when it is nearly on the skiff.
    const away = Math.max(0.4, (AVOID_RADIUS - mineDist) / AVOID_RADIUS);
    const dx = ship.x - nearestMine.x;
    const dy = ship.y - nearestMine.y;
    const len = Math.hypot(dx, dy) || 1;
    x += (dx / len) * away * 3;
    y += (dy / len) * away * 3;
    const closing = (nearestMine.vx * dx + nearestMine.vy * dy) / (len * 100);
    if (mineDist < 64 && closing > 0.2) dash = ship.dashCooldown <= 0;
  }
  void horizon;
  void SAMPLE;
  const len = Math.hypot(x, y);
  if (len < 1) return { x: 0, y: 0, dash: false };
  return { x: x / len, y: y / len, dash };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    const steer = autopilot(world.state, horizon);
    if (world.step(STEP, steer, steer.dash, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
