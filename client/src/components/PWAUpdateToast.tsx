import { useState } from "react";
import { RefreshCw, Sparkles, X } from "lucide-react";

interface PWAUpdateToastProps {
  hasUpdate: boolean;
  onUpdate: () => void;
}

export function PWAUpdateToast({ hasUpdate, onUpdate }: PWAUpdateToastProps) {
  const [dismissed, setDismissed] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  if (!hasUpdate || dismissed) return null;

  const handleUpdate = () => {
    setIsUpdating(true);
    onUpdate();
  };

  return (
    <div className="fixed bottom-16 md:bottom-6 right-4 md:right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="bg-base/95 border border-accent/40 rounded-xl p-3.5 shadow-2xl max-w-sm flex items-start gap-3 relative">
        <div className="p-2 rounded-lg bg-accent/15 border border-accent/30 text-accent shrink-0 mt-0.5">
          <Sparkles size={16} />
        </div>

        <div className="flex-1 min-w-0 pr-6">
          <div className="flex items-center gap-1.5">
            <span className="font-hud text-xs font-semibold text-ink">
              Actualización disponible
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
          </div>
          <p className="text-2xs text-muted mt-0.5 leading-snug">
            Hay una nueva versión de e-prácticas lista con mejoras de rendimiento y estabilidad.
          </p>

          <div className="flex items-center gap-2 mt-2.5">
            <button
              onClick={handleUpdate}
              disabled={isUpdating}
              className="btn btn-primary btn-sm text-black"
            >
              <RefreshCw size={12} className={isUpdating ? "animate-spin" : ""} />
              {isUpdating ? "REINICIANDO…" : "ACTUALIZAR AHORA"}
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="px-2.5 py-1.5 text-2xs text-faint hover:text-ink transition-colors"
            >
              Más tarde
            </button>
          </div>
        </div>

        <button
          onClick={() => setDismissed(true)}
          className="absolute top-2 right-2 text-faint hover:text-ink p-1 rounded transition-colors"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
