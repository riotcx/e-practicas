import React, { useState } from "react";
import { BookOpen, HelpCircle } from "lucide-react";
import { getSectionManual, type ManualSection } from "../data/areaManuals";
import { SectionManualModal } from "./SectionManualModal";

interface SectionHelpButtonProps {
  manualId: string;
  variant?: "quote" | "pill" | "badge" | "icon" | "minimal";
  label?: string;
  className?: string;
  customManual?: ManualSection;
}

export function SectionHelpButton({
  manualId,
  variant = "quote",
  label,
  className = "",
  customManual,
}: SectionHelpButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const manual = customManual || getSectionManual(manualId);

  if (!manual) {
    return null;
  }

  const defaultLabel = "“ Contexto & Manual ”";
  const displayLabel = label || defaultLabel;

  return (
    <>
      {variant === "quote" && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(true);
          }}
          title={`Ver manual operativo y contexto de ${manual.title}`}
          className={`btn btn-ghost btn-sm ${className}`}
        >
          <BookOpen size={13} className="shrink-0" />
          {displayLabel.replace(/^[«"“\s]+|[»"”\s]+$/g, "")}
        </button>
      )}

      {variant === "pill" && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(true);
          }}
          title={`Ver manual operativo de ${manual.title}`}
          className={`btn btn-secondary btn-sm ${className}`}
        >
          <BookOpen size={12} className="shrink-0" />
          <span>{label || "Manual de Sección"}</span>
        </button>
      )}

      {variant === "badge" && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(true);
          }}
          title={`Ver manual de ${manual.title}`}
          aria-label={`Ver manual de ${manual.title}`}
          className={`rounded p-1 text-faint transition-colors hover:bg-panelRaised hover:text-ink ${className}`}
        >
          <BookOpen size={13} />
        </button>
      )}

      {variant === "icon" && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(true);
          }}
          title={`Manual: ${manual.title}`}
          aria-label={`Manual: ${manual.title}`}
          className={`p-1.5 rounded-lg text-muted hover:text-ink hover:bg-panelRaised border border-transparent hover:border-border transition-all cursor-pointer ${className}`}
        >
          <HelpCircle size={15} />
        </button>
      )}

      {variant === "minimal" && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(true);
          }}
          title={`Ver manual: ${manual.title}`}
          className={`text-2xs font-serif italic text-muted hover:text-signal hover:underline cursor-pointer select-none transition-colors ${className}`}
        >
          {displayLabel}
        </button>
      )}

      {/* Modal reactivo */}
      <SectionManualModal
        manual={manual}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
