// Synthesized sound: no audio files. A tiny WebAudio kit — card slides are
// filtered noise, chimes are sine/triangle plucks on a pentatonic ladder,
// damage is a low thud. Everything is created lazily on first user gesture.

let ctx = null;
let master = null;
let muted = false;
let ambientTimer = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, { type = 'sine', dur = 0.25, gain = 0.2, delay = 0, slideTo = null } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.18, gain = 0.15, from = 2400, to = 500, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Pentatonic ladder (C major pentatonic from C4) for pleasant random chimes.
const LADDER = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export const sfx = {
  deal() { noise({ dur: 0.14, gain: 0.10, from: 3200, to: 900 }); },
  play() { noise({ dur: 0.20, gain: 0.16, from: 2600, to: 420 }); tone(196, { type: 'triangle', dur: 0.12, gain: 0.10, delay: 0.10 }); },
  flip() { noise({ dur: 0.10, gain: 0.12, from: 1800, to: 3400 }); },
  kindle() { noise({ dur: 0.45, gain: 0.14, from: 300, to: 2600 }); tone(523.25, { dur: 0.35, gain: 0.08, delay: 0.08, slideTo: 1046.5 }); },
  winTrick(streak = 1) {
    const base = Math.min(LADDER.length - 3, 3 + streak);
    tone(LADDER[base], { type: 'triangle', dur: 0.3, gain: 0.16 });
    tone(LADDER[base + 2], { type: 'triangle', dur: 0.4, gain: 0.16, delay: 0.09 });
  },
  loseTrick() { tone(220, { type: 'triangle', dur: 0.35, gain: 0.14, slideTo: 164.8 }); },
  damage(big = false) {
    tone(big ? 82 : 110, { type: 'sine', dur: 0.4, gain: 0.32, slideTo: 55 });
    noise({ dur: 0.16, gain: 0.10, from: 700, to: 160 });
  },
  heal() { tone(659.25, { dur: 0.3, gain: 0.10 }); tone(880, { dur: 0.4, gain: 0.10, delay: 0.1 }); },
  shield() { tone(392, { type: 'square', dur: 0.18, gain: 0.05 }); tone(587.33, { dur: 0.3, gain: 0.08, delay: 0.07 }); },
  victory() {
    [0, 2, 4, 5, 7, 8].forEach((step, i) =>
      tone(LADDER[step], { type: 'triangle', dur: 0.7, gain: 0.16, delay: i * 0.13 }));
    noise({ dur: 0.8, gain: 0.05, from: 4000, to: 6000, delay: 0.2 });
  },
  defeat() {
    [392, 329.63, 261.63, 196].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.7, gain: 0.15, delay: i * 0.22 }));
  },
  click() { tone(740, { dur: 0.07, gain: 0.07 }); },
};

/** Gentle harbour ambience: slow random plucks over a soft pad. */
export function startAmbience() {
  if (!ctx || ambientTimer) return;
  const pluck = () => {
    if (!muted) {
      const note = LADDER[Math.floor(Math.random() * 6)];
      tone(note / 2, { type: 'sine', dur: 2.4, gain: 0.045 });
      if (Math.random() < 0.4) tone(note, { type: 'sine', dur: 1.8, gain: 0.025, delay: 0.4 });
    }
    ambientTimer = setTimeout(pluck, 2600 + Math.random() * 3400);
  };
  pluck();
}
