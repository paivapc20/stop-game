import { useEffect, useRef, useState } from "react";
import type { ThemePref } from "@/game/types";

export interface Countdown {
  remaining: number;
  elapsed: number;
  expired: boolean;
}

/** Cuenta atrás (limit en segundos) o cronómetro si limit es null. Se puede pausar. */
export function useCountdown(limit: number | null, paused = false): Countdown {
  const [s, setS] = useState<Countdown>({ remaining: limit ?? 0, elapsed: 0, expired: false });
  const startRef = useRef(performance.now());
  const pausedRef = useRef<number | null>(null);

  useEffect(() => {
    if (paused) {
      pausedRef.current = performance.now();
      return;
    }
    if (pausedRef.current !== null) {
      startRef.current += performance.now() - pausedRef.current;
      pausedRef.current = null;
    }
    const id = window.setInterval(() => {
      const elapsed = Math.max(0, (performance.now() - startRef.current) / 1000);
      const remaining = limit === null ? 0 : Math.max(0, limit - elapsed);
      const expired = limit !== null && remaining <= 0;
      setS((prev) =>
        prev.expired === expired && Math.abs(prev.remaining - remaining) < 0.09 && Math.abs(prev.elapsed - elapsed) < 0.09
          ? prev
          : { remaining, elapsed, expired },
      );
    }, 100);
    return () => window.clearInterval(id);
  }, [limit, paused]);

  return s;
}

export function resolveTheme(pref: ThemePref): "light" | "dark" {
  if (pref !== "system") return pref;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function useTheme(pref: ThemePref) {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved = resolveTheme(pref);
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", resolved === "dark" ? "#1c1a16" : "#f6efe0");
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [pref]);
}

export function nextTheme(pref: ThemePref): ThemePref {
  return pref === "system" ? "light" : pref === "light" ? "dark" : "system";
}
