import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { configureSound } from './audio/sound';
import { SettingsModal } from './components/SettingsModal';
import { SkyBackdrop } from './components/ui';
import { applyGame, type GameRewards } from './engine/rewards';
import {
  clearProgress,
  getProfile,
  loadProfiles,
  loadSettings,
  profileKey,
  saveProfiles,
  saveSettings,
  type ProfileMap,
  type Settings,
} from './engine/storage';
import type { GameConfig, GameState, Mode } from './engine/types';
import { GameScreen } from './screens/GameScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { ResultsScreen } from './screens/ResultsScreen';

type Screen =
  | { name: 'home' }
  | { name: 'progress' }
  | { name: 'game'; config: GameConfig; id: number }
  | { name: 'results'; config: GameConfig; state: GameState; rewards: GameRewards[] };

function buildConfig(mode: Mode, s: Settings, practicePlayer = 0): GameConfig {
  const players = s.players.map((p, i) => ({ ...p, name: p.name.trim() || `Player ${i + 1}` }));
  return {
    mode,
    operation: mode === 'mixed' ? 'mixed' : s.operation,
    difficulty: s.difficulty,
    winSteps: s.winSteps,
    roundSeconds: mode === 'challenge' ? (s.roundTimer ?? 15) : s.roundTimer,
    matchSeconds: mode === 'challenge' ? s.challengeSeconds : null,
    practiceLength: s.practiceLength,
    players: mode === 'practice' ? [players[practicePlayer]] : players,
  };
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [profiles, setProfiles] = useState<ProfileMap>(loadProfiles);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    saveSettings(settings);
    configureSound(settings.sound, settings.volume);
  }, [settings]);

  const startGame = useCallback((config: GameConfig) => setScreen({ name: 'game', config, id: Date.now() }), []);

  const finishGame = useCallback(
    (config: GameConfig, state: GameState) => {
      const map = { ...profiles };
      const rewards = config.players.map((pl, i) => {
        const r = applyGame(getProfile(map, pl.name), state, i);
        map[profileKey(pl.name)] = r.profile;
        return r;
      });
      setProfiles(map);
      saveProfiles(map);
      setScreen({ name: 'results', config, state, rewards });
    },
    [profiles],
  );

  const toggleSound = useCallback(() => setSettings((s) => ({ ...s, sound: !s.sound })), []);

  return (
    <>
      <SkyBackdrop />
      <AnimatePresence mode="wait">
        <motion.main
          key={screen.name === 'game' ? `game-${screen.id}` : screen.name}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
        >
          {screen.name === 'home' && (
            <HomeScreen
              settings={settings}
              onChange={setSettings}
              onPlay={(mode, practicePlayer) => startGame(buildConfig(mode, settings, practicePlayer))}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenProgress={() => setScreen({ name: 'progress' })}
            />
          )}
          {screen.name === 'game' && (
            <GameScreen
              config={screen.config}
              showExplanations={settings.showExplanations}
              soundOn={settings.sound}
              onToggleSound={toggleSound}
              onFinish={(state) => finishGame(screen.config, state)}
              onQuit={() => setScreen({ name: 'home' })}
              onRestart={() => startGame(screen.config)}
            />
          )}
          {screen.name === 'results' && (
            <ResultsScreen
              state={screen.state}
              rewards={screen.rewards}
              onPlayAgain={() => startGame(screen.config)}
              onHome={() => setScreen({ name: 'home' })}
            />
          )}
          {screen.name === 'progress' && (
            <ProgressScreen
              profiles={profiles}
              onBack={() => setScreen({ name: 'home' })}
              onReset={() => {
                clearProgress();
                setProfiles({});
              }}
            />
          )}
        </motion.main>
      </AnimatePresence>
      <SettingsModal open={settingsOpen} settings={settings} onChange={setSettings} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
