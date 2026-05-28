import React, { useState } from 'react';
import type { GameSettings, GameSelection, ScoreRecord, SongParams } from '../types';

const STEPS = [
  {
    key: 'genre', label: 'Step 1 / 4', title: '장르 선택',
    opts: [
      { e: '🌸', l: 'K-pop',   v: 'K-pop'   },
      { e: '⚡', l: 'EDM',     v: 'EDM'     },
      { e: '🎤', l: 'Hip-hop', v: 'Hip-hop' },
      { e: '🎷', l: 'Jazz',    v: 'Jazz'    },
      { e: '🎸', l: 'Rock',    v: 'Rock'    },
      { e: '☕', l: 'Lo-fi',   v: 'Lo-fi'   },
    ],
  },
  {
    key: 'vibe', label: 'Step 2 / 4', title: '분위기 선택',
    opts: [
      { e: '🔥', l: '에너제틱',     v: 'Energetic' },
      { e: '💧', l: '감성적',       v: 'Emotional' },
      { e: '🌑', l: '어둡고 묵직한', v: 'Dark'      },
      { e: '✨', l: '밝고 신나는',   v: 'Bright'    },
      { e: '🌙', l: '몽환적',       v: 'Dreamy'    },
    ],
  },
  {
    key: 'tempo', label: 'Step 3 / 4', title: '빠르기 선택',
    opts: [
      { e: '🐌', l: '느리게',     s: '70-90 BPM',   v: { min: 70,  max: 90  } },
      { e: '🚶', l: '보통',       s: '95-115 BPM',  v: { min: 95,  max: 115 } },
      { e: '🏃', l: '빠르게',     s: '120-140 BPM', v: { min: 120, max: 140 } },
      { e: '⚡', l: '매우 빠르게', s: '150-175 BPM', v: { min: 150, max: 175 } },
    ],
  },
  {
    key: 'difficulty', label: 'Step 4 / 4', title: '난이도 선택',
    opts: [
      { e: '🌱', l: '쉬움',   s: 'dens=0.38', v: { dens: 0.38, divs: 4,  label: '쉬움'  } },
      { e: '⭐', l: '보통',   s: 'dens=0.58', v: { dens: 0.58, divs: 8,  label: '보통'  } },
      { e: '💥', l: '어려움', s: 'dens=0.76', v: { dens: 0.76, divs: 8,  label: '어려움' } },
      { e: '💀', l: '전문가', s: 'dens=0.93', v: { dens: 0.93, divs: 16, label: '전문가' } },
    ],
  },
];

const LOADING_MSGS = [
  '멜로디 구성 중...',
  '화음 편곡 중...',
  '드럼 생성 중...',
  '채보 배치 중...',
];

interface Props {
  settings: GameSettings;
  scores: ScoreRecord[];
  onStart: (params: SongParams, sel: GameSelection) => void;
  onOpenSettings: () => void;
}

export default function Menu({ settings, scores, onStart, onOpenSettings }: Props) {
  const [step, setStep] = useState(0);
  const [sels, setSels] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');

  const curStep = STEPS[step];
  const curSel = sels[curStep.key];
  const hasNext = curSel !== undefined;

  function selectOpt(v: unknown) {
    setSels((prev) => {
      const next = { ...prev, [curStep.key]: v };
      // Clear subsequent steps when re-selecting
      for (let i = step + 1; i < STEPS.length; i++) delete next[STEPS[i].key];
      return next;
    });
  }

  function goBack(toStep: number) {
    setSels((prev) => {
      const next = { ...prev };
      for (let i = toStep; i < STEPS.length; i++) delete next[STEPS[i].key];
      return next;
    });
    setStep(toStep);
  }

  async function generate() {
    setLoading(true);
    let msgIdx = 0;
    setLoadingMsg(LOADING_MSGS[msgIdx]);
    const interval = setInterval(() => {
      msgIdx = (msgIdx + 1) % LOADING_MSGS.length;
      setLoadingMsg(LOADING_MSGS[msgIdx]);
    }, 800);

    const genre = sels.genre as string;
    const vibe = sels.vibe as string;
    const tempo = sels.tempo as { min: number; max: number };
    const difficulty = sels.difficulty as { dens: number; divs: number; label: string };

    try {
      const res = await fetch('/api/song/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ genre, vibe, bpm_min: tempo.min, bpm_max: tempo.max }),
      });
      const params = await res.json() as SongParams;
      clearInterval(interval);
      setLoading(false);
      onStart(params, { genre, vibe, tempo, difficulty });
    } catch {
      clearInterval(interval);
      setLoading(false);
    }
  }

  function isSelected(v: unknown) {
    return JSON.stringify(sels[curStep.key]) === JSON.stringify(v);
  }

  const recentScores = scores.slice(0, 3);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 bg-slate-950">
        <div className="w-14 h-14 border-4 border-violet-900 border-t-violet-500 rounded-full animate-spin" />
        <div className="text-xl font-bold text-white">
          AI가 {sels.genre as string} {sels.vibe as string} 곡을 작곡하고 있어요...
        </div>
        <div className="text-slate-400 text-sm">{loadingMsg}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center min-h-screen bg-slate-950 pt-16 pb-8 gap-5 px-4">
      {/* Top bar */}
      <div className="w-full max-w-md flex justify-between items-center">
        <h1 className="text-2xl font-black bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
          🎮 AI Rhythm
        </h1>
        <button
          onClick={onOpenSettings}
          className="text-2xl hover:scale-110 transition-transform"
          title="설정"
        >
          ⚙️
        </button>
      </div>

      {/* Breadcrumb */}
      <div className="flex gap-2 flex-wrap justify-center min-h-[28px]">
        {STEPS.slice(0, step).map((s, i) => {
          const sel = sels[s.key];
          const opt = s.opts.find((o) => JSON.stringify(o.v) === JSON.stringify(sel));
          return (
            <button
              key={s.key}
              onClick={() => goBack(i)}
              className="px-3 py-1 rounded-full text-xs bg-violet-900/40 border border-violet-500 text-violet-300 hover:bg-violet-800/50 transition-colors"
            >
              {opt?.e} {opt?.l}
            </button>
          );
        })}
      </div>

      {/* Step label & title */}
      <div className="text-center">
        <div className="text-xs text-slate-500 mb-1">{curStep.label}</div>
        <div className="text-xl font-bold text-white">{curStep.title}</div>
      </div>

      {/* Card grid */}
      <div className="grid grid-cols-2 gap-3 w-full max-w-md">
        {curStep.opts.map((opt) => (
          <button
            key={JSON.stringify(opt.v)}
            onClick={() => selectOpt(opt.v)}
            className={`p-4 rounded-xl border-2 text-center transition-all duration-150 ${
              isSelected(opt.v)
                ? 'bg-violet-900/40 border-violet-500 shadow-[0_0_20px_rgba(139,92,246,0.35)]'
                : 'bg-slate-900/60 border-slate-700 hover:border-violet-600 hover:bg-violet-900/20'
            }`}
          >
            <div className="text-3xl mb-2">{opt.e}</div>
            <div className="text-sm font-semibold text-white">{opt.l}</div>
            {'s' in opt && <div className="text-xs text-slate-400 mt-1">{opt.s}</div>}
          </button>
        ))}
      </div>

      {/* Navigation */}
      <div className="flex gap-3 w-full max-w-md">
        {step > 0 && (
          <button
            onClick={() => goBack(step - 1)}
            className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-colors"
          >
            ← 이전
          </button>
        )}
        <button
          disabled={!hasNext}
          onClick={() => {
            if (step < STEPS.length - 1) setStep(step + 1);
            else generate();
          }}
          className="flex-1 py-3 rounded-xl font-bold text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed enabled:hover:opacity-90 enabled:hover:-translate-y-0.5"
          style={{ background: 'linear-gradient(135deg, #8B5CF6, #06B6D4)' }}
        >
          {step < STEPS.length - 1 ? '다음 →' : '🎵 AI 곡 생성하기'}
        </button>
      </div>

      {/* Recent scores */}
      {recentScores.length > 0 && (
        <div className="w-full max-w-md mt-2">
          <div className="text-xs text-slate-500 mb-2 text-center">최근 기록</div>
          <div className="flex flex-col gap-2">
            {recentScores.map((s) => (
              <div
                key={s.id}
                className="flex justify-between items-center bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-2"
              >
                <div>
                  <div className="text-sm font-semibold text-white">{s.songTitle}</div>
                  <div className="text-xs text-slate-400">{s.genre} · {s.difficulty}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-violet-400">{s.rank}</div>
                  <div className="text-xs text-slate-400">{s.score.toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
