import { useState } from "react";
import { Check, Monitor, Moon, RefreshCw, Sun } from "lucide-react";
import type { ThemePref } from "@/game/types";
import { APP_VERSION } from "@/version";
import { cn } from "@/utils/cn";
import { Modal } from "./ui";

const OPTIONS: { value: ThemePref; label: string; hint: string; icon: typeof Sun }[] = [
  { value: "light", label: "Claro", hint: "Papel crema y tinta oscura. Recomendado de día.", icon: Sun },
  { value: "dark", label: "Oscuro", hint: "Fondo marrón oscuro, cómodo de noche.", icon: Moon },
  { value: "system", label: "Sistema", hint: "Sigue el modo que tengas en el móvil o el ordenador.", icon: Monitor },
];

function Swatch({ value }: { value: ThemePref }) {
  if (value === "light") {
    return (
      <span className="flex h-9 w-14 shrink-0 items-center justify-center rounded-lg border border-line" style={{ background: "#f6efe0" }}>
        <span className="h-5 w-8 rounded" style={{ background: "#fffcf4", border: "1px solid #cfc1a2" }} />
      </span>
    );
  }
  if (value === "dark") {
    return (
      <span className="flex h-9 w-14 shrink-0 items-center justify-center rounded-lg border border-line" style={{ background: "#1c1a16" }}>
        <span className="h-5 w-8 rounded" style={{ background: "#26231d", border: "1px solid #514a3a" }} />
      </span>
    );
  }
  return (
    <span className="relative flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line">
      <span className="absolute inset-0" style={{ background: "#f6efe0" }} />
      <span className="absolute inset-y-0 right-0 w-1/2" style={{ background: "#1c1a16" }} />
      <span className="relative h-5 w-8 rounded" style={{ background: "#fffcf4", border: "1px solid #cfc1a2" }} />
    </span>
  );
}

/** Borra cachés y service workers y recarga: útil cuando el navegador sirve una versión vieja. */
async function forceUpdate() {
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {
    /* seguimos con la recarga */
  }
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(Date.now()));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
}

/** Selector de tema con las tres opciones a la vista, feedback inmediato y diagnóstico. */
export function ThemePicker({ value, onChange, onClose }: { value: ThemePref; onChange: (v: ThemePref) => void; onClose: () => void }) {
  const [updating, setUpdating] = useState(false);
  const applied = document.documentElement.dataset.theme === "dark" ? "Oscuro" : "Claro";
  const system = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "Oscuro" : "Claro";
  const label = value === "light" ? "Claro" : value === "dark" ? "Oscuro" : "Sistema";

  return (
    <Modal title="Elige el aspecto" onClose={onClose}>
      <p className="mb-3 text-sm text-muted">El cambio se aplica al instante y se guarda para las próximas veces.</p>
      <div className="flex flex-col gap-2">
        {OPTIONS.map((o) => {
          const Icon = o.icon;
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                onChange(o.value);
                onClose();
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99]",
                on ? "border-accent bg-accent-soft" : "border-line bg-paper",
              )}
              aria-pressed={on}
            >
              <Swatch value={o.value} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-extrabold">
                  <Icon size={15} /> {o.label}
                </span>
                <span className="block text-xs font-bold text-muted">{o.hint}</span>
              </span>
              {on && <Check size={18} className="shrink-0 text-accent" />}
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-line bg-paper p-3 text-xs font-bold text-muted">
        <p className="mb-1 font-extrabold text-ink-soft">Diagnóstico</p>
        <p>Versión de la app: <span className="text-ink">{APP_VERSION}</span></p>
        <p>Tema elegido: <span className="text-ink">{label}</span> · Aplicado ahora: <span className="text-ink">{applied}</span></p>
        <p>Modo de tu dispositivo: <span className="text-ink">{system}</span></p>
        <button
          type="button"
          className="btn btn-secondary btn-sm mt-2 w-full"
          disabled={updating}
          onClick={() => {
            setUpdating(true);
            void forceUpdate();
          }}
        >
          <RefreshCw size={14} className={updating ? "animate-spin" : undefined} />
          {updating ? "Actualizando…" : "Actualizar app y limpiar caché"}
        </button>
        <p className="mt-1.5 leading-snug">No borra tus partidas ni tus ajustes. Úsalo si la app no muestra los últimos cambios.</p>
      </div>
    </Modal>
  );
}
