import { Fragment, useMemo, useState } from "react";
import { Check, CircleHelp, Hand, Menu, X } from "lucide-react";
import type { AnswerDetail, Game } from "@/game/types";
import { CATEGORY_MAP } from "@/game/categories";
import { evaluateRound } from "@/game/scoring";
import { sounds } from "@/audio/sounds";
import { cn } from "@/utils/cn";
import { Avatar, Button, IconButton, TopBar, playerColor } from "@/components/ui";
import { GameMenu } from "@/components/GameMenu";

interface Props {
  game: Game;
  onToggle: (playerId: string, categoryId: string, invalid: boolean) => void;
  onConfirm: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function ReviewScreen({ game, onToggle, onConfirm, onRestart, onExit }: Props) {
  const { round, settings, players } = game;
  const scores = useMemo(() => evaluateRound(round, game), [round, game]);
  const cats = settings.categories.map((id) => CATEGORY_MAP[id]).filter(Boolean);
  const letter = round.letter ?? "";
  const penalty = settings.penaltyInvalid ? settings.penaltyPoints : 0;
  const [menuOpen, setMenuOpen] = useState(false);

  const stoppers = players
    .map((p) => ({ p, e: round.entries[p.id] }))
    .filter((x) => x.e?.stopped)
    .sort((a, b) => (a.e?.elapsed ?? 0) - (b.e?.elapsed ?? 0));
  const total = (pid: string) => scores[pid]?.total ?? 0;
  const best = Math.max(...players.map((p) => total(p.id)));

  return (
    <div className="min-h-dvh bg-paper pb-32 font-ui text-ink">
      <TopBar
        title={`Revisión · Ronda ${round.index + 1}`}
        subtitle={`Letra «${letter}» · toca una palabra para tacharla o validarla`}
        right={
          <IconButton onClick={() => setMenuOpen(true)} aria-label="Menú de pausa">
            <Menu size={20} />
          </IconButton>
        }
      />
      <main className="mx-auto max-w-4xl px-4 pt-4">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="chip-sm bg-good-soft text-good">Única +{settings.pointsUnique}</span>
          <span className="chip-sm bg-warn-soft text-warn">Repetida +{settings.pointsRepeated}</span>
          <span className="chip-sm">Vacía 0</span>
          <span className="chip-sm">Inválida {penalty ? `−${penalty}` : "0"}</span>
          {settings.bonusComplete && <span className="chip-sm">Bono completo +{settings.bonusPoints}</span>}
        </div>
        {stoppers.length > 0 ? (
          <p className="mb-3 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-soft">
            <Hand size={15} className="text-accent" />
            <span>
              Dijeron «¡Stop!»: {stoppers.map((x, i) => (
                <span key={x.p.id}>
                  {i > 0 && ", "}
                  <b style={{ color: playerColor(x.p.color) }}>{x.p.name}</b> ({(x.e?.elapsed ?? 0).toFixed(0)} s)
                </span>
              ))}
            </span>
          </p>
        ) : (
          <p className="mb-3 text-sm text-ink-soft">Se acabó el tiempo antes de que alguien dijera «¡Stop!».</p>
        )}

        <div className="card overflow-x-auto">
          <div
            className="grid"
            style={{ gridTemplateColumns: `minmax(112px, 150px) repeat(${players.length}, minmax(136px, 1fr))`, minWidth: 112 + players.length * 136 }}
          >
            <div className="sticky left-0 z-10 bg-sheet p-3 text-[11px] font-extrabold uppercase tracking-wider text-muted">Letra «{letter}»</div>
            {players.map((p) => (
              <div key={p.id} className="flex items-center gap-2 p-3">
                <Avatar name={p.name} color={p.color} size={30} />
                <span className="truncate text-sm font-extrabold">{p.name}</span>
              </div>
            ))}
            {cats.map((c) => {
              const Icon = c.icon;
              return (
                <Fragment key={c.id}>
                  <div className="sticky left-0 z-10 flex items-center gap-1.5 border-t border-line bg-sheet px-3 py-3 text-[13px] font-extrabold leading-tight">
                    <Icon size={16} className="shrink-0 text-muted" />
                    <span>{c.short}</span>
                  </div>
                  {players.map((p) => (
                    <AnswerCell
                      key={p.id}
                      d={scores[p.id]?.details[c.id]}
                      showDict={settings.dictionaryCheck}
                      penalty={penalty}
                      onToggle={() => {
                        const d = scores[p.id]?.details[c.id];
                        if (!d || !d.present) return;
                        if (d.invalid) sounds.tap();
                        else sounds.invalid();
                        onToggle(p.id, c.id, !d.invalid);
                      }}
                    />
                  ))}
                </Fragment>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(players.length, 4)}, minmax(0, 1fr))` }}>
          {players.map((p) => {
            const s = scores[p.id];
            const top = (s?.total ?? 0) === best && best > 0;
            return (
              <div key={p.id} className={cn("card p-3 text-center", top && "border-good/50")}>
                <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-muted">
                  <Avatar name={p.name} color={p.color} size={20} /> <span className="truncate">{p.name}</span>
                </div>
                <div className="tabnum font-hand text-[40px] font-bold leading-none" style={{ color: playerColor(p.color) }}>
                  +{s?.total ?? 0}
                </div>
                <div className="tabnum text-[11px] font-bold text-muted">
                  {s?.unique ?? 0} únicas · {s?.repeated ?? 0} repetidas{s?.bonus ? ` · bono +${s.bonus}` : ""}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper/95 to-transparent px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-8">
        <div className="mx-auto max-w-lg">
          <Button variant="good" size="xl" full onClick={onConfirm}>
            <Check size={24} /> Confirmar puntos
          </Button>
        </div>
      </div>

      {menuOpen && <GameMenu roundLabel="esta ronda" canRestart onClose={() => setMenuOpen(false)} onRestart={onRestart} onExit={onExit} />}
    </div>
  );
}

function AnswerCell({ d, showDict, penalty, onToggle }: { d: AnswerDetail | undefined; showDict: boolean; penalty: number; onToggle: () => void }) {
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
  const pillText = d.status === "invalid" ? (penalty ? `−${penalty}` : "0") : d.status === "empty" ? "0" : `+${d.points}`;
  const note = !d.startsWith
    ? { text: "No empieza con la letra", bad: true }
    : d.manual === true
      ? { text: "Tachada por el grupo", bad: true }
      : d.manual === false
        ? { text: "Validada por el grupo", bad: false }
        : d.invalid
          ? { text: "No está en el diccionario", bad: true }
          : null;

  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn("review-cell", bg)}
      aria-label={`${d.text || "En blanco"}. ${d.invalid ? "Tocar para validar" : d.present ? "Tocar para tachar" : ""}`}
    >
      <span className={cn("break-words font-write text-[21px] leading-[1.1]", !d.present ? "text-muted" : d.invalid ? "text-bad line-through decoration-2" : "text-ink")}>
        {d.present ? d.text : "—"}
      </span>
      <span className="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 text-xs font-extrabold">
        <span className="tabnum inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[color:var(--paper)]" style={pill}>
          {d.status === "invalid" && <X size={12} />}
          {pillText}
        </span>
        {d.present && !d.invalid && showDict && (
          d.inDict ? (
            <span className="inline-flex items-center gap-0.5 text-good">
              <Check size={13} /> verificada
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-warn">
              <CircleHelp size={13} /> revisar
            </span>
          )
        )}
      </span>
      {note && <span className={cn("text-[11px] font-bold leading-tight", note.bad ? "text-bad" : "text-good")}>{note.text}</span>}
    </button>
  );
}
