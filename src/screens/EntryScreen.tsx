import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Menu, Octagon, OctagonAlert } from "lucide-react";
import type { Game } from "@/game/types";
import { CATEGORY_MAP } from "@/game/categories";
import { currentLimit } from "@/game/engine";
import { startsWithLetter } from "@/game/letters";
import { sounds, vibrate } from "@/audio/sounds";
import { useCountdown } from "@/hooks";
import { cn } from "@/utils/cn";
import { Avatar, Button, IconButton, LetterCircle, TopBar, playerColor } from "@/components/ui";
import { GameMenu } from "@/components/GameMenu";

export interface SubmitPayload {
  answers: Record<string, string>;
  elapsed: number;
  stopped: boolean;
}

interface Props {
  game: Game;
  onSubmit: (payload: SubmitPayload) => void;
  onRestart: () => void;
  onExit: () => void;
}

export function EntryScreen({ game, onSubmit, onRestart, onExit }: Props) {
  const { round, settings, players } = game;
  const player = players.find((p) => p.id === round.order[round.entryIndex]) ?? players[0];
  const color = playerColor(player.color);
  const cats = settings.categories.map((id) => CATEGORY_MAP[id]).filter(Boolean);
  const letter = round.letter ?? "";
  const limit = currentLimit(game);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState<"stop" | "time" | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const doneRef = useRef(false);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const lastWarn = useRef(-1);
  const { remaining, elapsed, expired } = useCountdown(limit, menuOpen);

  const finish = useCallback(
    (stopped: boolean) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const secs = limit !== null ? Math.max(0, limit - remaining) : elapsed;
      setFlash(stopped ? "stop" : "time");
      if (stopped) {
        sounds.stop();
        vibrate(80);
      } else {
        sounds.timeUp();
        vibrate([80, 50, 80]);
      }
      const clean: Record<string, string> = {};
      for (const c of cats) clean[c.id] = (answers[c.id] ?? "").trim();
      window.setTimeout(() => onSubmit({ answers: clean, elapsed: Math.round(secs * 10) / 10, stopped }), 780);
    },
    [answers, cats, elapsed, limit, onSubmit, remaining],
  );

  useEffect(() => {
    if (expired) finish(false);
  }, [expired, finish]);

  useEffect(() => {
    if (limit === null) return;
    const s = Math.ceil(remaining);
    if (s <= 5 && s > 0 && s !== lastWarn.current) {
      lastWarn.current = s;
      sounds.warn();
      vibrate(25);
    }
  }, [remaining, limit]);

  useEffect(() => {
    const t = window.setTimeout(() => inputsRef.current[0]?.focus({ preventScroll: true }), 60);
    return () => window.clearTimeout(t);
  }, []);

  const filled = cats.filter((c) => (answers[c.id] ?? "").trim()).length;
  const anyBad = cats.some((c) => {
    const v = (answers[c.id] ?? "").trim();
    return v.length > 0 && !startsWithLetter(v, letter);
  });
  const urgent = limit !== null && remaining <= 5 && remaining > 0;
  const frac = limit !== null ? remaining / limit : 1;
  const timeText = limit !== null ? `${Math.ceil(remaining)}` : `${Math.floor(elapsed)}`;
  const ringColor = urgent ? "var(--accent)" : color;

  const onKey = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const next = inputsRef.current[i + 1];
      if (next) next.focus({ preventScroll: true });
      else e.currentTarget.blur();
    }
  };

  return (
    <div className="min-h-dvh bg-paper font-ui text-ink">
      <TopBar
        title={`Ronda ${round.index + 1} de ${settings.rounds}`}
        subtitle={`Letra «${letter}» · ${filled}/${cats.length} escritas`}
        right={
          <IconButton onClick={() => setMenuOpen(true)} aria-label="Menú de pausa" title="Pausa">
            <Menu size={20} />
          </IconButton>
        }
      />

      <main className="mx-auto max-w-lg px-4 pb-36 pt-4">
        <div className="mb-4 flex items-center gap-4">
          <LetterCircle
            letter={letter}
            size={96}
            stroke={ringColor}
            ring={limit !== null ? { frac, color: ringColor } : undefined}
            className={urgent ? "anim-pulse" : undefined}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Avatar name={player.name} color={player.color} size={28} />
              <span className="truncate text-lg font-extrabold">{player.name}</span>
            </div>
            <div className="tabnum mt-1 font-hand text-[46px] font-bold leading-none" style={{ color: urgent ? "var(--accent)" : "var(--ink)" }}>
              {timeText}
              <span className="ml-1 text-2xl text-muted">s</span>
            </div>
            <div className={cn("text-xs font-extrabold", urgent ? "anim-blink text-accent" : "text-muted")}>
              {limit === null ? "cronómetro" : urgent ? "¡Date prisa!" : "tiempo restante"}
            </div>
          </div>
        </div>

        <div className="sheet">
          <div className="sheet-ruled">
            {cats.map((c, i) => {
              const v = answers[c.id] ?? "";
              const bad = v.trim().length > 0 && !startsWithLetter(v, letter);
              const Icon = c.icon;
              return (
                <div key={c.id} className="flex h-12 items-center">
                  <div className="flex w-[112px] shrink-0 items-center gap-1.5 pl-3 pr-2 text-[12px] font-extrabold leading-tight text-ink-soft">
                    <Icon size={15} className="shrink-0 text-muted" />
                    <span className="truncate">{c.short}</span>
                  </div>
                  <div className="relative flex h-full min-w-0 flex-1 items-center">
                    <input
                      ref={(el) => {
                        inputsRef.current[i] = el;
                      }}
                      value={v}
                      onChange={(e) => setAnswers((a) => ({ ...a, [c.id]: e.target.value }))}
                      onKeyDown={onKey(i)}
                      placeholder={`${c.short} con ${letter}…`}
                      maxLength={32}
                      autoCapitalize="characters"
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="next"
                      aria-label={`${c.label} con ${letter}`}
                      className={cn(
                        "h-full w-full min-w-0 bg-transparent px-3 font-write text-[22px] leading-none outline-none placeholder:text-muted/50",
                        bad ? "text-bad" : "text-ink",
                      )}
                    />
                    {bad && <OctagonAlert size={16} className="absolute right-2 shrink-0 text-bad" aria-label="No empieza con la letra" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <p className="mt-2 px-1 text-xs font-bold text-muted">
          {anyBad ? (
            <span className="text-bad">Lo marcado en rojo no empieza con «{letter}» y no sumará puntos.</span>
          ) : (
            <>
              Una palabra por línea que empiece con «{letter}». Enter pasa a la siguiente.
            </>
          )}
        </p>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper/95 to-transparent px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-8">
        <div className="mx-auto max-w-lg">
          <Button size="xl" full onClick={() => finish(true)} disabled={!!flash}>
            <Octagon size={26} fill="currentColor" />
            <span className="font-hand text-[40px] font-bold leading-none">¡STOP!</span>
            <span className="sr-only">Terminé, pasa el dispositivo</span>
          </Button>
        </div>
      </div>

      {flash && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center" role="status">
          <div
            className={cn(
              "anim-stamp rounded-2xl border-[6px] bg-sheet/90 px-8 py-3 font-hand text-[88px] font-bold leading-none",
              flash === "stop" ? "border-accent text-accent" : "anim-shake border-warn text-warn",
            )}
          >
            {flash === "stop" ? "¡STOP!" : "¡TIEMPO!"}
          </div>
        </div>
      )}

      {menuOpen && <GameMenu roundLabel="esta ronda" canRestart onClose={() => setMenuOpen(false)} onRestart={onRestart} onExit={onExit} />}
    </div>
  );
}
