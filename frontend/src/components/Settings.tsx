import React, { useState, useEffect, useCallback } from 'react';
import type { GameSettings } from '../types';

function keyLabel(key: string): string {
  const map: Record<string, string> = {
    ' ': 'Space', 'ArrowUp': '↑', 'ArrowDown': '↓',
    'ArrowLeft': '←', 'ArrowRight': '→',
  };
  return map[key] ?? (key.length === 1 ? key.toUpperCase() : key);
}

const FORBIDDEN_KEYS = new Set([
  'Escape','Meta','Control','Alt','Shift','Tab',
  'CapsLock','Backspace','Delete','Enter',
]);
function isForbidden(key: string): boolean {
  if (FORBIDDEN_KEYS.has(key)) return true;
  if (/^F\d{1,2}$/.test(key)) return true;
  return false;
}

interface Props {
  settings: GameSettings;
  onChange: (s: GameSettings) => void;
  onClose: () => void;
}

type Tab = 'keys' | 'audio' | 'game';

export default function Settings({ settings, onChange, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('keys');
  const [binding, setBinding] = useState<number | null>(null); // which lane is being rebound
  const [local, setLocal] = useState(settings);

  useEffect(() => {
    setLocal(settings);
  }, [settings]);

  const update = useCallback((patch: Partial<GameSettings>) => {
    const next = { ...local, ...patch };
    setLocal(next);
    onChange(next);
  }, [local, onChange]);

  // Key capture for binding
  useEffect(() => {
    if (binding === null) return;
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      if (e.key === 'Escape') { setBinding(null); return; }
      if (isForbidden(e.key)) return;
      const field = `keyLane${binding}` as keyof GameSettings;
      update({ [field]: e.key } as Partial<GameSettings>);
      setBinding(null);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [binding, update]);

  // Close on Escape (only when not capturing a binding)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.code === 'Escape' && binding === null) onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, binding]);

  const resetKeys = () => update({ keyLane0: 'd', keyLane1: 'f', keyLane2: 'j', keyLane3: 'k' });

  const laneLabels = ['레인 1 (좌)', '레인 2', '레인 3', '레인 4 (우)'];
  const laneKeys = [local.keyLane0, local.keyLane1, local.keyLane2, local.keyLane3] as const;

  const volSliders = [
    { key: 'masterVol',  label: '마스터 볼륨' },
    { key: 'drumVol',    label: '드럼 볼륨' },
    { key: 'bassVol',    label: '베이스 볼륨' },
    { key: 'melodyVol',  label: '멜로디 볼륨' },
    { key: 'sfxVol',     label: '효과음 볼륨' },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center px-5 pt-5 pb-3 border-b border-slate-800">
          <h2 className="text-lg font-bold text-white">⚙️ 설정</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl transition-colors">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800">
          {([['keys', '키 설정'], ['audio', '음향'], ['game', '게임']] as [Tab, string][]).map(([t, l]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${
                tab === t ? 'text-violet-400 border-b-2 border-violet-500' : 'text-slate-400 hover:text-white'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4 overflow-y-auto max-h-[60vh]">
          {tab === 'keys' && (
            <>
              <div className="flex flex-col gap-3">
                {laneLabels.map((label, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <span className="text-sm text-slate-300">{label}</span>
                    <button
                      onClick={() => setBinding(i)}
                      className={`w-14 py-2 rounded-lg text-center font-bold text-lg transition-all ${
                        binding === i
                          ? 'bg-violet-600 text-white animate-pulse'
                          : 'bg-slate-800 text-white hover:bg-slate-700'
                      }`}
                    >
                      {binding === i ? '...' : keyLabel(laneKeys[i])}
                    </button>
                  </div>
                ))}
              </div>
              {binding !== null && (
                <div className="text-xs text-violet-400 text-center">키를 누르면 설정됩니다... (Escape: 취소)</div>
              )}
              {(() => {
                const keys = [local.keyLane0, local.keyLane1, local.keyLane2, local.keyLane3];
                return new Set(keys).size < keys.length;
              })() && (
                <div className="text-xs text-red-400 text-center">이미 사용 중인 키가 있어요</div>
              )}
              <button
                onClick={resetKeys}
                className="mt-2 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors"
              >
                기본값 복원 (D F J K)
              </button>
            </>
          )}

          {tab === 'audio' && (
            <div className="flex flex-col gap-4">
              {volSliders.map(({ key, label }) => (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-slate-300">{label}</span>
                    <span className="text-violet-400 font-mono">{Math.round(local[key] * 100)}%</span>
                  </div>
                  <input
                    type="range" min="0" max="1" step="0.05"
                    value={local[key]}
                    onChange={(e) => update({ [key]: parseFloat(e.target.value) } as Partial<GameSettings>)}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{ background: `linear-gradient(to right, #8B5CF6 ${local[key] * 100}%, #1e293b ${local[key] * 100}%)` }}
                  />
                </div>
              ))}
            </div>
          )}

          {tab === 'game' && (
            <div className="flex flex-col gap-4">
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-slate-300">노트 속도</span>
                  <span className="text-violet-400 font-mono">{local.noteSpeed.toFixed(1)}x</span>
                </div>
                <input
                  type="range" min="0.5" max="2.0" step="0.1"
                  value={local.noteSpeed}
                  onChange={(e) => update({ noteSpeed: parseFloat(e.target.value) })}
                  className="w-full h-2 rounded-full appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #8B5CF6 ${((local.noteSpeed - 0.5) / 1.5) * 100}%, #1e293b ${((local.noteSpeed - 0.5) / 1.5) * 100}%)`
                  }}
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>0.5x (느리게)</span>
                  <span>2.0x (빠르게)</span>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  낮을수록 노트가 천천히, 높을수록 빠르게 내려옵니다.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
