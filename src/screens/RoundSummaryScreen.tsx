import { useEffect, useState } from "react";
import { ArrowRight, Crown, Menu } from "lucide-react";
import type { Game } from "@/game/types";
import { totalScores } from "@/game/engine";
import { sounds } from "@/audio/sounds";
import { cn } from "@/utils/cn";
import { Avatar, Button, Card, IconButton, LetterCircle, TopBar, playerColor } from "@/components/ui";
import { GameMenu } from "@/components/GameMenu";

interface Props {
  game: Game;
  onNext: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function RoundSummaryScreen({ game, onNext, onRestart, onExit }: Props) {
  const { players, settings } = game;
  const last = game.history[game.history.length - 1];
  const totals = totalScores(game);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    sounds.success();
  }, []);

  if (!last) return null;
  const roundRanked = [...players].sort((a, b) => (last.scores[b.id]?.total ?? 0) - (last.scores[a.id]?.total ?? 0));
  const totalRanked = [...players].sort((a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0));
  const best = Math.max(...players.map((p) => last.scores[p.id]?.total ?? 0));
  const leader = totalRanked[0];
  const isLast = game.round.index + 1 >= settings.rounds;

  return (
    <div className="min-h-dvh bg-paper pb-32 font-ui text-ink">
      <TopBar
        title={`Puntos · Ronda ${game.round.index + 1}`}
        subtitle={`Letra «${last.letter}» · ${isLast ? "última ronda" : `quedan ${settings.rounds - game.round.index - 1}`}`}
        right={
          <IconButton onClick={() => setMenuOpen(true)} aria-label="Menú de pausa">
            <Menu size={20} />
          </IconButton>
        }
      />
      <main className="mx-auto max-w-lg px-4 pt-5">
        <div className="mb-5 flex items-center gap-4 anim-rise">
          <LetterCircle letter={last.letter} size={84} animate />
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Así quedó la ronda</p>
            <h2 className="font-hand text-[34px] font-bold leading-[1.05]">
              {best > 0 ? (
                <>
                  <span style={{ color: playerColor(roundRanked[0].color) }}>{roundRanked[0].name}</span> fue quien más sumó
                </>
              ) : (
                "Nadie sumó puntos… ¡revancha!"
              )}
            </h2>
          </div>
        </div>

        <ul className="flex flex-col gap-2.5">
          {roundRanked.map((p, i) => {
            const s = last.scores[p.id];
            const top = (s?.total ?? 0) === best && best > 0;
            return (
              <li key={p.id} className={cn("card anim-rise flex items-center gap-3 p-4", top && "border-good/50")} style={{ animationDelay: `${i * 0.07}s` }}>
                <Avatar name={p.name} color={p.color} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-base font-extrabold">{p.name}</span>
                    {top && <Crown size={16} className="shrink-0 text-warn" />}
                  </div>
                  <div className="tabnum text-xs font-bold text-muted">
                    {s?.unique ?? 0} únicas · {s?.repeated ?? 0} repetidas · {s?.empty ?? 0} vacías
                    {s?.invalid ? ` · ${s.invalid} inválidas` : ""}
                  </div>
                  {!!s?.bonus && <div className="text-xs font-extrabold text-good">¡Ronda completa! +{s.bonus}</div>}
                  {s?.penalty ? <div className="text-xs font-extrabold text-bad">Penalización {s.penalty}</div> : null}
                </div>
                <div className="text-right">
                  <div className="tabnum font-hand text-[40px] font-bold leading-none" style={{ color: playerColor(p.color) }}>
                    +{s?.total ?? 0}
                  </div>
                  <div className="tabnum text-[11px] font-bold text-muted">total {totals[p.id] ?? 0}</div>
                </div>
              </li>
            );
          })}
        </ul>

        <Card className="mt-5 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Tabla general</h3>
            <span className="chip-sm">
              {leader && (
                <span className="inline-flex items-center gap-1">
                  <Crown size={12} className="text-warn" /> {leader.name}
                </span>
              )}
            </span>
          </div>
          <ol className="flex flex-col gap-1.5">
            {totalRanked.map((p, i) => (
              <li key={p.id} className="flex items-center gap-2 text-sm">
                <span className="tabnum w-5 text-xs font-extrabold text-muted">{i + 1}</span>
                <Avatar name={p.name} color={p.color} size={24} />
                <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
                <span className="tabnum font-extrabold">{totals[p.id] ?? 0}</span>
              </li>
            ))}
          </ol>
        </Card>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper/95 to-transparent px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-8">
        <div className="mx-auto max-w-lg">
          <Button size="xl" full onClick={onNext}>
            {isLast ? "Ver resultados finales" : `Ronda ${game.round.index + 2} · otra letra`} <ArrowRight size={22} />
          </Button>
        </div>
      </div>

      {menuOpen && <GameMenu roundLabel="esta ronda" canRestart onClose={() => setMenuOpen(false)} onRestart={onRestart} onExit={onExit} />}
    </div>
  );
}
