import { ArrowLeft, LayoutGrid, ListChecks, Play, Trash2, Trophy, UserPlus, Users } from "lucide-react";
import type { CSSProperties } from "react";
import type { LetterMode, Player, Settings, ThemePref, TimerMode, UnknownPolicy } from "@/game/types";
import { MAX_PLAYERS, PLAYER_COLORS } from "@/game/types";
import { CATEGORIES, DEFAULT_CATEGORIES, GROUPS, PRESET_TODAS, PRESET_VARIADO } from "@/game/categories";
import { HARD_LETTERS, uid } from "@/game/letters";
import { Button, Card, Chip, IconButton, LetterCircle, SectionTitle, Segmented, Stepper, Toggle, TopBar } from "@/components/ui";

interface Props {
  settings: Settings;
  players: Player[];
  onSettings: (s: Settings) => void;
  onPlayers: (p: Player[]) => void;
  onStart: () => void;
  onBack: () => void;
}

const TIMER_LABEL: Record<TimerMode, string> = {
  none: "Sin tiempo: escribe con calma.",
  classic: "Clásico: cuando el primero dice «¡Stop!», el tiempo que usó marca el límite para los demás.",
  fixed: "Fijo: cada jugador tiene los mismos segundos.",
};
const SECONDS = [30, 45, 60, 90, 120];
const ROUND_QUICK = [3, 5, 8, 10];

export function SetupScreen({ settings, players, onSettings, onPlayers, onStart, onBack }: Props) {
  const set = (patch: Partial<Settings>) => onSettings({ ...settings, ...patch });

  const updatePlayer = (i: number, patch: Partial<Player>) => onPlayers(players.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const addPlayer = () => {
    if (players.length >= MAX_PLAYERS) return;
    const used = players.map((p) => p.color);
    const free = PLAYER_COLORS.findIndex((_, i) => !used.includes(i));
    onPlayers([...players, { id: uid(), name: `Jugador ${players.length + 1}`, color: free < 0 ? players.length % PLAYER_COLORS.length : free }]);
  };
  const removePlayer = (i: number) => {
    if (players.length <= 1) return;
    onPlayers(players.filter((_, idx) => idx !== i));
  };
  const cycleColor = (i: number) => {
    const used = players.filter((_, idx) => idx !== i).map((p) => p.color);
    let next = (players[i].color + 1) % PLAYER_COLORS.length;
    while (used.includes(next) && used.length < PLAYER_COLORS.length) next = (next + 1) % PLAYER_COLORS.length;
    updatePlayer(i, { color: next });
  };

  const selected = settings.categories;
  const toggleCat = (id: string) => {
    if (selected.includes(id)) {
      if (selected.length <= 1) return;
      set({ categories: selected.filter((c) => c !== id) });
    } else {
      set({ categories: CATEGORIES.map((c) => c.id).filter((c) => c === id || selected.includes(c)) });
    }
  };
  const previewCats = CATEGORIES.filter((c) => selected.includes(c.id));

  return (
    <div className="min-h-dvh bg-paper pb-28 font-ui text-ink">
      <TopBar
        title="Nueva partida"
        subtitle="Configura la partida a tu manera"
        left={
          <IconButton onClick={onBack} aria-label="Volver al inicio">
            <ArrowLeft size={20} />
          </IconButton>
        }
      />

      <div className="mx-auto grid max-w-5xl gap-5 px-4 pt-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex flex-col gap-4">
          {/* 1 · Jugadores */}
          <Card className="p-4 sm:p-5">
            <SectionTitle num={1}>
              <Users size={18} className="text-muted" /> Jugadores
            </SectionTitle>
            <p className="mb-3 mt-1 text-sm text-muted">Toca el color para cambiarlo. Con 1 jugador es práctica libre.</p>
            <ul className="flex flex-col gap-2">
              {players.map((p, i) => (
                <li key={p.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => cycleColor(i)}
                    className="avatar text-sm"
                    style={{ "--c": PLAYER_COLORS[p.color % PLAYER_COLORS.length].hex, width: 44, height: 44 } as CSSProperties}
                    aria-label={`Cambiar color de ${p.name || `Jugador ${i + 1}`}`}
                    title="Cambiar color"
                  >
                    {(p.name.trim()[0] || String(i + 1)).toUpperCase()}
                  </button>
                  <input
                    className="input flex-1"
                    value={p.name}
                    maxLength={14}
                    placeholder={`Jugador ${i + 1}`}
                    aria-label={`Nombre del jugador ${i + 1}`}
                    onChange={(e) => updatePlayer(i, { name: e.target.value })}
                  />
                  <IconButton onClick={() => removePlayer(i)} disabled={players.length <= 1} aria-label="Quitar jugador" title="Quitar jugador">
                    <Trash2 size={18} />
                  </IconButton>
                </li>
              ))}
            </ul>
            {players.length < MAX_PLAYERS && (
              <Button variant="secondary" size="sm" className="mt-3" onClick={addPlayer}>
                <UserPlus size={15} /> Añadir jugador
              </Button>
            )}
          </Card>

          {/* 2 · Rondas */}
          <Card className="p-4 sm:p-5">
            <SectionTitle num={2}>
              <ListChecks size={18} className="text-muted" /> Rondas y elección de letra
            </SectionTitle>
            <div className="mt-3">
              <Stepper label="Número de rondas" value={settings.rounds} min={1} max={20} onChange={(v) => set({ rounds: v })} />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ROUND_QUICK.map((n) => (
                  <Chip key={n} selected={settings.rounds === n} onClick={() => set({ rounds: n })}>
                    {n} rondas
                  </Chip>
                ))}
              </div>
            </div>
            <p className="mb-2 mt-4 text-sm font-bold">¿Cómo se elige la letra?</p>
            <Segmented<LetterMode>
              value={settings.letterMode}
              onChange={(v) => set({ letterMode: v })}
              options={[
                { value: "roulette", label: "Ruleta" },
                { value: "pick", label: "La eligen" },
                { value: "both", label: "Ambas" },
              ]}
            />
            <p className="mt-2 text-sm text-muted">En cada ronda le toca elegir a un jugador distinto.</p>
          </Card>

          {/* 3 · Categorías */}
          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle num={3}>
                <LayoutGrid size={18} className="text-muted" /> Categorías
              </SectionTitle>
              <span className="chip-sm">{selected.length} elegidas</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Chip onClick={() => set({ categories: [...DEFAULT_CATEGORIES] })}>Clásico</Chip>
              <Chip onClick={() => set({ categories: [...PRESET_VARIADO] })}>Variado</Chip>
              <Chip onClick={() => set({ categories: [...PRESET_TODAS] })}>Todas</Chip>
            </div>
            {GROUPS.map((g) => (
              <div key={g} className="mt-4">
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">{g}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CATEGORIES.filter((c) => c.group === g).map((c) => {
                    const Icon = c.icon;
                    return (
                      <Chip key={c.id} selected={selected.includes(c.id)} onClick={() => toggleCat(c.id)}>
                        <Icon size={15} className="shrink-0" />
                        <span className="leading-tight">{c.label}</span>
                      </Chip>
                    );
                  })}
                </div>
              </div>
            ))}
            {selected.length === 1 && <p className="mt-3 text-sm font-bold text-warn">Añade más categorías para hacerlo más divertido.</p>}
          </Card>

          {/* 4 · Letras y tiempo */}
          <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <LetterCircle letter="A" size={44} />
              <h2 className="text-[15px] font-extrabold">Letras y tiempo</h2>
            </div>
            <div className="mt-2">
              <Toggle
                checked={settings.includeHard}
                onChange={(v) => set({ includeHard: v })}
                label="Incluir letras difíciles"
                description={HARD_LETTERS.join(" · ")}
              />
            </div>
            <p className="mb-2 mt-4 text-sm font-bold">Modo de tiempo</p>
            <Segmented<TimerMode>
              value={settings.timerMode}
              onChange={(v) => set({ timerMode: v })}
              options={[
                { value: "classic", label: "Clásico" },
                { value: "fixed", label: "Fijo" },
                { value: "none", label: "Sin tiempo" },
              ]}
            />
            <p className="mt-2 text-sm text-muted">{TIMER_LABEL[settings.timerMode]}</p>
            {settings.timerMode !== "none" && (
              <div className="mt-3">
                <p className="mb-2 text-sm font-bold">Segundos por turno</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {SECONDS.map((s) => (
                    <button key={s} type="button" onClick={() => set({ timerSeconds: s })} className={`chip justify-center py-2.5 ${settings.timerSeconds === s ? "is-on" : ""}`}>
                      {s} s
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* 5 · Puntuación */}
          <Card className="p-4 sm:p-5">
            <SectionTitle num={5}>
              <Trophy size={18} className="text-muted" /> Puntuación
            </SectionTitle>
            <div className="mt-3 flex flex-col gap-1">
              <Stepper label="Palabra única" hint="Nadie más la escribió" value={settings.pointsUnique} min={0} max={100} step={5} onChange={(v) => set({ pointsUnique: v })} format={(v) => `+${v}`} />
              <Stepper label="Palabra repetida" hint="Coincidió con otro jugador" value={settings.pointsRepeated} min={0} max={100} step={5} onChange={(v) => set({ pointsRepeated: v })} format={(v) => `+${v}`} />
            </div>
            <div className="mt-2 border-t border-line pt-2">
              <Toggle checked={settings.bonusComplete} onChange={(v) => set({ bonusComplete: v })} label="Bono por ronda completa" description="Todas las categorías con respuesta válida" />
              {settings.bonusComplete && (
                <Stepper label="Puntos del bono" value={settings.bonusPoints} min={5} max={100} step={5} onChange={(v) => set({ bonusPoints: v })} format={(v) => `+${v}`} />
              )}
              <Toggle checked={settings.penaltyInvalid} onChange={(v) => set({ penaltyInvalid: v })} label="Penalizar palabras inválidas" description="Las que no valen o no empiezan con la letra" />
              {settings.penaltyInvalid && (
                <Stepper label="Puntos que se restan" value={settings.penaltyPoints} min={1} max={20} onChange={(v) => set({ penaltyPoints: v })} format={(v) => `−${v}`} />
              )}
            </div>
            <div className="mt-2 border-t border-line pt-2">
              <Toggle
                checked={settings.dictionaryCheck}
                onChange={(v) => set({ dictionaryCheck: v })}
                label="Revisión con diccionario"
                description="Marca las conocidas y señala las que hay que revisar entre todos"
              />
              {settings.dictionaryCheck && (
                <div className="mt-2">
                  <p className="mb-1.5 text-sm font-bold">Si una palabra no está en el diccionario…</p>
                  <Segmented<UnknownPolicy>
                    value={settings.unknownPolicy}
                    onChange={(v) => set({ unknownPolicy: v })}
                    options={[
                      { value: "valid", label: "Cuenta" },
                      { value: "invalid", label: "No cuenta" },
                    ]}
                  />
                </div>
              )}
            </div>
          </Card>

          {/* 6 · Apariencia */}
          <Card className="p-4 sm:p-5">
            <SectionTitle num={6}>Apariencia y sonido</SectionTitle>
            <div className="mt-3">
              <p className="mb-2 text-sm font-bold">Tema</p>
              <Segmented<ThemePref>
                value={settings.theme}
                onChange={(v) => set({ theme: v })}
                options={[
                  { value: "system", label: "Sistema" },
                  { value: "light", label: "Claro" },
                  { value: "dark", label: "Oscuro" },
                ]}
              />
              <p className="mt-1.5 text-xs font-bold text-muted">
                {settings.theme === "system"
                  ? "Sigue el modo del móvil o del ordenador: si lo cambias, la app cambia con él."
                  : settings.theme === "light"
                    ? "Papel crema y tinta oscura, fijo en todos los dispositivos."
                    : "Fondo oscuro, fijo en todos los dispositivos."}
              </p>
            </div>
            <div className="mt-2">
              <Toggle checked={settings.sound} onChange={(v) => set({ sound: v })} label="Sonidos" description="Ruleta, cuenta atrás y «¡Stop!»" />
              <Toggle checked={settings.vibrate} onChange={(v) => set({ vibrate: v })} label="Vibración" description="En los móviles que la permiten" />
            </div>
          </Card>
        </div>

        {/* Vista previa de la hoja */}
        <aside className="hidden lg:sticky lg:top-20 lg:block">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">Así será tu hoja</p>
          <div className="sheet">
            <div className="flex items-center gap-3 px-4 pb-1 pt-4">
              <LetterCircle letter="A" size={54} />
              <div className="min-w-0">
                <div className="text-sm font-extrabold">
                  {players.length} {players.length === 1 ? "jugador" : "jugadores"} · {settings.rounds} {settings.rounds === 1 ? "ronda" : "rondas"}
                </div>
                <div className="truncate text-xs font-bold text-muted">
                  {settings.timerMode === "none" ? "Sin tiempo" : settings.timerMode === "fixed" ? `${settings.timerSeconds} s cada uno` : `Clásico · máx. ${settings.timerSeconds} s`}
                </div>
              </div>
            </div>
            <div className="sheet-ruled max-h-[380px] overflow-hidden">
              {previewCats.slice(0, 9).map((c) => (
                <div key={c.id} className="flex h-12 items-center">
                  <div className="w-[112px] truncate pl-3 pr-2 text-[12px] font-extrabold text-ink-soft">{c.short}</div>
                  <div className="min-w-0 flex-1 truncate px-3 font-write text-xl text-muted">{c.label} con A…</div>
                </div>
              ))}
            </div>
            {previewCats.length > 9 && <p className="px-4 py-2 text-xs font-bold text-muted">+ {previewCats.length - 9} categorías más</p>}
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-sheet/95 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="min-w-0 flex-1 text-sm">
            <div className="font-extrabold">
              {players.length} {players.length === 1 ? "jugador" : "jugadores"} · {settings.rounds} {settings.rounds === 1 ? "ronda" : "rondas"}
            </div>
            <div className="truncate text-muted">
              {selected.length} categorías · {settings.timerMode === "none" ? "sin tiempo" : settings.timerMode === "fixed" ? `${settings.timerSeconds} s` : `clásico ${settings.timerSeconds} s`}
            </div>
          </div>
          <Button size="lg" onClick={onStart}>
            <Play size={18} /> ¡Empezar!
          </Button>
        </div>
      </div>
    </div>
  );
}
