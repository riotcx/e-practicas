import { useState, type DragEvent } from "react";
import { useWorkOS } from "../store";
import { QuickAdd } from "../components/QuickAdd";
import { TaskCard } from "../components/TaskCard";
import { TaskModal } from "../components/TaskModal";
import { Segmented } from "../components/ui";
import { DynamicIcon } from "../components/DynamicIcon";
import type { Task, TaskStatus } from "../types";
import { STATUS_LABELS, STATUS_ORDER } from "../types";
import { MAX_EN_EJECUCION } from "../constants";
import { checkWipLimit } from "../utils/wipLimit";

const COLUMN_COLORS: Record<string, string> = {
  captura: "#38BDF8",
  definido: "#949BA8",
  priorizado: "#A78BFA",
  esta_semana: "#22C55E",
  hoy: "#6366F1",
  en_ejecucion: "#2563EB",
  revision: "#F59E0B",
  completado: "#22C55E",
};

export function Kanban() {
  const { tasks, areas, sprint, sprints, activeAreaFilter, setAreaFilter, moveTask, deleteTask } = useWorkOS();
  const [editing, setEditing] = useState<Task | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [wipWarning, setWipWarning] = useState(false);
  const [sprintFilter, setSprintFilter] = useState<string>("current");
  // En móvil se ve una columna a la vez; se elige con el selector de etapas.
  const [mobileStatus, setMobileStatus] = useState<TaskStatus>("hoy");

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const activeArea = activeAreaFilter ? areaById[activeAreaFilter] : null;

  const visibleTasks = tasks.filter((t) => {
    if (activeAreaFilter && t.area_id !== activeAreaFilter) return false;
    if (sprintFilter === "current") {
      return sprint ? t.sprint_id === sprint.id : true;
    }
    if (sprintFilter === "all") return true;
    return t.sprint_id === sprintFilter;
  });

  const enEjecucionTasks = tasks.filter((t) => t.status === "en_ejecucion");

  const tryMove = (id: string, status: TaskStatus) => {
    const wip = checkWipLimit(status, tasks, id);
    if (!wip.allowed) {
      setWipWarning(true);
      return;
    }
    moveTask(id, status);
  };

  const handleDrop = (e: DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/task-id");
    setDragOverCol(null);
    if (id) tryMove(id, status);
  };

  return (
    <div className="page-wide min-h-full gap-4 md:h-full">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <h1 className="page-title flex items-center gap-2">
            Kanban
            {activeArea && (
              <span className="inline-flex items-center gap-1.5 text-base font-normal text-muted">
                <DynamicIcon icon={activeArea.icon} color={activeArea.color} size={15} />
                {activeArea.name}
              </span>
            )}
          </h1>
          <p className="mt-0.5 text-sm text-muted"><span className="hidden md:inline">Arrastra las tarjetas entre columnas. </span>Cada columna representa una decisión.</p>
        </div>
        <div className="filter-bar">
          {/* Filtro por Sprint */}
          <select
            value={sprintFilter}
            onChange={(e) => setSprintFilter(e.target.value)}
            className="input w-auto cursor-pointer"
          >
            <option value="current">
              {sprint ? `${sprint.name} (Actual)` : "Sprint actual"}
            </option>
            <option value="all">Todos los sprints</option>
            {sprints
              .filter((s) => s.id !== sprint?.id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.status === "cerrado" ? "Cerrado" : s.status})
                </option>
              ))}
          </select>

          {/* Filtro por Área */}
          <select
            value={activeAreaFilter ?? ""}
            onChange={(e) => setAreaFilter(e.target.value || null)}
            className="input w-auto cursor-pointer"
          >
            <option value="">Todas las áreas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="max-w-xl">
        <QuickAdd defaultStatus="captura" />
      </div>

      {/* WIP Warning */}
      {wipWarning && (
        <div role="alert" className="bg-danger/10 border border-danger/30 rounded-lg px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-sm text-danger font-medium">WIP Limit alcanzado</p>
            <p className="text-xs text-muted mt-0.5">
              Ya tienes una tarea en ejecución. Finalízala, páusala o reemplázala antes de iniciar otra.
            </p>
          </div>
          <button onClick={() => setWipWarning(false)} className="text-xs text-faint hover:text-ink ml-4">
            Entendido
          </button>
        </div>
      )}

      <Segmented
        label="Etapa"
        value={mobileStatus}
        onChange={setMobileStatus}
        className="md:hidden"
        options={STATUS_ORDER.map((s) => ({
          id: s,
          label: STATUS_LABELS[s],
          count: visibleTasks.filter((t) => t.status === s).length,
        }))}
      />

      <div className="flex flex-1 gap-2 pb-4 md:overflow-x-auto">
        {STATUS_ORDER.map((status) => {
          const colTasks = visibleTasks.filter((t) => t.status === status);
          const isWipCol = status === "en_ejecucion";
          const color = COLUMN_COLORS[status] || "#2A2E37";

          return (
            <div
              key={status}
              onDragOver={(e) => { e.preventDefault(); setDragOverCol(status); }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(e, status)}
              className={`w-full flex-col rounded-xl transition-colors md:flex md:w-60 md:shrink-0 ${mobileStatus === status ? "flex" : "hidden"} ${dragOverCol === status ? "bg-signal/5 ring-1 ring-signal/40" : "bg-panel/60"}`}
            >
              <div className="flex h-10 items-center justify-between px-3">
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium text-ink">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                    {STATUS_LABELS[status]}
                  </span>
                  {isWipCol && enEjecucionTasks.length >= 1 && (
                    <span className="text-2xs font-hud text-danger px-1 py-0.5 rounded bg-danger/10">
                      WIP {enEjecucionTasks.length}/1
                    </span>
                  )}
                </div>
                <span className="font-hud text-xs text-muted">{colTasks.length}</span>
              </div>
              <div className="flex min-h-[80px] flex-1 flex-col gap-2 px-2 pb-2 md:overflow-y-auto">
                {colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    area={task.area_id ? areaById[task.area_id] : undefined}
                    draggable
                    onClick={() => setEditing(task)}
                    onComplete={
                      status !== "completado" ? () => moveTask(task.id, "completado") : undefined
                    }
                    onDelete={() => deleteTask(task.id)}
                    footer={
                      <select
                        value={task.status}
                        aria-label={`Mover ${task.title} a otra etapa`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => tryMove(task.id, e.target.value as TaskStatus)}
                        className="mt-2 h-8 max-w-full cursor-pointer rounded-full border border-border bg-transparent px-2.5 text-xs text-muted md:hidden"
                      >
                        {STATUS_ORDER.map((s) => (
                          <option key={s} value={s} className="bg-panel">{s === task.status ? `Etapa: ${STATUS_LABELS[s]}` : `Mover a ${STATUS_LABELS[s]}`}</option>
                        ))}
                      </select>
                    }
                  />
                ))}
                {colTasks.length === 0 && (
                  <div className="text-2xs text-faint text-center py-4">
                    {status === "captura" ? "Captura ideas sin filtrar" :
                     status === "hoy" ? "Máx 3 prioridades" :
                     status === "en_ejecucion" ? "Máx 1 en ejecución" :
                     "Vacío"}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
