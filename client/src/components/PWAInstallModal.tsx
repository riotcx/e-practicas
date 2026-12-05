import React, { useState, useEffect } from "react";
import {
  X,
  Share,
  PlusSquare,
  Download,
  CheckCircle,
  Monitor,
  Smartphone,
  Zap,
  Compass,
  Laptop,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import type { PWAGuidePlatform } from "../services/pwa";

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  isIOS?: boolean;
  isSafari?: boolean;
  isMacSafari?: boolean;
  hasNativePrompt?: boolean;
  guidePlatform?: PWAGuidePlatform;
  onInstall?: () => Promise<boolean>;
}

export function PWAInstallModal({
  isOpen,
  onClose,
  isIOS = false,
  isSafari = false,
  isMacSafari = false,
  hasNativePrompt = false,
  guidePlatform,
  onInstall,
}: PWAInstallModalProps) {
  // Determinar la pestaña inicial según el navegador y dispositivo
  const defaultTab: PWAGuidePlatform = guidePlatform
    ? guidePlatform
    : isMacSafari
    ? "safari-mac"
    : isIOS || isSafari
    ? "safari-ios"
    : "general";

  const [activeTab, setActiveTab] = useState<PWAGuidePlatform>(defaultTab);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (guidePlatform) {
      setActiveTab(guidePlatform);
    } else if (isMacSafari) {
      setActiveTab("safari-mac");
    } else if (isIOS || isSafari) {
      setActiveTab("safari-ios");
    }
  }, [guidePlatform, isMacSafari, isIOS, isSafari, isOpen]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    try {
      const url = typeof window !== "undefined" ? window.location.href : "";
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const handleShareNative = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Work OS — Ecosistema Operativo",
          text: "Acceso al ecosistema de máxima ejecución de Work OS",
          url: window.location.href,
        });
      } catch {}
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-base border border-borderSubtle/70 rounded-2xl p-5 sm:p-6 shadow-2xl relative overflow-hidden"
        style={{
          boxShadow: "0 0 50px rgba(0, 0, 0, 0.9), 0 0 1px 1px rgba(245, 158, 11, 0.2)",
        }}
      >
        {/* Glow corner ambient */}

        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-panelRaised w-12 h-12 rounded-xl border border-borderSubtle flex items-center justify-center shrink-0">
              </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-hud text-base sm:text-lg text-ink font-semibold">
                  Instalar Work OS PWA
                </h3>
                <span className="px-2 py-0.5 text-2xs font-hud font-bold rounded-full bg-accent/20 text-accent border border-accent/30">
                  Nativa
                </span>
              </div>
              <p className="text-xs text-muted">Instalación optimizada para Safari (Apple) y navegadores web</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-faint hover:text-ink p-1.5 rounded-lg hover:bg-panelRaised transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Selector de Plataforma / Pestañas */}
        <div className="flex items-center gap-1.5 p-1 bg-black/40 border border-borderSubtle/60 rounded-xl mb-4">
          <button
            type="button"
            onClick={() => setActiveTab("safari-ios")}
            className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-hud font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === "safari-ios"
                ? "bg-accent text-slate-950 shadow-md"
                : "text-muted hover:text-ink hover:bg-panelRaised/60"
            }`}
          >
            <Smartphone size={14} />
            <span>Safari iOS</span>
            {(isIOS || isSafari) && !isMacSafari && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("safari-mac")}
            className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-hud font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === "safari-mac"
                ? "bg-accent text-slate-950 shadow-md"
                : "text-muted hover:text-ink hover:bg-panelRaised/60"
            }`}
          >
            <Laptop size={14} />
            <span>Safari Mac</span>
            {isMacSafari && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("general")}
            className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-hud font-bold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === "general"
                ? "bg-accent text-slate-950 shadow-md"
                : "text-muted hover:text-ink hover:bg-panelRaised/60"
            }`}
          >
            <Monitor size={14} />
            <span>Chrome/PC</span>
          </button>
        </div>

        {/* Contenido de la pestaña: Safari iOS */}
        {activeTab === "safari-ios" && (
          <div className="space-y-3.5 bg-panel/70 border border-borderSubtle/60 rounded-xl p-4 my-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-hud text-cyan-400 font-semibold">
                <Compass size={15} />
                <span>Safari en iPhone y iPad</span>
              </div>
              <span className="text-2xs font-hud text-faint bg-base/80 px-2 py-0.5 rounded border border-borderSubtle">
                iOS 16.4+ / iPadOS
              </span>
            </div>

            <ol className="space-y-3 text-xs text-ink/90">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-panelRaised border border-borderSubtle flex items-center justify-center text-2xs font-hud text-accent shrink-0 mt-0.5 font-bold">
                  1
                </span>
                <span className="leading-relaxed">
                  En Safari, pulsa el botón <strong>Compartir</strong>{" "}
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-panelRaised border border-borderSubtle text-accent text-2xs font-hud">
                    <Share size={12} className="mr-1 inline" /> Compartir
                  </span>{" "}
                  (barra inferior en iPhone, o superior en iPad).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-panelRaised border border-borderSubtle flex items-center justify-center text-2xs font-hud text-accent shrink-0 mt-0.5 font-bold">
                  2
                </span>
                <span className="leading-relaxed">
                  Desplaza la lista de opciones hacia abajo y toca{" "}
                  <strong className="text-amber-300">"Agregar a pantalla de inicio"</strong>{" "}
                  <PlusSquare size={13} className="inline mx-0.5 text-accent" />.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-panelRaised border border-borderSubtle flex items-center justify-center text-2xs font-hud text-accent shrink-0 mt-0.5 font-bold">
                  3
                </span>
                <span className="leading-relaxed">
                  Pulsa <strong>"Agregar"</strong> en la esquina superior derecha. Work OS aparecerá en tu inicio como app nativa a pantalla completa.
                </span>
              </li>
            </ol>

            {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
              <button
                type="button"
                onClick={handleShareNative}
                className="w-full mt-2 py-2 px-3 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Share size={14} />
                <span>Abrir Menú Compartir de iOS Ahora</span>
              </button>
            )}
          </div>
        )}

        {/* Contenido de la pestaña: Safari Mac */}
        {activeTab === "safari-mac" && (
          <div className="space-y-3.5 bg-panel/70 border border-borderSubtle/60 rounded-xl p-4 my-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-hud text-emerald-400 font-semibold">
                <Laptop size={15} />
                <span>SAFARI EN MAC (macOS SONOMA / SEQUOIA)</span>
              </div>
              <span className="text-2xs font-hud text-faint bg-base/80 px-2 py-0.5 rounded border border-borderSubtle">
                macOS 14+
              </span>
            </div>

            <ol className="space-y-3 text-xs text-ink/90">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-panelRaised border border-borderSubtle flex items-center justify-center text-2xs font-hud text-accent shrink-0 mt-0.5 font-bold">
                  1
                </span>
                <span className="leading-relaxed">
                  Con Work OS abierto en Safari para Mac, ve a la barra de menús superior: haz clic en{" "}
                  <strong className="text-emerald-300">Archivo (File)</strong> &gt;{" "}
                  <strong className="text-emerald-300">"Añadir al Dock..." (Add to Dock...)</strong>.
                  <span className="block text-2xs text-muted mt-0.5">
                    (También disponible en el botón <strong>Compartir</strong> de la barra de Safari &gt; Añadir al Dock).
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-panelRaised border border-borderSubtle flex items-center justify-center text-2xs font-hud text-accent shrink-0 mt-0.5 font-bold">
                  2
                </span>
                <span className="leading-relaxed">
                  Verifica el nombre <strong>"Work OS"</strong> con su icono oficial ⚔️ y haz clic en el botón azul{" "}
                  <strong>"Añadir"</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-panelRaised border border-borderSubtle flex items-center justify-center text-2xs font-hud text-accent shrink-0 mt-0.5 font-bold">
                  3
                </span>
                <span className="leading-relaxed">
                  ¡Listo! Work OS queda anclado en tu <strong>Dock de macOS</strong> y se abrirá en su propia ventana dedicada sin barras de navegador.
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Contenido de la pestaña: Chrome / PC / Android */}
        {activeTab === "general" && (
          <div className="space-y-3.5 bg-panel/70 border border-borderSubtle/60 rounded-xl p-4 my-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-hud text-accent font-semibold">
                <Monitor size={15} />
                <span>Chrome, Edge y Android</span>
              </div>
              <span className="text-2xs font-hud text-faint bg-base/80 px-2 py-0.5 rounded border border-borderSubtle">
                Windows / Mac / Linux / Android
              </span>
            </div>

            <p className="text-xs text-muted leading-relaxed">
              Instala Work OS con un clic para tener acceso directo desde tu barra de tareas, inicio o escritorio con soporte offline completo.
            </p>

            {hasNativePrompt && onInstall && (
              <button
                type="button"
                onClick={async () => {
                  const success = await onInstall();
                  if (success) onClose();
                }}
                className="btn btn-primary btn-sm w-full text-black cursor-pointer"
              >
                <Download size={15} />
                <span>Instalar ahora en 1-click</span>
              </button>
            )}

            {!hasNativePrompt && (
              <div className="text-2xs text-faint bg-base/60 p-3 rounded-lg border border-borderSubtle flex items-start gap-2.5">
                <span className="leading-relaxed">
                  Si no ves el botón automático, pulsa el icono de instalación <strong>(+)</strong> o el menú de tres puntos (⋮) en la barra de direcciones de Chrome/Edge y selecciona <strong>"Instalar Work OS"</strong>.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Utilidad: Copiar Enlace para abrir en Safari */}
        <div className="flex items-center justify-between gap-3 p-3 bg-panelRaised/40 border border-borderSubtle/50 rounded-xl my-3 text-xs">
          <div className="min-w-0">
            <span className="text-ink font-medium block truncate">¿Quieres abrirlo en Safari?</span>
            <span className="text-2xs text-muted block truncate">Copia el enlace para pegarlo en tu iPhone o Mac</span>
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className={`shrink-0 px-3 py-1.5 rounded-lg font-hud text-xs font-bold flex items-center gap-1.5 transition-all ${
              copied
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : "bg-panelRaised hover:bg-panel border border-borderSubtle text-ink hover:text-accent"
            }`}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? "¡Copiado!" : "Copiar Enlace"}</span>
          </button>
        </div>

        {/* Beneficios PWA */}
        <div className="grid grid-cols-3 gap-2 my-3 pt-1">
          <div className="bg-panel/40 border border-borderSubtle/40 rounded-lg p-2.5 text-center">
            <Zap size={14} className="text-accent mx-auto mb-1" />
            <span className="block text-2xs font-bold text-ink">Ultra Veloz</span>
            <span className="block text-2xs text-faint font-hud">Carga instantánea</span>
          </div>
          <div className="bg-panel/40 border border-borderSubtle/40 rounded-lg p-2.5 text-center">
            <CheckCircle size={14} className="text-accent mx-auto mb-1" />
            <span className="block text-2xs font-bold text-ink">Offline Ready</span>
            <span className="block text-2xs text-faint font-hud">Caché inteligente</span>
          </div>
          <div className="bg-panel/40 border border-borderSubtle/40 rounded-lg p-2.5 text-center">
            <Monitor size={14} className="text-accent mx-auto mb-1" />
            <span className="block text-2xs font-bold text-ink">Standalone</span>
            <span className="block text-2xs text-faint font-hud">Sin barras de web</span>
          </div>
        </div>

        {/* Footer */}
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 bg-panelRaised hover:bg-panel border border-borderSubtle text-muted hover:text-ink text-xs font-hud rounded-lg transition-colors cursor-pointer"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
