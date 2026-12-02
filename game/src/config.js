// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  speed: 430,
  accel: 2600,
  dashSpeed: 980,
  dashTime: 0.22,
  dashCooldown: 1.4,
  invulnerable: 1.6,
};

export const LIVES = 3;

/** Wisps: the glowing motes you gather. An ember is a rare golden wisp worth five times. */
export const WISP = {
  radius: 11,
  collectRadius: 30,
  points: 10,
  emberPoints: 50,
  emberChance: 0.12,
  speed: 46,
  wobble: 34,
  lifetime: 14,
  interval: 1.15,
  intervalJitter: 0.7,
  minInterval: 0.55,
};

/** Void mines: dark spiked orbs that drift toward the skiff. */
export const MINE = {
  radius: 17,
  speed: 62,
  speedPerWave: 9,
  homing: 0.55,
  interval: 2.6,
  intervalJitter: 1.1,
  minInterval: 0.9,
};

/** Seconds of play per wave, and the last wave: speeds and spawn rates stop growing there. */
export const WAVE = { seconds: 18, max: 10, bonus: 100 };

/** Combo: each wisp gathered without a hit raises the multiplier, up to this. */
export const COMBO_MAX = 5;

/** How many drifting things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  deep: '#070a18',
  deep2: '#0d1330',
  nebulaA: '#1d2f6e',
  nebulaB: '#3b1d5e',
  nebulaC: '#0e3a3a',
  star: '#dfe8ff',
  wisp: '#ffd76a',
  wispCore: '#fff3c4',
  ember: '#ff9d3c',
  mine: '#12101c',
  mineSpike: '#8a7fd6',
  mineCore: '#ff4d6d',
  ship: '#7fe7ff',
  shipGlow: '#bff3ff',
  trail: '#4fc3f7',
  panel: 'rgba(10, 14, 32, 0.72)',
  text: '#eef1f5',
  muted: '#93a0bd',
  gold: '#ffd76a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-drift.best';
