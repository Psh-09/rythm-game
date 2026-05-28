import React, { useEffect, useRef, useState } from 'react';
import type { SongParams, GameSettings, ChartNote, Section, Particle, GameResult, GameSelection, LyricSection } from '../types';
import { buildSections, generateChart } from '../audio/chart';
import {
  parseProg, playKick, playSnare, playHihat, playBass, playChord, playMelody,
  playMetronome, playSfxPerfect, playSfxGood, playSfxMiss,
} from '../audio/synth';

// ── Canvas constants ──────────────────────────────────────────
const SW = 360, SH = 420, HIT_Y = 355, NOTE_H = 24, NOTE_W = 60;
const LANE_X = [15, 105, 195, 285];
const LANE_COLORS = ['#8B5CF6', '#06B6D4', '#F59E0B', '#F43F5E'];
const CHORUS_SECS = new Set(['Chorus', 'Chorus2', 'Final Chorus']);

interface JudgeText { text: string; color: string; x: number; y: number; op: number; }
interface Gains { master: GainNode; drum: GainNode; bass: GainNode; melody: GainNode; sfx: GainNode; }

function getRank(acc: number) {
  if (acc >= 97) return 'S+';
  if (acc >= 93) return 'S';
  if (acc >= 85) return 'A';
  if (acc >= 70) return 'B';
  if (acc >= 55) return 'C';
  return 'D';
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if ((ctx as any).roundRect) { (ctx as any).roundRect(x, y, w, h, r); }
  else {
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
}

function getSectionAt(beat: number, sections: Section[]): Section {
  return sections.find((s) => beat >= s.startBeat && beat < s.endBeat) ?? sections[sections.length - 1];
}

function sleep(ms: number) { return new Promise<void>((r) => setTimeout(r, ms)); }

interface Props {
  params: SongParams;
  settings: GameSettings;
  selection: GameSelection;
  onResult: (r: GameResult) => void;
  onMenu: () => void;
}

export default function Game({ params, settings, selection, onResult, onMenu }: Props) {
  const stageRef = useRef<HTMLCanvasElement>(null);
  const particleRef = useRef<HTMLCanvasElement>(null);

  // All mutable game state lives in refs (no re-render triggers)
  const audioCtxRef    = useRef<AudioContext | null>(null);
  const gainsRef       = useRef<Gains | null>(null);
  const gameStartRef   = useRef(0);   // audioCtx.currentTime at game start
  const nextBeatRef    = useRef(0);
  const chartRef       = useRef<ChartNote[]>([]);
  const chartStartRef  = useRef(0);
  const approachRef    = useRef(900);
  const beatMsRef      = useRef(0);
  const totalBeatsRef  = useRef(0);
  const sectionsRef    = useRef<Section[]>([]);
  const progRef        = useRef<number[]>([]);
  const scoreRef       = useRef(0);
  const comboRef       = useRef(0);
  const maxComboRef    = useRef(0);
  const perfectsRef    = useRef(0);
  const goodsRef       = useRef(0);
  const accRef         = useRef(100.0);
  const penaltyPerNoteRef = useRef(0);
  const lyricsRef      = useRef<LyricSection[]>([]);
  const currentSectionNameRef = useRef('');
  const laneActiveRef  = useRef([false, false, false, false]);
  const particlesRef   = useRef<Particle[]>([]);
  const judgeTextsRef  = useRef<JudgeText[]>([]);
  const songEndMsRef   = useRef(0);
  const activeRef      = useRef(false);
  const pausedRef      = useRef(false);
  const keyMapRef      = useRef<Record<string, number>>({});
  const loopFnRef      = useRef<() => void>(() => {});
  const rafRef         = useRef(0);
  const pRafRef        = useRef(0);
  const settingsRef    = useRef(settings);

  // React state only for infrequent UI updates
  const [dispScore,   setDispScore  ] = useState(0);
  const [dispCombo,   setDispCombo  ] = useState(0);
  const [progress,    setProgress   ] = useState(0);
  const [section,     setSection    ] = useState('');
  const [accDisp,     setAccDisp    ] = useState('100.0');
  const [paused,      setPaused     ] = useState(false);
  const [cdText,      setCdText     ] = useState<string | null>('3');
  const [cdVisible,   setCdVisible  ] = useState(true);
  const [lyricText,   setLyricText  ] = useState('');
  const [lyricKey,    setLyricKey   ] = useState(0);
  const lastUIRef     = useRef(0);

  // Keep settingsRef + gain values in sync when settings prop changes
  useEffect(() => {
    settingsRef.current = settings;
    if (gainsRef.current) {
      gainsRef.current.master.gain.value = settings.masterVol;
      gainsRef.current.drum.gain.value   = settings.drumVol;
      gainsRef.current.bass.gain.value   = settings.bassVol;
      gainsRef.current.melody.gain.value = settings.melodyVol;
      gainsRef.current.sfx.gain.value    = settings.sfxVol;
    }
    keyMapRef.current = {
      [settings.keyLane0]: 0,
      [settings.keyLane1]: 1,
      [settings.keyLane2]: 2,
      [settings.keyLane3]: 3,
    };
  }, [settings]);

  // One-time game setup in useEffect
  useEffect(() => {
    let aborted = false;
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioCtxRef.current = audioCtx;
    lyricsRef.current = params.lyrics || [];
    currentSectionNameRef.current = '';

    // Build gain hierarchy
    const master  = audioCtx.createGain(); master.gain.value  = settings.masterVol; master.connect(audioCtx.destination);
    const drum    = audioCtx.createGain(); drum.gain.value    = settings.drumVol;   drum.connect(master);
    const bass    = audioCtx.createGain(); bass.gain.value    = settings.bassVol;   bass.connect(master);
    const melody  = audioCtx.createGain(); melody.gain.value  = settings.melodyVol; melody.connect(master);
    const sfx     = audioCtx.createGain(); sfx.gain.value     = settings.sfxVol;    sfx.connect(master);
    gainsRef.current = { master, drum, bass, melody, sfx };

    // Initial key map (e.key based — supports special chars)
    keyMapRef.current = {
      [settings.keyLane0]: 0,
      [settings.keyLane1]: 1,
      [settings.keyLane2]: 2,
      [settings.keyLane3]: 3,
    };

    // Song structure
    const approach   = 900 / settings.noteSpeed;
    approachRef.current  = approach;
    beatMsRef.current    = 60000 / params.bpm;
    totalBeatsRef.current = Math.round(params.bpm * 150 / 60 / 4) * 4;
    // chartStart = how many beats the notes are offset ahead of audio beat 0 (no +1 fudge)
    const cs             = Math.ceil(approach / beatMsRef.current);
    chartStartRef.current = cs;
    sectionsRef.current  = buildSections(totalBeatsRef.current, params.dens);
    progRef.current      = parseProg(params.prog);
    chartRef.current     = generateChart(
      params, sectionsRef.current, beatMsRef.current,
      selection.difficulty.dens, selection.difficulty.divs, approach
    );
    penaltyPerNoteRef.current = chartRef.current.length > 0 ? 100 / chartRef.current.length : 0;
    songEndMsRef.current = (cs + totalBeatsRef.current) * beatMsRef.current + 1000;

    // ── Audio scheduler ────────────────────────────────────────
    function scheduleAudio() {
      const LOOK = 0.38;
      const end  = audioCtx.currentTime + LOOK;
      const bs   = beatMsRef.current / 1000;
      const cs2  = chartStartRef.current;
      const prog = progRef.current;
      const secs = sectionsRef.current;
      const g    = gainsRef.current!;
      const p    = params;

      while (nextBeatRef.current < totalBeatsRef.current) {
        const beat = nextBeatRef.current;
        // Audio fires at exactly the same time the note hits (both use cs + beat offset)
        const at = gameStartRef.current + (cs2 + beat) * bs;
        if (at > end) break;

        const bm  = beat % 4;
        const sec = getSectionAt(beat, secs);
        const chDeg  = prog[Math.floor(beat / 2) % prog.length];
        const melDeg = p.mel[beat % 8];
        const isIntro  = sec.name === 'Intro';
        const isOutro  = sec.name === 'Outro';
        const isChorus = CHORUS_SECS.has(sec.name);
        const iSt      = sec.startBeat;

        if (p.drum === 'standard') {
          if (bm === 0 || bm === 2) playKick(audioCtx, g.drum, at);
          if (bm === 1 || bm === 3) playSnare(audioCtx, g.drum, at);
          playHihat(audioCtx, g.drum, at);
          playHihat(audioCtx, g.drum, at + bs * 0.5);
        } else if (p.drum === 'halfTime') {
          if (bm === 0) playKick(audioCtx, g.drum, at);
          if (bm === 2) playSnare(audioCtx, g.drum, at);
          playHihat(audioCtx, g.drum, at);
        } else if (p.drum === 'trap') {
          if (bm === 0 || bm === 2) playKick(audioCtx, g.drum, at);
          if (bm === 2) playSnare(audioCtx, g.drum, at);
          [0, 0.25, 0.5, 0.75].forEach((o) => playHihat(audioCtx, g.drum, at + bs * o));
        } else if (p.drum === 'shuffle') {
          if (bm === 0 || bm === 2) playKick(audioCtx, g.drum, at);
          if (bm === 1 || bm === 3) playSnare(audioCtx, g.drum, at);
          playHihat(audioCtx, g.drum, at);
          playHihat(audioCtx, g.drum, at + bs * 0.67);
        }

        if (!isIntro || beat >= iSt + 4)
          playBass(audioCtx, g.bass, at, chDeg, p.key, p.mode, p.bassOct, bs);
        if (beat % 2 === 0)
          playChord(audioCtx, g.melody, at, chDeg, p.key, p.mode, bs * 2);
        if (!isIntro || beat >= iSt + 5) {
          const gv = isOutro ? 0.09 : isChorus ? 0.18 : 0.15;
          playMelody(audioCtx, g.melody, at, melDeg, p.key, p.mode, p.melOct, p.synth, bs * 0.85, isChorus, gv);
        }

        nextBeatRef.current++;
      }
    }

    // ── Note update ────────────────────────────────────────────
    function updateNotes(elapsed: number) {
      const app  = approachRef.current;
      const chart = chartRef.current;
      for (const note of chart) {
        if (note.hit || note.missed) continue;
        const prog2 = (elapsed - (note.t - app)) / app;
        note.y = Math.max(-NOTE_H, Math.min(HIT_Y + 50, prog2 * HIT_Y));
        if (prog2 * HIT_Y > HIT_Y + 74) {
          note.missed = true;
          comboRef.current = 0;
          accRef.current = Math.max(0, accRef.current - penaltyPerNoteRef.current);
        }
      }
    }

    // ── Hit handler ────────────────────────────────────────────
    function handleHit(lane: number) {
      if (!activeRef.current || pausedRef.current) return;
      const chart = chartRef.current;
      let best: ChartNote | null = null;
      let bestD = Infinity;
      for (const note of chart) {
        if (note.hit || note.missed || note.lane !== lane || note.y < -NOTE_H) continue;
        const d = Math.abs(note.y - HIT_Y);
        if (d < bestD) { bestD = d; best = note; }
      }
      const g = gainsRef.current!;
      if (best && bestD <= 74) {
        best.hit = true;
        comboRef.current++;
        if (comboRef.current > maxComboRef.current) maxComboRef.current = comboRef.current;
        if (bestD <= 44) {
          scoreRef.current += 300 + comboRef.current * 10;
          perfectsRef.current++;
          pushJudge('PERFECT', LANE_COLORS[lane], lane);
          addParticles(lane, 'perfect');
          playSfxPerfect(audioCtx, g.sfx);
        } else {
          scoreRef.current += 100 + comboRef.current * 5;
          goodsRef.current++;
          accRef.current = Math.max(0, accRef.current - penaltyPerNoteRef.current * 0.3);
          pushJudge('GOOD', '#86efac', lane);
          addParticles(lane, 'good');
          playSfxGood(audioCtx, g.sfx);
        }
      } else {
        comboRef.current = 0;
        pushJudge('MISS', '#f87171', lane);
        playSfxMiss(audioCtx, g.sfx);
      }
    }

    function pushJudge(text: string, color: string, lane: number) {
      judgeTextsRef.current.push({ text, color, x: LANE_X[lane] + NOTE_W / 2, y: HIT_Y - 45, op: 1 });
    }

    function addParticles(lane: number, type: 'perfect' | 'good') {
      const cx = LANE_X[lane] + NOTE_W / 2;
      const count = type === 'perfect' ? 6 : 3;
      const color = type === 'perfect' ? LANE_COLORS[lane] : '#ffffff';
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        particlesRef.current.push({
          x: cx, y: HIT_Y,
          vx: Math.cos(angle) * (type === 'perfect' ? 3.5 : 2.5),
          vy: Math.sin(angle) * (type === 'perfect' ? 3.5 : 2.5) - 1.5,
          radius: type === 'perfect' ? 5 : 4,
          color, life: type === 'perfect' ? 24 : 16, maxLife: type === 'perfect' ? 24 : 16,
        });
      }
    }

    // ── Stage render ───────────────────────────────────────────
    function renderStage(elapsed: number) {
      const canvas = stageRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#0a0a0f';
      ctx.fillRect(0, 0, SW, SH);

      // Lanes
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = laneActiveRef.current[i] ? LANE_COLORS[i] + '1a' : 'rgba(255,255,255,0.015)';
        ctx.fillRect(LANE_X[i], 0, NOTE_W, SH);
        ctx.strokeStyle = LANE_COLORS[i] + '44'; ctx.lineWidth = 1;
        ctx.strokeRect(LANE_X[i] + 0.5, 0, NOTE_W - 1, SH);
      }

      // Judgment line
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(0, HIT_Y, SW, 2);

      // Hit zone circles + key labels
      const s = settingsRef.current;
      const keys = [s.keyLane0, s.keyLane1, s.keyLane2, s.keyLane3];
      for (let i = 0; i < 4; i++) {
        const cx2 = LANE_X[i] + NOTE_W / 2;
        // Lane active flash (shine from bottom)
        if (laneActiveRef.current[i]) {
          const shine = ctx.createLinearGradient(LANE_X[i], HIT_Y, LANE_X[i], HIT_Y - 70);
          shine.addColorStop(0, LANE_COLORS[i] + '55'); shine.addColorStop(1, 'transparent');
          ctx.fillStyle = shine; ctx.fillRect(LANE_X[i], HIT_Y - 70, NOTE_W, 70);
        }
        ctx.beginPath(); ctx.arc(cx2, HIT_Y + 14, 18, 0, Math.PI * 2);
        ctx.fillStyle = laneActiveRef.current[i] ? LANE_COLORS[i] + 'cc' : 'rgba(255,255,255,0.1)';
        ctx.fill();
        ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillText(keys[i].toUpperCase(), cx2, HIT_Y + 19);
      }

      // Notes
      ctx.shadowBlur = 0;
      const chart = chartRef.current;
      for (const note of chart) {
        if (note.hit || note.missed) continue;
        const ny = note.y - NOTE_H / 2;
        if (ny > SH || ny + NOTE_H < -5) continue;
        const color  = LANE_COLORS[note.lane];
        const distHit = Math.abs(note.y - HIT_Y);
        const glow   = distHit < 50 ? 12 + (1 - distHit / 50) * 16 : 8;
        ctx.shadowColor = color; ctx.shadowBlur = glow;
        ctx.fillStyle = color;
        rrect(ctx, LANE_X[note.lane] + 2, ny, NOTE_W - 4, NOTE_H, 5); ctx.fill();
        ctx.shadowBlur = 0;
        const gr = ctx.createLinearGradient(0, ny, 0, ny + 7);
        gr.addColorStop(0, 'rgba(255,255,255,0.48)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr;
        rrect(ctx, LANE_X[note.lane] + 2, ny, NOTE_W - 4, 7, 5); ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Judge texts
      judgeTextsRef.current = judgeTextsRef.current.filter((jt) => jt.op > 0);
      for (const jt of judgeTextsRef.current) {
        ctx.globalAlpha = jt.op;
        ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = jt.color; ctx.shadowColor = jt.color; ctx.shadowBlur = 14;
        ctx.fillText(jt.text, jt.x, jt.y);
        jt.y -= 1.3; jt.op -= 0.038;
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }

    // ── Particle render (separate canvas) ──────────────────────
    function renderParticles() {
      const canvas = particleRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, SW, SH);
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
      for (const p of particlesRef.current) {
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * (p.life / p.maxLife), 0, Math.PI * 2); ctx.fill();
        p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.life--;
      }
      ctx.globalAlpha = 1;
    }

    // ── UI update (throttled) ──────────────────────────────────
    function updateUI(elapsed: number) {
      const now = performance.now();
      if (now - lastUIRef.current < 50) return;
      lastUIRef.current = now;
      setDispScore(scoreRef.current);
      setDispCombo(comboRef.current);
      setProgress(Math.min(100, elapsed / songEndMsRef.current * 100));
      setAccDisp(accRef.current.toFixed(1));
      const beatIdx = Math.floor(elapsed / beatMsRef.current);
      const sec = getSectionAt(beatIdx, sectionsRef.current);
      setSection(sec.name);
      if (sec.name !== currentSectionNameRef.current) {
        currentSectionNameRef.current = sec.name;
        const normalise = (s: string) => s.replace(/\s+/g, '').toLowerCase();
        const lyric = lyricsRef.current.find(l => normalise(l.section) === normalise(sec.name));
        setLyricText(lyric?.text ?? '');
        setLyricKey(k => k + 1);
      }
    }

    // ── End game ───────────────────────────────────────────────
    function endGame() {
      activeRef.current = false;
      cancelAnimationFrame(rafRef.current);
      cancelAnimationFrame(pRafRef.current);
      const chart = chartRef.current;
      const accuracy = accRef.current;
      const miss     = chart.filter((n) => n.missed).length;
      onResult({
        songTitle: params.title,
        score:     scoreRef.current,
        accuracy,
        maxCombo:  maxComboRef.current,
        miss,
        rank:      getRank(accuracy),
        perfects:  perfectsRef.current,
        goods:     goodsRef.current,
        genre:     selection.genre,
        vibe:      selection.vibe,
        bpm:       params.bpm,
        difficulty: selection.difficulty.label,
      });
    }

    // ── Main loop ──────────────────────────────────────────────
    const loop = () => {
      if (!activeRef.current || pausedRef.current) return;
      const elapsed = (audioCtx.currentTime - gameStartRef.current) * 1000;
      scheduleAudio();
      updateNotes(elapsed);
      renderStage(elapsed);
      updateUI(elapsed);
      if (elapsed > songEndMsRef.current) { endGame(); return; }
      rafRef.current = requestAnimationFrame(loop);
    };
    loopFnRef.current = loop;

    // ── Particle loop (independent) ────────────────────────────
    const pLoop = () => { renderParticles(); pRafRef.current = requestAnimationFrame(pLoop); };

    // ── Toggle pause ───────────────────────────────────────────
    const togglePause = () => {
      if (!activeRef.current) return;
      if (pausedRef.current) {
        pausedRef.current = false;
        setPaused(false);
        audioCtx.resume().then(() => {
          rafRef.current = requestAnimationFrame(loopFnRef.current);
        });
      } else {
        pausedRef.current = true;
        setPaused(true);
        audioCtx.suspend();
      }
    };

    // Store for external button access
    (window as any).__rhythmTogglePause = togglePause;

    // ── Key input ──────────────────────────────────────────────
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Escape') { e.preventDefault(); togglePause(); return; }
      if (e.repeat) return;
      const lane = keyMapRef.current[e.key];
      if (lane !== undefined) { e.preventDefault(); laneActiveRef.current[lane] = true; handleHit(lane); }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const lane = keyMapRef.current[e.key];
      if (lane !== undefined) laneActiveRef.current[lane] = false;
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    // ── Touch input on canvas ──────────────────────────────────
    const onPointerDown = (e: PointerEvent) => {
      if (!activeRef.current || pausedRef.current) return;
      const canvas = stageRef.current!;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (SW / rect.width);
      for (let i = 0; i < 4; i++) {
        if (x >= LANE_X[i] && x < LANE_X[i] + NOTE_W) {
          laneActiveRef.current[i] = true;
          handleHit(i);
          setTimeout(() => { laneActiveRef.current[i] = false; }, 90);
          break;
        }
      }
    };
    stageRef.current?.addEventListener('pointerdown', onPointerDown);

    // ── Countdown then start ───────────────────────────────────
    (async () => {
      const counts = ['3', '2', '1', 'GO!'];
      for (let i = 0; i < counts.length; i++) {
        if (aborted) return;
        setCdText(counts[i]);
        playMetronome(audioCtx, gainsRef.current!.sfx, i === counts.length - 1 ? 880 : 550);
        await sleep(700);
      }
      if (aborted) return;
      setCdVisible(false);
      // Reset all game state
      scoreRef.current  = 0; comboRef.current   = 0; maxComboRef.current = 0;
      perfectsRef.current = 0; goodsRef.current  = 0; accRef.current = 100.0;
      nextBeatRef.current = 0;
      gameStartRef.current = audioCtx.currentTime;
      activeRef.current = true;
      pausedRef.current = false;
      setSection(sectionsRef.current[0]?.name || '');
      rafRef.current  = requestAnimationFrame(loop);
      pRafRef.current = requestAnimationFrame(pLoop);
    })();

    return () => {
      aborted = true;
      activeRef.current = false;
      cancelAnimationFrame(rafRef.current);
      cancelAnimationFrame(pRafRef.current);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      stageRef.current?.removeEventListener('pointerdown', onPointerDown);
      audioCtx.close();
      delete (window as any).__rhythmTogglePause;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const s = settings;
  const keys = [s.keyLane0, s.keyLane1, s.keyLane2, s.keyLane3].map((k) => k.toUpperCase());

  return (
    <div className="flex flex-col items-center min-h-screen bg-slate-950 pt-12 pb-4 gap-2">
      {/* Header */}
      <div className="flex items-center justify-between w-[360px] px-1">
        <div>
          <div className="text-2xl font-black text-white tabular-nums">{dispScore.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400 truncate max-w-[140px]">{params.title}</div>
        </div>
        <div className="text-xl font-bold text-yellow-400 min-w-[60px] text-center">
          {dispCombo >= 4 ? `${dispCombo}x` : ''}
        </div>
        <button
          onClick={() => (window as any).__rhythmTogglePause?.()}
          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-white font-bold transition-colors text-lg"
        >
          {paused ? '▶' : '⏸'}
        </button>
      </div>

      {/* Lyrics */}
      <div className="w-[360px] px-3" style={{ minHeight: '48px', textAlign: 'center' }}>
        {lyricText && (
          <div
            key={lyricKey}
            className="lyric-in"
            style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', lineHeight: '1.6' }}
          >
            {lyricText.split('\n').map((line, i) => <div key={i}>{line}</div>)}
          </div>
        )}
      </div>

      {/* Canvas container */}
      <div className="relative rounded-xl overflow-hidden" style={{ width: SW, height: SH }}>
        <canvas ref={stageRef} width={SW} height={SH} className="block" style={{ touchAction: 'none' }} />
        <canvas ref={particleRef} width={SW} height={SH} className="absolute inset-0 pointer-events-none" />

        {/* Countdown */}
        {cdVisible && cdText && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/75">
            <span key={cdText} className="text-8xl font-black text-white pop-in">{cdText}</span>
          </div>
        )}

        {/* Pause overlay */}
        {paused && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/82">
            <div className="text-3xl font-black text-white">⏸ 일시정지</div>
            <button
              onClick={() => (window as any).__rhythmTogglePause?.()}
              className="px-8 py-3 rounded-xl font-bold text-white hover:-translate-y-0.5 transition-transform"
              style={{ background: 'linear-gradient(135deg,#8B5CF6,#06B6D4)' }}
            >
              ▶ 계속하기
            </button>
            <button
              onClick={onMenu}
              className="px-8 py-3 rounded-xl font-bold text-white bg-slate-700 hover:bg-slate-600 transition-colors"
            >
              🏠 메뉴로
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="w-[360px] flex flex-col gap-1 px-1">
        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-100"
            style={{ width: `${progress}%`, background: 'linear-gradient(90deg,#8B5CF6,#06B6D4,#F59E0B)' }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-500">
          <span>{section}</span>
          <span>ACC: {accDisp}%</span>
        </div>
      </div>

      {/* Key hints */}
      <div className="flex gap-0">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ width: NOTE_W }} className="text-center text-xs text-slate-600 font-mono">
            {keys[i]}
          </div>
        ))}
      </div>
    </div>
  );
}
