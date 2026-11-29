import { useEffect, useState } from "react";
import { ArrowRight, Download, Info, LayoutGrid, Medal, Moon, RotateCcw, Share, Smartphone, Sun, SunMoon, Timer, Users, Volume2, VolumeX, Wifi } from "lucide-react";
import { ThemePicker } from "@/components/ThemePicker";
import { APP_VERSION } from "@/version";
import heroImg from "@/assets/hero.jpg";
import type { Game, Records, Settings, ThemePref } from "@/game/types";
import { CATEGORIES } from "@/game/categories";
import { resolveTheme } from "@/hooks";
import { Avatar, Button, Card, IconButton, playerColor } from "@/components/ui";

interface Props {
  game: Game | null;
  settings: Settings;
  records: Records;
  canInstall: boolean;
  isIOS: boolean;
  standalone: boolean;
  onNew: () => void;
  onOnline: () => void;
  onContinue: () => void;
  onRules: () => void;
  onToggleSound: () => void;
  onTheme: (pref: ThemePref) => void;
  onInstall: () => void;
}

const LETTERS = ["A", "M", "P", "S", "T", "R", "B", "C"];
const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;
// Colores fijos de la ilustración (no dependen del tema).
const HERO_INK = "#24303d";
const HERO_SOFT = "#4a5563";
const HERO_MUTED = "#7b7162";
const THEME_LABEL: Record<ThemePref, string> = { system: "Sistema", light: "Claro", dark: "Oscuro" };

export function HomeScreen({ game, settings, records, canInstall, isIOS, standalone, onNew, onOnline, onContinue, onRules, onToggleSound, onTheme, onInstall }: Props) {
  const [li, setLi] = useState(0);
  const [themeOpen, setThemeOpen] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setLi((i) => (i + 1) % LETTERS.length), 2200);
    return () => window.clearInterval(id);
  }, []);

  const canContinue = !!game && game.stage !== "final";
  const theme = resolveTheme(settings.theme);
  const ThemeIcon = settings.theme === "system" ? SunMoon : theme === "dark" ? Moon : Sun;
  const top = Object.entries(records.players)
    .filter(([, r]) => r.wins > 0)
    .sort((a, b) => b[1].wins - a[1].wins || b[1].points - a[1].points)
    .slice(0, 4);

  return (
    <div className="min-h-dvh bg-paper font-ui text-ink">
      <div className="mx-auto flex max-w-[420px] items-center justify-between px-4 pb-2 pt-4">
        <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-muted">El juego de la letra</span>
        <div className="flex gap-0.5">
          <IconButton onClick={onToggleSound} aria-label={settings.sound ? "Silenciar" : "Activar sonido"} title="Sonido">
            {settings.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </IconButton>
          <button
            type="button"
            onClick={() => setThemeOpen(true)}
            className="chip"
            aria-haspopup="dialog"
            title="Cambiar el aspecto de la app"
          >
            <ThemeIcon size={15} />
            <span>Tema: {THEME_LABEL[settings.theme]}</span>
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-[420px] px-4 pb-12">
        <section
          className="relative w-full overflow-hidden rounded-[28px] border border-line bg-sheet shadow-paper"
          style={{ aspectRatio: "4 / 5" }}
          aria-label="¡Stop! El juego de la letra"
        >
          <img src={heroImg} alt="" className="absolute inset-0 h-full w-full select-none object-cover" draggable={false} />
          <div
            className="absolute left-[62.2%] top-[25.3%] flex aspect-square w-[16.5%] -translate-x-1/2 -translate-y-1/2 items-center justify-center font-hand font-bold leading-none"
            style={{ rotate: "-6deg", color: HERO_INK }}
          >
            <span key={li} className="anim-pop text-[clamp(34px,12vw,50px)]">
              {LETTERS[li]}
            </span>
          </div>
          <div className="absolute left-[12%] right-[12%] top-[40%]">
            <h1 className="font-hand text-[clamp(68px,24vw,104px)] font-bold leading-[0.88]" style={{ color: HERO_INK }}>
              ¡Stop!
            </h1>
            <p className="mt-1 text-[16px] font-extrabold" style={{ color: HERO_SOFT }}>
              El juego de la letra
            </p>
            <p className="text-[13px] font-bold" style={{ color: HERO_MUTED }}>
              Basta · Tutti Frutti · Mercadito
            </p>
          </div>
          <div className="absolute inset-x-[12%] bottom-[6%] flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold" style={{ color: HERO_INK }}>
            {[
              ["Ruleta de letras", "#d6452c"],
              ["Cronómetro", "#2f6fdc"],
              ["Puntos automáticos", "#2e9e5b"],
            ].map(([label, dot]) => (
              <span key={label} className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-[#fffaf0]/80 px-2 py-1 backdrop-blur-[1px]">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: dot }} />
                {label}
              </span>
            ))}
          </div>
        </section>

        <div className="mt-4 flex flex-col gap-2.5">
          <button type="button" onClick={onNew} className="card flex w-full items-center gap-3 p-3.5 text-left transition active:scale-[0.99]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Users size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="font-extrabold">Un solo dispositivo</span>
                <span className="chip-sm">1–8 jugadores</span>
              </span>
              <span className="block text-xs font-bold text-muted">Pasa el móvil en cada turno. Clásico y sin conexión.</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-muted" />
          </button>

          <button type="button" onClick={onOnline} className="card flex w-full items-center gap-3 border-ink/20 p-3.5 text-left transition active:scale-[0.99]" style={{ background: "#24303d", color: "#f6efe0", borderColor: "#24303d" }}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <Wifi size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="font-extrabold">Cada uno en su móvil</span>
                <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">Nuevo</span>
              </span>
              <span className="block text-xs font-bold opacity-75">Sala con código · 2–8 jugadores · en tiempo real</span>
            </span>
            <ArrowRight size={18} className="shrink-0 opacity-70" />
          </button>

          {canContinue && game && (
            <Button variant="secondary" size="lg" full onClick={onContinue} className="justify-between">
              <span className="flex items-center gap-2">
                <RotateCcw size={17} /> Continuar partida
              </span>
              <span className="text-sm font-bold text-muted">
                Ronda {game.round.index + 1}/{game.settings.rounds}
              </span>
            </Button>
          )}

          <Button variant="ghost" size="md" full onClick={onRules}>
            <Info size={17} /> Cómo jugar
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="stat-tile">
            <Smartphone size={20} className="text-accent" />
            <span className="text-sm font-extrabold leading-tight">Hasta 8 jugadores</span>
          </div>
          <div className="stat-tile">
            <LayoutGrid size={20} className="text-accent" />
            <span className="text-sm font-extrabold leading-tight">{CATEGORIES.length} categorías</span>
          </div>
          <div className="stat-tile">
            <Timer size={20} className="text-accent" />
            <span className="text-sm font-extrabold leading-tight">Sin conexión</span>
          </div>
        </div>

        {canInstall && (
          <Card className="mt-4 flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Download size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">Instala la app</p>
              <p className="text-xs font-bold text-muted">Pantalla completa · el modo local funciona sin conexión.</p>
            </div>
            <Button size="sm" onClick={onInstall}>
              Instalar
            </Button>
          </Card>
        )}
        {!canInstall && isIOS && !standalone && (
          <Card className="mt-4 flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Share size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">Añádela a tu pantalla de inicio</p>
              <p className="text-xs font-bold text-muted">Toca Compartir y luego «Añadir a pantalla de inicio».</p>
            </div>
          </Card>
        )}

        {records.games > 0 && (
          <Card className="mt-4 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Marcador de la casa</h2>
              <span className="chip-sm">{plural(records.games, "partida", "partidas")}</span>
            </div>
            {top.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {top.map(([name, r], i) => (
                  <li key={name} className="flex items-center gap-3">
                    {i === 0 ? (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warn-soft text-warn">
                        <Medal size={18} />
                      </span>
                    ) : (
                      <Avatar name={name} color={i} size={36} />
                    )}
                    <span className="min-w-0 flex-1 truncate font-bold">{name}</span>
                    <span className="tabnum text-sm font-extrabold" style={{ color: playerColor(i === 0 ? 7 : i) }}>
                      {plural(r.wins, "victoria", "victorias")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm font-bold text-muted">Todavía no hay victorias registradas. ¡Juega la primera partida!</p>
            )}
          </Card>
        )}

        <p className="mt-6 text-center text-xs font-bold text-muted">El modo en línea necesita internet · Todo se guarda en este dispositivo</p>
        <p className="mt-1 flex flex-wrap items-center justify-center gap-x-1.5 text-center text-[11px] font-bold text-muted/70">
          <span>Versión {APP_VERSION}</span>
          <span aria-hidden="true">·</span>
          <span>Creado por: paiva.pc</span>
        </p>
      </main>

      {themeOpen && (
        <ThemePicker
          value={settings.theme}
          onChange={onTheme}
          onClose={() => setThemeOpen(false)}
        />
      )}
    </div>
  );
}
