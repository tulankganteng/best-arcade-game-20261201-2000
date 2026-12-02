// Sounds, all synthesised with the Web Audio API: no audio files, no network. The context
// is created on the first user gesture (a browser rule); before that every call is a no-op.
export function createSound() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    const ctx = ensure();
    if (ctx === null) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const start = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(amp).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() { ensure(); },
    wisp(combo) {
      const base = 660 + Math.min(combo, 5) * 55;
      tone(base, 0.14, 'sine', 0.16);
      tone(base * 1.5, 0.18, 'sine', 0.12, 0.05);
    },
    ember() {
      tone(523, 0.12, 'triangle', 0.18);
      tone(659, 0.12, 'triangle', 0.18, 0.07);
      tone(784, 0.22, 'triangle', 0.2, 0.14);
    },
    hit() {
      tone(160, 0.3, 'sawtooth', 0.22, 0, 55);
      tone(90, 0.35, 'square', 0.12, 0.02, 40);
    },
    dash() {
      tone(320, 0.18, 'sine', 0.1, 0, 940);
    },
    wave() {
      tone(392, 0.12, 'triangle', 0.14);
      tone(523, 0.12, 'triangle', 0.14, 0.09);
      tone(659, 0.2, 'triangle', 0.16, 0.18);
    },
    over() {
      tone(392, 0.25, 'triangle', 0.16);
      tone(311, 0.25, 'triangle', 0.16, 0.22);
      tone(233, 0.5, 'triangle', 0.18, 0.44);
    },
  };
}
