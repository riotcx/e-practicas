import { useState, type FormEvent } from "react";
import { Plus, Calendar, AlertCircle } from "lucide-react";
import { useWorkOS } from "../store";
import type { AssignedTo, Priority, TaskStatus } from "../types";
import { USERS } from "../auth";
import { toLocalDateStr } from "../constants";
import { formatShortDate } from "./QuickDatePicker";

interface QuickAddProps {
  defaultStatus: TaskStatus;
  placeholder?: string;
  defaultDueDate?: string;
  compact?: boolean;
}

// Parsea algo como: "Revisar flujo de caja P1 #finanzas @equipo"
function parseQuickAdd(raw: string, areaNames: { id: string; name: string }[]) {
  let text = raw.trim();
  let priority: Priority = "P2";

  const priorityMatch = text.match(/\bP([123])\b/i);
  if (priorityMatch) {
    priority = `P${priorityMatch[1]}` as Priority;
    text = text.replace(priorityMatch[0], "").trim();
  }

  let area_id: string | null = null;
  const tagMatch = text.match(/#(\S+)/);
  if (tagMatch) {
    const tag = tagMatch[1].toLowerCase();
    const found = areaNames.find(
      (a) => a.name.toLowerCase().replace(/\s+/g, "") .includes(tag) || tag.includes(a.name.toLowerCase().split(" ")[0])
    );
    if (found) area_id = found.id;
    text = text.replace(tagMatch[0], "").trim();
  }

  let assigned_to: string | null = null;
  const mentionMatch = text.match(/@(\S+)/);
  if (mentionMatch) {
    const tag = mentionMatch[1].toLowerCase();
    if (tag === "equipo" || tag === "ambos") {
      assigned_to = "equipo";
    } else {
      const foundUser = Object.values(USERS).find((u) =>
        u.name.toLowerCase().includes(tag)
      );
      if (foundUser) assigned_to = foundUser.uid;
    }
    text = text.replace(mentionMatch[0], "").trim();
  }

  return { title: text.replace(/\s{2,}/g, " ").trim(), priority, area_id, assigned_to };
}

export function QuickAdd({ defaultStatus, placeholder, defaultDueDate, compact = false }: QuickAddProps) {
  const { areas, addTask } = useWorkOS();
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showDates, setShowDates] = useState(false);
  const [startDate, setStartDate] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>(defaultDueDate || "");

  const isRangeInvalid = Boolean(startDate && dueDate && startDate > dueDate);
  const hasRange = Boolean(startDate && dueDate && startDate < dueDate);
  const diffDays = hasRange
    ? Math.max(1, Math.round((new Date(dueDate + "T00:00:00").getTime() - new Date(startDate + "T00:00:00").getTime()) / (1000 * 60 * 60 * 24)) + 1)
    : 0;

  const handleQuickDuration = (days: number) => {
    const start = startDate ? new Date(startDate + "T00:00:00") : new Date();
    const startStr = startDate || toLocalDateStr(start);
    const d = new Date(start);
    d.setDate(d.getDate() + days);
    setStartDate(startStr);
    setDueDate(toLocalDateStr(d));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim() || submitting || isRangeInvalid) return;
    setSubmitting(true);
    const { title, priority, area_id, assigned_to } = parseQuickAdd(value, areas);
    if (!title) {
      setSubmitting(false);
      return;
    }
    try {
      await addTask({
        title,
        priority,
        area_id,
        assigned_to: (assigned_to as AssignedTo) || undefined,
        status: defaultStatus,
        start_date: startDate || null,
        due_date: dueDate || defaultDueDate || (defaultStatus === "hoy" ? toLocalDateStr(new Date()) : null),
      });
      setValue("");
      setStartDate("");
      setDueDate(defaultDueDate || "");
      setShowDates(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-base px-2.5 transition-colors focus-within:border-signal hover:border-borderLight [@media(pointer:coarse)]:h-10">
          <Plus size={15} className="shrink-0 text-faint" />
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label="Nueva tarea"
            placeholder={placeholder ?? "Revisar flujo de caja P1 #finanzas"}
            className="w-full text-ellipsis bg-transparent text-sm text-ink outline-none placeholder:text-faint focus-visible:!border-0 focus-visible:!shadow-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowDates(!showDates)}
          aria-expanded={showDates}
          aria-label="Definir plazo o fechas de inicio y fin"
          className={`btn h-9 [@media(pointer:coarse)]:h-10 ${
            showDates || startDate || (dueDate && dueDate !== defaultDueDate)
              ? "border-signal/40 bg-signal/10 text-signal"
              : "btn-secondary text-muted"
          }`}
          title="Definir plazo o fechas de inicio y fin"
        >
          <Calendar size={13} />
          <span className={hasRange || (dueDate && dueDate !== defaultDueDate) ? "" : "hidden sm:inline"}>
            {hasRange
              ? `${formatShortDate(startDate)} → ${formatShortDate(dueDate)}`
              : dueDate && dueDate !== defaultDueDate
              ? formatShortDate(dueDate)
              : "Plazo"}
          </span>
        </button>

        <button
          type="submit"
          disabled={!value.trim() || submitting || isRangeInvalid}
          className={`btn h-9 [@media(pointer:coarse)]:h-10 ${value.trim() ? "btn-primary" : "btn-secondary"}`}
        >
          Agregar
        </button>
      </form>

      {/* Panel desplegable de Plazo & Fechas para la tarea nueva */}
      {showDates && (
        <div className="surface flex flex-col gap-3 p-3 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-ink">
              <Calendar size={13} className="text-muted" />
              Plazo de ejecución
            </span>
            <div className="flex items-center gap-2">
              {(startDate || dueDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("");
                    setDueDate(defaultDueDate || "");
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  Limpiar fechas
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowDates(false)}
                className="btn btn-ghost btn-sm"
              >
                Cerrar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="field-label mb-0">Fecha de inicio (opcional)</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input [color-scheme:dark] cursor-pointer w-auto"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="field-label mb-0">Fecha de fin / vencimiento</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="input [color-scheme:dark] cursor-pointer w-auto"
              />
            </div>
          </div>

          {/* Atajos de plazo rápido */}
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-xs text-muted">Atajos:</span>
            <button
              type="button"
              onClick={() => {
                const today = toLocalDateStr(new Date());
                setStartDate("");
                setDueDate(today);
              }}
              className="btn btn-secondary btn-sm"
            >
              Solo Hoy
            </button>
            <button
              type="button"
              onClick={() => handleQuickDuration(3)}
              className="btn btn-secondary btn-sm"
            >
              +3 días
            </button>
            <button
              type="button"
              onClick={() => handleQuickDuration(5)}
              className="btn btn-secondary btn-sm"
            >
              +5 días
            </button>
            <button
              type="button"
              onClick={() => handleQuickDuration(7)}
              className="btn btn-secondary btn-sm"
            >
              +7 días (1 sem)
            </button>
          </div>

          {isRangeInvalid && (
            <p className="text-2xs text-danger font-hud bg-danger/10 p-1.5 rounded border border-danger/25 flex items-center gap-1">
              <AlertCircle size={12} />
              La fecha de inicio no puede ser posterior a la fecha de fin.
            </p>
          )}

          {hasRange && (
            <div className="text-2xs font-hud text-signal bg-signal/10 px-2 py-1 rounded border border-signal/20 flex items-center justify-between">
              <span>Plazo configurado: {diffDays} días de ejecución</span>
              <span>{startDate} → {dueDate}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
