import { useEffect, useState } from "react";
import { Crown, Home, RotateCcw, Settings2 } from "lucide-react";
import type { Game, Player } from "@/game/types";
import { playerStats, totalScores } from "@/game/engine";
import { sounds, vibrate } from "@/audio/sounds";
import { cn } from "@/utils/cn";
import { Avatar, Button, Card, playerColor } from "@/components/ui";
import { Confetti } from "@/components/Confetti";

interface Props {
  game: Game;
  onRematch: () => void;
  onNewGame: () => void;
  onHome: () => void;
}

const HEIGHTS: Record<number, number> = { 0: 150, 1: 100, 2: 70 };

export function FinalScreen({ game, onRematch, onNewGame, onHome }: Props) {
  const { players, settings } = game;
  const totals = totalScores(game);
  const stats = playerStats(game);
  const ranked = [...players].sort((a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0));
  const max = totals[ranked[0].id] ?? 0;
  const winners = ranked.filter((p) => (totals[p.id] ?? 0) === max);
  const tie = winners.length > 1;
  const podium = [ranked[1], ranked[0], ranked[2]].filter(Boolean) as Player[];
  const [grown, setGrown] = useState(false);

  useEffect(() => {
    sounds.fanfare();
    vibrate([60, 40, 60, 40, 120]);
    const t = window.setTimeout(() => setGrown(true), 250);
    return () => window.clearTimeout(t);
  }, []);

  const th = "p-3 text-left text-[11px] font-extrabold uppercase tracking-wider text-muted";
  const td = "p-3";

  return (
    <div className="min-h-dvh bg-paper pb-16 font-ui text-ink">
      <Confetti />
      <main className="mx-auto max-w-2xl px-4 pt-8">
        <p className="text-center text-xs font-extrabold uppercase tracking-[0.18em] text-muted">
          Fin de la partida · {settings.rounds} {settings.rounds === 1 ? "ronda" : "rondas"}
        </p>
        <h1 className="anim-rise mt-2 text-center font-hand text-[clamp(44px,9vw,64px)] font-bold leading-none">
          {tie ? "¡Empate!" : (
            <>
              ¡Gana <span style={{ color: playerColor(winners[0].color) }}>{winners[0].name}</span>!
            </>
          )}
        </h1>
        {!tie && <p className="mt-2 text-center text-ink-soft">{max} puntos en total</p>}

        <div className="mt-8 flex items-end justify-center gap-3">
          {podium.map((p) => {
            const rank = ranked.indexOf(p);
            const h = HEIGHTS[rank] ?? 70;
            return (
              <div key={p.id} className="flex w-24 flex-col items-center sm:w-28">
                <Avatar name={p.name} color={p.color} size={rank === 0 ? 60 : 46} />
                <span className="mt-2 max-w-full truncate text-sm font-extrabold">{p.name}</span>
                <span className="tabnum text-xs font-bold text-muted">{totals[p.id] ?? 0} pts</span>
                <div
                  className={cn("mt-2 flex w-full items-start justify-center rounded-t-xl border border-b-0 border-line bg-sheet pt-3 transition-[height] duration-700 ease-out", rank === 0 && "bg-good-soft")}
                  style={{ height: grown ? h : 14 }}
                >
                  <span className="font-hand text-3xl font-bold text-muted">{rank + 1}º</span>
                </div>
              </div>
            );
          })}
        </div>

        <Card className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[540px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>#</th>
                <th className={th}>Jugador</th>
                <th className={th}>Puntos</th>
                <th className={th}>Únicas</th>
                <th className={th}>Repetidas</th>
                <th className={th}>Vacías</th>
                <th className={th}>Stop más rápido</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((p, i) => {
                const s = stats[p.id];
                return (
                  <tr key={p.id} className={cn("border-b border-line last:border-0", i === 0 && "bg-good-soft/60")}>
                    <td className={cn(td, "font-extrabold")}>{i + 1}</td>
                    <td className={td}>
                      <div className="flex items-center gap-2">
                        <Avatar name={p.name} color={p.color} size={28} />
                        <span className="font-extrabold">{p.name}</span>
                        {i === 0 && <Crown size={16} className="text-warn" />}
                      </div>
                    </td>
                    <td className={cn(td, "tabnum font-hand text-2xl font-bold")}>{totals[p.id] ?? 0}</td>
                    <td className={cn(td, "tabnum")}>{s?.unique ?? 0}</td>
                    <td className={cn(td, "tabnum")}>{s?.repeated ?? 0}</td>
                    <td className={cn(td, "tabnum")}>{s?.empty ?? 0}</td>
                    <td className={cn(td, "tabnum")}>{s?.fastest !== null && s?.fastest !== undefined ? `${s.fastest.toFixed(1)} s` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>

        <Card className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>Ronda</th>
                <th className={th}>Letra</th>
                {players.map((p) => (
                  <th key={p.id} className={th}>
                    <span className="inline-flex max-w-[110px] items-center gap-1.5">
                      <Avatar name={p.name} color={p.color} size={18} />
                      <span className="truncate">{p.name}</span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {game.history.map((r, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  <td className={cn(td, "font-bold")}>{i + 1}</td>
                  <td className={cn(td, "font-hand text-xl font-bold")}>{r.letter}</td>
                  {players.map((p) => {
                    const v = r.scores[p.id]?.total ?? 0;
                    const top = Math.max(...players.map((q) => r.scores[q.id]?.total ?? 0));
                    return (
                      <td key={p.id} className={cn(td, "tabnum", top > 0 && v === top && "font-extrabold text-good")}>
                        {v}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
          <Button size="lg" className="sm:flex-1" onClick={onRematch}>
            <RotateCcw size={18} /> Revancha
          </Button>
          <Button variant="secondary" size="lg" className="sm:flex-1" onClick={onNewGame}>
            <Settings2 size={18} /> Nueva partida
          </Button>
          <Button variant="ghost" size="lg" onClick={onHome}>
            <Home size={18} /> Inicio
          </Button>
        </div>
      </main>
    </div>
  );
}
