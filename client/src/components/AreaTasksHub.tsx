import React, { useState, type FormEvent } from "react";
import { CheckCircle2, Circle, Plus, ArrowRight, User, Calendar, AlertCircle } from "lucide-react";
import { useWorkOS } from "../store";
import { USERS } from "../auth";
import type { Priority, Task } from "../types";
import { formatShortDate } from "./QuickDatePicker";
import { toLocalDateStr } from "../constants";

interface AreaTasksHubProps {
  areaId: string;
  areaName?: string;
  onNavigateToKanban?: () => void;
}

export function AreaTasksHub({ areaId, areaName, onNavigateToKanban }: AreaTasksHubProps) {
  const { tasks, areaMembers, addTask, updateTask } = useWorkOS();
  const membersInArea = areaMembers.filter((m) => m.area_id === areaId);
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("pending");
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState<Priority>("P2");
  const [newAssignedTo, setNewAssignedTo] = useState<string>("ambos");
  const [newStartDate, setNewStartDate] = useState<string>("");
  const [newDueDate, setNewDueDate] = useState<string>("");

  const isRangeInvalid = Boolean(newStartDate && newDueDate && newStartDate > newDueDate);
  const hasRange = Boolean(newStartDate && newDueDate && newStartDate < newDueDate);
  const diffDays = hasRange
    ? Math.max(1, Math.round((new Date(newDueDate + "T00:00:00").getTime() - new Date(newStartDate + "T00:00:00").getTime()) / (1000 * 60 * 60 * 24)) + 1)
    : 0;

  const handleQuickDuration = (days: number) => {
    const start = newStartDate ? new Date(newStartDate + "T00:00:00") : new Date();
    const startStr = newStartDate || toLocalDateStr(start);
    const due = new Date(start);
    due.setDate(due.getDate() + days);
    setNewStartDate(startStr);
    setNewDueDate(toLocalDateStr(due));
  };

  const areaTasks = tasks.filter((t) => t.area_id === areaId);
  const completedTasks = areaTasks.filter((t) => t.status === "completado");
  const pendingTasks = areaTasks.filter((t) => t.status !== "completado");

  const filteredTasks = areaTasks.filter((t) => {
    if (filter === "pending") return t.status !== "completado";
    if (filter === "completed") return t.status === "completado";
    return true;
  });

  const handleToggleTask = async (task: Task) => {
    try {
      if (task.status === "completado") {
        await updateTask(task.id, { status: "hoy", completed_at: null });
      } else {
        await updateTask(task.id, { status: "completado", completed_at: new Date().toISOString() });
      }
    } catch (e) {
      console.error("Error updating task status:", e);
    }
  };

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || isRangeInvalid) return;

    try {
      await addTask({
        title: newTitle.trim(),
        description: "",
        status: "hoy",
        priority: newPriority,
        area_id: areaId,
        assigned_to: newAssignedTo as any,
        start_date: newStartDate || null,
        due_date: newDueDate || (newStartDate ? newStartDate : null),
      });
      setNewTitle("");
      setNewStartDate("");
      setNewDueDate("");
      setIsAdding(false);
    } catch (e) {
      console.error("Error creating area task:", e);
    }
  };

  const getAssigneeLabel = (assigned?: string | null) => {
    if (!assigned) return "Sin asignar";
    if (assigned === "ambos" || assigned === "equipo") return "Equipo";
    return areaMembers.find((m) => m.uid === assigned)?.name || USERS[assigned]?.name || assigned;
  };

  const getPriorityBadge = (priority: Priority) => {
    switch (priority) {
      case "P1":
        return <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">P1 Alta</span>;
      case "P2":
        return <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">P2 Media</span>;
      case "P3":
        return <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">P3 Baja</span>;
      default:
        return null;
    }
  };

  return (
    <div className="w-full bg-panel border border-border rounded-xl p-4 sm:p-5 flex flex-col gap-4 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-ink text-sm sm:text-base">
                Operaciones & Tareas Activas
              </h3>
              <span className="text-xs font-hud px-2 py-0.5 rounded-full bg-panelRaised border border-border text-faint">
                {pendingTasks.length} pendientes · {completedTasks.length} completadas
              </span>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Ejecución directa en {areaName || "esta área"}
            </p>
          </div>
        </div>

        {/* Action Controls & Filters */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex bg-panelRaised border border-border rounded-lg p-0.5 text-xs font-hud">
            <button
              onClick={() => setFilter("pending")}
              className={`px-2.5 py-1 rounded transition-colors ${
                filter === "pending"
                  ? "bg-signal/20 text-signal font-medium shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              Pendientes ({pendingTasks.length})
            </button>
            <button
              onClick={() => setFilter("completed")}
              className={`px-2.5 py-1 rounded transition-colors ${
                filter === "completed"
                  ? "bg-signal/20 text-signal font-medium shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              Completadas ({completedTasks.length})
            </button>
            <button
              onClick={() => setFilter("all")}
              className={`px-2.5 py-1 rounded transition-colors ${
                filter === "all"
                  ? "bg-signal/20 text-signal font-medium shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              Todas ({areaTasks.length})
            </button>
          </div>

          <button
            onClick={() => setIsAdding(!isAdding)}
            className="btn btn-primary ml-auto sm:ml-0"
          >
            <Plus size={13} />
            <span>Tarea Rápida</span>
          </button>

          {onNavigateToKanban && (
            <button
              onClick={onNavigateToKanban}
              className="btn btn-secondary btn-sm"
              title="Ir al tablero completo de Tareas"
            >
              <span>Ver Kanban</span>
              <ArrowRight size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Quick Add Form */}
      {isAdding && (
        <form onSubmit={handleQuickAdd} className="bg-panelRaised border border-border/80 rounded-lg p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-hud text-2xs text-signal font-medium">
              + Nueva tarea en {areaName || "esta área"}
            </span>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="text-faint hover:text-ink text-xs font-hud"
            >
              Cancelar
            </button>
          </div>

          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="¿Qué tarea operativa se debe ejecutar?"
            className="input"
            autoFocus
          />

          {/* PLAZO & FECHAS (INICIO Y FIN) */}
          <div className="bg-panel/70 border border-border/70 rounded-lg p-2.5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-hud text-2xs text-faint flex items-center gap-1">
                <Calendar size={11} className="text-signal" />
                Plazo & fechas (inicio y fin)
              </span>
              {(newStartDate || newDueDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setNewStartDate("");
                    setNewDueDate("");
                  }}
                  className="text-2xs font-hud text-faint hover:text-danger transition-colors"
                >
                  Limpiar fechas
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-2xs font-hud text-muted">Fecha de inicio (opcional)</label>
                <input
                  type="date"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  className="input [color-scheme:dark] cursor-pointer w-auto"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-2xs font-hud text-muted">Fecha de fin / vencimiento</label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="input [color-scheme:dark] cursor-pointer w-auto"
                />
              </div>
            </div>

            {/* Atajos de duración rápida */}
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-2xs font-hud text-faint">Atajos de plazo:</span>
              <button
                type="button"
                onClick={() => {
                  const today = toLocalDateStr(new Date());
                  setNewStartDate("");
                  setNewDueDate(today);
                }}
                className="text-2xs font-hud px-2 py-0.5 rounded bg-panelRaised border border-border hover:border-signal/40 text-muted hover:text-ink transition-colors"
              >
                Solo Hoy
              </button>
              <button
                type="button"
                onClick={() => handleQuickDuration(3)}
                className="text-2xs font-hud px-2 py-0.5 rounded bg-panelRaised border border-border hover:border-signal/40 text-muted hover:text-ink transition-colors"
              >
                +3 días
              </button>
              <button
                type="button"
                onClick={() => handleQuickDuration(5)}
                className="text-2xs font-hud px-2 py-0.5 rounded bg-panelRaised border border-border hover:border-signal/40 text-muted hover:text-ink transition-colors"
              >
                +5 días
              </button>
              <button
                type="button"
                onClick={() => handleQuickDuration(7)}
                className="text-2xs font-hud px-2 py-0.5 rounded bg-panelRaised border border-border hover:border-signal/40 text-muted hover:text-ink transition-colors"
              >
                +7 días (1 sem)
              </button>
            </div>

            {/* Aviso de error si inicio > fin */}
            {isRangeInvalid && (
              <p className="text-2xs text-danger font-hud bg-danger/10 p-1.5 rounded border border-danger/25 flex items-center gap-1">
                <AlertCircle size={12} />
                La fecha de inicio no puede ser posterior a la fecha de fin.
              </p>
            )}

            {/* Resumen del plazo */}
            {hasRange && (
              <div className="text-2xs font-hud text-signal bg-signal/10 px-2 py-1 rounded border border-signal/20 flex items-center justify-between">
                <span>Plazo configurado: {diffDays} días de ejecución</span>
                <span>{newStartDate} → {newDueDate}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-2xs font-hud text-muted">Prioridad:</span>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as Priority)}
                  className="input w-auto"
                >
                  <option value="P1">P1 - Alta</option>
                  <option value="P2">P2 - Media</option>
                  <option value="P3">P3 - Baja</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-2xs font-hud text-muted">Responsable:</span>
                <select
                  value={newAssignedTo}
                  onChange={(e) => setNewAssignedTo(e.target.value)}
                  className="input w-auto"
                >
                  <option value="equipo">Todo el equipo</option>
                  {membersInArea.map((m) => (
                    <option key={m.uid} value={m.uid}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={!newTitle.trim() || isRangeInvalid}
              className="btn btn-primary btn-sm"
            >
              Crear Tarea
            </button>
          </div>
        </form>
      )}

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="text-center py-6 border border-dashed border-border/70 rounded-lg">
          <p className="text-xs sm:text-sm text-muted">
            {filter === "pending"
              ? "¡Al día! No hay tareas pendientes en esta área."
              : filter === "completed"
              ? "Aún no hay tareas marcadas como completadas."
              : "No hay tareas registradas para esta área."}
          </p>
          <button
            onClick={() => setIsAdding(true)}
            className="mt-2 text-xs font-hud text-signal hover:underline"
          >
            + Registrar primera tarea rápida
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {filteredTasks.map((t) => {
            const isDone = t.status === "completado";
            const assigneeName = getAssigneeLabel(t.assigned_to);

            return (
              <div
                key={t.id}
                className={`group flex items-start justify-between gap-3 p-3 rounded-lg border transition-all ${
                  isDone
                    ? "bg-panelRaised/40 border-border/50 text-faint"
                    : "bg-panelRaised/90 border-border hover:border-borderLight hover:bg-panelRaised"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <button
                    onClick={() => handleToggleTask(t)}
                    className={`mt-0.5 shrink-0 transition-colors ${
                      isDone ? "text-done hover:text-faint" : "text-muted hover:text-done"
                    }`}
                    title={isDone ? "Marcar como pendiente" : "Marcar como completada"}
                  >
                    {isDone ? (
                      <CheckCircle2 size={16} className="text-done" />
                    ) : (
                      <Circle size={16} className="hover:stroke-done" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm font-medium leading-snug break-words ${
                        isDone ? "line-through text-muted/70" : "text-ink"
                      }`}
                    >
                      {t.title}
                    </p>

                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      {getPriorityBadge(t.priority)}

                      <span className="flex items-center gap-1 text-2xs font-hud text-faint bg-panel px-1.5 py-0.5 rounded border border-border/40">
                        <User size={10} className="shrink-0" />
                        <span>{assigneeName}</span>
                      </span>

                      {t.status && t.status !== "completado" && (
                        <span className="text-2xs font-hud text-muted px-1.5 py-0.5 rounded bg-panel border border-border/40">
                          {t.status.replace("_", " ")}
                        </span>
                      )}

                      {t.start_date && t.due_date && t.start_date.slice(0, 10) < t.due_date.slice(0, 10) ? (
                        <span className="flex items-center gap-1 text-2xs font-hud text-signal bg-signal/10 px-1.5 py-0.5 rounded border border-signal/25">
                          <span>{formatShortDate(t.start_date)} → {formatShortDate(t.due_date)}</span>
                        </span>
                      ) : t.due_date ? (
                        <span className="flex items-center gap-1 text-2xs font-hud text-muted bg-panel px-1.5 py-0.5 rounded border border-border/40">
                          <Calendar size={10} className="text-faint" />
                          <span>{formatShortDate(t.due_date)}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
