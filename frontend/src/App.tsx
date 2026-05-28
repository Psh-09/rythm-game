import React, { useState, useEffect } from 'react';
import type { Screen, SongParams, GameSettings, GameResult, GameSelection, ScoreRecord } from './types';
import Menu from './components/Menu';
import Loading from './components/Loading';
import Game from './components/Game';
import Result from './components/Result';
import Settings from './components/Settings';

const DEFAULT_SETTINGS: GameSettings = {
  id: 1, keyLane0: 'd', keyLane1: 'f', keyLane2: 'j', keyLane3: 'k',
  masterVol: 1.0, drumVol: 1.0, bassVol: 0.8, melodyVol: 0.8, sfxVol: 1.0, noteSpeed: 1.0,
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [songParams, setSongParams] = useState<SongParams | null>(null);
  const [selection, setSelection] = useState<GameSelection | null>(null);
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [scores, setScores] = useState<ScoreRecord[]>([]);
  const [gameKey, setGameKey] = useState(0); // increment to force Game remount

  // Load settings and scores on mount
  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((s) => setSettings(s))
      .catch(() => {});

    fetch('/api/scores')
      .then((r) => r.json())
      .then((s) => setScores(s))
      .catch(() => {});
  }, []);

  const handleSettingsChange = (updated: GameSettings) => {
    setSettings(updated);
    fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    }).catch(() => {});
  };

  const handleStartGame = (params: SongParams, sel: GameSelection) => {
    setSongParams(params);
    setSelection(sel);
    setGameKey((k) => k + 1);
    setScreen('game');
  };

  const handleResult = (result: GameResult) => {
    setGameResult(result);
    setScreen('result');
    // Save score
    fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        songTitle: result.songTitle,
        genre: result.genre,
        vibe: result.vibe,
        bpm: result.bpm,
        difficulty: result.difficulty,
        score: result.score,
        accuracy: result.accuracy,
        maxCombo: result.maxCombo,
        miss: result.miss,
        rank: result.rank,
      }),
    })
      .then(() => fetch('/api/scores').then((r) => r.json()).then(setScores))
      .catch(() => {});
  };

  const handleRetry = () => {
    setGameKey((k) => k + 1);
    setScreen('game');
  };

  const handleMenu = () => {
    setSongParams(null);
    setSelection(null);
    setGameResult(null);
    setScreen('menu');
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {screen === 'menu' && (
        <Menu
          settings={settings}
          scores={scores}
          onStart={handleStartGame}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}
      {screen === 'loading' && <Loading />}
      {screen === 'game' && songParams && selection && (
        <Game
          key={gameKey}
          params={songParams}
          settings={settings}
          selection={selection}
          onResult={handleResult}
          onMenu={handleMenu}
        />
      )}
      {screen === 'result' && gameResult && (
        <Result
          result={gameResult}
          onRetry={handleRetry}
          onMenu={handleMenu}
          songParams={songParams!}
          selection={selection!}
          settings={settings}
          onRetryGame={handleStartGame}
        />
      )}
      {showSettings && (
        <Settings
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
