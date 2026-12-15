// Original synthesized flight feedback; no soundtrack processing or media changes.
const EPS = 0.0001;
const mixes = new WeakMap();

function getMix(ctx) {
  let m = mixes.get(ctx);
  if (m) return m;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .16), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let seed = 93782462;
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    samples[i] = seed / 2147483648 - 1;
  }
  const bus = ctx.createGain();
  bus.gain.value = .83;
  bus.connect(ctx.destination);
  m = { bus, buffer, shot: 0, last: [-1, -1, -1, -1, -1] };
  mixes.set(ctx, m);
  return m;
}

function envelope(ctx, t, peak, attack, length, sink) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(EPS, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(EPS, t + length);
  g.connect(sink);
  return g;
}

function tone(ctx, m, t, type, from, to, length, peak, attack = .003) {
  const source = ctx.createOscillator();
  const gain = envelope(ctx, t, peak, attack, length, m.bus);
  source.type = type;
  source.frequency.setValueAtTime(from, t);
  source.frequency.exponentialRampToValueAtTime(to, t + length * .84);
  source.connect(gain);
  source.onended = () => { source.disconnect(); gain.disconnect(); };
  source.start(t);
  source.stop(t + length + .005);
}

function crack(ctx, m, t, from, to, length, peak) {
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
  const gain = envelope(ctx, t, peak, .002, length, m.bus);
  source.buffer = m.buffer;
  filter.type = 'bandpass';
  filter.Q.value = 1.1;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length * .8);
  source.connect(filter);
  filter.connect(gain);
  source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  source.start(t);
  source.stop(t + length + .005);
}

export function playLaserCue(ctx, kind) {
  if (!ctx || ctx.state !== 'running' || !Number.isInteger(kind) || kind < 0 || kind > 4) return;
  const m = getMix(ctx);
  const now = ctx.currentTime;
  const minimumGap = [0.042, 0.09, 0.12, 0.07, 0.22][kind];
  if (now - m.last[kind] < minimumGap) return;
  m.last[kind] = now;
  const t = now + .002;
  if (kind === 0) {
    // Tiny emitter spark + midrange energy sweep + short pulse for phone speakers.
    const variation = [1, .95, 1.055, .98][m.shot++ % 4];
    tone(ctx, m, t, 'triangle', 955 * variation, 235 * variation, .092, .059);
    tone(ctx, m, t, 'sine', 342 * variation, 121 * variation, .062, .032);
    crack(ctx, m, t, 2900 * variation, 1100, .042, .034);
  } else if (kind === 1) {
    // A falling burst and then a bright confirmation, separate from firing.
    tone(ctx, m, t, 'sine', 440, 115, .133, .075);
    crack(ctx, m, t, 1800, 650, .10, .048);
    tone(ctx, m, t + .075, 'triangle', 630, 600, .105, .027, .012);
  } else if (kind === 2) {
    // Shield impact: broad, low and rough, not a score confirmation.
    tone(ctx, m, t, 'triangle', 168, 74, .16, .079, .007);
    crack(ctx, m, t, 980, 300, .115, .052);
  } else if (kind === 3) {
    tone(ctx, m, t, 'triangle', 1180, 730, .045, .045);
    crack(ctx, m, t, 3900, 2400, .026, .024);
  } else {
    // Optional enemy tell: two climbing notes rather than the shot's downward sweep.
    tone(ctx, m, t, 'sine', 510, 670, .07, .045, .008);
    tone(ctx, m, t + .075, 'triangle', 690, 940, .09, .046, .009);
  }
}
