import React from 'react';
import type { GameResult, SongParams, GameSelection, GameSettings } from '../types';

interface Props {
  result: GameResult;
  songParams: SongParams;
  selection: GameSelection;
  settings: GameSettings;
  onRetry: () => void;
  onMenu: () => void;
  onRetryGame: (params: SongParams, sel: GameSelection) => void;
}

const RANK_COLORS: Record<string, string> = {
  'S+': 'from-yellow-400 to-orange-500',
  S:    'from-yellow-400 to-amber-500',
  A:    'from-green-400 to-emerald-500',
  B:    'from-blue-400 to-cyan-500',
  C:    'from-slate-300 to-slate-400',
  D:    'from-red-400 to-rose-500',
};

export default function Result({ result, songParams, selection, onRetry, onMenu, onRetryGame }: Props) {
  const { songTitle, score, accuracy, maxCombo, miss, rank, perfects, goods } = result;
  const gradClass = RANK_COLORS[rank] || RANK_COLORS.D;

  return (
    <div className="flex flex-col items-center min-h-screen bg-slate-950 pt-16 pb-8 gap-5 px-4">
      <div className="text-sm text-slate-400">"{songTitle}"</div>

      <div className={`text-8xl font-black bg-gradient-to-b ${gradClass} bg-clip-text text-transparent leading-none`}>
        {rank}
      </div>

      <div className="w-full max-w-xs bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col gap-0">
        {[
          { label: '점수',    value: score.toLocaleString(),     color: 'text-white' },
          { label: '정확도',  value: `${accuracy.toFixed(2)}%`,  color: 'text-white' },
          { label: '최대 콤보', value: `${maxCombo}x`,           color: 'text-white' },
          { label: 'PERFECT', value: String(perfects),           color: 'text-yellow-400' },
          { label: 'GOOD',    value: String(goods),              color: 'text-green-400' },
          { label: 'MISS',    value: String(miss),               color: 'text-red-400' },
        ].map(({ label, value, color }, i, arr) => (
          <div
            key={label}
            className={`flex justify-between py-2.5 ${i < arr.length - 1 ? 'border-b border-slate-800' : ''}`}
          >
            <span className="text-slate-400 text-sm">{label}</span>
            <span className={`font-bold text-lg ${color}`}>{value}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-3 flex-wrap justify-center">
        <button
          onClick={() => onRetryGame(songParams, selection)}
          className="px-6 py-3 rounded-xl font-bold text-white transition-all hover:opacity-90 hover:-translate-y-0.5"
          style={{ background: 'linear-gradient(135deg, #8B5CF6, #06B6D4)' }}
        >
          🔄 다시 하기
        </button>
        <button
          onClick={onMenu}
          className="px-6 py-3 rounded-xl font-bold text-white bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          🎵 새 곡 선택
        </button>
      </div>
    </div>
  );
}
