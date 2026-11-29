import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleHelp,
  Copy,
  Crown,
  DoorOpen,
  Hash,
  Loader2,
  MessagesSquare,
  Octagon,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  Share2,
  WifiOff,
  X,
} from "lucide-react";
import type { AnswerDetail, Settings } from "@/game/types";
import { CATEGORIES, CATEGORY_MAP, DEFAULT_CATEGORIES, PRESET_VARIADO } from "@/game/categories";
import { ALPHABET, HARD_LETTERS, startsWithLetter } from "@/game/letters";
import { onlineScores, onlineTotals } from "@/online/room";
import type { OnlinePlayer, OnlineStage, OnlineState } from "@/online/types";
import type { OnlineRoomApi } from "@/online/useOnlineRoom";
import { sounds, vibrate } from "@/audio/sounds";
import { cn } from "@/utils/cn";
import { Avatar, Button, Card, Chip, IconButton, LetterCircle, Modal, Segmented, SectionTitle, Stepper, TopBar, Toggle, playerColor } from "@/components/ui";
import { AnswersSheet } from "@/components/AnswersSheet";
import { ChatPanel } from "@/components/ChatPanel";
import { Confetti } from "@/components/Confetti";

const STAGE_LABEL: Record<OnlineStage, string> = {
  lobby: "Sala de espera",
  letter: "Elegir letra",
  writing: "Escribiendo",
  review: "Revisión",
  summary: "Puntos de la ronda",
  final: "Resultados",
};

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function CodeBadge({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        onClick={async () => {
          if (await copyText(code)) {
            setCopied(true);
            sounds.tap();
            window.setTimeout(() => setCopied(false), 1800);
          }
        }}
        className="inline-flex items-center gap-2 rounded-xl border border-dashed border-line-strong bg-paper px-4 py-1.5"
        title="Copiar código"
      >
        <span className="font-hand text-[44px] font-bold leading-none tracking-[0.16em]">{code}</span>
        {copied ? <Check size={18} className="text-good" /> : <Copy size={18} className="text-muted" />}
      </button>
      <button
        type="button"
        className="icon-btn is-bordered"
        aria-label="Compartir código"
        title="Compartir"
        onClick={async () => {
          const url = window.location.href;
          try {
            if (navigator.share) {
              await navigator.share({ title: "¡Stop!", text: `Únete a mi partida de ¡Stop! con el código ${code}`, url });
              return;
            }
          } catch {
            /* compartir cancelado */
          }
          if (await copyText(`${code} · ${url}`)) setCopied(true);
        }}
      >
        <Share2 size={17} />
      </button>
    </div>
  );
}

interface CommonProps {
  room: OnlineRoomApi;
  state: OnlineState;
  me: OnlinePlayer;
}

export function OnlineRoom({ room, onExit }: { room: OnlineRoomApi; onExit: () => void }) {
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const state = room.state;
  const chatLen = state?.chat.length ?? 0;
  const [seen, setSeen] = useState(chatLen);
  const lastLenRef = useRef(chatLen);

  useEffect(() => {
    if (chatOpen) setSeen(chatLen);
  }, [chatOpen, chatLen]);

  useEffect(() => {
    if (chatLen > lastLenRef.current) {
      const lastMsg = state?.chat[chatLen - 1];
      if (lastMsg && lastMsg.playerId !== room.myId) {
        sounds.message();
        vibrate(20);
      }
    }
    lastLenRef.current = chatLen;
  }, [chatLen, state, room.myId]);

  if (!state) return null;
  const me = state.players.find((p) => p.id === room.myId);
  const isHost = room.role === "host";
  const host = state.players.find((p) => p.isHost);
  const connected = state.players.filter((p) => p.connected).length;
  const offline = room.status !== "connected";
  const unread = Math.max(0, chatLen - seen);

  return (
    <div className="min-h-dvh bg-paper pb-10 font-ui text-ink">
      <TopBar
        title={`Sala ${state.code}`}
        subtitle={`${STAGE_LABEL[state.stage]} · ${connected} conectado${connected === 1 ? "" : "s"}`}
        right={
          <IconButton onClick={() => setLeaveAsk(true)} aria-label="Salir de la sala" title="Salir">
            <DoorOpen size={20} />
          </IconButton>
        }
      />
      <main className="mx-auto max-w-2xl px-4 pb-36 pt-4">
        {offline && (
          <div className="card mb-3 border-warn/50 bg-warn-soft p-3 text-sm font-bold text-warn" role="status">
            <div className="flex items-center gap-2 font-extrabold">
              <WifiOff size={17} /> {room.status === "reconnecting" ? "Reconectando con la sala…" : "Sin conexión con la sala"}
            </div>
            <p className="mt-1 break-words">{room.error ?? "Comprueba tu internet e inténtalo de nuevo."}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {room.role === "guest" && (
                <Button size="sm" variant="secondary" onClick={room.reconnect}>
                  <RefreshCw size={15} /> Reconectar
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={onExit}>
                Volver al inicio
              </Button>
            </div>
          </div>
        )}

        {!me ? (
          <div className="card p-6 text-center">
            <h2 className="font-hand text-3xl font-bold">Ya no estás en la sala</h2>
            <p className="mt-2 text-sm font-bold text-muted">El anfitrión pudo cerrar la sala o sacarte. Pide un código nuevo.</p>
            <Button className="mt-4" onClick={onExit}>
              Volver al inicio
            </Button>
          </div>
        ) : (
          <>
            <PlayersBar state={state} me={me} />
            {state.stage === "lobby" && <Lobby room={room} state={state} me={me} isHost={isHost} host={host} />}
            {state.stage === "letter" && <LetterStage room={room} state={state} isHost={isHost} host={host} />}
            {state.stage === "writing" && <WritingRound key={`w${state.round.index}`} room={room} state={state} me={me} isHost={isHost} />}
            {state.stage === "review" && <ReviewStage room={room} state={state} isHost={isHost} />}
            {state.stage === "summary" && <SummaryStage room={room} state={state} isHost={isHost} />}
            {state.stage === "final" && <FinalStage room={room} state={state} isHost={isHost} />}
          </>
        )}
      </main>

      <button
        type="button"
        onClick={() => setChatOpen(true)}
        className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+92px)] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-paper shadow-paper transition active:scale-95"
        aria-label={unread > 0 ? `Abrir chat, ${unread} mensajes sin leer` : "Abrir chat de la sala"}
        title="Chat de la sala"
      >
        <MessagesSquare size={22} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-extrabold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {chatOpen && <ChatPanel state={state} myId={room.myId} onSend={room.sendChat} onClose={() => setChatOpen(false)} />}

      {leaveAsk && (
        <Modal title="Salir de la sala" onClose={() => setLeaveAsk(false)}>
          <p className="text-ink-soft">
            {isHost
              ? "Eres el anfitrión: si sales, la sala se cierra para todos. La partida no se guarda."
              : "Puedes volver a entrar con el mismo código si la partida no ha terminado."}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="secondary" size="lg" onClick={() => setLeaveAsk(false)}>
              Cancelar
            </Button>
            <Button
              size="lg"
              onClick={() => {
                setLeaveAsk(false);
                room.leave();
              }}
            >
              Salir
            </Button>
          </div>
          <Button variant="ghost" size="md" full className="mt-2" onClick={() => { room.leave(); onExit(); }}>
            Salir y volver al inicio
          </Button>
        </Modal>
      )}
    </div>
  );
}

function PlayersBar({ state, me }: { state: OnlineState; me: OnlinePlayer }) {
  const submitted = state.round.submissions;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="chip-sm">
        <Hash size={12} /> {state.code}
      </span>
      {state.players.map((p) => {
        const done = state.stage === "writing" && !!submitted[p.id];
        return (
          <span
            key={p.id}
            className={cn("inline-flex max-w-[130px] items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2", done ? "border-good/40 bg-good-soft" : "border-line bg-sheet")}
            title={`${p.name}${p.connected ? "" : " (desconectado)"}${done ? " · respuesta enviada" : ""}`}
          >
            <Avatar name={p.name} color={p.color} size={22} />
            <span className="min-w-0 truncate text-xs font-extrabold">{p.name}</span>
            {p.isHost && <Crown size={12} className="shrink-0 text-warn" />}
            {!p.connected && <WifiOff size={11} className="shrink-0 text-bad" />}
            {done && <Check size={12} className="shrink-0 text-good" />}
            {p.id === me.id && <span className="text-[10px] font-bold text-muted">tú</span>}
          </span>
        );
      })}
    </div>
  );
}

function Lobby({ room, state, me, isHost, host }: CommonProps & { isHost: boolean; host?: OnlinePlayer }) {
  const playable = state.players.filter((p) => p.connected).length >= 2;
  return (
    <>
      <Card className="mb-4 overflow-hidden">
        <div className="flex flex-col items-center gap-1 border-b border-dashed border-line px-4 py-5 text-center">
          <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-muted">Código para unirse</span>
          <CodeBadge code={state.code} />
          <p className="mt-1 max-w-sm text-xs font-bold text-muted">
            En los demás móviles: abren esta misma página → <b>Multijugador en línea</b> → escriben el código.
          </p>
        </div>
        <div className="p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold">Jugadores · {state.players.length}/8</h2>
            {isHost ? (
              <span className="chip-sm">
                <Crown size={12} className="text-warn" /> Tú eres el anfitrión
              </span>
            ) : (
              <span className="chip-sm">Anfitrión: {host?.name ?? "—"}</span>
            )}
          </div>
          <ul className="flex flex-col gap-2">
            {state.players.map((p) => (
              <li key={p.id} className="flex items-center gap-2.5">
                <Avatar name={p.name} color={p.color} size={36} />
                <span className="min-w-0 flex-1 truncate font-bold">
                  {p.name}
                  {p.id === me.id && <span className="ml-1 text-xs font-bold text-muted">(tú)</span>}
                </span>
                {p.isHost ? (
                  <span className="chip-sm">
                    <Crown size={12} className="text-warn" /> Anfitrión
                  </span>
                ) : !p.connected ? (
                  <span className="chip-sm text-bad">Desconectado</span>
                ) : null}
                {isHost && !p.isHost && (
                  <IconButton onClick={() => room.kick(p.id)} aria-label={`Sacar a ${p.name} de la sala`} title="Sacar de la sala">
                    <X size={16} />
                  </IconButton>
                )}
              </li>
            ))}
          </ul>
          {!playable && <p className="mt-3 text-sm font-bold text-warn">Comparte el código: hace falta al menos otra persona para empezar.</p>}
        </div>
      </Card>

      <LobbySettings room={room} state={state} isHost={isHost} />

      {isHost ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-sheet/95 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-extrabold">
                {state.players.length} jugadores · {state.settings.rounds} rondas
              </div>
              <div className="truncate text-muted">
                {state.settings.categories.length} categorías ·{" "}
                {state.settings.timerMode === "none" ? "sin tiempo" : `${state.settings.timerSeconds} s`}
              </div>
            </div>
            <Button size="lg" disabled={!playable} onClick={room.start}>
              <Play size={18} /> Empezar
            </Button>
          </div>
        </div>
      ) : (
        <Card className="flex items-center gap-3 p-4">
          <Loader2 size={20} className="shrink-0 animate-spin text-accent" />
          <div>
            <p className="text-sm font-extrabold">Esperando a que {host?.name ?? "el anfitrión"} empiece…</p>
            <p className="text-xs font-bold text-muted">Mientras tanto, pueden seguir entrando jugadores.</p>
          </div>
        </Card>
      )}
    </>
  );
}

function LobbySettings({ room, state, isHost }: { room: OnlineRoomApi; state: OnlineState; isHost: boolean }) {
  const [openCats, setOpenCats] = useState(false);
  const s = state.settings;
  const toggleCat = (id: string) => {
    const next = s.categories.includes(id) ? s.categories.filter((x) => x !== id) : [...s.categories, id];
    if (next.length) room.updateSettings({ categories: next });
  };

  if (!isHost) {
    return (
      <Card className="p-4">
        <h2 className="text-sm font-extrabold">Ajustes del anfitrión</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="chip-sm">{s.rounds} rondas</span>
          <span className="chip-sm">
            {s.timerMode === "none" ? "Sin tiempo" : `${s.timerSeconds} s`}
          </span>
          <span className="chip-sm">{s.categories.length} categorías</span>
          <span className="chip-sm">Única +{s.pointsUnique}</span>
          <span className="chip-sm">Repetida +{s.pointsRepeated}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {s.categories.map((id) => (
            <span key={id} className="chip-sm">
              {CATEGORY_MAP[id]?.label ?? id}
            </span>
          ))}
        </div>
        <p className="mt-3 text-xs font-bold text-muted">
          El anfitrión elige la letra de cada ronda y puede cerrar la escritura si alguien se queda sin enviar.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <SectionTitle num={1}>Ajustes de la partida</SectionTitle>
      <div className="mt-3">
        <Stepper label="Rondas" value={s.rounds} min={1} max={20} onChange={(v) => room.updateSettings({ rounds: v })} />
      </div>
      <p className="mb-1.5 mt-4 text-sm font-bold">Tiempo</p>
      <Segmented<Settings["timerMode"]>
        value={s.timerMode}
        onChange={(v) => room.updateSettings({ timerMode: v })}
        options={[
          { value: "classic", label: "El primero manda" },
          { value: "fixed", label: "Fijo" },
          { value: "none", label: "Sin tiempo" },
        ]}
      />
      <p className="mt-1.5 text-xs font-bold text-muted">
        {s.timerMode === "classic"
          ? "Todos empiezan a la vez; cuando el primero pulsa Stop, los demás tienen ese mismo tiempo."
          : s.timerMode === "fixed"
            ? "Todos tienen los mismos segundos."
            : "La ronda acaba cuando todos envían o el anfitrión la cierra."}
      </p>
      {s.timerMode !== "none" && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[30, 45, 60, 90, 120].map((sec) => (
            <Chip key={sec} selected={s.timerSeconds === sec} onClick={() => room.updateSettings({ timerSeconds: sec })}>
              {sec} s
            </Chip>
          ))}
        </div>
      )}
      <p className="mb-1.5 mt-4 text-sm font-bold">Letra</p>
      <div className="mb-2 mt-2">
        <Toggle
          checked={s.includeHard}
          onChange={(v) => room.updateSettings({ includeHard: v })}
          label="Letras difíciles"
          description="K · Q · W · X · Y · Z · Ñ"
        />
      </div>
      <Segmented<Settings["letterMode"]>
        value={s.letterMode}
        onChange={(v) => room.updateSettings({ letterMode: v })}
        options={[
          { value: "roulette", label: "Ruleta" },
          { value: "pick", label: "Elijo yo" },
          { value: "both", label: "Ambas" },
        ]}
      />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">Categorías · {s.categories.length}</p>
        <span className="flex flex-wrap gap-1.5">
          <Chip onClick={() => room.updateSettings({ categories: [...DEFAULT_CATEGORIES] })}>Clásico</Chip>
          <Chip onClick={() => room.updateSettings({ categories: [...PRESET_VARIADO] })}>Variado</Chip>
          <Chip onClick={() => room.updateSettings({ categories: CATEGORIES.map((c) => c.id) })}>Todas</Chip>
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {s.categories.map((id) => (
          <Chip key={id} selected onClick={() => toggleCat(id)}>
            {CATEGORY_MAP[id]?.label ?? id} <X size={11} />
          </Chip>
        ))}
      </div>
      <button type="button" className="btn btn-ghost btn-sm mt-2 px-0" onClick={() => setOpenCats((v) => !v)}>
        {openCats ? "Ocultar todas las categorías" : "Añadir o quitar categorías"}
      </button>
      {openCats && (
        <div className="mt-1 max-h-64 overflow-y-auto rounded-xl border border-line bg-paper p-2">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <Chip key={c.id} selected={s.categories.includes(c.id)} onClick={() => toggleCat(c.id)}>
                <c.icon size={13} /> {c.label}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 border-t border-line pt-2">
        <Stepper label="Palabra única" value={s.pointsUnique} min={0} max={50} step={5} onChange={(v) => room.updateSettings({ pointsUnique: v })} format={(v) => `+${v}`} />
        <Stepper label="Palabra repetida" value={s.pointsRepeated} min={0} max={50} step={5} onChange={(v) => room.updateSettings({ pointsRepeated: v })} format={(v) => `+${v}`} />
        <Toggle checked={s.bonusComplete} onChange={(v) => room.updateSettings({ bonusComplete: v })} label="Bono por ronda completa" description={`+${s.bonusPoints} si todo está bien`} />
      </div>
    </Card>
  );
}

function LetterStage({ room, state, isHost, host }: Omit<CommonProps, "me"> & { isHost: boolean; host?: OnlinePlayer }) {
  const { settings, usedLetters } = state;
  const [display, setDisplay] = useState("?");
  const [spinning, setSpinning] = useState(false);
  const [picking, setPicking] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);
  const pool = useMemo(() => {
    const avail = ALPHABET.filter((l) => (settings.includeHard || !HARD_LETTERS.includes(l)) && !usedLetters.includes(l));
    return avail.length ? avail : ALPHABET.slice();
  }, [settings.includeHard, usedLetters]);

  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    const target = pool[Math.floor(Math.random() * pool.length)];
    const start = Math.floor(Math.random() * pool.length);
    const steps = pool.length + ((pool.indexOf(target) - start + pool.length) % pool.length);
    let i = 0;
    const step = () => {
      i += 1;
      setDisplay(pool[(start + i) % pool.length]);
      sounds.tick();
      if (i < steps) {
        timers.current.push(window.setTimeout(step, 40 + 220 * Math.pow(i / steps, 3)));
      } else {
        setSpinning(false);
        timers.current.push(window.setTimeout(() => room.chooseLetter(target), 350));
      }
    };
    step();
  };

  return (
    <Card className="px-5 py-8 text-center">
      <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Ronda {state.round.index + 1} de {settings.rounds}</p>
      {isHost ? (
        <>
          <h2 className="mt-1 font-hand text-[34px] font-bold leading-none">Tú eliges la letra</h2>
          <p className="mt-1 text-sm text-muted">Todos empezarán a escribir a la vez.</p>
          <div className="my-5 flex justify-center">
            <LetterCircle letter={display} size={190} stroke={spinning ? "var(--ink)" : "var(--accent)"} animate={!spinning && display !== "?"} />
          </div>
          <div className="mx-auto flex max-w-sm flex-col gap-2">
            {settings.letterMode !== "pick" && (
              <Button size="lg" full onClick={spin} disabled={spinning}>
                <Repeat size={18} /> {spinning ? "Girando…" : "Girar la ruleta"}
              </Button>
            )}
            {settings.letterMode !== "roulette" && (
              <Button variant="secondary" size="lg" full onClick={() => setPicking(true)} disabled={spinning}>
                Elegir a mano
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="my-4 flex justify-center">
            <LetterCircle letter={display} size={150} stroke="var(--muted)" />
          </div>
          <h2 className="font-hand text-[34px] font-bold leading-none">{host?.name ?? "El anfitrión"} está eligiendo la letra…</h2>
          <p className="mt-2 flex items-center justify-center gap-2 text-sm font-bold text-muted">
            <Loader2 size={15} className="animate-spin" /> Espera un momento, la letra sale en breve.
          </p>
        </>
      )}
      {usedLetters.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Letras usadas</p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {usedLetters.map((l) => (
              <span key={l} className="used-letter">
                {l}
              </span>
            ))}
          </div>
        </div>
      )}
      {picking && (
        <Modal title="Elige la letra" onClose={() => setPicking(false)}>
          <p className="mb-3 text-sm text-muted">Toca una letra para empezar la ronda.</p>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
            {ALPHABET.map((l) => {
              const ok = pool.includes(l);
              return (
                <button key={l} type="button" disabled={!ok} className="letter-cell" onClick={() => room.chooseLetter(l)}>
                  {l}
                </button>
              );
            })}
          </div>
        </Modal>
      )}
    </Card>
  );
}

function WritingRound({ room, state, me, isHost }: CommonProps & { isHost: boolean }) {
  const letter = state.round.letter ?? "";
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [now, setNow] = useState(() => Date.now());
  const startRef = useRef(Date.now());
  const sentRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const closeRef = useRef(room.closeWriting);
  closeRef.current = room.closeWriting;

  const submitted = !!state.round.submissions[me.id];
  const active = state.players.filter((p) => p.connected);
  const done = active.filter((p) => !!state.round.submissions[p.id]);
  const limit = state.round.allowedSeconds;
  const elapsed = (now - startRef.current) / 1000;
  const remaining = limit === null ? null : Math.max(0, limit - elapsed);
  const urgent = remaining !== null && remaining <= 5;
  const color = playerColor(me.color);
  const warned = useRef(-1);

  useEffect(() => {
    sounds.reveal();
    const id = window.setInterval(() => setNow(Date.now()), 120);
    return () => window.clearInterval(id);
  }, []);

  const send = (auto: boolean) => {
    if (sentRef.current) return;
    sentRef.current = true;
    if (auto) sounds.timeUp();
    else {
      sounds.stop();
      vibrate(90);
    }
    room.submit(answersRef.current, (Date.now() - startRef.current) / 1000);
  };

  useEffect(() => {
    if (submitted || sentRef.current || remaining === null) return;
    if (remaining <= 0) send(true);
    const sceil = Math.ceil(remaining);
    if (remaining <= 5 && remaining > 0 && sceil !== warned.current) {
      warned.current = sceil;
      sounds.warn();
      vibrate(25);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, submitted]);

  useEffect(() => {
    if (!isHost || limit === null) return;
    const t = window.setTimeout(() => closeRef.current(), (limit + 10) * 1000);
    return () => window.clearTimeout(t);
  }, [isHost, limit]);

  const firstStop = state.round.firstStop;

  return (
    <>
      <div className="mb-3 flex items-center gap-4">
        <LetterCircle letter={letter} size={92} stroke={urgent ? "var(--accent)" : color} className={urgent ? "anim-pulse" : undefined} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Avatar name={me.name} color={me.color} size={26} />
            <span className="truncate text-lg font-extrabold">{me.name}</span>
          </div>
          <div className="tabnum mt-1 font-hand text-[44px] font-bold leading-none" style={{ color: urgent ? "var(--accent)" : "var(--ink)" }}>
            {remaining === null ? Math.floor(elapsed) : Math.ceil(remaining)}
            <span className="ml-1 text-2xl text-muted">s</span>
          </div>
          <div className={cn("text-xs font-extrabold", urgent ? "anim-blink text-accent" : "text-muted")}>
            {limit === null ? "cronómetro" : urgent ? "¡Date prisa!" : "tiempo restante"}
          </div>
        </div>
      </div>

      {submitted ? (
        <Card className="p-6 text-center">
          <span className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-good-soft text-good">
            <Check size={32} />
          </span>
          <h2 className="font-hand text-[38px] font-bold leading-none">¡Respuesta enviada!</h2>
          <p className="mt-2 text-sm font-bold text-muted">
            Esperando a los demás… {done.length}/{active.length}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {active.map((p) => (
              <span key={p.id} className={cn("chip-sm", state.round.submissions[p.id] && "bg-good-soft text-good")}>
                {state.round.submissions[p.id] ? <Check size={12} /> : <Loader2 size={12} className="animate-spin" />}
                {p.name}
              </span>
            ))}
          </div>
          {isHost && (
            <Button variant="secondary" size="md" className="mt-5" onClick={room.closeWriting}>
              Cerrar la escritura y revisar
            </Button>
          )}
        </Card>
      ) : (
        <>
          <AnswersSheet
            categories={state.settings.categories}
            letter={letter}
            answers={answers}
            onChange={(id, value) => setAnswers((a) => ({ ...a, [id]: value }))}
          />
          <p className="mt-2 px-1 text-xs font-bold text-muted">
            {Object.values(answers).some((v) => v.trim() && !startsWithLetter(v, letter))
              ? `Lo marcado en rojo no empieza con «${letter}» y no sumará.`
              : firstStop
                ? `¡${state.players.find((p) => p.id === firstStop.playerId)?.name ?? "Alguien"} ya pulsó Stop! Ahora tienes ${state.round.allowedSeconds ?? 0} s en total.`
                : "Cuando termines, pulsa ¡STOP! El primero fija el tiempo de los demás."}
          </p>
          {isHost && (
            <div className="mt-2 text-center">
              <button type="button" className="btn btn-ghost btn-sm" onClick={room.closeWriting}>
                Cerrar la escritura ahora
              </button>
            </div>
          )}
          <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper/95 to-transparent px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-8">
            <div className="mx-auto max-w-lg">
              <Button size="xl" full onClick={() => send(false)}>
                <Octagon size={26} fill="currentColor" />
                <span className="font-hand text-[40px] font-bold leading-none">¡STOP!</span>
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function AnswerCell({ d, isHost, onToggle, showDict }: { d?: AnswerDetail; isHost: boolean; onToggle: () => void; showDict: boolean }) {
  if (!d) return <div className="review-cell bg-sheet" />;
  const bg = d.status === "unique" ? "bg-good-soft" : d.status === "repeated" ? "bg-warn-soft" : d.status === "invalid" ? "bg-bad-soft" : "bg-sheet";
  const pill =
    d.status === "unique"
      ? { background: "var(--good)" }
      : d.status === "repeated"
        ? { background: "var(--warn)" }
        : d.status === "invalid"
          ? { background: "var(--bad)" }
          : { background: "var(--line-strong)", color: "var(--ink)" };
  const pillText = d.status === "empty" ? "0" : d.status === "invalid" ? "no" : `+${d.points}`;
  const note = !d.startsWith ? "No empieza con la letra" : d.manual === true ? "Tachada" : d.invalid ? "No vale" : null;
  return (
    <button type="button" onClick={onToggle} disabled={!isHost || !d.present} className={cn("review-cell w-full", bg)} aria-label={`${d.text || "En blanco"}`}>
      <span className={cn("break-words font-write text-[20px] leading-[1.1]", !d.present ? "text-muted" : d.invalid ? "text-bad line-through decoration-2" : "text-ink")}>
        {d.present ? d.text : "—"}
      </span>
      <span className="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 text-xs font-extrabold">
        <span className="tabnum inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[color:var(--paper)]" style={pill}>
          {pillText}
        </span>
        {d.present && !d.invalid && showDict && (
          d.inDict ? (
            <span className="inline-flex items-center gap-0.5 text-good">
              <Check size={12} /> ok
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-warn">
              <CircleHelp size={12} /> revisar
            </span>
          )
        )}
      </span>
      {note && <span className={cn("text-[11px] font-bold leading-tight", d.manual === false ? "text-good" : "text-bad")}>{note}</span>}
    </button>
  );
}

function ReviewStage({ room, state, isHost }: { room: OnlineRoomApi; state: OnlineState; isHost: boolean }) {
  const scores = useMemo(() => onlineScores(state), [state]);
  const cats = state.settings.categories.map((id) => CATEGORY_MAP[id]).filter(Boolean);
  const letter = state.round.letter ?? "";
  const first = state.round.firstStop;
  const active = state.players.filter((p) => p.connected);
  return (
    <>
      <Card className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 p-3">
        <span className="chip-sm">Letra «{letter}»</span>
        {first ? (
          <span className="text-sm font-bold text-ink-soft">
            Primero en pulsar Stop: <b>{state.players.find((p) => p.id === first.playerId)?.name}</b> ({first.elapsed.toFixed(0)} s)
          </span>
        ) : (
          <span className="text-sm font-bold text-muted">Nadie pulsó Stop; ronda cerrada con respuestas enviadas.</span>
        )}
      </Card>
      <p className="mb-2 text-sm font-bold text-muted">
        {isHost ? "Toca una respuesta para tacharla o validarla entre todos." : `${state.players.find((p) => p.isHost)?.name ?? "El anfitrión"} puede tachar las respuestas dudosas.`}
      </p>
      <div className="card overflow-x-auto">
        <div className="grid" style={{ gridTemplateColumns: `minmax(104px, 140px) repeat(${state.players.length}, minmax(128px, 1fr))`, minWidth: 104 + state.players.length * 128 }}>
          <div className="sticky left-0 z-10 bg-sheet p-3 text-[11px] font-extrabold uppercase tracking-wider text-muted">Categoría</div>
          {state.players.map((p) => (
            <div key={p.id} className={cn("flex items-center gap-1.5 p-3", !p.connected && "opacity-60")}>
              <Avatar name={p.name} color={p.color} size={24} />
              <span className="truncate text-xs font-extrabold">{p.name}</span>
            </div>
          ))}
          {cats.map((c) => {
            const Icon = c.icon;
            return (
              <Fragment key={c.id}>
                <div className="sticky left-0 z-10 flex items-center gap-1.5 border-t border-line bg-sheet px-3 py-2.5 text-xs font-extrabold">
                  <Icon size={14} className="shrink-0 text-muted" /> <span className="truncate">{c.short}</span>
                </div>
                {state.players.map((p) => (
                  <AnswerCell
                    key={p.id}
                    d={scores[p.id]?.details[c.id]}
                    isHost={isHost}
                    showDict={state.settings.dictionaryCheck}
                    onToggle={() => {
                      const d = scores[p.id]?.details[c.id];
                      if (!d?.present) return;
                      if (d.invalid) sounds.tap();
                      else sounds.invalid();
                      room.toggleInvalid(p.id, c.id, !d.invalid);
                    }}
                  />
                ))}
              </Fragment>
            );
          })}
        </div>
      </div>
      <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(active.length, 4)}, minmax(0, 1fr))` }}>
        {active.map((p) => (
          <div key={p.id} className="card p-2 text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] font-extrabold text-muted">
              <Avatar name={p.name} color={p.color} size={18} /> <span className="truncate">{p.name}</span>
            </div>
            <div className="tabnum font-hand text-[32px] font-bold leading-none" style={{ color: playerColor(p.color) }}>
              +{scores[p.id]?.total ?? 0}
            </div>
          </div>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper/95 to-transparent px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-8">
        <div className="mx-auto max-w-lg">
          {isHost ? (
            <Button variant="good" size="xl" full onClick={room.confirm}>
              <Check size={24} /> Confirmar puntos
            </Button>
          ) : (
            <div className="card flex items-center justify-center gap-2 p-3 text-sm font-bold text-muted">
              <Loader2 size={16} className="animate-spin" /> Esperando a que el anfitrión confirme…
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function SummaryStage({ room, state, isHost }: { room: OnlineRoomApi; state: OnlineState; isHost: boolean }) {
  const last = state.history[state.history.length - 1];
  const totals = onlineTotals(state);
  if (!last) return null;
  const ranked = [...state.players].sort((a, b) => (last.scores[b.id]?.total ?? 0) - (last.scores[a.id]?.total ?? 0));
  const best = Math.max(...state.players.map((p) => last.scores[p.id]?.total ?? 0));
  const leader = [...state.players].sort((a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0))[0];
  const isLast = state.round.index + 1 >= state.settings.rounds;
  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <LetterCircle letter={last.letter} size={74} animate />
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Ronda {last.index + 1} de {state.settings.rounds}</p>
          <h2 className="font-hand text-[30px] font-bold leading-none">
            {best > 0 ? <>Gana la ronda <span style={{ color: playerColor(ranked[0].color) }}>{ranked[0].name}</span></> : "Nadie sumó puntos"}
          </h2>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {ranked.map((p, i) => {
          const s = last.scores[p.id];
          return (
            <li key={p.id} className={cn("card flex items-center gap-3 p-3.5", s?.total === best && best > 0 && "border-good/50")} style={{ animation: `rise .35s ease-out ${i * 0.05}s both` }}>
              <Avatar name={p.name} color={p.color} size={38} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-extrabold">{p.name}</div>
                <div className="tabnum text-xs font-bold text-muted">
                  {s?.unique ?? 0} únicas · {s?.repeated ?? 0} repetidas · {s?.empty ?? 0} vacías
                  {s?.invalid ? ` · ${s.invalid} tachadas` : ""}
                </div>
              </div>
              <div className="text-right">
                <div className="tabnum font-hand text-[34px] font-bold leading-none" style={{ color: playerColor(p.color) }}>
                  +{s?.total ?? 0}
                </div>
                <div className="tabnum text-[11px] font-bold text-muted">total {totals[p.id] ?? 0}</div>
              </div>
            </li>
          );
        })}
      </ul>
      {leader && (
        <Card className="mt-3 flex items-center justify-between p-3 text-sm">
          <span className="font-bold text-muted">Líder de la partida</span>
          <span className="inline-flex items-center gap-1.5 font-extrabold">
            <Crown size={15} className="text-warn" /> {leader.name} · {totals[leader.id] ?? 0} pts
          </span>
        </Card>
      )}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper/95 to-transparent px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-8">
        <div className="mx-auto max-w-lg">
          {isHost ? (
            <Button size="xl" full onClick={room.next}>
              {isLast ? "Ver resultados finales" : `Ronda ${state.round.index + 2} · otra letra`} <ArrowRight size={20} />
            </Button>
          ) : (
            <div className="card flex items-center justify-center gap-2 p-3 text-sm font-bold text-muted">
              <Loader2 size={16} className="animate-spin" /> Esperando al anfitrión…
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function FinalStage({ room, state, isHost }: { room: OnlineRoomApi; state: OnlineState; isHost: boolean }) {
  const totals = onlineTotals(state);
  const ranked = [...state.players].sort((a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0));
  const best = totals[ranked[0]?.id ?? ""] ?? 0;
  const winners = ranked.filter((p) => (totals[p.id] ?? 0) === best);
  const host = state.players.find((p) => p.isHost);
  useEffect(() => {
    sounds.fanfare();
    vibrate([60, 40, 60, 40, 120]);
  }, []);
  return (
    <>
      <Confetti />
      <div className="mb-5 text-center">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-muted">Sala {state.code} · fin de la partida</p>
        <h1 className="anim-rise mt-1 font-hand text-[46px] font-bold leading-none">
          {winners.length > 1 ? (
            "¡Empate!"
          ) : (
            <>
              ¡Gana <span style={{ color: playerColor(winners[0].color) }}>{winners[0].name}</span>!
            </>
          )}
        </h1>
        <p className="mt-1 text-ink-soft">{best} puntos</p>
      </div>
      <ul className="flex flex-col gap-2">
        {ranked.map((p, i) => (
          <li key={p.id} className={cn("card flex items-center gap-3 p-3.5", i === 0 && "border-good/50 bg-good-soft/40")}>
            <span className="tabnum w-5 font-extrabold text-muted">{i + 1}</span>
            <Avatar name={p.name} color={p.color} size={40} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 truncate font-extrabold">
                {p.name} {i === 0 && <Crown size={15} className="text-warn" />}
              </div>
              <div className="text-xs font-bold text-muted">{p.connected ? "conectado" : "desconectado"}</div>
            </div>
            <span className="tabnum font-hand text-[34px] font-bold leading-none">{totals[p.id] ?? 0}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-col gap-2">
        {isHost ? (
          <Button size="lg" full onClick={room.rematch}>
            <RotateCcw size={18} /> Revancha con los mismos jugadores
          </Button>
        ) : (
          <Card className="flex items-center justify-center gap-2 p-3 text-sm font-bold text-muted">
            <Loader2 size={15} className="animate-spin" /> {host?.name ?? "El anfitrión"} puede pedir la revancha
          </Card>
        )}
        <Button variant="secondary" size="lg" full onClick={room.leave}>
          <DoorOpen size={17} /> Salir de la sala
        </Button>
      </div>
    </>
  );
}
