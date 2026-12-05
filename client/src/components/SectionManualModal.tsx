import React, { useEffect } from "react";
import { X, Quote, Sparkles, CheckCircle2, ShieldAlert, ArrowRight, BookOpen } from "lucide-react";
import type { ManualSection } from "../data/areaManuals";

interface SectionManualModalProps {
  manual: ManualSection;
  isOpen: boolean;
  onClose: () => void;
}

export function SectionManualModal({ manual, isOpen, onClose }: SectionManualModalProps) {
  // Manejo de tecla ESC y bloqueo de scroll
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl my-auto bg-base border border-border/80 rounded-2xl shadow-2xl shadow-black/80 overflow-hidden text-ink animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
        style={{
          boxShadow: `0 0 40px ${manual.color}15, 0 20px 50px rgba(0,0,0,0.8)`,
        }}
      >
        {/* Línea de acento superior dinámica */}
        <div
          className="h-1 w-full shrink-0"
          style={{
            background: manual.color,
          }}
        />

        {/* Header con Badge de Área y Botón de Cierre */}
        <div className="p-5 sm:p-6 pb-4 border-b border-border/60 shrink-0 bg-panel/30">
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="text-2xs font-hud font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5"
                style={{
                  backgroundColor: `${manual.color}15`,
                  borderColor: `${manual.color}40`,
                  color: manual.color,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: manual.color }}
                />
                {manual.areaName} · {manual.badge}
              </span>
              <span className="text-2xs font-hud text-faint">
                Manual operativo
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-block text-2xs font-hud text-faint px-1.5 py-0.5 rounded bg-panelRaised border border-border/50">
                Esc
              </span>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-panelRaised border border-transparent hover:border-border transition-colors cursor-pointer"
                title="Cerrar modal"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl border shrink-0"
              style={{
                backgroundColor: `${manual.color}12`,
                borderColor: `${manual.color}35`,
              }}
            >
              {manual.icon}
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight font-hud">
                {manual.title}
              </h2>
              <p className="text-xs text-muted font-sans mt-0.5">
                Fundamentos estratégicos, objetivos y protocolo de combate en Work OS.
              </p>
            </div>
          </div>

          {/* Cita Táctica Destacada (Estilo Cita de Alto Nivel) */}
          <div
            className="mt-4 p-3.5 sm:p-4 rounded-xl relative border transition-all"
            style={{
              backgroundColor: `${manual.color}08`,
              borderColor: `${manual.color}25`,
            }}
          >
            <Quote
              className="absolute top-2 right-3 pointer-events-none opacity-20"
              size={32}
              style={{ color: manual.color }}
            />
            <div className="flex items-start gap-2.5">
              <span className="text-base select-none leading-none mt-0.5 text-muted">
                “
              </span>
              <p className="text-xs sm:text-sm italic font-serif leading-relaxed text-ink/90 pr-6">
                {manual.quote}
              </p>
            </div>
          </div>
        </div>

        {/* Cuerpo del Manual (Scrollable) */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-sm scrollbar-thin scrollbar-thumb-border">
          {/* 1. Contexto & Función Estratégica */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: manual.color }} />
              <h3 className="text-faint section-title">
                1. Contexto & Función Estratégica
              </h3>
            </div>
            <div className="bg-panelRaised/40 border border-border/50 rounded-xl p-4 text-xs sm:text-sm text-ink/90 leading-relaxed font-sans">
              {manual.context}
            </div>
          </div>

          {/* 2. ¿En qué consiste esta sección? */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: manual.color }} />
              <h3 className="text-faint section-title">
                2. ¿En qué consiste esta sección?
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {manual.whatItIs.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-panel/60 border border-border/50 rounded-xl p-3 flex items-start gap-2.5 hover:border-borderLight transition-colors"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                    style={{ backgroundColor: manual.color }}
                  />
                  <p className="text-xs text-muted leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Beneficios Clave */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={14} className="text-accent" />
              <h3 className="text-faint section-title">
                3. Beneficios Clave
              </h3>
            </div>
            <div className="space-y-2">
              {manual.benefits.map((benefit, idx) => (
                <div
                  key={idx}
                  className="bg-accent/5 border border-accent/20 rounded-xl p-3 flex items-start gap-3"
                >
                  <CheckCircle2
                    size={16}
                    className="text-accent shrink-0 mt-0.5"
                  />
                  <p className="text-xs sm:text-sm text-ink/90 font-medium leading-snug">
                    {benefit}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Protocolo Operativo Paso a Paso */}
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <BookOpen size={14} style={{ color: manual.color }} />
              <h3 className="text-faint section-title">
                4. Protocolo Operativo Paso a Paso
              </h3>
            </div>
            <div className="space-y-2.5">
              {manual.protocol.map((step, idx) => (
                <div
                  key={idx}
                  className="bg-panel/80 border border-border/70 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:border-signal/40 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-hud font-bold text-2xs px-2 py-0.5 rounded bg-panelRaised border border-border text-signal shrink-0">
                      {step.step}
                    </span>
                    <span className="text-xs text-ink/90 font-sans">
                      {step.action}
                    </span>
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-faint hidden sm:block shrink-0"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 5. Regla de Oro */}
          <div className="rounded-xl p-4 bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
            <ShieldAlert size={20} className="text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-2xs font-hud font-bold text-amber-400 mb-1">
                Regla de Oro Inquebrantable
              </div>
              <p className="text-xs text-ink/90 italic font-serif leading-relaxed">
                "{manual.goldenRule}"
              </p>
            </div>
          </div>
        </div>

        {/* Footer del Modal */}
        <div className="p-4 sm:px-6 border-t border-border/60 bg-panel/50 shrink-0 flex items-center justify-between gap-4">
          <div className="text-2xs font-hud text-faint hidden sm:flex items-center gap-2">
            <span>Work OS · strategic directive</span>
            <span>·</span>
            <span>Holding Visión Nex</span>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-hud font-bold transition-all shadow-lg cursor-pointer ml-auto"
            style={{
              backgroundColor: manual.color,
              color: "#000000",
            }}
          >
            Entendido / Cerrar Manual
          </button>
        </div>
      </div>
    </div>
  );
}
