import { useState } from "react";
import { ArrowLeft, Globe2, Loader2, LogIn, Plus, Smartphone, UsersRound, Wifi } from "lucide-react";
import type { Settings } from "@/game/types";
import { normalizeRoomCode } from "@/online/room";
import { useOnlineRoom } from "@/online/useOnlineRoom";
import { sounds } from "@/audio/sounds";
import { Button, Card, IconButton, TopBar } from "@/components/ui";
import { OnlineRoom } from "./OnlineRoom";

interface Props {
  settings: Settings;
  suggestedName: string;
  onExit: () => void;
  onLocal: () => void;
}

export function OnlineMode({ settings, suggestedName, onExit, onLocal }: Props) {
  const room = useOnlineRoom(settings);
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem("stop.v1.onlineName") || suggestedName || "";
    } catch {
      return suggestedName;
    }
  });
  const [code, setCode] = useState("");
  const [nameError, setNameError] = useState(false);

  const busy = room.status === "creating" || room.status === "joining";

  const remember = (n: string) => {
    setName(n);
    try {
      localStorage.setItem("stop.v1.onlineName", n);
    } catch {
      /* noop */
    }
  };

  const resolvedName = name.trim() || "Jugador";

  if (room.state) return <OnlineRoom room={room} onExit={onExit} />;

  return (
    <div className="min-h-dvh bg-paper pb-10 font-ui text-ink">
      <TopBar
        title="Multijugador en línea"
        subtitle="Cada participante en su propio móvil"
        left={
          <IconButton onClick={onExit} aria-label="Volver al inicio">
            <ArrowLeft size={20} />
          </IconButton>
        }
      />

      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-5">
        <Card className="overflow-hidden">
          <div className="bg-ink px-5 py-4 text-paper">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] opacity-80">
              <Globe2 size={15} /> Salas con código
            </div>
            <h1 className="mt-1 font-hand text-[36px] font-bold leading-none">Cada uno con su móvil</h1>
          </div>
          <ol className="flex flex-col gap-3 p-5">
            {[
              ["Crea la sala", "Tú serás el anfitrión y controlarás las rondas."],
              ["Comparte el código", "Son 5 caracteres. Los demás entran desde esta misma web."],
              ["Todos a la vez", "Cada uno escribe en su pantalla; el primero en pulsar ¡Stop! marca el tiempo. Con chat para picarse."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-extrabold text-accent">{i + 1}</span>
                <span>
                  <b className="block leading-tight">{t}</b>
                  <span className="text-sm text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="p-4">
          <label htmlFor="online-name" className="mb-1.5 block text-sm font-extrabold">
            Tu nombre
          </label>
          <input
            id="online-name"
            className="input"
            value={name}
            onChange={(e) => {
              remember(e.target.value);
              setNameError(false);
            }}
            maxLength={14}
            placeholder="Cómo te llamas"
            autoComplete="nickname"
            aria-invalid={nameError}
          />
          {nameError && <p className="mt-1 text-xs font-bold text-bad">Escribe un nombre para que te reconozcan.</p>}
        </Card>

        <Button
          size="xl"
          full
          disabled={busy}
          onClick={() => {
            if (!name.trim()) {
              setNameError(true);
              return;
            }
            sounds.tap();
            room.createRoom(resolvedName);
          }}
        >
          {room.status === "creating" ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
          {room.status === "creating" ? "Creando sala…" : "Crear una sala"}
        </Button>

        <Card className="p-4">
          <p className="mb-2 text-sm font-extrabold">Ya tengo un código</p>
          <div className="flex items-stretch gap-2">
            <input
              className="input flex-1 text-center font-hand text-[30px] font-bold uppercase tracking-[0.25em]"
              value={code}
              onChange={(e) => setCode(normalizeRoomCode(e.target.value))}
              placeholder="AB3CD"
              maxLength={5}
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-label="Código de la sala"
              onKeyDown={(e) => {
                if (e.key === "Enter" && code.length === 5 && !busy) room.joinRoom(code, resolvedName);
              }}
            />
            <Button
              size="lg"
              variant="ink"
              disabled={busy || code.length !== 5}
              onClick={() => {
                sounds.tap();
                room.joinRoom(code, resolvedName);
              }}
            >
              {room.status === "joining" ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
              Unirme
            </Button>
          </div>
          <p className="mt-2 text-xs font-bold text-muted">El anfitrión ve el código en su pantalla. Máximo 8 jugadores.</p>
        </Card>

        {room.status === "joining" && (
          <div className="card flex items-center gap-3 border-warn/40 bg-warn-soft p-4 text-sm font-bold text-warn" role="status">
            <Loader2 size={18} className="animate-spin" /> Conectando con la sala…
          </div>
        )}
        {room.error && (
          <div className="card border-bad/40 bg-bad-soft p-4 text-sm font-bold text-bad" role="alert">
            {room.error}
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl border border-line bg-paper-deep/50 p-3 text-xs font-bold text-muted">
          <Wifi size={16} className="mt-0.5 shrink-0" />
          <p>
            Los dos dispositivos necesitan internet. Se usa un servidor gratuito de salas (PeerJS) y la partida viaja cifrada entre los móviles; si tu red bloquea
            la conexión, siempre puedes usar el modo de un solo dispositivo.
          </p>
        </div>

        <button type="button" className="btn btn-ghost btn-md" onClick={onLocal}>
          <UsersRound size={17} /> Jugar en un solo dispositivo
        </button>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs font-bold text-muted">
          <Smartphone size={13} /> 2–8 jugadores · sin instalar nada en los demás móviles
        </p>
      </main>
    </div>
  );
}
