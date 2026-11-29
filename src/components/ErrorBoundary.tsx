import { Component, type ErrorInfo, type ReactNode } from "react";
import { clearGame } from "@/game/storage";

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("¡Stop! error:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper p-6 font-ui text-ink">
        <div className="card w-full max-w-md p-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft text-accent">
            <span className="font-hand text-4xl font-bold">!</span>
          </div>
          <h1 className="text-xl font-extrabold">Algo salió mal</h1>
          <p className="mt-2 text-sm text-muted">Ocurrió un error inesperado. Puedes recargar la página; tu partida guardada se conserva.</p>
          <div className="mt-5 flex flex-col gap-2">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => window.location.reload()}>
              Recargar
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-md"
              onClick={() => {
                clearGame();
                window.location.reload();
              }}
            >
              Borrar partida guardada y recargar
            </button>
          </div>
        </div>
      </div>
    );
  }
}
