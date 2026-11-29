import { Home } from "lucide-react";
import type { Game } from "@/game/types";
import { currentLimit } from "@/game/engine";
import { Avatar, Button, IconButton, LetterCircle, playerColor } from "@/components/ui";

interface Props {
  game: Game;
  onBegin: () => void;
  onExit: () => void;
}

/** Intersticio «pasa el dispositivo»: evita que el siguiente jugador vea la hoja anterior. */
export function PassScreen({ game, onBegin, onExit }: Props) {
  const { round, settings, players } = game;
  const player = players.find((p) => p.id === round.order[round.entryIndex]) ?? players[0];
  const limit = currentLimit(game);
  const color = playerColor(player.color);
  const isLast = round.entryIndex === round.order.length - 1;

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-paper px-6 py-10 text-center font-ui text-ink">
      <IconButton className="absolute right-3 top-3" onClick={onExit} aria-label="Salir al inicio">
        <Home size={20} />
      </IconButton>
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-muted">
        Ronda {round.index + 1} de {settings.rounds} · Turno {round.entryIndex + 1} de {round.order.length}
      </p>
      <div className="my-6 flex items-center gap-6 anim-rise">
        <Avatar name={player.name} color={player.color} size={92} />
        <LetterCircle letter={round.letter ?? ""} size={92} stroke={color} />
      </div>
      <h1 className="anim-rise font-hand text-[44px] font-bold leading-[1.05] sm:text-[58px]">
        Pasa el dispositivo a <span style={{ color }}>{player.name}</span>
      </h1>
      <p className="mt-3 max-w-sm text-ink-soft">
        {isLast ? "¡Último turno de la ronda!" : "Los demás, ¡sin mirar!"}{" "}
        {limit !== null ? `Tendrás ${limit} segundos para escribir.` : "Sin límite de tiempo."}
      </p>
      <Button size="xl" className="mt-8 w-full max-w-xs" onClick={onBegin}>
        Soy {player.name}, ¡vamos!
      </Button>
      <p className="mt-4 text-xs font-bold text-muted">{settings.categories.length} categorías con la letra «{round.letter}»</p>
    </div>
  );
}
