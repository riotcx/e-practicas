import { useState, type FormEvent } from "react";
import { X, Calendar, ChevronDown, ChevronUp, Zap, History } from "lucide-react";
import { useWorkOS } from "../store";
import { TaskModal } from "../components/TaskModal";
import { AssigneeBadge } from "../components/AssigneeBadge";
import { QuickDatePicker } from "../components/QuickDatePicker";
import type { Task } from "../types";
import { STATUS_LABELS } from "../types";
import { SPRINT_CAPACITY, getCurrentWeekRange } from "../constants";
import type { View } from "../App";

interface SprintProps {
  onNavigate?: (v: View) => void;
}

export function Sprint({ onNavigate }: SprintProps) {
  const { sprint, sprints, tasks, projects, goals, areas, closeSprint, createSprint } = useWorkOS();
  const [activeTab, setActiveTab] = useState<"current" | "history">("current");
  const [expandedSprintId, setExpandedSprintId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const projectById = Object.fromEntries(projects.map((p) => [p.id, p]));
  const goalById = Object.fromEntries(goals.map((g) => [g.area_id, g]));

  const closedSprints = sprints
    .filter((s) => s.status === "cerrado")
    .sort((a, b) => {
      const dateA = a.closed_at || a.end_date || "";
      const dateB = b.closed_at || b.end_date || "";
      return dateB.localeCompare(dateA);
    });

  const sprintTasks = tasks.filter((t) => t.sprint_id === sprint?.id);
  const done = sprintTasks.filter((t) => t.status === "completado").length;
  const total = sprintTasks.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const capacity = SPRINT_CAPACITY;
  const remaining = capacity - total;

  const handleCloseSprint = async () => {
    if (!sprint) return;
    const currentTasks = tasks.filter((t) => t.sprint_id === sprint.id);
    const completedCount = currentTasks.filter((t) => t.status === "completado").length;
    const totalCount = currentTasks.length;
    const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 1000) / 10 : 0;
    const closedAt = new Date().toISOString();

    const confirmed = confirm(
      `Vas a cerrar este sprint con ${completedCount}/${totalCount} tareas completadas (${completionRate}%).\nEsta acción congelará las métricas históricas. ¿Confirmar?`
    );
    if (!confirmed) return;

    await closeSprint(sprint.id, {
      completed_count: completedCount,
      total_count: totalCount,
      completion_rate: completionRate,
      closed_at: closedAt,
    });
  };

  const handleCreateSprint = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const { start, end } = getCurrentWeekRange();
    await createSprint({ name: newName.trim(), start_date: start, end_date: end });
    setNewName("");
    setCreating(false);
  };

  return (
    <div className="page max-w-4xl">
      {/* Top Tab Switcher */}
      <div className="flex items-center gap-2 mb-6 border-b border-border pb-3">
        <button
          onClick={() => setActiveTab("current")}
          className={`flex items-center gap-1.5 font-hud text-xs px-3 py-1.5 rounded-md transition-colors ${
            activeTab === "current"
              ? "bg-signal/15 text-signal border border-signal/40 font-medium"
              : "text-muted hover:text-ink border border-transparent"
          }`}
        >
          <Zap size={13} />
          Sprint actual
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`flex items-center gap-1.5 font-hud text-xs px-3 py-1.5 rounded-md transition-colors ${
            activeTab === "history"
              ? "bg-signal/15 text-signal border border-signal/40 font-medium"
              : "text-muted hover:text-ink border border-transparent"
          }`}
        >
          <History size={13} />
          Sprints anteriores ({closedSprints.length})
        </button>
      </div>

      {activeTab === "history" ? (
        /* Sprints Anteriores (Historial) View */
        <div>
          <div className="mb-6">
            <h1 className="page-title">Sprints Anteriores</h1>
            <p className="text-xs text-muted mt-1">
              Métricas congeladas al momento de cierre de cada ciclo.
            </p>
          </div>

          {closedSprints.length === 0 ? (
            <div className="text-center py-12 bg-panel border border-border rounded-lg">
              <p className="text-sm text-muted">No hay sprints cerrados en el historial.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {closedSprints.map((s) => {
                const completedCount = s.completed_count ?? 0;
                const totalCount = s.total_count ?? 0;
                const rate = s.completion_rate ?? (totalCount > 0 ? Math.round((completedCount / totalCount) * 1000) / 10 : 0);
                const isExpanded = expandedSprintId === s.id;
                const closedTasks = tasks.filter((t) => t.sprint_id === s.id);

                const formattedClosedAt = s.closed_at
                  ? new Date(s.closed_at).toLocaleDateString("es-ES", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : s.end_date || "—";

                return (
                  <div
                    key={s.id}
                    className="bg-panel border border-border rounded-lg p-4 transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-medium text-ink">{s.name}</h2>
                          <span className="text-2xs font-hud px-2 py-0.5 rounded bg-panelRaised text-muted border border-border">
                            cerrado
                          </span>
                        </div>
                        <p className="text-xs text-muted mt-0.5">
                          {s.start_date} → {s.end_date}
                          {s.closed_at && (
                            <span className="ml-3 text-faint">
                              // Cerrado el {formattedClosedAt}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="font-hud text-sm font-semibold text-ink">
                          {completedCount}/{totalCount}
                        </span>
                        <span className="text-xs text-muted ml-1.5 font-hud">
                          ({rate}%)
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-1.5 bg-panelRaised rounded-full overflow-hidden my-2">
                      <div
                        className={`h-full transition-all duration-500 ${
                          rate >= 70 ? "bg-done" : rate >= 40 ? "bg-signal" : "bg-muted"
                        }`}
                        style={{ width: `${Math.min(100, rate)}%` }}
                      />
                    </div>

                    {/* Accordion Trigger */}
                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-border/50">
                      <button
                        onClick={() => setExpandedSprintId(isExpanded ? null : s.id)}
                        className="flex items-center gap-1.5 text-xs text-faint hover:text-ink transition-colors"
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        <span>{isExpanded ? "Ocultar tareas" : `Ver tareas asociadas (${closedTasks.length})`}</span>
                      </button>
                    </div>

                    {/* Collapsible Read-Only Task Details */}
                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-border/50 flex flex-col gap-1.5">
                        {closedTasks.length === 0 ? (
                          <p className="text-xs text-muted italic py-1">No hay tareas registradas para este sprint.</p>
                        ) : (
                          closedTasks.map((task) => {
                            const taskProject = task.project_id ? projectById[task.project_id] : null;
                            const isDone = task.status === "completado";
                            return (
                              <div
                                key={task.id}
                                className="flex flex-wrap items-center justify-between gap-y-1 rounded border border-border/50 bg-panelRaised/60 px-3 py-2 text-xs"
                              >
                                <div className="flex min-w-0 flex-wrap items-center gap-x-2">
                                  <span className={isDone ? "text-done font-bold" : "text-faint"}>
                                    {isDone ? "✓" : "○"}
                                  </span>
                                  <span className={`min-w-0 sm:truncate ${isDone ? "text-muted line-through" : "text-ink"}`}>
                                    {task.title}
                                  </span>
                                  {task.area_id && areaById[task.area_id] && (
                                    <span className="shrink-0 text-2xs text-faint">
                                      {areaById[task.area_id].name}
                                    </span>
                                  )}
                                  {taskProject && (
                                    <span className="max-w-[120px] shrink-0 truncate text-2xs text-faint">
                                      · {taskProject.name}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0 ml-2">
                                  <AssigneeBadge assignedTo={task.assigned_to} />
                                  <span className="font-hud text-2xs px-1.5 py-0.5 rounded bg-panel border border-border text-muted">
                                    {STATUS_LABELS[task.status] || task.status}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : !sprint ? (
        /* No Active Sprint View */
        <div className="max-w-3xl">
          <h1 className="page-title">Sprint</h1>
          <div className="text-center py-12 bg-panel border border-border rounded-lg">
            <p className="text-sm text-muted">No hay sprint activo.</p>
            <button
              onClick={() => setCreating(true)}
              className="btn btn-primary mt-4"
            >
              Crear sprint
            </button>
          </div>
          {creating && (
            <form onSubmit={handleCreateSprint} className="mt-4 bg-panel border border-border rounded-lg p-4 max-w-md">
              <div className="flex items-center justify-between mb-2">
                <span className="font-hud text-xs text-faint">Nuevo sprint</span>
                <button type="button" onClick={() => setCreating(false)} className="text-faint hover:text-ink"><X size={14} /></button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Sprint #..."
                  autoFocus
                  className="input flex-1"
                />
                <button type="submit" className="btn btn-primary">
                  Crear
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        /* Active Sprint View */
        <div>
          {/* Header */}
          <div className="mb-6">
            <h1 className="page-title">{sprint.name}</h1>
            <p className="text-sm text-muted">
              {sprint.start_date} → {sprint.end_date}
              <span className={`ml-3 text-xs font-hud px-2 py-0.5 rounded ${sprint.status === "activo" ? "bg-done/10 text-done" : "bg-panelRaised text-muted"}`}>
                {sprint.status}
              </span>
            </p>
            <button
              onClick={() => onNavigate?.("week")}
              className="btn btn-secondary btn-sm mt-2"
            >
              <Calendar size={13} />
              Ver semana
            </button>
          </div>

          {/* Progress */}
          <div className="mb-6 grid grid-cols-4 gap-1.5 sm:gap-3">
            {[
              { label: "Completado", value: `${done}/${total}` },
              { label: "Progreso", value: `${pct}%` },
              { label: "Capacidad", value: `${total}/${capacity}` },
              { label: "Disponible", value: remaining > 0 ? remaining : "0" },
            ].map((kpi) => (
              <div key={kpi.label} className="min-w-0 rounded-lg border border-border bg-panel px-1 py-2 text-center sm:px-3">
                <div className="text-2xs font-hud text-faint">{kpi.label}</div>
                <div className={`text-lg font-semibold font-hud mt-0.5 ${kpi.label === "Disponible" && remaining <= 0 ? "text-danger" : "text-ink"}`}>
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          <div className="w-full h-2 bg-panelRaised rounded-full overflow-hidden mb-8">
            <div className="h-full bg-signal transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>

          {total > capacity && (
            <div className="mb-6 bg-danger/10 border border-danger/30 rounded-lg px-4 py-3">
              <p className="text-sm text-danger font-medium">Sobrecarga detectada</p>
              <p className="text-xs text-muted mt-0.5">Tienes {total} tareas comprometidas con capacidad de {capacity}. Considera reducir el alcance.</p>
            </div>
          )}

          {/* Tasks list */}
          <div className="mb-6">
            <h2 className="text-faint mb-3 section-title">Tareas del sprint ({total})</h2>
            {sprintTasks.length === 0 ? (
              <p className="text-sm text-muted">No hay tareas en este sprint. Arrástralas desde el Kanban.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {sprintTasks.sort((a, b) => {
                  const pa = a.priority === "P1" ? 0 : a.priority === "P2" ? 1 : 2;
                  const pb = b.priority === "P1" ? 0 : b.priority === "P2" ? 1 : 2;
                  return pa - pb;
                }).map((task) => {
                  const taskProject = task.project_id ? projectById[task.project_id] : null;
                  const taskGoal = taskProject?.area_id ? goalById[taskProject.area_id] : null;
                  return (
                    <div key={task.id} onClick={() => setEditing(task)} className="bg-panelRaised border border-border rounded-lg px-4 py-3 hover:border-borderLight cursor-pointer transition-colors group">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className={`text-sm ${task.status === "completado" ? "line-through text-muted" : "text-ink"}`}>{task.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-faint">
                            {task.area_id && areaById[task.area_id] && <span>{areaById[task.area_id].name}</span>}
                            {taskProject && <span>· {taskProject.name}</span>}
                            {taskGoal && <span>· {taskGoal.title}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <AssigneeBadge assignedTo={task.assigned_to} />
                          <QuickDatePicker taskId={task.id} dueDate={task.due_date} startDate={task.start_date} />
                          <span className={`text-2xs font-hud px-1.5 py-0.5 rounded ${task.priority === "P1" ? "bg-danger/10 text-danger" : task.priority === "P2" ? "bg-signal/10 text-signal" : "bg-panel text-muted"}`}>
                            {task.priority}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3">
            {sprint.status === "activo" && (
              <button onClick={handleCloseSprint} className="font-hud text-xs px-4 py-2 rounded-md border border-danger/30 text-faint hover:text-danger hover:border-danger/50 transition-colors">
                Cerrar sprint
              </button>
            )}
            <button onClick={() => setCreating(true)} className="btn btn-primary">
              + Nuevo sprint
            </button>
          </div>

          {creating && (
            <form onSubmit={handleCreateSprint} className="mt-4 bg-panel border border-border rounded-lg p-4 max-w-md">
              <div className="flex items-center justify-between mb-2">
                <span className="font-hud text-xs text-faint">Nuevo sprint</span>
                <button type="button" onClick={() => setCreating(false)} className="text-faint hover:text-ink"><X size={14} /></button>
              </div>
              <div className="flex items-center gap-2">
                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Sprint #..." autoFocus className="input flex-1" />
                <button type="submit" className="btn btn-primary">Crear</button>
              </div>
            </form>
          )}

          {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
        </div>
      )}
    </div>
  );
}
