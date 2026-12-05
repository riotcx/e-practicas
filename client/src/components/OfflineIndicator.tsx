import { useState, useEffect } from "react";
import { WifiOff, Wifi } from "lucide-react";

interface OfflineIndicatorProps {
  isOnline: boolean;
}

export function OfflineIndicator({ isOnline }: OfflineIndicatorProps) {
  const [showRestored, setShowRestored] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setShowRestored(false);
    } else if (wasOffline) {
      setShowRestored(true);
      const timer = setTimeout(() => {
        setShowRestored(false);
        setWasOffline(false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  if (isOnline && !showRestored) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-in fade-in slide-in-from-top-3 duration-200">
      {!isOnline ? (
        <div className="bg-[#14161A]/95 border border-amber-500/40 px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-hud">
          <span className="relative flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
          </span>
          <WifiOff size={13} className="text-amber-400" />
          <span className="text-ink font-semibold">Modo offline activo</span>
          <span className="text-faint hidden sm:inline">• Caché PWA habilitada</span>
        </div>
      ) : (
        <div className="bg-[#14161A]/95 border border-emerald-500/40 px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-hud">
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          <Wifi size={13} className="text-emerald-400" />
          <span className="text-emerald-300 font-semibold">Conexión restaurada</span>
          <span className="text-faint hidden sm:inline">• Sincronizando datos</span>
        </div>
      )}
    </div>
  );
}
