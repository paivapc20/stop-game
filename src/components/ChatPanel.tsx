import { useEffect, useRef, useState } from "react";
import { MessagesSquare, Send } from "lucide-react";
import type { OnlineState } from "@/online/types";
import { cn } from "@/utils/cn";
import { Modal, playerColor } from "./ui";

const QUICK = ["¡Suerte!", "¡Vamos!", "Jaja", "Casi…", "GG", "¿Revancha?"];

/** Chat de la sala: los mensajes viajan con la conexión entre dispositivos y los guarda el anfitrión. */
export function ChatPanel({ state, myId, onSend, onClose }: { state: OnlineState; myId: string; onSend: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const msgs = state.chat;

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length]);

  const send = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    onSend(t);
    setText("");
  };

  return (
    <Modal title="Chat de la sala" onClose={onClose}>
      <div ref={listRef} className="-mx-1 flex max-h-[46vh] min-h-40 flex-col gap-2.5 overflow-y-auto px-1 py-1" aria-live="polite">
        {msgs.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <MessagesSquare size={30} className="text-muted" />
            <p className="text-sm font-bold text-muted">Aún no hay mensajes. ¡Saluda al grupo!</p>
          </div>
        ) : (
          msgs.map((m) => {
            const mine = m.playerId === myId;
            const time = new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            return (
              <div key={m.id} className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
                {!mine && (
                  <span className="mb-0.5 px-1.5 text-[11px] font-extrabold" style={{ color: playerColor(m.color) }}>
                    {m.name}
                  </span>
                )}
                <span
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-sm font-bold",
                    mine ? "rounded-br-md bg-accent text-white" : "rounded-bl-md border border-line bg-paper text-ink",
                  )}
                >
                  {m.text}
                  <span className={cn("ml-2 align-baseline text-[10px] font-bold", mine ? "text-white/70" : "text-muted")}>{time}</span>
                </span>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button key={q} type="button" className="chip-sm border border-line bg-sheet" onClick={() => send(q)}>
            {q}
          </button>
        ))}
      </div>

      <form
        className="mt-2 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <input
          className="input flex-1"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={200}
          placeholder="Escribe un mensaje…"
          autoComplete="off"
          aria-label="Mensaje para la sala"
        />
        <button type="submit" className="btn btn-primary h-11 w-11 shrink-0 rounded-xl p-0" disabled={!text.trim()} aria-label="Enviar mensaje">
          <Send size={18} />
        </button>
      </form>
    </Modal>
  );
}
