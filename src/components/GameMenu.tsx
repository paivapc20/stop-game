import { useState } from "react";
import { Home, Play, RotateCcw } from "lucide-react";
import { Button, Modal } from "./ui";

interface Props {
  roundLabel: string;
  canRestart: boolean;
  onClose: () => void;
  onRestart: () => void;
  onExit: () => void;
}

/** Menú de pausa: continuar, reiniciar ronda o salir (la partida queda guardada). */
export function GameMenu({ roundLabel, canRestart, onClose, onRestart, onExit }: Props) {
  const [ask, setAsk] = useState<null | "restart" | "exit">(null);

  return (
    <Modal title={ask ? "¿Estás seguro?" : "Pausa"} onClose={onClose}>
      {!ask ? (
        <div className="flex flex-col gap-2">
          <Button size="lg" full onClick={onClose}>
            <Play size={18} /> Continuar
          </Button>
          {canRestart && (
            <Button variant="secondary" size="lg" full onClick={() => setAsk("restart")}>
              <RotateCcw size={17} /> Reiniciar {roundLabel}
            </Button>
          )}
          <Button variant="ghost" size="lg" full onClick={() => setAsk("exit")}>
            <Home size={17} /> Salir al inicio
          </Button>
          <p className="mt-1 text-center text-xs font-bold text-muted">La partida se guarda sola en este dispositivo.</p>
        </div>
      ) : ask === "restart" ? (
        <div>
          <p className="text-ink-soft">
            Se perderán las respuestas de {roundLabel} y se elegirá otra letra. El resto de la partida se conserva.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="secondary" size="lg" onClick={() => setAsk(null)}>
              Cancelar
            </Button>
            <Button size="lg" onClick={onRestart}>
              Sí, reiniciar
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <p className="text-ink-soft">Podrás continuar {roundLabel} desde la pantalla de inicio con «Continuar partida».</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="secondary" size="lg" onClick={() => setAsk(null)}>
              Cancelar
            </Button>
            <Button size="lg" onClick={onExit}>
              Salir
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
