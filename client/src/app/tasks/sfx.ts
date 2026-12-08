/**
 * Tiny synthesized sound effects (WebAudio) — no audio files to download.
 * Every call is wrapped in try/catch: audio may be blocked and the game must not care.
 */
const MUTE_KEY = 'stellar.muted';

let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
})();

function audio(): AudioContext | null {
  if (muted) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  ms: number,
  opts: { type?: OscillatorType; volume?: number; slideTo?: number; delay?: number } = {},
): void {
  const ac = audio();
  if (!ac) return;
  try {
    const start = ac.currentTime + (opts.delay ?? 0) / 1000;
    const end = start + ms / 1000;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(opts.volume ?? 0.08, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  } catch {
    // ignore
  }
}

/** Pentatonic notes for pads (Simon). */
export const PAD_NOTES = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0];

export const sfx = {
  click: () => tone(660, 60, { type: 'square', volume: 0.04 }),
  connect: () => {
    tone(520, 80, { type: 'triangle' });
    tone(880, 120, { type: 'triangle', delay: 70 });
  },
  error: () => tone(160, 260, { type: 'sawtooth', volume: 0.06, slideTo: 90 }),
  success: () =>
    [523.3, 659.3, 784.0, 1046.5].forEach((f, i) =>
      tone(f, 180, { type: 'triangle', delay: i * 90 }),
    ),
  tick: () => tone(1200, 30, { type: 'square', volume: 0.025 }),
  pad: (index: number) =>
    tone(PAD_NOTES[index % PAD_NOTES.length]!, 260, { type: 'triangle', volume: 0.09 }),
  blip: () => tone(980, 90, { type: 'sine', volume: 0.06, slideTo: 1400 }),
  spill: () => tone(300, 400, { type: 'sawtooth', volume: 0.05, slideTo: 70 }),
  isMuted: () => muted,
  setMuted(value: boolean) {
    muted = value;
    try {
      localStorage.setItem(MUTE_KEY, value ? '1' : '0');
    } catch {
      // ignore
    }
  },
};
