import { useEffect, useState } from "react";
import { Download, Info, LayoutGrid, Medal, Moon, Play, RotateCcw, Share, Sun, SunMoon, Timer, Users, Volume2, VolumeX } from "lucide-react";
import heroImg from "@/assets/hero.jpg";
import type { Game, Records, Settings } from "@/game/types";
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
  onContinue: () => void;
  onRules: () => void;
  onToggleSound: () => void;
  onToggleTheme: () => void;
  onInstall: () => void;
}

const LETTERS = ["A", "M", "P", "S", "T", "R", "B", "C"];
const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;
// Colores fijos de la ilustración (no dependen del tema).
const HERO_INK = "#24303d";
const HERO_SOFT = "#4a5563";
const HERO_MUTED = "#7b7162";

export function HomeScreen({ game, settings, records, canInstall, isIOS, standalone, onNew, onContinue, onRules, onToggleSound, onToggleTheme, onInstall }: Props) {
  const [li, setLi] = useState(0);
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
      <div className="mx-auto flex max-w-[400px] items-center justify-between px-4 pb-2 pt-4">
        <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-muted">Pasa el móvil</span>
        <div className="flex gap-0.5">
          <IconButton onClick={onToggleSound} aria-label={settings.sound ? "Silenciar" : "Activar sonido"} title="Sonido">
            {settings.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </IconButton>
          <IconButton onClick={onToggleTheme} aria-label="Cambiar tema" title="Tema: sistema / claro / oscuro">
            <ThemeIcon size={18} />
          </IconButton>
        </div>
      </div>

      <main className="mx-auto max-w-[400px] px-4 pb-12">
        <section
          className="relative w-full overflow-hidden rounded-[28px] border border-line bg-sheet shadow-paper"
          style={{ aspectRatio: "2 / 3" }}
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
          <div className="absolute left-[14%] right-[16%] top-[35%]">
            <h1 className="font-hand text-[clamp(66px,23vw,96px)] font-bold leading-[0.9]" style={{ color: HERO_INK }}>
              ¡Stop!
            </h1>
            <p className="mt-1.5 text-[15px] font-extrabold" style={{ color: HERO_SOFT }}>
              El juego de la letra
            </p>
            <p className="text-[13px] font-bold" style={{ color: HERO_MUTED }}>
              Basta · Tutti Frutti · Mercadito
            </p>
          </div>
          <div className="absolute left-[14%] right-[16%] top-[54%] flex flex-col gap-2.5">
            <Button size="lg" full onClick={onNew}>
              <Play size={18} /> Nueva partida
            </Button>
            {canContinue && game && (
              <Button variant="ink" size="lg" full onClick={onContinue} className="bg-[#24303d] text-[15px] text-[#f6efe0]">
                <RotateCcw size={17} /> Continuar · Ronda {game.round.index + 1}/{game.settings.rounds}
              </Button>
            )}
            <Button variant="secondary" size="lg" full onClick={onRules}>
              <Info size={18} /> Cómo jugar
            </Button>
          </div>
        </section>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="stat-tile">
            <Users size={20} className="text-accent" />
            <span className="text-sm font-extrabold leading-tight">1–8 jugadores</span>
          </div>
          <div className="stat-tile">
            <LayoutGrid size={20} className="text-accent" />
            <span className="text-sm font-extrabold leading-tight">{CATEGORIES.length} categorías</span>
          </div>
          <div className="stat-tile">
            <Timer size={20} className="text-accent" />
            <span className="text-sm font-extrabold leading-tight">Ruleta y temporizador</span>
          </div>
        </div>

        {canInstall && (
          <Card className="mt-4 flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Download size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">Instala la app</p>
              <p className="text-xs font-bold text-muted">Pantalla completa y jugable sin conexión.</p>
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

        <p className="mt-6 text-center text-xs font-bold text-muted">Funciona sin conexión · Todo se guarda en este dispositivo</p>
      </main>
    </div>
  );
}
