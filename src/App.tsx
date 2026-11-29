import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Player, Records, Settings } from "@/game/types";
import { DEFAULT_CATEGORIES } from "@/game/categories";
import {
  loadGame,
  loadPlayers,
  loadRecords,
  loadSettings,
  saveGame,
  savePlayers,
  saveRecords,
  saveSettings,
} from "@/game/storage";
import { gameReducer, updateRecords } from "@/game/engine";
import { nextTheme, useTheme } from "@/hooks";
import { setupPwa, useInstallPrompt } from "@/pwa";
import { sounds } from "@/audio/sounds";
import { HomeScreen } from "@/screens/HomeScreen";
import { SetupScreen } from "@/screens/SetupScreen";
import { RulesScreen } from "@/screens/RulesScreen";
import { LetterScreen } from "@/screens/LetterScreen";
import { PassScreen } from "@/screens/PassScreen";
import { EntryScreen, type SubmitPayload } from "@/screens/EntryScreen";
import { ReviewScreen } from "@/screens/ReviewScreen";
import { RoundSummaryScreen } from "@/screens/RoundSummaryScreen";
import { FinalScreen } from "@/screens/FinalScreen";
import { OnlineMode } from "@/screens/OnlineMode";

type View = "home" | "setup" | "rules" | "online" | "game";

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [players, setPlayers] = useState<Player[]>(loadPlayers);
  const [game, dispatch] = useReducer(gameReducer, null, loadGame);
  const [records, setRecords] = useState<Records>(loadRecords);
  const [view, setView] = useState<View>("home");
  const recordedRef = useRef<string | null>(null);
  const { canInstall, install, standalone, isIOS } = useInstallPrompt();

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);
  useEffect(() => {
    savePlayers(players);
  }, [players]);
  useEffect(() => {
    if (game) saveGame(game);
  }, [game]);
  useEffect(() => {
    sounds.setEnabled(settings.sound);
    sounds.setVibrate(settings.vibrate);
  }, [settings.sound, settings.vibrate]);
  useTheme(settings.theme);

  useEffect(() => {
    setupPwa();
    const unlock = () => sounds.unlock();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    if (game && game.stage === "final" && recordedRef.current !== game.id) {
      recordedRef.current = game.id;
      const next = updateRecords(records, game);
      setRecords(next);
      saveRecords(next);
    }
  }, [game, records]);

  const stage = game?.stage;
  const gameId = game?.id;
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view, stage, gameId]);

  const startGame = useCallback((s: Settings, p: Player[]) => {
    setSettings(s);
    setPlayers(p);
    dispatch({ type: "new", settings: s, players: p });
    setView("game");
  }, []);

  const goHome = useCallback(() => setView("home"), []);
  const goSetup = useCallback(() => setView("setup"), []);
  const goRules = useCallback(() => setView("rules"), []);
  const goOnline = useCallback(() => setView("online"), []);
  const continueGame = useCallback(() => setView("game"), []);

  const onStartFromSetup = () => {
    const clean = players.map((p, i) => ({ ...p, name: p.name.trim() || `Jugador ${i + 1}` }));
    const cats = settings.categories.length ? settings.categories : [...DEFAULT_CATEGORIES];
    startGame({ ...settings, categories: cats }, clean);
  };

  if (view === "setup") {
    return <SetupScreen settings={settings} players={players} onSettings={setSettings} onPlayers={setPlayers} onStart={onStartFromSetup} onBack={goHome} />;
  }
  if (view === "rules") {
    return <RulesScreen settings={settings} onBack={goHome} />;
  }

  if (view === "online") {
    return <OnlineMode settings={settings} suggestedName={players[0]?.name ?? ""} onExit={goHome} onLocal={goSetup} />;
  }

  if (view === "game" && game) {
    const restart = () => dispatch({ type: "restartRound" });
    const exit = () => setView("home");
    const k = `${game.id}-${game.round.index}`;
    switch (game.stage) {
      case "letter":
        return <LetterScreen key={`l${k}`} game={game} onLetter={(l) => dispatch({ type: "letter", letter: l })} onBegin={() => dispatch({ type: "begin" })} onRestart={restart} onExit={exit} />;
      case "pass":
        return <PassScreen key={`p${k}-${game.round.entryIndex}`} game={game} onBegin={() => dispatch({ type: "begin" })} onExit={exit} />;
      case "entry": {
        const pid = game.round.order[game.round.entryIndex];
        return (
          <EntryScreen
            key={`e${k}-${pid}`}
            game={game}
            onSubmit={(p: SubmitPayload) => dispatch({ type: "submit", playerId: pid, ...p })}
            onRestart={restart}
            onExit={exit}
          />
        );
      }
      case "review":
        return (
          <ReviewScreen
            key={`r${k}`}
            game={game}
            onToggle={(playerId, categoryId, value) => dispatch({ type: "toggle", playerId, categoryId, value })}
            onConfirm={() => dispatch({ type: "confirm" })}
            onRestart={restart}
            onExit={exit}
          />
        );
      case "summary":
        return <RoundSummaryScreen key={`s${k}`} game={game} onNext={() => dispatch({ type: "next" })} onRestart={restart} onExit={exit} />;
      case "final":
        return <FinalScreen key={`f${game.id}`} game={game} onRematch={() => dispatch({ type: "rematch" })} onNewGame={goSetup} onHome={goHome} />;
      default:
        break;
    }
  }

  return (
    <HomeScreen
      game={game}
      settings={settings}
      records={records}
      canInstall={canInstall}
      isIOS={isIOS}
      standalone={standalone}
      onNew={goSetup}
      onOnline={goOnline}
      onContinue={continueGame}
      onRules={goRules}
      onToggleSound={() => setSettings((s) => ({ ...s, sound: !s.sound }))}
      onToggleTheme={() => setSettings((s) => ({ ...s, theme: nextTheme(s.theme) }))}
      onInstall={install}
    />
  );
}
