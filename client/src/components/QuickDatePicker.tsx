import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Calendar, X, AlertCircle } from "lucide-react";
import { useWorkOS } from "../store";

interface QuickDatePickerProps {
  taskId: string;
  dueDate: string | null;
  startDate?: string | null;
  compact?: boolean;
  className?: string;
}

export function getLocalDateStr(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return "";
  const clean = dateStr.slice(0, 10);
  const parts = clean.split("-");
  if (parts.length < 3) return clean;
  const day = parseInt(parts[2], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  return `${day} ${MONTHS[monthIdx] || ""}`;
}

export function getDateShortcuts() {
  const now = new Date();
  const todayStr = getLocalDateStr(now);

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowStr = getLocalDateStr(tomorrow);

  // Calcular viernes más cercano
  const dayOfWeek = now.getDay();
  const diffToFriday = (5 - dayOfWeek + 7) % 7;
  const friday = new Date(now);
  friday.setDate(now.getDate() + (diffToFriday === 0 ? 7 : diffToFriday));
  const fridayStr = getLocalDateStr(friday);

  // Calcular próximo lunes
  const diffToMonday = (1 - dayOfWeek + 7) % 7;
  const nextMonday = new Date(now);
  nextMonday.setDate(now.getDate() + (diffToMonday === 0 ? 7 : diffToMonday));
  const mondayStr = getLocalDateStr(nextMonday);

  return { todayStr, tomorrowStr, fridayStr, mondayStr };
}

export function getDaysOverdue(dateStr: string, todayStr: string): number {
  const d1 = new Date(dateStr + "T00:00:00");
  const d2 = new Date(todayStr + "T00:00:00");
  const diffTime = d2.getTime() - d1.getTime();
  return Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)));
}

export function QuickDatePicker({ taskId, dueDate, startDate = null, compact = false, className = "" }: QuickDatePickerProps) {
  const { updateTask } = useWorkOS();
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const { todayStr, tomorrowStr, fridayStr, mondayStr } = getDateShortcuts();

  const cleanStartDate = startDate ? startDate.slice(0, 10) : null;
  const cleanDueDate = dueDate ? dueDate.slice(0, 10) : null;
  const hasRange = cleanStartDate !== null && cleanDueDate !== null && cleanStartDate < cleanDueDate;

  const isOverdue = cleanDueDate !== null && cleanDueDate < todayStr;
  const isToday = cleanDueDate === todayStr;
  const isTomorrow = cleanDueDate === tomorrowStr;

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const popoverHeight = 240;
      const popoverWidth = 220;

      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < popoverHeight && rect.top > popoverHeight;

      const top = openUp ? rect.top - popoverHeight - 4 : rect.bottom + 4;
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - popoverWidth - 12));

      setCoords({ top, left, openUp });
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handleSelectDate = async (newDate: string | null) => {
    setIsOpen(false);
    if (!newDate) {
      await updateTask(taskId, { due_date: null, start_date: null });
    } else if (cleanStartDate && newDate < cleanStartDate) {
      // Si la nueva fecha de vencimiento es anterior a la de inicio, limpiamos start_date para preservar el invariante
      await updateTask(taskId, { due_date: newDate, start_date: null });
    } else {
      await updateTask(taskId, { due_date: newDate });
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Label y estilo del botón trigger
  let triggerBadgeClass = "text-faint hover:text-ink";
  let labelText = "+ fecha";

  if (hasRange && cleanStartDate && cleanDueDate) {
    if (isOverdue) {
      triggerBadgeClass = "font-medium text-danger";
      labelText = `${formatShortDate(cleanStartDate)} → ${formatShortDate(cleanDueDate)}`;
    } else {
      triggerBadgeClass = "font-medium text-signal";
      labelText = `${formatShortDate(cleanStartDate)} → ${formatShortDate(cleanDueDate)}`;
    }
  } else if (cleanDueDate) {
    if (isOverdue) {
      triggerBadgeClass = "font-medium text-danger";
      labelText = `${formatShortDate(cleanDueDate)}`;
    } else if (isToday) {
      triggerBadgeClass = "font-medium text-signal";
      labelText = "Hoy";
    } else if (isTomorrow) {
      triggerBadgeClass = "text-info";
      labelText = "Mañana";
    } else {
      triggerBadgeClass = "text-muted hover:text-ink";
      labelText = formatShortDate(cleanDueDate);
    }
  }

  const tooltipText = hasRange
    ? `Plazo: ${cleanStartDate} hasta ${cleanDueDate}`
    : cleanDueDate
    ? `Vence: ${cleanDueDate}`
    : "Asignar fecha";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        title={tooltipText}
        className={`font-hud flex shrink-0 cursor-pointer items-center gap-1 rounded text-xs transition-colors ${triggerBadgeClass} ${className}`}
      >
        {isOverdue ? (
          <AlertCircle size={11} className="shrink-0" />
        ) : (
          <Calendar size={11} className="shrink-0" />
        )}
        <span className={`truncate ${hasRange ? (compact ? "max-w-[100px]" : "max-w-[130px]") : "max-w-[70px]"}`}>
          {labelText}
        </span>
      </button>

      {isOpen && coords &&
        createPortal(
          <div
            ref={popoverRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: "220px",
              zIndex: 9999,
            }}
            className="bg-panel border border-border rounded-lg shadow-2xl p-2.5 flex flex-col gap-2 animate-in fade-in zoom-in-95 duration-100"
          >
            {/* Cabecera */}
            <div className="flex items-center justify-between pb-1.5 border-b border-border/50">
              <span className="font-hud text-2xs text-faint">
                Fecha de vencimiento
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-faint hover:text-ink p-0.5"
              >
                <X size={12} />
              </button>
            </div>

            {/* Accesos rápidos */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectDate(todayStr)}
                className={`text-left px-2 py-1.5 rounded text-xs font-hud transition-colors flex items-center gap-1.5 ${
                  cleanDueDate === todayStr
                    ? "bg-signal/20 text-signal border border-signal/40 font-medium"
                    : "bg-panelRaised hover:bg-panelRaised/80 text-ink border border-border/50"
                }`}
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => handleSelectDate(tomorrowStr)}
                className={`text-left px-2 py-1.5 rounded text-xs font-hud transition-colors flex items-center gap-1.5 ${
                  cleanDueDate === tomorrowStr
                    ? "bg-info/20 text-info border border-info/40 font-medium"
                    : "bg-panelRaised hover:bg-panelRaised/80 text-ink border border-border/50"
                }`}
              >
                Mañana
              </button>
              <button
                type="button"
                onClick={() => handleSelectDate(fridayStr)}
                className={`text-left px-2 py-1.5 rounded text-xs font-hud transition-colors flex items-center gap-1.5 ${
                  cleanDueDate === fridayStr
                    ? "bg-signal/20 text-signal border border-signal/40 font-medium"
                    : "bg-panelRaised hover:bg-panelRaised/80 text-ink border border-border/50"
                }`}
              >
                Viernes
              </button>
              <button
                type="button"
                onClick={() => handleSelectDate(mondayStr)}
                className={`text-left px-2 py-1.5 rounded text-xs font-hud transition-colors flex items-center gap-1.5 ${
                  cleanDueDate === mondayStr
                    ? "bg-signal/20 text-signal border border-signal/40 font-medium"
                    : "bg-panelRaised hover:bg-panelRaised/80 text-ink border border-border/50"
                }`}
              >
                Próx. Lun
              </button>
            </div>

            {/* Selector de fecha específica */}
            <div className="pt-1 border-t border-border/50">
              <label className="block text-2xs font-hud text-faint mb-1">
                Elegir día
              </label>
              <input
                type="date"
                value={cleanDueDate || ""}
                onChange={(e) => {
                  if (e.target.value) {
                    handleSelectDate(e.target.value);
                  }
                }}
                className="input w-auto cursor-pointer"
              />
            </div>

            {/* Botón para quitar fecha si ya tiene una */}
            {cleanDueDate && (
              <button
                type="button"
                onClick={() => handleSelectDate(null)}
                className="mt-0.5 text-center py-1 text-2xs text-muted hover:text-danger rounded hover:bg-danger/10 border border-transparent hover:border-danger/20 transition-colors font-hud"
              >
                ✕ Quitar fecha (Sin programar)
              </button>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
