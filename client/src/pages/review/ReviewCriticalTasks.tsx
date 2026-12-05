import { DynamicIcon } from "../../components/DynamicIcon";
import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Calendar,
  User,
  Zap,
  ArrowRight,
  ShieldAlert,
  Check,
  X,
  Clock,
} from "lucide-react";
import type { Task, Area, Priority, AssignedTo, ReviewTaskDecision } from "../../types";
import { AssigneeBadge } from "../../components/AssigneeBadge";
import { useWorkOS } from "../../store";
import { USERS } from "../../auth";
import type { CriticalTaskItem } from "../../utils/reviewMetrics";
import { formatShortDate } from "../../components/QuickDatePicker";
import { toLocalDateStr } from "../../constants";

interface ReviewCriticalTasksProps {
  criticalItems: CriticalTaskItem[];
  areas: Area[];
  taskDecisions: Record<string, ReviewTaskDecision>;
  onRecordDecision: (taskId: string, decision: ReviewTaskDecision) => Promise<void>;
  onCompleteTask: (taskId: string) => Promise<void>;
  onUpdateTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
}

const ROOT_CAUSES = [
  "Alcance excesivo / mal acotada",
  "Dependencia de tercero o cliente",
  "Falta de claridad en requerimientos",
  "Baja prioridad real frente a urgencias",
  "Falta de capacidad o tiempo",
  "Evitación / procrastinación",
  "Bloqueo técnico externo",
  "Estimación de esfuerzo incorrecta",
];

export function ReviewCriticalTasks({
  criticalItems,
  areas,
  taskDecisions,
  onRecordDecision,
  onCompleteTask,
  onUpdateTask,
}: ReviewCriticalTasksProps) {
  const { areaMembers } = useWorkOS();
  const [rescheduleModalTask, setRescheduleModalTask] = useState<Task | null>(null);
  const [newDueDate, setNewDueDate] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [rootCause, setRootCause] = useState<string>(ROOT_CAUSES[0]);
  const [preventiveAction, setPreventiveAction] = useState<string>("");
  const [newAssignedTo, setNewAssignedTo] = useState<AssignedTo>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));

  const openRescheduleModal = (task: Task) => {
    setRescheduleModalTask(task);
    // Sugerir lunes siguiente por defecto
    const d = new Date();
    d.setDate(d.getDate() + 3);
    setNewDueDate(toLocalDateStr(d));
    setReason("");
    setRootCause(ROOT_CAUSES[0]);
    setPreventiveAction("");
    setNewAssignedTo(task.assigned_to || null);
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleModalTask || !newDueDate) return;
    setSubmitting(true);
    try {
      const decision: ReviewTaskDecision = {
        action: "rescheduled",
        new_due_date: newDueDate,
        new_assigned_to: newAssignedTo || undefined,
        reason: reason.trim() || "Reprogramada en Review semanal",
        root_cause: rootCause,
        preventive_action: preventiveAction.trim() || undefined,
        timestamp: new Date().toISOString(),
      };

      // Actualizar la tarea en Firestore
      await onUpdateTask(rescheduleModalTask.id, {
        due_date: newDueDate,
        assigned_to: newAssignedTo,
      });

      // Registrar decisión en la review
      await onRecordDecision(rescheduleModalTask.id, decision);
      setRescheduleModalTask(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickComplete = async (taskId: string) => {
    await onCompleteTask(taskId);
    await onRecordDecision(taskId, {
      action: "completed",
      reason: "Concluida durante el triaje de Review semanal",
      timestamp: new Date().toISOString(),
    });
  };

  const handleReassign = async (task: Task, target: AssignedTo) => {
    await onUpdateTask(task.id, { assigned_to: target });
    const targetLabel =
      target === "ambos" || target === "equipo"
        ? "Equipo"
        : target
        ? areaMembers.find((m) => m.uid === target)?.name || USERS[target]?.name || target
        : "Sin asignar";
    await onRecordDecision(task.id, {
      action: "reassigned",
      new_assigned_to: target || undefined,
      reason: `Reasignada a ${targetLabel}`,
      timestamp: new Date().toISOString(),
    });
  };

  const handlePriorityChange = async (task: Task, priority: Priority) => {
    await onUpdateTask(task.id, { priority });
    await onRecordDecision(task.id, {
      action: "priority_changed",
      new_priority: priority,
      reason: `Prioridad ajustada a ${priority} en Review`,
      timestamp: new Date().toISOString(),
    });
  };

  const handleDismissDecision = async (task: Task) => {
    await onRecordDecision(task.id, {
      action: "dismissed",
      reason: "Aceptada como pendiente sin modificación inmediata",
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
          <ShieldAlert size={16} className="text-signal" />
          Diagnóstico de Tareas Críticas y Triaje
        </h2>
        <p className="text-xs text-muted mt-0.5">
          Prohibido arrastrar tareas en silencio. Cada tarea crítica debe recibir una decisión
          explícita (completar, reprogramar con causa raíz, reasignar o cambiar prioridad).
        </p>
      </div>

      {criticalItems.length === 0 ? (
        <div className="text-center py-10 bg-panel border border-done/30 rounded-lg">
          <CheckCircle2 size={28} className="text-done mx-auto mb-2" />
          <p className="text-sm font-semibold text-ink">Cero tareas críticas pendientes</p>
          <p className="text-xs text-muted mt-0.5">
            No hay tareas atrasadas, arrastradas ni prioridades P1 pendientes en esta semana.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {criticalItems.map(({ task, reasons, daysOverdue }) => {
            const area = task.area_id ? areaById[task.area_id] : null;
            const existingDecision = taskDecisions[task.id];

            return (
              <div
                key={task.id}
                className={`bg-panel border rounded-lg p-4 transition-all ${
                  existingDecision
                    ? "border-done/30 bg-done/5"
                    : "border-border hover:border-signal/40"
                }`}
              >
                {/* Cabecera de la tarea */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-2xs font-hud px-1.5 py-0.5 rounded border font-semibold ${
                        task.priority === "P1"
                          ? "bg-danger/20 text-danger border-danger/40"
                          : "bg-signal/20 text-signal border-signal/40"
                      }`}
                    >
                      {task.priority}
                    </span>
                    <h3 className="text-sm font-semibold text-ink truncate">{task.title}</h3>

                    {/* Motivos de ser crítica */}
                    <div className="flex items-center gap-1">
                      {reasons.map((r) => (
                        <span
                          key={r}
                          className="text-2xs font-hud px-1.5 py-0.2 rounded bg-panelRaised border border-border text-muted"
                        >
                          {r === "atrasada" && daysOverdue
                            ? `${daysOverdue}d atraso`
                            : r === "p1_pendiente"
                            ? "P1 Crítica"
                            : r === "sin_responsable"
                            ? "Sin asignar"
                            : r === "huerfana"
                            ? "Huérfana"
                            : "Arrastrada"}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-xs font-hud">
                    {area && (
                      <span className="text-muted flex items-center gap-1">
                        <DynamicIcon icon={area.icon} color={area.color} size={13} className="shrink-0" />
                        <span>{area.name}</span>
                      </span>
                    )}
                    <AssigneeBadge assignedTo={task.assigned_to} size="sm" />
                    {task.due_date && (
                      <span className="text-faint">
                        Plazo: {formatShortDate(task.due_date.slice(0, 10))}
                      </span>
                    )}
                  </div>
                </div>

                {/* Si ya tiene decisión registrada */}
                {existingDecision ? (
                  <div className="mt-2 text-xs bg-panelRaised/70 border border-border rounded p-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-done font-hud">
                      <Check size={14} />
                      <span>
                        Decisión registrada: <strong>{existingDecision.action}</strong>
                        {existingDecision.new_due_date &&
                          ` → Nueva fecha: ${formatShortDate(existingDecision.new_due_date)}`}
                        {existingDecision.root_cause && ` · Causa: ${existingDecision.root_cause}`}
                      </span>
                    </div>
                    <button
                      onClick={() => openRescheduleModal(task)}
                      className="text-2xs font-hud text-muted hover:text-ink underline"
                    >
                      Editar
                    </button>
                  </div>
                ) : (
                  /* Botones de Acción de Triaje */
                  <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap items-center gap-2">
                    {/* 1. Completar */}
                    <button
                      onClick={() => handleQuickComplete(task.id)}
                      className="text-xs font-hud px-2.5 py-1 rounded bg-done/15 text-done border border-done/30 hover:bg-done/25 transition-colors flex items-center gap-1"
                    >
                      <CheckCircle2 size={12} />
                      <span>Completar</span>
                    </button>

                    {/* 2. Reprogramar */}
                    <button
                      onClick={() => openRescheduleModal(task)}
                      className="btn btn-primary"
                    >
                      <Calendar size={12} />
                      <span>Reprogramar...</span>
                    </button>

                    {/* 3. Reasignar */}
                    <div className="flex items-center gap-1 bg-panelRaised rounded border border-border px-1.5 py-0.5">
                      <User size={11} className="text-muted" />
                      <select
                        value={task.assigned_to || ""}
                        onChange={(e) => handleReassign(task, e.target.value || null)}
                        className="bg-transparent text-2xs font-hud text-ink outline-none"
                      >
                        <option value="" className="bg-panel">Sin asignar</option>
                        {areaMembers.map((m) => (
                          <option key={m.uid} value={m.uid} className="bg-panel">
                            {m.name}
                          </option>
                        ))}
                        <option value="equipo" className="bg-panel">Equipo</option>
                      </select>
                    </div>

                    {/* 4. Cambiar Prioridad */}
                    <div className="flex items-center gap-1 bg-panelRaised rounded border border-border px-1.5 py-0.5">
                      <Zap size={11} className="text-muted" />
                      {(["P1", "P2", "P3"] as const).map((p) => (
                        <button
                          key={p}
                          onClick={() => handlePriorityChange(task, p)}
                          className={`text-2xs font-hud px-1.5 py-0.5 rounded ${
                            task.priority === p
                              ? "bg-signal/20 text-signal font-bold"
                              : "text-muted hover:text-ink"
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>

                    {/* 5. Aceptar como pendiente */}
                    <button
                      onClick={() => handleDismissDecision(task)}
                      className="text-2xs font-hud text-faint hover:text-muted ml-auto transition-colors"
                    >
                      Aceptar pendiente →
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Reprogramación con Diagnóstico de Causa Raíz */}
      {rescheduleModalTask && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-panel border border-border rounded-xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-ink font-hud flex items-center gap-2">
                  <Calendar size={15} className="text-signal" />
                  Reprogramar Tarea con Diagnóstico
                </h3>
                <p className="text-xs text-muted truncate max-w-sm mt-0.5">
                  {rescheduleModalTask.title}
                </p>
              </div>
              <button
                onClick={() => setRescheduleModalTask(null)}
                className="p-1 rounded hover:bg-panelRaised text-muted hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              {/* Nueva fecha */}
              <div>
                <label className="block text-ink font-medium mb-1">Nueva Fecha Límite:</label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="input font-hud"
                />
              </div>

              {/* Responsable */}
              <div>
                <label className="block text-ink font-medium mb-1">Responsable:</label>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={newAssignedTo || ""}
                    onChange={(e) => setNewAssignedTo(e.target.value || null)}
                    className="input h-9 text-xs font-hud"
                  >
                    <option value="">Sin asignar</option>
                    {areaMembers.map((m) => (
                      <option key={m.uid} value={m.uid}>
                        {m.name}
                      </option>
                    ))}
                    <option value="equipo">Equipo</option>
                  </select>
                </div>
              </div>

              {/* Causa Raíz */}
              <div>
                <label className="block text-ink font-medium mb-1">
                  ¿Cuál fue la Causa Raíz del retraso o arrastre?
                </label>
                <select
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  className="input font-hud"
                >
                  {ROOT_CAUSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Razón y Acción Preventiva */}
              <div>
                <label className="block text-ink font-medium mb-1">
                  Acción preventiva (¿qué evitará otro arrastre?):
                </label>
                <input
                  type="text"
                  value={preventiveAction}
                  onChange={(e) => setPreventiveAction(e.target.value)}
                  placeholder="Ej. Dividir en 2 subtareas, agendar bloque ininterrumpido el martes..."
                  className="input"
                />
              </div>
            </div>

            <div className="p-3 border-t border-border flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleModalTask(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={submitting || !newDueDate}
                onClick={handleConfirmReschedule}
                className="btn btn-primary"
              >
                {submitting ? "GUARDANDO..." : "CONFIRMAR REPROGRAMACIÓN"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
