import { UtensilsCrossed } from "lucide-react";

export default function LoadingScreen() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-label="Carregando a Bancada"
      className="loading-screen"
    >
      <div className="loading-orbit" aria-hidden="true">
        <div className="loading-mark">
          <UtensilsCrossed className="h-7 w-7" strokeWidth={1.8} />
        </div>
      </div>
      <div className="mt-7 text-center">
        <p className="font-display text-xl font-bold tracking-tight text-foreground">
          bancada<span className="text-accent">.</span>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Preparando seu ambiente de trabalho
        </p>
      </div>
      <div className="loading-progress mt-6" aria-hidden="true">
        <span />
      </div>
      <span className="sr-only">Carregando dados e verificando sua sessão…</span>
    </main>
  );
}
