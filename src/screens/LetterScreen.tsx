import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGrid, Menu, Play, RefreshCw } from "lucide-react";
import type { Game } from "@/game/types";
import { CATEGORY_MAP } from "@/game/categories";
import { ALPHABET, availableLetters } from "@/game/letters";
import { sounds, vibrate } from "@/audio/sounds";
import { Avatar, Button, IconButton, LetterCircle, Modal, TopBar, playerColor } from "@/components/ui";
import { GameMenu } from "@/components/GameMenu";

interface Props {
  game: Game;
  onLetter: (letter: string) => void;
  onBegin: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function LetterScreen({ game, onLetter, onBegin, onRestart, onExit }: Props) {
  const { round, settings, players, usedLetters } = game;
  const chooser = players.find((p) => p.id === round.chooserId) ?? players[0];
  const color = playerColor(chooser.color);
  const pool = useMemo(() => availableLetters(usedLetters, settings.includeHard), [usedLetters, settings.includeHard]);
  const letter = round.letter;

  const [display, setDisplay] = useState(letter ?? "?");
  const [spinning, setSpinning] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    if (letter) {
      setDisplay(letter);
      sounds.reveal();
      vibrate(40);
    }
  }, [letter]);

  const spin = () => {
    if (spinning || letter || pool.length === 0) return;
    setSpinning(true);
    const len = pool.length;
    const target = Math.floor(Math.random() * len);
    const start = Math.floor(Math.random() * len);
    const steps = len + ((target - start + len) % len);
    let i = 0;
    const step = () => {
      i += 1;
      const idx = (start + i) % len;
      setDisplay(pool[idx]);
      sounds.tick();
      if (i < steps) {
        timers.current.push(window.setTimeout(step, 40 + 240 * Math.pow(i / steps, 3)));
      } else {
        setSpinning(false);
        timers.current.push(window.setTimeout(() => onLetter(pool[idx]), 380));
      }
    };
    step();
  };

  const canRoulette = settings.letterMode !== "pick";
  const canPick = settings.letterMode !== "roulette";
  const single = players.length === 1;
  const cats = settings.categories.map((id) => CATEGORY_MAP[id]).filter(Boolean);

  return (
    <div className="min-h-dvh bg-paper font-ui text-ink">
      <TopBar
        title={`Ronda ${round.index + 1} de ${settings.rounds}`}
        subtitle={`Letra ${usedLetters.length + 1} de ${settings.rounds}`}
        right={
          <IconButton onClick={() => setMenuOpen(true)} aria-label="Menú de pausa">
            <Menu size={20} />
          </IconButton>
        }
      />
      <main className="mx-auto max-w-md px-5 pb-10 pt-6 text-center">
        {letter ? (
          <p className="anim-rise text-[15px] font-bold text-muted">La letra de esta ronda es la…</p>
        ) : (
          <div className="anim-rise flex items-center justify-center gap-2 text-[15px] font-bold text-ink-soft">
            <Avatar name={chooser.name} color={chooser.color} size={30} />
            <span>
              <b style={{ color }}>{chooser.name}</b> {single ? "elige la letra" : "elige la letra para todos"}
            </span>
          </div>
        )}

        <div className="my-6 flex justify-center">
          <LetterCircle letter={display} size={210} stroke={letter ? "var(--accent)" : spinning ? "var(--ink)" : "var(--muted)"} animate={!!letter} />
        </div>

        {!letter && (
          <div className="flex flex-col gap-3">
            {canRoulette && (
              <Button size="xl" full onClick={spin} disabled={spinning || pool.length === 0}>
                <RefreshCw size={22} className={spinning ? "animate-spin" : undefined} /> {spinning ? "Girando…" : "Girar la ruleta"}
              </Button>
            )}
            {canPick && (
              <Button variant="secondary" size="lg" full onClick={() => setPickOpen(true)} disabled={spinning || pool.length === 0}>
                <LayoutGrid size={18} /> {chooser.name} la elige a mano
              </Button>
            )}
            <p className="text-sm text-muted">Que la vean todos: nadie escribe hasta que salga la letra.</p>
          </div>
        )}

        {letter && (
          <div className="anim-rise">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Una palabra que empiece con «{letter}» en</p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {cats.map((c) => {
                const Icon = c.icon;
                return (
                  <span key={c.id} className="chip-sm">
                    <Icon size={13} /> {c.short}
                  </span>
                );
              })}
            </div>
            <Button size="xl" full className="mt-6" onClick={onBegin}>
              <Play size={22} /> {single ? "¡A escribir!" : `¡Empieza ${chooser.name}!`}
            </Button>
            {!single && settings.timerMode !== "none" && (
              <p className="mt-3 text-sm text-muted">
                {settings.timerMode === "classic" ? `Tiene ${settings.timerSeconds} s; el resto, lo que tarde en decir «¡Stop!».` : `Cada uno tiene ${settings.timerSeconds} s.`}
              </p>
            )}
          </div>
        )}

        {usedLetters.length > 0 && (
          <div className="mt-8">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Letras ya usadas</p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {usedLetters.map((l) => (
                <span key={l} className="used-letter">
                  {l}
                </span>
              ))}
            </div>
          </div>
        )}
      </main>

      {pickOpen && (
        <Modal title="Elige una letra" onClose={() => setPickOpen(false)}>
          <p className="mb-3 text-sm text-muted">Las tachadas ya se usaron o están fuera de juego.</p>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
            {ALPHABET.map((l) => {
              const ok = pool.includes(l);
              return (
                <button
                  key={l}
                  type="button"
                  disabled={!ok}
                  className="letter-cell"
                  onClick={() => {
                    setPickOpen(false);
                    onLetter(l);
                  }}
                >
                  {l}
                </button>
              );
            })}
          </div>
        </Modal>
      )}

      {menuOpen && <GameMenu roundLabel="esta ronda" canRestart={false} onClose={() => setMenuOpen(false)} onRestart={onRestart} onExit={onExit} />}
    </div>
  );
}
