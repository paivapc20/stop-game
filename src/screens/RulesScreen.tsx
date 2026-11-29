import { ArrowLeft, Eye, LayoutGrid, Timer, Trophy } from "lucide-react";
import type { Settings } from "@/game/types";
import { Card, IconButton, SectionTitle, TopBar } from "@/components/ui";
import { sounds } from "@/audio/sounds";

export function RulesScreen({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const s = settings;
  return (
    <div className="min-h-dvh bg-paper pb-12 font-ui text-ink">
      <TopBar
        title="Cómo jugar"
        subtitle="Stop · Basta · Tutti Frutti · Mercadito"
        left={
          <IconButton onClick={onBack} aria-label="Volver">
            <ArrowLeft size={20} />
          </IconButton>
        }
      />
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-5">
        <Card className="p-5">
          <p className="font-hand text-[30px] font-bold leading-tight">Alguien dice una letra y ¡a escribir!</p>
          <p className="mt-2 text-ink-soft">
            Todos rellenan la hoja lo más rápido posible con palabras que empiecen por esa letra: un nombre, un apellido, una fruta, un país… El primero que
            termina grita «¡Stop!» y nadie puede seguir escribiendo. Gana quien más puntos suma tras todas las rondas.
          </p>
        </Card>

        <Card className="p-5">
          <SectionTitle num={1}>
            <LayoutGrid size={18} className="text-muted" /> Sale la letra
          </SectionTitle>
          <p className="mt-2 text-ink-soft">El jugador de turno gira la ruleta o elige una letra. En cada ronda elige alguien distinto y las letras no se repiten.</p>

          <div className="mt-5">
            <SectionTitle num={2}>
              <Eye size={18} className="text-muted" /> Escriben uno por uno
            </SectionTitle>
            <p className="mt-2 text-ink-soft">
              Como se comparte un solo dispositivo, cada jugador escribe en su turno sin que los demás miren. Cuando termines, pulsa el botón rojo «¡STOP!» y pasa
              el móvil.
            </p>
          </div>

          <div className="mt-5">
            <SectionTitle num={3}>
              <Timer size={18} className="text-muted" /> El tiempo manda
            </SectionTitle>
            <ul className="mt-2 flex flex-col gap-2 text-ink-soft">
              <li>
                <b className="text-ink">Clásico:</b> el primero tiene {s.timerSeconds} segundos como máximo; el tiempo que tardó en decir «¡Stop!» es el que tienen
                los demás.
              </li>
              <li>
                <b className="text-ink">Fijo:</b> todo el mundo dispone de {s.timerSeconds} segundos.
              </li>
              <li>
                <b className="text-ink">Sin tiempo:</b> solo corre el cronómetro, para presumir de quién fue el más rápido.
              </li>
            </ul>
          </div>

          <div className="mt-5">
            <SectionTitle num={4}>
              <Trophy size={18} className="text-muted" /> Revisan y puntúan
            </SectionTitle>
            <p className="mt-2 text-ink-soft">
              Se muestran todas las respuestas. Las repetidas se marcan solas; si alguien escribió algo que no vale, tóquenlo para tacharlo. Después confirman los
              puntos.
            </p>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-extrabold">Puntuación de esta app</h2>
          <dl className="mt-3 flex flex-col gap-2">
            {[
              ["Palabra única y válida", `+${s.pointsUnique}`],
              ["Palabra repetida", `+${s.pointsRepeated}`],
              ["En blanco o no empieza con la letra", "0"],
              ...(s.bonusComplete ? [[`Bono por ronda completa`, `+${s.bonusPoints}`] as [string, string]] : []),
              ...(s.penaltyInvalid ? [[`Palabra tachada como inválida`, `−${s.penaltyPoints}`] as [string, string]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0 last:pb-0">
                <dt className="text-ink-soft">{k}</dt>
                <dd className="tabnum font-hand text-2xl font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-4 flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted">
            <li>Las palabras se comparan sin mayúsculas ni acentos: «María» y «maria» son iguales.</li>
            <li>El diccionario integrado solo ayuda a revisar: la última palabra siempre la tiene el grupo.</li>
            <li>Las letras difíciles (K, Q, W, X, Y, Z, Ñ) se activan en los ajustes, para valientes.</li>
          </ul>
        </Card>

        <button type="button" className="btn btn-primary btn-lg w-full" onClick={() => { sounds.tap(); onBack(); }}>
          ¡Entendido, a jugar!
        </button>
      </main>
    </div>
  );
}
