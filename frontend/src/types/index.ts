export interface LyricSection {
  section: string;
  text: string;
}

export interface SongParams {
  title: string;
  bpm: number;
  key: 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
  mode: 'major' | 'minor';
  prog: string;
  mel: number[];
  melOct: 4 | 5;
  bassOct: 1 | 2;
  drum: 'standard' | 'halfTime' | 'trap' | 'shuffle';
  synth: 'lead' | 'pluck' | 'pad' | 'bell';
  dens: number[];
  lyrics?: LyricSection[];
}

export interface GameSettings {
  id: number;
  keyLane0: string;
  keyLane1: string;
  keyLane2: string;
  keyLane3: string;
  masterVol: number;
  drumVol: number;
  bassVol: number;
  melodyVol: number;
  sfxVol: number;
  noteSpeed: number;
}

export interface ChartNote {
  lane: number;
  t: number;        // hit target time in ms from game start
  hit: boolean;
  missed: boolean;
  y: number;        // current canvas y (center)
}

export interface Section {
  name: string;
  startBeat: number;
  endBeat: number;
  dens: number;
}

export interface ScoreRecord {
  id: number;
  songTitle: string;
  genre: string;
  vibe: string;
  bpm: number;
  difficulty: string;
  score: number;
  accuracy: number;
  maxCombo: number;
  miss: number;
  rank: string;
  playedAt: string;
}

export interface GameSelection {
  genre: string;
  vibe: string;
  tempo: { min: number; max: number };
  difficulty: { dens: number; divs: number; label: string };
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface GameResult {
  songTitle: string;
  score: number;
  accuracy: number;
  maxCombo: number;
  miss: number;
  rank: string;
  perfects: number;
  goods: number;
  genre: string;
  vibe: string;
  bpm: number;
  difficulty: string;
}

export type Screen = 'menu' | 'loading' | 'game' | 'result';
