import { useState, type DragEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Check,
  Calendar,
} from "lucide-react";
import { useWorkOS } from "../store";
import { TaskModal } from "../components/TaskModal";
import { AssigneeBadge } from "../components/AssigneeBadge";
import { QuickDatePicker, formatShortDate } from "../components/QuickDatePicker";
import { DynamicIcon } from "../components/DynamicIcon";
import type { Task } from "../types";
import { taskDateInterval, taskOverlapsRange } from "../../../shared/planning-rules.mjs";
import { STATUS_LABELS, PRIORITY_COLOR } from "../types";
import {
  getWeekDays,
  toLocalDateStr,
} from "../constants";

const DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

function isSameDay(a: string | null | undefined, b: Date): boolean {
  if (!a) return false;
  return a.slice(0, 10) === toLocalDateStr(b);
}

function formatWeekLabel(days: Date[]): string {
  if (days.length < 7) return "";
  const first = days[0];
  const last = days[6];
  const fmt = (d: Date, withYear = false) =>
    d.toLocaleDateString("es-ES", {
      day: "numeric",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
    });

  if (first.getFullYear() !== last.getFullYear()) {
    return `${fmt(first, true)} — ${fmt(last, true)}`;
  }
  return `${fmt(first)} — ${fmt(last, true)}`;
}

export function Week() {
  const { tasks, areas, areaMembers, projects, goals, objectives, updateTask, addTask } = useWorkOS();

  // Navegación de semanas (offset en semanas relativas a la actual)
  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Filtros combinables
  const [areaFilter, setAreaFilter] = useState<string>("todas");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("todos");
  const [objectiveFilter, setObjectiveFilter] = useState<string>("todos");

  // Estado del panel "Sin programar"
  const [unscheduledOpen, setUnscheduledOpen] = useState(() => window.innerWidth >= 768);
  const [unscheduledSearch, setUnscheduledSearch] = useState("");
  // Modo de visualización en móvil: "day" (día a día), "all" (semana completa), "unscheduled" (sin fecha)
  const [mobileViewMode, setMobileViewMode] = useState<"day" | "all" | "unscheduled">("day");
  const [mobileDay, setMobileDay] = useState<string>(() => toLocalDateStr(new Date()));

  // Modales y Drag & Drop
  const [editing, setEditing] = useState<Task | null>(null);
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);
  const [dragOverUnscheduled, setDragOverUnscheduled] = useState(false);
  const [showAdd, setShowAdd] = useState<string | null>(null);

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const projectById = Object.fromEntries(projects.map((p) => [p.id, p]));
  const goalByArea = Object.fromEntries(goals.map((g) => [g.area_id, g]));
  const objectiveById = Object.fromEntries(objectives.map((o) => [o.id, o]));
  const activeObjectives = objectives.filter((o) => o.status === "activo");

  // Días de la semana seleccionada
  const days = getWeekDays(weekOffset);
  const weekStartStr = toLocalDateStr(days[0]);
  const weekEndStr = toLocalDateStr(days[6]);
  const todayStr = toLocalDateStr(new Date());
  const activeMobileDay =
    mobileDay >= weekStartStr && mobileDay <= weekEndStr
      ? mobileDay
      : todayStr >= weekStartStr && todayStr <= weekEndStr
        ? todayStr
        : weekStartStr;

  const currentDayIdx = days.findIndex((d) => toLocalDateStr(d) === activeMobileDay);
  const activeMobileDayObj = currentDayIdx >= 0 ? days[currentDayIdx] : days[0];

  const handlePrevDay = () => {
    if (currentDayIdx > 0) {
      setMobileDay(toLocalDateStr(days[currentDayIdx - 1]));
    } else {
      const prevWeekDays = getWeekDays(weekOffset - 1);
      setWeekOffset((w) => w - 1);
      setMobileDay(toLocalDateStr(prevWeekDays[6]));
    }
  };

  const handleNextDay = () => {
    if (currentDayIdx < 6 && currentDayIdx >= 0) {
      setMobileDay(toLocalDateStr(days[currentDayIdx + 1]));
    } else {
      const nextWeekDays = getWeekDays(weekOffset + 1);
      setWeekOffset((w) => w + 1);
      setMobileDay(toLocalDateStr(nextWeekDays[0]));
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    const nextStatus = task.status === "completado" ? "priorizado" : "completado";
    await updateTask(task.id, { status: nextStatus });
  };

  // Helper de filtrado combinado (Área, Responsable y Objetivo Semanal)
  const matchesFilters = (task: Task): boolean => {
    if (areaFilter !== "todas" && task.area_id !== areaFilter) {
      return false;
    }
    if (assigneeFilter === "unassigned" && task.assigned_to) {
      return false;
    }
    if (
      assigneeFilter !== "todos" &&
      assigneeFilter !== "unassigned" &&
      task.assigned_to !== assigneeFilter
    ) {
      return false;
    }
    if (objectiveFilter === "sin_objetivo" && task.objective_id) {
      return false;
    }
    if (
      objectiveFilter !== "todos" &&
      objectiveFilter !== "sin_objetivo" &&
      task.objective_id !== objectiveFilter
    ) {
      return false;
    }
    return true;
  };

  // Tareas cuyo intervalo [inicio, vencimiento] se solapa con la semana visible (incluye multidía iniciadas antes)
  const scheduledWeekTasks = tasks.filter((t) => taskOverlapsRange(t, weekStartStr, weekEndStr));
  // Columna de cada tarea: su inicio, o el primer día visible si empezó en una semana anterior
  const weekColumnDate = (t: Task): string | null => {
    const interval = taskDateInterval(t);
    if (!interval) return null;
    return interval.start < weekStartStr ? weekStartStr : interval.start;
  };

  const visibleWeekTasks = scheduledWeekTasks.filter(matchesFilters);

  // Métricas de la semana visible (contextuales al filtro activo)
  const total = visibleWeekTasks.length;
  const done = visibleWeekTasks.filter((t) => t.status === "completado").length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  // Total global de tareas de la semana (todas las programadas, sin filtros)
  const globalWeekTotal = scheduledWeekTasks.length;

  // Tareas no programadas (sin fecha ni inicio y no completadas)
  const allUnscheduled = tasks.filter((t) => !t.due_date && !t.start_date && t.status !== "completado");
  const visibleUnscheduled = allUnscheduled
    .filter(matchesFilters)
    .filter((t) => {
      if (!unscheduledSearch.trim()) return true;
      const q = unscheduledSearch.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q)
      );
    });

  // Drag and Drop (actualiza fecha y desplaza rango si aplica)
  const handleDrop = async (e: DragEvent, targetDate: string | null) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/task-id");
    if (!id) return;
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    if (!targetDate) {
      await updateTask(id, { due_date: null, start_date: null });
    } else if (task.start_date && task.due_date && task.start_date.slice(0, 10) < task.due_date.slice(0, 10)) {
      // Si tiene rango, desplazamos preservando la duración exacta en días
      const s = new Date(task.start_date.slice(0, 10) + "T00:00:00");
      const d = new Date(task.due_date.slice(0, 10) + "T00:00:00");
      const diffDays = Math.max(0, Math.round((d.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
      const newDue = new Date(targetDate + "T00:00:00");
      newDue.setDate(newDue.getDate() + diffDays);
      await updateTask(id, {
        start_date: targetDate,
        due_date: toLocalDateStr(newDue),
      });
    } else {
      await updateTask(id, { due_date: targetDate, start_date: null });
    }
    setDragOverDay(null);
    setDragOverUnscheduled(false);
  };

  // Creación rápida en un día (asigna due_date sin sprint_id)
  const handleQuickCreate = async (date: string, title: string) => {
    if (!title.trim()) return;
    await addTask({
      title: title.trim(),
      due_date: date,
      status: "priorizado",
    });
    setShowAdd(null);
  };

  return (
    <div className="flex min-h-full flex-col gap-4 px-4 py-5 sm:px-6 md:h-full lg:px-8">
      {/* Encabezado Principal y Navegación de Semanas */}
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="page-title">Semana</h1>
              <span className="font-hud text-sm text-muted">{formatWeekLabel(days)}</span>
            </div>
          </div>

          {/* Selector / Paginación de Semanas */}
          <div className="flex items-center gap-0.5 rounded-lg bg-base p-0.5">
            <button
              onClick={() => setWeekOffset((prev) => prev - 1)}
              aria-label="Semana anterior"
              className="flex h-7 items-center rounded-md px-1.5 text-muted transition-colors hover:bg-panelRaised hover:text-ink"
              title="Semana anterior"
            >
              <ChevronLeft size={14} />
              
            </button>

            <button
              onClick={() => setWeekOffset(0)}
              aria-pressed={weekOffset === 0}
              className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${weekOffset === 0 ? "bg-panelRaised text-ink" : "text-muted hover:bg-panelRaised hover:text-ink"}`}
              title="Volver a la semana actual"
            >
              Esta semana
            </button>

            <button
              onClick={() => setWeekOffset((prev) => prev + 1)}
              aria-label="Semana siguiente"
              className="flex h-7 items-center rounded-md px-1.5 text-muted transition-colors hover:bg-panelRaised hover:text-ink"
              title="Semana siguiente"
            >
              
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        {/* Barra de Filtros Combinables */}
        <div className="filter-bar">
          {/* Filtro por Área */}
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="input w-auto cursor-pointer"
          >
            <option value="todas">Todas las áreas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          {/* Filtro por Responsable */}
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="input w-auto cursor-pointer"
          >
            <option value="todos">Todos los responsables</option>
            {areaMembers.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.name}
              </option>
            ))}
            <option value="equipo">Equipo</option>
            <option value="unassigned">Sin asignar</option>
          </select>

          {/* Filtro por Objetivo Semanal */}
          <select
            value={objectiveFilter}
            onChange={(e) => setObjectiveFilter(e.target.value)}
            className="input w-auto cursor-pointer max-w-[200px] truncate"
            title="Filtrar por objetivo semanal"
          >
            <option value="todos">Todos los objetivos</option>
            <option value="sin_objetivo">Sin objetivo</option>
            {activeObjectives.map((o) => {
              const objArea = areaById[o.area_id];
              return (
                <option key={o.id} value={o.id}>
                  {o.title} {objArea ? `(${objArea.name})` : ""}
                </option>
              );
            })}
          </select>

          {/* Toggle Panel "Sin programar" (Desktop) */}
          <button
            onClick={() => setUnscheduledOpen(!unscheduledOpen)}
            aria-expanded={unscheduledOpen}
            className="btn btn-secondary h-9 hidden md:flex items-center gap-1.5"
            title={unscheduledOpen ? "Ocultar sin programar" : "Mostrar sin programar"}
          >
            {unscheduledOpen ? <PanelLeftClose size={14} /> : <PanelLeftOpen size={14} />}
            <span>Sin programar</span>
            <span className="font-hud text-xs text-muted">
              {visibleUnscheduled.length}
            </span>
          </button>
        </div>
      </div>

      {/* Barra de Capacidad y Progreso Semanal */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-[200px]">
          <div className="flex-1 max-w-xs h-1.5 bg-panelRaised rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                pct >= 70 ? "bg-done" : pct >= 40 ? "bg-signal" : "bg-muted"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="font-hud text-ink whitespace-nowrap">
            {done}/{total} tareas · {pct}%
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 font-hud text-2xs sm:text-xs">
          <span className="text-muted">Total semanal:</span>
          <span className="px-1.5 py-0.5 rounded border font-semibold bg-panelRaised text-ink border-border">
            {globalWeekTotal} {globalWeekTotal === 1 ? "tarea" : "tareas"}
          </span>
        </div>
      </div>

      {/* ============================================================ */}
      {/* VISTA MÓVIL (PWA / Smartphone) */}
      {/* ============================================================ */}
      <div className="flex flex-col gap-3 md:hidden">
        {/* Selector de Modo Móvil: Día a día | Semana completa | Sin fecha */}
        <div className="flex items-center rounded-lg bg-base p-1 border border-border/40">
          <button
            type="button"
            onClick={() => setMobileViewMode("day")}
            className={`flex-1 rounded-md py-1.5 text-center text-xs font-medium transition-all ${
              mobileViewMode === "day"
                ? "bg-panelRaised text-ink font-semibold shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            Día a día
          </button>
          <button
            type="button"
            onClick={() => setMobileViewMode("all")}
            className={`flex-1 rounded-md py-1.5 text-center text-xs font-medium transition-all ${
              mobileViewMode === "all"
                ? "bg-panelRaised text-ink font-semibold shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            Semana completa
          </button>
          <button
            type="button"
            onClick={() => setMobileViewMode("unscheduled")}
            className={`flex-1 rounded-md py-1.5 text-center text-xs font-medium transition-all ${
              mobileViewMode === "unscheduled"
                ? "bg-panelRaised text-signal font-semibold shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            Sin fecha {visibleUnscheduled.length > 0 ? `(${visibleUnscheduled.length})` : ""}
          </button>
        </div>

        {/* MODO 1: DÍA A DÍA */}
        {mobileViewMode === "day" && (
          <div className="flex flex-col gap-3">
            {/* Selector de 7 Días tipo Pills */}
            <div role="tablist" aria-label="Días de la semana" className="grid grid-cols-7 gap-1">
              {days.map((day, i) => {
                const dateStr = toLocalDateStr(day);
                const count = visibleWeekTasks.filter((t) => weekColumnDate(t) === dateStr).length;
                const active = activeMobileDay === dateStr;
                const isToday = dateStr === todayStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`${DAY_NAMES[i]} ${day.getDate()}, ${count} tareas`}
                    onClick={() => setMobileDay(dateStr)}
                    className={`flex h-14 min-w-0 flex-col items-center justify-center rounded-xl transition-all relative ${
                      active
                        ? "bg-signal text-onSignal font-bold shadow-sm"
                        : isToday
                        ? "border border-signal/50 bg-signal/10 text-signal"
                        : "border border-border/50 bg-panelRaised/60 text-muted hover:bg-panelRaised hover:text-ink"
                    }`}
                  >
                    <span className={`text-[10px] uppercase font-mono ${active ? "text-onSignal/80" : "text-faint"}`}>
                      {DAY_NAMES[i].substring(0, 1)}
                    </span>
                    <span className={`font-hud text-sm font-semibold ${active ? "text-onSignal" : ""}`}>
                      {day.getDate()}
                    </span>
                    <span className={`font-hud text-[10px] ${active ? "text-onSignal/90 font-bold" : count > 0 ? "text-signal font-medium" : "text-faint"}`}>
                      {count > 0 ? count : "·"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Cabecera del Día Seleccionado con Navegación Rápida */}
            <div className="flex items-center justify-between rounded-xl border border-border bg-panelRaised px-3 py-2.5">
              <button
                type="button"
                onClick={handlePrevDay}
                aria-label="Día anterior"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-base text-muted transition-colors hover:text-ink active:scale-95"
              >
                <ChevronLeft size={16} />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="flex items-center gap-1.5">
                  <span className="font-hud text-sm font-bold text-ink">
                    {currentDayIdx >= 0 ? DAY_NAMES[currentDayIdx] : ""} {activeMobileDayObj?.getDate()}
                  </span>
                  {activeMobileDay === todayStr && (
                    <span className="rounded-full bg-signal/15 px-2 py-0.2 font-hud text-[10px] font-semibold text-signal border border-signal/30">
                      Hoy
                    </span>
                  )}
                  {currentDayIdx === 6 && activeMobileDay !== todayStr && (
                    <span className="rounded-full bg-panel px-2 py-0.2 font-hud text-[10px] text-faint border border-border">
                      Review
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-muted">
                  {visibleWeekTasks.filter((t) => weekColumnDate(t) === activeMobileDay).length} tareas
                </span>
              </div>

              <button
                type="button"
                onClick={handleNextDay}
                aria-label="Día siguiente"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-base text-muted transition-colors hover:text-ink active:scale-95"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Lista de tareas del día activo */}
            <div className="space-y-2">
              {visibleWeekTasks
                .filter((t) => weekColumnDate(t) === activeMobileDay)
                .map((task) => (
                  <MiniTaskCard
                    key={task.id}
                    task={task}
                    area={task.area_id ? areaById[task.area_id] : undefined}
                    project={task.project_id ? projectById[task.project_id] : undefined}
                    goal={task.area_id ? goalByArea[task.area_id] : undefined}
                    objective={task.objective_id ? objectiveById[task.objective_id] : undefined}
                    onClick={() => setEditing(task)}
                    onToggleComplete={() => toggleTaskStatus(task)}
                  />
                ))}

              {visibleWeekTasks.filter((t) => weekColumnDate(t) === activeMobileDay).length === 0 && (
                <div className="rounded-xl border border-dashed border-border py-8 text-center">
                  <p className="text-xs text-muted mb-2">No hay tareas programadas para este día</p>
                  <button
                    onClick={() => setShowAdd(activeMobileDay)}
                    className="btn btn-secondary text-xs"
                  >
                    + Agregar primera tarea
                  </button>
                </div>
              )}
            </div>

            {/* Input para agregar tarea rápida */}
            {showAdd === activeMobileDay ? (
              <div className="rounded-lg border border-signal/30 bg-panelRaised p-2">
                <input
                  autoFocus
                  placeholder="Escribe la tarea y pulsa Enter..."
                  className="input text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleQuickCreate(activeMobileDay, (e.target as HTMLInputElement).value);
                      (e.target as HTMLInputElement).value = "";
                    }
                    if (e.key === "Escape") setShowAdd(null);
                  }}
                  onBlur={() => setTimeout(() => setShowAdd(null), 200)}
                />
              </div>
            ) : (
              <button
                onClick={() => setShowAdd(activeMobileDay)}
                className="rounded-lg border border-dashed border-border py-2 text-center text-xs text-muted hover:border-signal/40 hover:text-signal transition-colors"
              >
                + Agregar tarea
              </button>
            )}
          </div>
        )}

        {/* MODO 2: SEMANA COMPLETA (AGENDA CORRIDA) */}
        {mobileViewMode === "all" && (
          <div className="flex flex-col gap-3">
            {days.map((day, i) => {
              const dateStr = toLocalDateStr(day);
              const dayTasks = visibleWeekTasks.filter((t) => weekColumnDate(t) === dateStr);
              const isToday = dateStr === todayStr;

              return (
                <div
                  key={dateStr}
                  className={`rounded-xl border p-3 transition-colors ${
                    isToday ? "border-signal/50 bg-signal/[0.04]" : "border-border bg-panel/60"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between border-b border-border/50 pb-2">
                    <div className="flex items-center gap-2">
                      <span className={`font-hud text-sm font-bold ${isToday ? "text-signal" : "text-ink"}`}>
                        {DAY_NAMES[i]} {day.getDate()}
                      </span>
                      {isToday && (
                        <span className="rounded-full bg-signal/15 px-2 py-0.2 font-hud text-[10px] font-semibold text-signal border border-signal/30">
                          Hoy
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-hud text-2xs text-muted">
                        {dayTasks.length} {dayTasks.length === 1 ? "tarea" : "tareas"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAdd(dateStr)}
                        className="font-hud text-2xs text-signal hover:underline"
                      >
                        + Agregar
                      </button>
                    </div>
                  </div>

                  {showAdd === dateStr && (
                    <div className="mb-2">
                      <input
                        autoFocus
                        placeholder="Nueva tarea para este día..."
                        className="input text-xs"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleQuickCreate(dateStr, (e.target as HTMLInputElement).value);
                            (e.target as HTMLInputElement).value = "";
                          }
                          if (e.key === "Escape") setShowAdd(null);
                        }}
                        onBlur={() => setTimeout(() => setShowAdd(null), 200)}
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {dayTasks.map((task) => (
                      <MiniTaskCard
                        key={task.id}
                        task={task}
                        area={task.area_id ? areaById[task.area_id] : undefined}
                        project={task.project_id ? projectById[task.project_id] : undefined}
                        goal={task.area_id ? goalByArea[task.area_id] : undefined}
                        objective={task.objective_id ? objectiveById[task.objective_id] : undefined}
                        onClick={() => setEditing(task)}
                        onToggleComplete={() => toggleTaskStatus(task)}
                      />
                    ))}
                    {dayTasks.length === 0 && (
                      <p className="py-2 text-center text-2xs text-faint">
                        Sin tareas programadas
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MODO 3: SIN PROGRAMAR */}
        {mobileViewMode === "unscheduled" && (
          <div className="flex flex-col rounded-xl border border-border bg-panel/60 p-3">
            <div className="mb-3 flex items-center justify-between border-b border-border/50 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-hud text-sm font-bold text-ink">Backlog Sin Fecha</span>
                <span className="rounded-md border border-border bg-panelRaised px-1.5 py-0.5 font-hud text-2xs text-muted">
                  {visibleUnscheduled.length}
                </span>
              </div>
            </div>

            <div className="relative mb-3">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
              <input
                value={unscheduledSearch}
                onChange={(e) => setUnscheduledSearch(e.target.value)}
                placeholder="Buscar tareas sin programar..."
                className="input pl-8 pr-8 text-xs"
              />
              {unscheduledSearch && (
                <button
                  onClick={() => setUnscheduledSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-ink"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {visibleUnscheduled.map((task) => (
                <MiniTaskCard
                  key={task.id}
                  task={task}
                  area={task.area_id ? areaById[task.area_id] : undefined}
                  project={task.project_id ? projectById[task.project_id] : undefined}
                  goal={task.area_id ? goalByArea[task.area_id] : undefined}
                  objective={task.objective_id ? objectiveById[task.objective_id] : undefined}
                  onClick={() => setEditing(task)}
                  onToggleComplete={() => toggleTaskStatus(task)}
                />
              ))}
              {visibleUnscheduled.length === 0 && (
                <p className="py-8 text-center text-xs text-faint">
                  {unscheduledSearch ? "No hay coincidencias" : "No hay tareas sin programar"}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Grid Principal: Panel "Sin programar" + 7 Columnas de Días (Desktop) */}
      <div className="hidden min-h-0 w-full flex-1 gap-2 pb-2 md:flex md:overflow-x-auto">
        {/* Columna / Panel "Sin programar" */}
        {unscheduledOpen ? (
          <div
            className="flex w-56 shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-panel/50 transition-colors lg:w-60"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverUnscheduled(true);
            }}
            onDragLeave={() => setDragOverUnscheduled(false)}
            onDrop={(e) => handleDrop(e, null)}
          >
            {/* Header del panel */}
            <div
              className={`px-3 py-2 border-b flex items-center justify-between transition-colors ${
                dragOverUnscheduled
                  ? "border-signal/50 bg-signal/10"
                  : "border-border bg-panel"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-hud text-2xs text-faint">
                  Sin programar
                </span>
                <span className="text-2xs font-hud px-1.5 py-0.2 rounded bg-panelRaised text-muted border border-border">
                  {visibleUnscheduled.length}
                </span>
              </div>
              <button
                onClick={() => setUnscheduledOpen(false)}
                className="hidden text-faint transition-colors hover:text-ink md:block"
                title="Colapsar panel"
              >
                <PanelLeftClose size={14} />
              </button>
            </div>

            {/* Buscador de tareas sin fecha */}
            <div className="p-2 border-b border-border/50 bg-panelRaised/30">
              <div className="relative">
                <Search
                  size={12}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-faint"
                />
                <input
                  value={unscheduledSearch}
                  onChange={(e) => setUnscheduledSearch(e.target.value)}
                  placeholder="Buscar en backlog..."
                  className="input pl-6 pr-6"
                />
                {unscheduledSearch && (
                  <button
                    onClick={() => setUnscheduledSearch("")}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-faint hover:text-ink"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Lista de tarjetas sin programar */}
            <div className="flex-1 space-y-1.5 p-2 overflow-y-auto">
              {visibleUnscheduled.map((task) => (
                <MiniTaskCard
                  key={task.id}
                  task={task}
                  area={task.area_id ? areaById[task.area_id] : undefined}
                  project={task.project_id ? projectById[task.project_id] : undefined}
                  goal={task.area_id ? goalByArea[task.area_id] : undefined}
                  objective={task.objective_id ? objectiveById[task.objective_id] : undefined}
                  onClick={() => setEditing(task)}
                  onToggleComplete={() => toggleTaskStatus(task)}
                />
              ))}
              {visibleUnscheduled.length === 0 && (
                <p className="text-2xs text-faint text-center py-6">
                  {unscheduledSearch ? "No hay coincidencias" : "No hay tareas sin programar"}
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Versión Colapsada de "Sin programar" (actúa también como drop zone) */
          <div
            onClick={() => setUnscheduledOpen(true)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverUnscheduled(true);
            }}
            onDragLeave={() => setDragOverUnscheduled(false)}
            onDrop={(e) => handleDrop(e, null)}
            className={`w-10 shrink-0 cursor-pointer flex flex-col items-center rounded-lg border bg-panel py-3 transition-colors ${
              dragOverUnscheduled
                ? "border-signal bg-signal/15"
                : "border-border hover:border-signal/50 hover:bg-panelRaised/40"
            }`}
            title="Expandir panel Sin Programar (arrastra aquí para desprogramar)"
          >
            <PanelLeftOpen size={14} className="text-muted mb-2" />
            <span className="text-2xs font-hud px-1 py-0.5 rounded bg-panelRaised text-muted border border-border mb-2">
              {visibleUnscheduled.length}
            </span>
            <div className="text-2xs font-hud text-faint [writing-mode:vertical-rl] rotate-180">
              Sin programar
            </div>
          </div>
        )}

        {/* 7 Columnas de Días (Lunes a Domingo) */}
        {days.map((day, i) => {
          const dateStr = toLocalDateStr(day);
          const dayTasks = visibleWeekTasks.filter((t) => weekColumnDate(t) === dateStr);
          const dayNum = day.getDate();
          const isToday = toLocalDateStr(new Date()) === dateStr;
          const isSunday = day.getDay() === 0;
          const isOver = dragOverDay === dateStr;

          return (
            <div
              key={dateStr}
              ref={isToday ? (el) => { el?.scrollIntoView({ inline: "center", block: "nearest" }); } : undefined}
              className="flex w-auto min-w-[148px] flex-1 flex-col"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverDay(dateStr);
              }}
              onDragLeave={() => setDragOverDay(null)}
              onDrop={(e) => handleDrop(e, dateStr)}
            >
              {/* Header del día */}
              <div
                className={`mb-1.5 flex h-9 items-center justify-between rounded-md px-2 transition-colors ${isOver ? "bg-signal/10" : isToday ? "bg-panelRaised" : ""}`}
              >
                <span className="flex items-baseline gap-1.5">
                  <span className={`font-hud text-sm font-semibold ${isToday ? "text-signal" : "text-ink"}`}>{dayNum}</span>
                  <span className="text-xs text-muted">{DAY_NAMES[i]?.substring(0, 3) || `D${i + 1}`}</span>
                </span>
                {isToday && <span className="text-xs font-medium text-signal">Hoy</span>}
                {isSunday && !isToday && <span className="text-xs text-faint">Review</span>}
              </div>

              {/* Lista de tareas del día */}
              <div className="flex-1 space-y-1.5 px-0.5 overflow-y-auto">
                {dayTasks.map((task) => (
                  <MiniTaskCard
                    key={task.id}
                    task={task}
                    area={task.area_id ? areaById[task.area_id] : undefined}
                    project={task.project_id ? projectById[task.project_id] : undefined}
                    goal={task.area_id ? goalByArea[task.area_id] : undefined}
                    objective={task.objective_id ? objectiveById[task.objective_id] : undefined}
                    onClick={() => setEditing(task)}
                    onToggleComplete={() => toggleTaskStatus(task)}
                  />
                ))}
                {dayTasks.length === 0 && (
                  <p className="py-4 text-center text-2xs text-faint">
                    {isToday ? "—" : ""}
                  </p>
                )}
              </div>

              {/* Botón de Creación Rápida */}
              <button
                onClick={() => setShowAdd(dateStr)}
                className="mt-1 border-t border-border/50 py-1.5 text-center font-hud text-2xs text-faint transition-colors hover:text-signal"
              >
                + Agregar
              </button>

              {showAdd === dateStr && (
                <div className="px-1 pb-1">
                  <input
                    autoFocus
                    placeholder="Nueva tarea..."
                    className="input"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleQuickCreate(dateStr, (e.target as HTMLInputElement).value);
                        (e.target as HTMLInputElement).value = "";
                      }
                      if (e.key === "Escape") setShowAdd(null);
                    }}
                    onBlur={() => setTimeout(() => setShowAdd(null), 200)}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal de edición completa */}
      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}


function MiniTaskCard({
  task,
  area,
  project,
  goal,
  objective,
  onClick,
  onToggleComplete,
}: {
  task: Task;
  area?: { name: string; icon: string; color?: string };
  project?: { name: string };
  goal?: { title: string };
  objective?: { title: string };
  onClick: () => void;
  onToggleComplete?: () => void;
}) {
  const isDone = task.status === "completado";
  const areaColor = area?.color || "#363B46";

  const hasRange = Boolean(
    task.start_date &&
    task.due_date &&
    task.start_date.slice(0, 10) < task.due_date.slice(0, 10)
  );
  let rangeLabel = "";
  if (hasRange && task.start_date && task.due_date) {
    const s = new Date(task.start_date.slice(0, 10) + "T00:00:00");
    const d = new Date(task.due_date.slice(0, 10) + "T00:00:00");
    const diffDays = Math.max(1, Math.round((d.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    rangeLabel = `Plazo: → ${formatShortDate(task.due_date)} (${diffDays}d)`;
  }

  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/task-id", task.id)}
      onClick={onClick}
      className="group cursor-pointer rounded-lg border border-border bg-panelRaised px-3 py-2.5 transition-all hover:border-borderLight active:scale-[0.99] md:rounded-md md:px-2 md:py-1.5 md:active:scale-100"
      style={{
        borderLeftWidth: 3,
        borderLeftColor: areaColor,
        borderLeftStyle: "solid",
      }}
    >
      <div className="flex items-start gap-2">
        {onToggleComplete ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleComplete();
            }}
            aria-label={isDone ? "Marcar como pendiente" : "Marcar como completada"}
            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors hover:border-done hover:text-done"
            style={{
              borderColor: isDone ? "var(--color-done, #10b981)" : "var(--color-border, #363B46)",
              backgroundColor: isDone ? "var(--color-done, #10b981)" : "transparent",
            }}
          >
            <Check size={10} strokeWidth={3} className={isDone ? "text-onSignal" : "text-transparent"} />
          </button>
        ) : (
          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${isDone ? "bg-done" : task.priority === "P1" ? "bg-danger" : task.priority === "P2" ? "bg-signal" : "bg-border"}`} />
        )}
        <p className={`flex-1 text-xs leading-snug md:text-2xs md:leading-tight ${isDone ? "text-muted line-through" : "text-ink"}`}>
          {task.title}
        </p>
      </div>
      {hasRange && (
        <div className="mt-1 flex items-center gap-1 text-2xs font-hud text-signal bg-signal/10 border border-signal/25 px-1.5 py-0.5 rounded">
          <span className="truncate">{rangeLabel}</span>
        </div>
      )}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-2xs text-faint md:mt-1 md:flex-nowrap">
        <div className="flex items-center gap-1 min-w-0">
          {area && (
            <DynamicIcon
              icon={area.icon}
              color={area.color}
              size={12}
              title={area.name}
              className="shrink-0"
            />
          )}
          {area && <span className="truncate md:hidden">{area.name}</span>}
          {objective ? (
            <span title={`Objetivo semanal: ${objective.title}`} className="truncate max-w-[120px] sm:max-w-[180px] text-signal font-hud">
              {objective.title}
            </span>
          ) : goal ? (
            <span title={goal.title} className="truncate text-2xs text-faint">
              <span className="md:hidden">· {goal.title}</span>
              <span className="hidden md:inline">Meta</span>
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <QuickDatePicker taskId={task.id} dueDate={task.due_date} startDate={task.start_date} compact />
          <AssigneeBadge assignedTo={task.assigned_to} size="sm" />
        </div>
      </div>
    </div>
  );
}
