import { useEffect, useState } from "react";
import icon192 from "@/assets/icon-192.png";
import icon512 from "@/assets/icon-512.png";
import iconMaskable from "@/assets/icon-maskable-512.png";

interface BIPEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Inyecta el manifest (data URI, con start_url absoluto) y registra el service worker si existe. */
export function setupPwa() {
  try {
    const url = new URL(window.location.href);
    url.hash = "";
    url.search = "";
    const scope = new URL("./", url.href).href;
    const manifest = {
      name: "¡Stop! · El juego de la letra",
      short_name: "¡Stop!",
      description:
        "El clásico juego de la letra (Basta, Tutti Frutti): nombre, apellido, fruta, país… Ruleta, temporizador, 1–8 jugadores y puntuación automática.",
      start_url: url.href,
      scope,
      display: "standalone",
      orientation: "any",
      background_color: "#f6efe0",
      theme_color: "#f6efe0",
      lang: "es",
      categories: ["games", "entertainment"],
      icons: [
        { src: icon192, sizes: "192x192", type: "image/png", purpose: "any" },
        { src: icon512, sizes: "512x512", type: "image/png", purpose: "any" },
        { src: iconMaskable, sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    };
    const link = document.createElement("link");
    link.rel = "manifest";
    link.href = "data:application/manifest+json;charset=utf-8," + encodeURIComponent(JSON.stringify(manifest));
    document.head.appendChild(link);

    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register(new URL("sw.js", scope).href, { scope }).catch(() => undefined);
      });
    }
  } catch {
    /* la instalación es opcional */
  }
}

export function useInstallPrompt() {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  const install = async () => {
    if (!evt) return;
    try {
      await evt.prompt();
      await evt.userChoice;
    } catch {
      /* noop */
    }
    setEvt(null);
  };
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return { canInstall: !!evt, install, standalone, isIOS };
}
