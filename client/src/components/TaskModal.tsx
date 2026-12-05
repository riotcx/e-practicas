import { X, Trash2, Calendar, AlertCircle } from "lucide-react";
import { useState } from "react";
import { useWorkOS } from "../store";
import type { AssignedTo, Priority, Task, TaskStatus } from "../types";
import { STATUS_LABELS, ACTIVE_STATUS_ORDER } from "../types";
import { getDateShortcuts, getDaysOverdue } from "./QuickDatePicker";
import { checkWipLimit } from "../utils/wipLimit";
import { toLocalDateStr } from "../constants";
import { DynamicIcon } from "./DynamicIcon";

export function TaskModal({
  task,
  onClose,
}: {
  task?: Task | null;
  onClose: () => void;
}) {
  const { areas, areaMembers, tasks, updateTask, deleteTask, addTask, objectives } = useWorkOS();
  const isCreating = !task;

  const [title, setTitle] = useState(task ? task.title : "");
  const [description, setDescription] = useState(task ? task.description : "");
  const [priority, setPriority] = useState<Priority>(task ? task.priority : "P2");
  const [areaId, setAreaId] = useState(task?.area_id ?? "");
  const availableAssignees = areaId
    ? areaMembers.filter((m) => m.area_id === areaId)
    : areaMembers;
  const [objectiveId, setObjectiveId] = useState(task?.objective_id ?? "");
  const [status, setStatus] = useState<TaskStatus>(task ? task.status : "captura");
  const [assignedTo, setAssignedTo] = useState<AssignedTo>(task?.assigned_to ?? null);
  const [startDate, setStartDate] = useState<string | null>(
    task?.start_date ? task.start_date.slice(0, 10) : null
  );
  const [dueDate, setDueDate] = useState<string | null>(
    task?.due_date ? task.due_date.slice(0, 10) : null
  );
  const [wipError, setWipError] = useState<string | null>(null);

  const isRangeInvalid = !!(startDate && dueDate && startDate > dueDate);

  const { todayStr, tomorrowStr, fridayStr, mondayStr } = getDateShortcuts();
  const isOverdue = !!(dueDate && dueDate < todayStr && status !== "completado");
  const daysOverdue = isOverdue && dueDate ? getDaysOverdue(dueDate, todayStr) : 0;

  const relevantObjectives = objectives.filter(
    (o) => o.status === "activo" || o.id === task?.objective_id
  );
  const sortedObjectives = [...relevantObjectives].sort((a, b) => {
    if (areaId && a.area_id === areaId && b.area_id !== areaId) return -1;
    if (areaId && b.area_id === areaId && a.area_id !== areaId) return 1;
    return a.title.localeCompare(b.title);
  });

  const getOffsetDateStr = (days: number, fromDateStr?: string | null) => {
    const base = fromDateStr ? new Date(fromDateStr + "T00:00:00") : new Date();
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return toLocalDateStr(d);
  };

  const plus3Str = getOffsetDateStr(3, startDate);
  const plus5Str = getOffsetDateStr(5, startDate);
  const plus7Str = getOffsetDateStr(7, startDate);

  const handleQuickDuration = (days: number) => {
    const target = getOffsetDateStr(days, startDate);
    setDueDate(dueDate === target ? null : target);
  };

  const handleStatusChange = (newStatus: TaskStatus) => {
    if (newStatus === "en_ejecucion") {
      const wip = checkWipLimit("en_ejecucion", tasks, task?.id);
      if (!wip.allowed) {
        setWipError(wip.message || "Límite de WIP alcanzado: máximo 1 tarea en ejecución.");
        return;
      }
    }
    setWipError(null);
    setStatus(newStatus);
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    if (isRangeInvalid) return;

    if (status === "en_ejecucion") {
      const wip = checkWipLimit("en_ejecucion", tasks, task?.id);
      if (!wip.allowed) {
        setWipError(wip.message || "Límite de WIP alcanzado: máximo 1 tarea en ejecución.");
        return;
      }
    }

    if (isCreating) {
      await addTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        area_id: areaId || null,
        objective_id: objectiveId || null,
        status,
        assigned_to: assignedTo || null,
        start_date: startDate || null,
        due_date: dueDate || null,
      });
    } else {
      await updateTask(task.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        area_id: areaId || null,
        objective_id: objectiveId || null,
        status,
        assigned_to: assignedTo || null,
        start_date: startDate || null,
        due_date: dueDate || null,
      });
    }
    onClose();
  };

  const handleDelete = async () => {
    if (task) {
      await deleteTask(task.id);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface my-auto flex max-h-[90dvh] w-full max-w-lg flex-col shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3 sm:px-5">
          <h2 className="text-base font-semibold text-ink">{isCreating ? "Nueva tarea" : "Editar tarea"}</h2>
          <button onClick={onClose} aria-label="Cerrar" data-modal-close className="btn btn-ghost btn-sm btn-icon -mr-1">
            <X size={15} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 scrollbar-thin sm:p-5">
          {/* Alerta de Límite de WIP */}
          {wipError && (
            <div role="alert" className="flex items-start justify-between rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
              <span>{wipError}</span>
              <button
                type="button"
                onClick={() => setWipError(null)}
                className="text-faint hover:text-danger ml-2 shrink-0"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Título de la tarea"
            placeholder={isCreating ? "Título de la nueva tarea" : "Título de la tarea"}
            autoFocus
            className="input h-10 shrink-0 text-base font-medium w-auto"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-label="Descripción"
            placeholder="Descripción (opcional)"
            rows={3}
            className="input min-h-[72px] shrink-0 resize-y"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Prioridad</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="input"
              >
                <option value="P1">P1</option>
                <option value="P2">P2</option>
                <option value="P3">P3</option>
              </select>
            </div>
            <div>
              <div className="flex items-start justify-between">
                <label className="field-label">Área</label>
                {(() => {
                  const sel = areas.find((a) => a.id === areaId);
                  if (!sel) return null;
                  return (
                    <DynamicIcon icon={sel.icon} color={sel.color} size={13} title={sel.name} />
                  );
                })()}
              </div>
              <select
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                className="input"
              >
                <option value="">Sin área</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Estado</label>
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                className="input"
              >
                {ACTIVE_STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Responsable</label>
              <select
                value={assignedTo ?? ""}
                onChange={(e) => setAssignedTo((e.target.value || null) as AssignedTo)}
                className="input"
              >
                <option value="">Sin asignar</option>
                {availableAssignees.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.name} ({m.role === "leader" ? "Líder" : "Practicante"})
                  </option>
                ))}
                <option value="equipo">Todo el equipo</option>
              </select>
            </div>
          </div>

          {/* PLAZO & FECHAS (INICIO Y FIN) */}
          <div className="flex flex-col gap-3 border-y border-border py-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
                <Calendar size={13} className="text-muted" />
                Plazo y vencimiento
              </span>
              {isOverdue && (
                <span className="flex items-center gap-1 text-xs font-medium text-danger">
                  <AlertCircle size={10} />
                  Vencida hace {daysOverdue} {daysOverdue === 1 ? "día" : "días"}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {/* Fecha de Inicio */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs font-medium text-muted">
                  <span>Inicio (opcional)</span>
                  {startDate && (
                    <button
                      type="button"
                      onClick={() => setStartDate(null)}
                      className="text-faint hover:text-danger flex items-center gap-0.5"
                    >
                      <X size={10} /> Quitar
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={startDate || ""}
                  onChange={(e) => setStartDate(e.target.value || null)}
                  className="input w-auto cursor-pointer [color-scheme:dark]"
                />
              </div>

              {/* Fecha de Vencimiento / Fin */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs font-medium text-muted">
                  <span>Vence / fin</span>
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => setDueDate(null)}
                      className="text-faint hover:text-danger flex items-center gap-0.5"
                    >
                      <X size={10} /> Quitar
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={dueDate || ""}
                  onChange={(e) => setDueDate(e.target.value || null)}
                  className="input w-auto cursor-pointer [color-scheme:dark]"
                />
              </div>
            </div>

            {isRangeInvalid && (
              <p className="text-2xs text-danger font-hud bg-danger/10 p-1.5 rounded border border-danger/25 flex items-center gap-1">
                <AlertCircle size={12} />
                La fecha de inicio no puede ser posterior a la fecha de vencimiento.
              </p>
            )}

            {startDate && dueDate && !isRangeInvalid && (
              <div className="text-2xs font-hud text-signal bg-signal/10 px-2 py-1 rounded border border-signal/20 flex items-center justify-between">
                <span>Plazo configurado: {Math.max(1, Math.round((new Date(dueDate + "T00:00:00").getTime() - new Date(startDate + "T00:00:00").getTime()) / (1000 * 60 * 60 * 24)) + 1)} días</span>
                <span>{startDate} → {dueDate}</span>
              </div>
            )}

            {/* Accesos rápidos para Plazo y Fecha de Vencimiento */}
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              
              <button
                type="button"
                onClick={() => setDueDate(dueDate === todayStr ? null : todayStr)}
                aria-pressed={dueDate === todayStr}
                className={`btn btn-sm ${dueDate === todayStr ? "border-signal/40 bg-signal/10 text-signal" : "btn-secondary text-muted"}`}
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => setDueDate(dueDate === tomorrowStr ? null : tomorrowStr)}
                aria-pressed={dueDate === tomorrowStr}
                className={`btn btn-sm ${dueDate === tomorrowStr ? "border-signal/40 bg-signal/10 text-signal" : "btn-secondary text-muted"}`}
              >
                Mañana
              </button>
              <button
                type="button"
                onClick={() => handleQuickDuration(3)}
                aria-pressed={dueDate === plus3Str}
                className={`btn btn-sm ${dueDate === plus3Str ? "border-signal/40 bg-signal/10 text-signal" : "btn-secondary text-muted"}`}
              >
                +3 días
              </button>
              <button
                type="button"
                onClick={() => handleQuickDuration(5)}
                aria-pressed={dueDate === plus5Str}
                className={`btn btn-sm ${dueDate === plus5Str ? "border-signal/40 bg-signal/10 text-signal" : "btn-secondary text-muted"}`}
              >
                +5 días
              </button>
              <button
                type="button"
                onClick={() => handleQuickDuration(7)}
                aria-pressed={dueDate === plus7Str}
                className={`btn btn-sm ${dueDate === plus7Str ? "border-signal/40 bg-signal/10 text-signal" : "btn-secondary text-muted"}`}
              >
                +7 días
              </button>
              {dueDate && (
                <button
                  type="button"
                  onClick={() => {
                    setDueDate(null);
                    setStartDate(null);
                  }}
                  className="btn btn-ghost btn-sm ml-auto"
                >
                  Quitar fechas
                </button>
              )}
            </div>
          </div>

          {/* OBJETIVO SEMANAL (OPCIONAL) */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label className="field-label">Objetivo semanal</label>
              <span className="text-xs text-faint">Opcional</span>
            </div>
            <select
              value={objectiveId}
              onChange={(e) => setObjectiveId(e.target.value)}
              className="input"
            >
              <option value="">Sin objetivo semanal</option>
              {sortedObjectives.map((o) => {
                const objArea = areas.find((a) => a.id === o.area_id);
                const isSameArea = areaId && o.area_id === areaId;
                return (
                  <option key={o.id} value={o.id}>
                    {isSameArea ? "★ " : ""}{o.title} {objArea ? `(${objArea.name})` : ""}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-4 py-3 sm:px-5">
          {!isCreating ? (
            <button
              onClick={handleDelete}
              className="btn btn-ghost hover:text-danger"
            >
              <Trash2 size={13} />
              Eliminar
            </button>
          ) : (
            <div />
          )}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="btn btn-ghost"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="btn btn-primary"
            >
              {isCreating ? "Crear tarea" : "Guardar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
