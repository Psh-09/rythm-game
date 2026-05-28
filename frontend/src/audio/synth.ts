const KEY_OFF: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MAJOR_S = [0, 2, 4, 5, 7, 9, 11];
const MINOR_S = [0, 2, 3, 5, 7, 8, 10];
const PROG_MAP: Record<string, number> = {
  I: 0, i: 0, II: 1, ii: 1, III: 2, iii: 2,
  IV: 3, iv: 3, V: 4, v: 4, VI: 5, vi: 5, VII: 6, vii: 6,
};

export function parseProg(prog: string): number[] {
  return prog.split('-').map((s) => PROG_MAP[s] ?? 0);
}

function noteFreq(deg: number, oct: number, key: string, mode: string): number {
  const ko = KEY_OFF[key] || 0;
  const sc = mode === 'major' ? MAJOR_S : MINOR_S;
  const rs = ko + sc[((deg % 7) + 7) % 7];
  return 440 * Math.pow(2, ((oct + Math.floor(rs / 12) - 4) * 12 + (rs % 12) - 9) / 12);
}

export function playKick(ctx: AudioContext, dest: AudioNode, t: number) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.connect(g); g.connect(dest);
  o.frequency.setValueAtTime(160, t);
  o.frequency.exponentialRampToValueAtTime(0.01, t + 0.38);
  g.gain.setValueAtTime(0.85, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
  o.start(t); o.stop(t + 0.38);
}

export function playSnare(ctx: AudioContext, dest: AudioNode, t: number) {
  const sz = Math.floor(ctx.sampleRate * 0.2);
  const buf = ctx.createBuffer(1, sz, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < sz; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.44, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t); src.stop(t + 0.15);
}

export function playHihat(ctx: AudioContext, dest: AudioNode, t: number) {
  const dur = 0.04;
  const sz = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, sz, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < sz; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 10000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t); src.stop(t + dur);
}

export function playBass(
  ctx: AudioContext, dest: AudioNode, t: number,
  deg: number, key: string, mode: string, oct: number, dur: number
) {
  const f = noteFreq(deg, oct, key, mode);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = f;
  g.gain.setValueAtTime(0.36, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.9);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur);
}

export function playChord(
  ctx: AudioContext, dest: AudioNode, t: number,
  deg: number, key: string, mode: string, dur: number
) {
  [0, 2, 4].forEach((iv) => {
    const f = noteFreq((deg + iv) % 7, 3, key, mode);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.055, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.95);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur);
  });
}

export function playMelody(
  ctx: AudioContext, dest: AudioNode, t: number,
  deg: number, key: string, mode: string, oct: number,
  syn: string, dur: number, isChorus: boolean, gainVal = 0.15
) {
  let f = noteFreq(deg, oct, key, mode);
  if (isChorus) f *= Math.pow(2, 5 / 12);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = syn === 'pluck' ? 'sawtooth' : syn === 'bell' ? 'sine' : 'triangle';
  o.frequency.value = f;
  g.gain.setValueAtTime(gainVal, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.85);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur);
}

export function playSfxPerfect(ctx: AudioContext, dest: AudioNode) {
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
  g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.08);
}

export function playSfxGood(ctx: AudioContext, dest: AudioNode) {
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = 660;
  g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.06);
}

export function playSfxMiss(ctx: AudioContext, dest: AudioNode) {
  const t = ctx.currentTime;
  const sz = Math.floor(ctx.sampleRate * 0.04);
  const buf = ctx.createBuffer(1, sz, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < sz; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t); src.stop(t + 0.04);
}

export function playMetronome(ctx: AudioContext, dest: AudioNode, hz: number) {
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = hz;
  g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.09);
}
