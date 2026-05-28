import type { SongParams, ChartNote, Section } from '../types';

const SEC_NAMES = [
  'Intro', 'Verse', 'Pre-Chorus', 'Chorus',
  'Verse2', 'Chorus2', 'Bridge', 'Final Chorus', 'Outro',
];
const SEC_RATIO = [0.04, 0.15, 0.08, 0.16, 0.13, 0.16, 0.08, 0.16, 0.04];

export function buildSections(totalBeats: number, dens: number[]): Section[] {
  const sects: Section[] = [];
  let beat = 0;
  for (let i = 0; i < 9; i++) {
    let len = Math.max(4, Math.round(totalBeats * SEC_RATIO[i]));
    len = Math.round(len / 4) * 4;
    if (len < 4) len = 4;
    sects.push({ name: SEC_NAMES[i], startBeat: beat, endBeat: beat + len, dens: dens[i] ?? 0.5 });
    beat += len;
  }
  return sects;
}

export function generateChart(
  params: SongParams,
  sections: Section[],
  beatMs: number,
  diffDens: number,
  divs: number,
  approach: number
): ChartNote[] {
  // chartStart offsets notes so the first note reaches HIT_Y when the corresponding audio beat fires
  const chartStart = Math.ceil(approach / beatMs);
  const chart: ChartNote[] = [];
  const used = new Set<string>();

  sections.forEach((sect) => {
    const D = sect.dens * diffDens;
    const t4 = Math.min(0.96, D * 0.9 + 0.07);
    const t8 = D * 0.72;
    const t16 = D * 0.46;

    for (let b = sect.startBeat; b < sect.endBeat; b++) {
      tryAdd(b, 0, t4, chartStart, beatMs, chart, used);
      if (divs >= 8) tryAdd(b, 0.5, t8, chartStart, beatMs, chart, used);
      if (divs >= 16) {
        tryAdd(b, 0.25, t16, chartStart, beatMs, chart, used);
        tryAdd(b, 0.75, t16, chartStart, beatMs, chart, used);
      }
    }
  });

  chart.sort((a, b) => a.t - b.t);
  return chart;
}

function tryAdd(
  beat: number, off: number, thr: number,
  cs: number, bms: number,
  chart: ChartNote[], used: Set<string>
) {
  if (Math.random() > thr) return;
  const gb = beat + off;
  // Hit time: exactly when audio beat fires (both offset by chartStart)
  const t = (cs + gb) * bms;
  const bp = beat % 4;
  let lane: number;
  if (off === 0 && (bp < 0.01 || Math.abs(bp - 2) < 0.01)) {
    lane = Math.random() < 0.6 ? 0 : 2;
  } else if (off === 0 && (Math.abs(bp - 1) < 0.01 || Math.abs(bp - 3) < 0.01)) {
    lane = Math.random() < 0.6 ? 3 : 1;
  } else {
    lane = Math.floor(Math.random() * 4);
  }
  const key = `${Math.round(t)}-${lane}`;
  if (used.has(key)) return;
  used.add(key);
  chart.push({ lane, t, hit: false, missed: false, y: -24 });
}
