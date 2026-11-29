let ctx: AudioContext | null = null;
let enabled = true;
let vibrateEnabled = true;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.15, delay = 0, slideTo?: number) {
  if (!enabled) return;
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  } catch {
    /* audio no disponible */
  }
}

export const sounds = {
  setEnabled(v: boolean) {
    enabled = v;
  },
  setVibrate(v: boolean) {
    vibrateEnabled = v;
  },
  unlock() {
    if (enabled) getCtx();
  },
  tick() {
    tone(1250, 0.035, "square", 0.025);
  },
  tap() {
    tone(640, 0.05, "triangle", 0.06);
  },
  message() {
    tone(920, 0.07, "sine", 0.09);
    tone(1240, 0.09, "sine", 0.07, 0.06);
  },
  warn() {
    tone(880, 0.09, "square", 0.06);
  },
  reveal() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.14, i * 0.07));
  },
  stop() {
    tone(196, 0.42, "sawtooth", 0.2);
    tone(247, 0.42, "sawtooth", 0.14);
    tone(98, 0.5, "square", 0.1);
    tone(1600, 0.05, "square", 0.04);
  },
  timeUp() {
    tone(440, 0.18, "square", 0.1);
    tone(330, 0.18, "square", 0.1, 0.2);
    tone(262, 0.42, "square", 0.1, 0.4);
  },
  success() {
    [659, 784, 1047].forEach((f, i) => tone(f, 0.24, "sine", 0.16, i * 0.08));
  },
  invalid() {
    tone(240, 0.16, "square", 0.07, 0, 130);
  },
  fanfare() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, "triangle", 0.15, i * 0.11));
    tone(262, 0.9, "sine", 0.09, 0.55);
  },
};

export function vibrate(pattern: number | number[]) {
  if (!vibrateEnabled) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* noop */
  }
}
