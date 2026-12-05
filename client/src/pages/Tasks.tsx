import { useState, useMemo } from "react";
import { useWorkOS } from "../store";
import { EmptyState, PageHeader, Segmented } from "../components/ui";
import { TaskList, TaskRow } from "../components/TaskRow";
import { TaskModal } from "../components/TaskModal";
import { QuickDatePicker, formatShortDate, getLocalDateStr } from "../components/QuickDatePicker";
import { DynamicIcon } from "../components/DynamicIcon";
import type { AssignedTo, Task, TaskStatus, Priority } from "../types";
import { USERS } from "../auth";
import {
  STATUS_LABELS,
  ACTIVE_STATUS_ORDER,
  PRIORITY_COLOR,
} from "../types";
import {
  Search,
  Filter,
  CheckCircle2,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Clock,
  Calendar,
  AlertTriangle,
  SlidersHorizontal,
  Flame,
  CheckCircle,
  X,
  Target,
  Sparkles,
  Layers,
  RotateCcw,
} from "lucide-react";

function getAssigneeSelectStyle(assignedTo?: AssignedTo): string {
  if (assignedTo === "ambos" || assignedTo === "equipo") {
    return "bg-purple-500/15 text-purple-300 border-purple-500/30 hover:border-purple-500/50 font-medium";
  }
  if (assignedTo) {
    return "bg-blue-500/15 text-blue-300 border-blue-500/30 hover:border-blue-500/50 font-medium";
  }
  return "bg-panelRaised/40 text-faint border-border/60 hover:text-muted hover:border-border";
}

function formatRelativeCreation(isoStr: string | null | undefined): { label: string; full: string } {
  if (!isoStr) return { label: "—", full: "Sin fecha registrada" };
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return { label: "—", full: "Fecha inválida" };

  const full = d.toLocaleString("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  if (diffMs < 0) return { label: formatShortDate(isoStr), full };

  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return { label: "Ahora", full };
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return { label: `${diffMin}m`, full };
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return { label: `${diffHours}h`, full };
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return { label: "Ayer", full };
  if (diffDays < 7) return { label: `${diffDays}d`, full };

  return { label: formatShortDate(isoStr), full };
}

export type SortField =
  | "created_at"
  | "due_date"
  | "priority"
  | "completed_at"
  | "title"
  | "status";

export type SortDirection = "asc" | "desc";

const SORT_OPTIONS: { id: SortField; label: string; defaultDir: SortDirection }[] = [
  { id: "created_at", label: "Creadas recientemente", defaultDir: "desc" },
  { id: "due_date", label: "Próximas a vencer", defaultDir: "asc" },
  { id: "priority", label: "Mayor prioridad (P1)", defaultDir: "asc" },
  { id: "completed_at", label: "Completadas recientemente", defaultDir: "desc" },
  { id: "title", label: "Título de la tarea (A-Z)", defaultDir: "asc" },
  { id: "status", label: "Estado de ejecución", defaultDir: "asc" },
];

export function Tasks() {
  const { tasks, areas, areaMembers, projects, updateTask, objectives } = useWorkOS();
  const [editing, setEditing] = useState<Task | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Ordenamiento con persistencia (por defecto: creadas recientemente primero)
  const [sortField, setSortField] = useState<SortField>(() => {
    return (localStorage.getItem("workos_tasks_sort_field") as SortField) || "created_at";
  });
  const [sortDirection, setSortDirection] = useState<SortDirection>(() => {
    return (localStorage.getItem("workos_tasks_sort_dir") as SortDirection) || "desc";
  });

  // Filtros combinables estándar
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState<string>("todas");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("todos");
  const [stageFilter, setStageFilter] = useState<string>("definido");

  // Filtros avanzados
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<string>("todas");
  const [projectFilter, setProjectFilter] = useState<string>("todos");
  const [deadlineFilter, setDeadlineFilter] = useState<string>("todos");
  const [creationFilter, setCreationFilter] = useState<string>("all");
  const [objectiveFilter, setObjectiveFilter] = useState<string>("todos");

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const projectById = Object.fromEntries(projects.map((p) => [p.id, p]));
  const objectiveById = Object.fromEntries(objectives.map((o) => [o.id, o]));

  // Cálculos de fechas de referencia para filtros
  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const currentMonthStr = todayStr.slice(0, 7);

  const dayOfWeek = now.getDay();
  const diffToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  const mondayStr = getLocalDateStr(monday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const sundayStr = getLocalDateStr(sunday);

  // Métricas globales para el strip ejecutivo superior
  const metrics = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completado").length;
    const inProgress = tasks.filter((t) => t.status === "en_ejecucion" || t.status === "hoy").length;
    const pending = total - completed;
    const overdue = tasks.filter(
      (t) => t.status !== "completado" && t.due_date && t.due_date.slice(0, 10) < todayStr
    ).length;
    const p1 = tasks.filter((t) => t.status !== "completado" && t.priority === "P1").length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, inProgress, pending, overdue, p1, completionRate };
  }, [tasks, todayStr]);

  // Manejo de ordenamiento por clic en columnas
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      const nextDir = sortDirection === "asc" ? "desc" : "asc";
      setSortDirection(nextDir);
      localStorage.setItem("workos_tasks_sort_dir", nextDir);
    } else {
      const opt = SORT_OPTIONS.find((o) => o.id === field);
      const nextDir = opt?.defaultDir || "asc";
      setSortField(field);
      setSortDirection(nextDir);
      localStorage.setItem("workos_tasks_sort_field", field);
      localStorage.setItem("workos_tasks_sort_dir", nextDir);
    }
  };

  // 1. Filtro base aplicado para calcular contadores por etapa
  const baseFilterMatches = (task: Task) => {
    // Área
    if (areaFilter !== "todas" && task.area_id !== areaFilter) {
      return false;
    }

    // Responsable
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

    // Prioridad
    if (priorityFilter !== "todas" && task.priority !== priorityFilter) {
      return false;
    }

    // Proyecto
    if (projectFilter === "unassigned" && task.project_id) {
      return false;
    }
    if (
      projectFilter !== "todos" &&
      projectFilter !== "unassigned" &&
      task.project_id !== projectFilter
    ) {
      return false;
    }

    // Plazo / Vencimiento
    if (deadlineFilter === "overdue") {
      const isOverdue =
        task.status !== "completado" &&
        task.due_date &&
        task.due_date.slice(0, 10) < todayStr;
      if (!isOverdue) return false;
    } else if (deadlineFilter === "today") {
      if (task.due_date?.slice(0, 10) !== todayStr) return false;
    } else if (deadlineFilter === "week") {
      const isThisWeek =
        task.due_date &&
        task.due_date.slice(0, 10) >= mondayStr &&
        task.due_date.slice(0, 10) <= sundayStr;
      if (!isThisWeek) return false;
    } else if (deadlineFilter === "no_date") {
      if (task.due_date) return false;
    }

    // Creación
    if (creationFilter === "today") {
      if (!task.created_at || task.created_at.slice(0, 10) !== todayStr) return false;
    } else if (creationFilter === "week") {
      const isCreatedThisWeek =
        task.created_at &&
        task.created_at.slice(0, 10) >= mondayStr &&
        task.created_at.slice(0, 10) <= sundayStr;
      if (!isCreatedThisWeek) return false;
    } else if (creationFilter === "month") {
      const isCreatedThisMonth =
        task.created_at && task.created_at.slice(0, 7) === currentMonthStr;
      if (!isCreatedThisMonth) return false;
    }

    // Objetivo OKR
    if (objectiveFilter === "with_objective" && !task.objective_id) {
      return false;
    }
    if (objectiveFilter === "without_objective" && task.objective_id) {
      return false;
    }

    // Búsqueda de texto
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = (task.description || "").toLowerCase().includes(q);
      if (!matchTitle && !matchDesc) return false;
    }

    return true;
  };

  const baseTasks = tasks.filter(baseFilterMatches);

  // 2. Filtro final con la etapa seleccionada
  const filteredTasks = baseTasks.filter((task) => {
    if (stageFilter !== "todas" && task.status !== stageFilter) {
      return false;
    }
    return true;
  });

  // 3. Ordenamiento inteligente en memoria (Creadas recientemente arriba por defecto)
  const sortedTasks = useMemo(() => {
    return [...filteredTasks].sort((a, b) => {
      let result = 0;
      switch (sortField) {
        case "created_at": {
          const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
          result = timeA - timeB;
          break;
        }
        case "due_date": {
          if (!a.due_date && !b.due_date) result = 0;
          else if (!a.due_date) return 1;
          else if (!b.due_date) return -1;
          else result = a.due_date.localeCompare(b.due_date);
          break;
        }
        case "priority": {
          const pOrder: Record<Priority, number> = { P1: 0, P2: 1, P3: 2 };
          const valA = pOrder[a.priority] ?? 1;
          const valB = pOrder[b.priority] ?? 1;
          result = valA - valB;
          break;
        }
        case "completed_at": {
          if (!a.completed_at && !b.completed_at) result = 0;
          else if (!a.completed_at) return 1;
          else if (!b.completed_at) return -1;
          else {
            const timeA = new Date(a.completed_at).getTime();
            const timeB = new Date(b.completed_at).getTime();
            result = timeA - timeB;
          }
          break;
        }
        case "title": {
          result = a.title.localeCompare(b.title, "es", { sensitivity: "base" });
          break;
        }
        case "status": {
          const statusIdxA = ACTIVE_STATUS_ORDER.indexOf(a.status);
          const statusIdxB = ACTIVE_STATUS_ORDER.indexOf(b.status);
          result = (statusIdxA === -1 ? 99 : statusIdxA) - (statusIdxB === -1 ? 99 : statusIdxB);
          break;
        }
        default:
          result = 0;
      }

      // Tie breaker por fecha de creación descendente si hay empate
      if (result === 0) {
        result = (b.created_at || "").localeCompare(a.created_at || "");
      }

      return sortDirection === "asc" ? result : -result;
    });
  }, [filteredTasks, sortField, sortDirection]);

  const handleInlineAssign = async (task: Task, newAssignee: string) => {
    const val = (newAssignee || null) as AssignedTo;
    await updateTask(task.id, { assigned_to: val });
  };

  const handleInlineProject = async (task: Task, newProjectId: string) => {
    const val = newProjectId.trim() || null;
    await updateTask(task.id, { project_id: val });
  };

  const clearFilters = () => {
    setSearch("");
    setAreaFilter("todas");
    setAssigneeFilter("todos");
    setStageFilter("todas");
    setPriorityFilter("todas");
    setProjectFilter("todos");
    setDeadlineFilter("todos");
    setCreationFilter("all");
    setObjectiveFilter("todos");
    setSortField("created_at");
    setSortDirection("desc");
    localStorage.setItem("workos_tasks_sort_field", "created_at");
    localStorage.setItem("workos_tasks_sort_dir", "desc");
  };

  const activeAdvancedFiltersCount = [
    priorityFilter !== "todas",
    projectFilter !== "todos",
    deadlineFilter !== "todos",
    creationFilter !== "all",
    objectiveFilter !== "todos",
  ].filter(Boolean).length;

  const hasActiveFilters =
    search.trim() !== "" ||
    areaFilter !== "todas" ||
    assigneeFilter !== "todos" ||
    stageFilter !== "definido" ||
    activeAdvancedFiltersCount > 0;

  return (
    <div className="page-wide min-h-full">
      <PageHeader
        title="Tareas"
        meta={
          <span className="font-hud text-sm text-muted">
            {sortedTasks.length}
            {hasActiveFilters && ` de ${tasks.length}`}
          </span>
        }
        actions={
          <>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="btn btn-ghost">
                <RotateCcw size={13} />
                Limpiar filtros
              </button>
            )}
            <button onClick={() => setIsCreating(true)} className="btn btn-primary">
              <Plus size={14} />
              Nueva tarea
            </button>
          </>
        }
      />

      {/* Panorama: cada cifra filtra la lista */}
      <div className="surface grid grid-cols-6 overflow-hidden sm:grid-cols-5 sm:divide-x sm:divide-border">
        <StatCell label="Total" value={metrics.total} hint="En toda la base" active={stageFilter === "todas"} onClick={() => setStageFilter("todas")} />
        <StatCell label="Pendientes" value={metrics.pending} hint="Por ejecutar" active={stageFilter === "definido"} onClick={() => setStageFilter("definido")} />
        <StatCell label="En curso" value={metrics.inProgress} hint="Ejecución y hoy" active={stageFilter === "en_ejecucion"} onClick={() => setStageFilter("en_ejecucion")} />
        <StatCell
          label="Cumplidas"
          value={metrics.completed}
          hint={`${metrics.completionRate}% del total`}
          active={stageFilter === "completado"}
          onClick={() => {
            setStageFilter("completado");
            setSortField("completed_at");
            setSortDirection("desc");
          }}
        />
        <StatCell
          label="Vencidas"
          value={metrics.overdue}
          hint={`${metrics.p1} con prioridad P1`}
          tone="danger"
          active={deadlineFilter === "overdue"}
          onClick={() => setDeadlineFilter(deadlineFilter === "overdue" ? "todos" : "overdue")}
        />
      </div>

      <Segmented
        label="Filtrar por etapa"
        value={stageFilter}
        onChange={setStageFilter}
        className="self-start"
        options={[
          { id: "todas", label: "Todas", count: baseTasks.length },
          ...ACTIVE_STATUS_ORDER.map((s) => ({
            id: s as string,
            label: STATUS_LABELS[s],
            count: baseTasks.filter((t) => t.status === s).length,
          })),
        ]}
      />

      {/* ========================================================= */}
      {/* 4. BARRA DE FILTROS & ORDENAMIENTO                        */}
      {/* ========================================================= */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Buscador */}
          <div className="relative w-full min-w-[200px] sm:w-auto sm:flex-1">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar tareas"
              placeholder="Buscar por título o descripción"
              className="input pl-8 pr-3"
            />
          </div>

          <div className="filter-bar w-[calc(100%+2rem)] sm:contents">
          {/* Selector de Ordenamiento (Punto clave: listar por creación) */}
          <div className="flex h-9 items-center gap-1 rounded-full border border-border bg-base pl-3 pr-1 sm:rounded-md sm:pl-2.5 sm:[@media(pointer:coarse)]:h-10">
            <span className="hidden text-xs text-muted sm:inline">Orden</span>
            <select
              value={sortField}
              onChange={(e) => {
                const field = e.target.value as SortField;
                const opt = SORT_OPTIONS.find((o) => o.id === field);
                const nextDir = opt?.defaultDir || "asc";
                setSortField(field);
                setSortDirection(nextDir);
                localStorage.setItem("workos_tasks_sort_field", field);
                localStorage.setItem("workos_tasks_sort_dir", nextDir);
              }}
              aria-label="Ordenar por"
              className="cursor-pointer bg-transparent text-sm text-ink outline-none focus-visible:!shadow-none"
            >
              <option value="created_at" className="bg-panel">
                Creadas recientemente
              </option>
              <option value="due_date" className="bg-panel">
                Próximas a vencer
              </option>
              <option value="priority" className="bg-panel">
                Mayor prioridad (P1)
              </option>
              <option value="completed_at" className="bg-panel">
                Completadas recientemente
              </option>
              <option value="title" className="bg-panel">
                Título (A-Z)
              </option>
              <option value="status" className="bg-panel">
                Por estado de ejecución
              </option>
            </select>

            {/* Alternador de Dirección Asc/Desc */}
            <button
              type="button"
              onClick={() => {
                const nextDir = sortDirection === "asc" ? "desc" : "asc";
                setSortDirection(nextDir);
                localStorage.setItem("workos_tasks_sort_dir", nextDir);
              }}
              aria-label="Invertir orden"
              className="rounded p-1 text-muted transition-colors hover:bg-panelRaised hover:text-ink"
              title={
                sortDirection === "desc"
                  ? "Descendente (ej. Más recientes arriba). Clic para invertir a ascendente."
                  : "Ascendente (ej. Más antiguas arriba). Clic para invertir a descendente."
              }
            >
              {sortDirection === "desc" ? (
                <ArrowDown size={13} />
              ) : (
                <ArrowUp size={13} />
              )}
            </button>
          </div>

          {/* Filtro por Área */}
          <div className="flex items-center gap-1.5">
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              aria-label="Filtrar por área"
              className="input w-auto cursor-pointer"
            >
              <option value="todas">Todas las áreas</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por Responsable */}
          <div className="flex items-center gap-1.5">
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              aria-label="Filtrar por responsable"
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
          </div>

          {/* Botón Toggle de Más Filtros */}
          <button
            type="button"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            aria-expanded={showAdvancedFilters}
            className={`btn h-9 rounded-full sm:rounded-md sm:[@media(pointer:coarse)]:h-10 ${showAdvancedFilters || activeAdvancedFiltersCount > 0 ? "border-signal/40 bg-signal/10 text-signal" : "btn-secondary"}`}
          >
            <SlidersHorizontal size={13} />
            <span>Filtros</span>
            {activeAdvancedFiltersCount > 0 && (
              <span className="font-hud rounded-full bg-signal px-1.5 text-2xs font-semibold text-onSignal">
                {activeAdvancedFiltersCount}
              </span>
            )}
          </button>
          </div>
        </div>

        {/* Panel Expandible de Filtros Avanzados */}
        {showAdvancedFilters && (
          <div className="surface grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 md:grid-cols-5 animate-in fade-in-50 duration-150">
            {/* 1. Prioridad */}
            <div>
              <label className="field-label">Prioridad</label>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="input"
              >
                <option value="todas">Todas las prioridades</option>
                <option value="P1">Solo P1 (Crítica)</option>
                <option value="P2">Solo P2 (Media)</option>
                <option value="P3">Solo P3 (Baja)</option>
              </select>
            </div>

            {/* 2. Proyecto */}
            <div>
              <label className="field-label">Proyecto</label>
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="input"
              >
                <option value="todos">Todos los proyectos</option>
                <option value="unassigned">Sin proyecto asignado</option>
                {projects.map((p) => {
                  const pArea = p.area_id ? areaById[p.area_id] : null;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} {pArea ? `(${pArea.name})` : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* 3. Plazo / Vencimiento */}
            <div>
              <label className="field-label">Plazo / vencimiento</label>
              <select
                value={deadlineFilter}
                onChange={(e) => setDeadlineFilter(e.target.value)}
                className="input"
              >
                <option value="todos">Cualquier plazo</option>
                <option value="overdue">Retrasadas / Vencidas</option>
                <option value="today">Para hoy</option>
                <option value="week">Para esta semana</option>
                <option value="no_date">Sin fecha asignada</option>
              </select>
            </div>

            {/* 4. Tiempo de Creación */}
            <div>
              <label className="field-label">Fecha de creación</label>
              <select
                value={creationFilter}
                onChange={(e) => setCreationFilter(e.target.value)}
                className="input"
              >
                <option value="all">Cualquier fecha</option>
                <option value="today">Creadas hoy</option>
                <option value="week">Creadas esta semana</option>
                <option value="month">Creadas este mes</option>
              </select>
            </div>

            {/* 5. Objetivo Semanal (OKR) */}
            <div>
              <label className="field-label">Objetivo estratégico</label>
              <select
                value={objectiveFilter}
                onChange={(e) => setObjectiveFilter(e.target.value)}
                className="input"
              >
                <option value="todos">Todos</option>
                <option value="with_objective">Vinculada a objetivo</option>
                <option value="without_objective">Sin objetivo</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 5. TABLA DENSA INTERACTIVA CON COLUMNAS ORDENABLES        */}
      {/* ========================================================= */}
      {sortedTasks.length === 0 ? (
        <EmptyState
          icon={<Filter size={20} />}
          title="No se encontraron tareas"
          description="Ajusta los filtros o el término de búsqueda."
          action={
            hasActiveFilters ? (
              <button onClick={clearFilters} className="btn btn-secondary btn-sm">
                Restablecer filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
        {/* Móvil: filas, sin tabla horizontal */}
        <div className="md:hidden">
          <TaskList>
            {sortedTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                todayStr={todayStr}
                area={task.area_id ? areaById[task.area_id] : undefined}
                project={task.project_id ? projectById[task.project_id] : undefined}
                onOpen={() => setEditing(task)}
              />
            ))}
          </TaskList>
        </div>
        <div className="surface hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead className="border-b border-border">
              <tr>
                {/* Tarea */}
                <th
                  onClick={() => handleSort("title")}
                  className="h-9 px-3 text-xs font-medium text-muted hover:text-ink cursor-pointer transition-colors select-none group w-[28%]"
                  title="Ordenar alfabéticamente por título"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Tarea</span>
                    {sortField === "title" ? (
                      sortDirection === "desc" ? (
                        <ArrowDown size={11} className="text-ink" />
                      ) : (
                        <ArrowUp size={11} className="text-ink" />
                      )
                    ) : (
                      <ArrowUpDown size={10} className="text-faint/40 group-hover:text-faint transition-colors" />
                    )}
                  </div>
                </th>

                {/* Creada (NUEVA COLUMNA DESTACADA) */}
                <th
                  onClick={() => handleSort("created_at")}
                  className="h-9 px-3 text-xs font-medium text-muted hover:text-ink cursor-pointer transition-colors select-none group w-[10%]"
                  title="Ordenar por fecha de creación (Recientes / Primeras creadas)"
                >
                  <div className="flex items-center gap-1.5">
                    <span className={sortField === "created_at" ? "text-ink" : ""}>
                      Creada
                    </span>
                    {sortField === "created_at" ? (
                      sortDirection === "desc" ? (
                        <ArrowDown size={11} className="text-ink" />
                      ) : (
                        <ArrowUp size={11} className="text-ink" />
                      )
                    ) : (
                      <ArrowUpDown size={10} className="text-faint/40 group-hover:text-faint transition-colors" />
                    )}
                  </div>
                </th>

                {/* Responsable */}
                <th className="h-9 px-3 text-xs font-medium text-muted w-[13%]">
                  Responsable
                </th>

                {/* Fecha / Plazo */}
                <th
                  onClick={() => handleSort("due_date")}
                  className="h-9 px-3 text-xs font-medium text-muted hover:text-ink cursor-pointer transition-colors select-none group w-[12%]"
                  title="Ordenar por fecha de vencimiento"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Vence</span>
                    {sortField === "due_date" ? (
                      sortDirection === "desc" ? (
                        <ArrowDown size={11} className="text-ink" />
                      ) : (
                        <ArrowUp size={11} className="text-ink" />
                      )
                    ) : (
                      <ArrowUpDown size={10} className="text-faint/40 group-hover:text-faint transition-colors" />
                    )}
                  </div>
                </th>

                {/* Área */}
                <th className="h-9 px-3 text-xs font-medium text-muted w-[11%]">
                  Área
                </th>

                {/* Proyecto */}
                <th className="h-9 px-3 text-xs font-medium text-muted w-[14%]">
                  Proyecto
                </th>

                {/* Prioridad */}
                <th
                  onClick={() => handleSort("priority")}
                  className="h-9 px-3 text-xs font-medium text-muted hover:text-ink cursor-pointer transition-colors select-none group w-[5%] text-center"
                  title="Ordenar por nivel de prioridad (P1 -> P3)"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>P</span>
                    {sortField === "priority" ? (
                      sortDirection === "desc" ? (
                        <ArrowDown size={11} className="text-ink" />
                      ) : (
                        <ArrowUp size={11} className="text-ink" />
                      )
                    ) : (
                      <ArrowUpDown size={10} className="text-faint/40 group-hover:text-faint transition-colors" />
                    )}
                  </div>
                </th>

                {/* Estado */}
                <th
                  onClick={() => handleSort("status")}
                  className="h-9 px-3 text-xs font-medium text-muted hover:text-ink cursor-pointer transition-colors select-none group w-[9%]"
                  title="Ordenar por estado"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Estado</span>
                    {sortField === "status" ? (
                      sortDirection === "desc" ? (
                        <ArrowDown size={11} className="text-ink" />
                      ) : (
                        <ArrowUp size={11} className="text-ink" />
                      )
                    ) : (
                      <ArrowUpDown size={10} className="text-faint/40 group-hover:text-faint transition-colors" />
                    )}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedTasks.map((task) => {
                const isCompleted = task.status === "completado";
                const area = task.area_id ? areaById[task.area_id] : null;
                const project = task.project_id ? projectById[task.project_id] : null;
                const objective = task.objective_id ? objectiveById[task.objective_id] : null;
                const creation = formatRelativeCreation(task.created_at);
                const isCreatedToday = task.created_at && task.created_at.slice(0, 10) === todayStr;

                return (
                  <tr
                    key={task.id}
                    onClick={() => setEditing(task)}
                    className="cursor-pointer transition-colors hover:bg-panelRaised/50 group"
                  >
                    {/* Tarea */}
                    <td className="py-2 px-3">
                      <div className="flex items-start gap-2">
                        {isCompleted && (
                          <CheckCircle2 size={13} className="text-done shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p
                              className={`font-medium leading-snug ${
                                isCompleted ? "line-through text-muted" : "text-ink"
                              }`}
                            >
                              {task.title}
                            </p>
                            {objective && (
                              <span
                                title={`Objetivo semanal: ${objective.title}`}
                                className="inline-flex max-w-[14rem] items-center gap-1 text-xs text-signal"
                              >
                                <span className="truncate">{objective.title}</span>
                              </span>
                            )}
                          </div>
                          {task.description && (
                            <p className="mt-0.5 max-w-md truncate text-xs text-muted">
                              {task.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Fecha de Creación (NUEVO) */}
                    <td className="font-hud py-2 px-3 text-xs" title={`Creada el: ${creation.full}`}>
                      <span className={isCreatedToday ? "font-medium text-ink" : "text-muted"}>{creation.label}</span>
                    </td>

                    {/* Responsable con Dropdown Único Coloreado */}
                    <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={task.assigned_to ?? ""}
                        onChange={(e) => handleInlineAssign(task, e.target.value)}
                        className={`h-7 cursor-pointer rounded border border-transparent bg-transparent px-1 text-xs outline-none transition-colors hover:border-border ${getAssigneeSelectStyle(
                          task.assigned_to
                        )}`}
                        title={
                          task.assigned_to === "ambos" || task.assigned_to === "equipo"
                            ? "Responsable: Equipo"
                            : task.assigned_to
                            ? `Responsable: ${areaMembers.find((m) => m.uid === task.assigned_to)?.name || USERS[task.assigned_to]?.name || task.assigned_to}`
                            : "Sin asignar"
                        }
                      >
                        <option value="" className="bg-panel text-faint">
                          Sin asignar
                        </option>
                        {areaMembers.map((m) => (
                          <option key={m.uid} value={m.uid} className="bg-panel text-ink font-medium">
                            {m.name}
                          </option>
                        ))}
                        <option value="equipo" className="bg-panel text-purple-300 font-medium">
                          Equipo
                        </option>
                      </select>
                    </td>

                    {/* Fecha con Picker Inline */}
                    <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                      <QuickDatePicker taskId={task.id} dueDate={task.due_date} startDate={task.start_date} />
                    </td>

                    {/* Área */}
                    <td className="py-2 px-3 text-muted">
                      {area ? (
                        <span className="flex items-center gap-1.5 truncate max-w-[130px]">
                          <DynamicIcon icon={area.icon} color={area.color} size={14} className="shrink-0" />
                          <span className="truncate">{area.name}</span>
                        </span>
                      ) : (
                        <span className="text-faint">—</span>
                      )}
                    </td>

                    {/* Proyecto con Dropdown Inline */}
                    <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                      {(() => {
                        const sameAreaProjects = task.area_id
                          ? projects.filter((p) => p.area_id === task.area_id)
                          : [];
                        const otherProjects = task.area_id
                          ? projects.filter((p) => p.area_id !== task.area_id)
                          : projects;

                        return (
                          <select
                            value={task.project_id ?? ""}
                            onChange={(e) => handleInlineProject(task, e.target.value)}
                            aria-label="Proyecto"
                            className={`h-7 max-w-[155px] cursor-pointer truncate rounded border border-transparent bg-transparent px-1 text-xs outline-none transition-colors hover:border-border ${task.project_id ? "text-ink" : "text-faint hover:text-muted"}`}
                            title={project ? `Proyecto: ${project.name}` : "Sin proyecto"}
                          >
                            <option value="" className="bg-panel text-faint">
                              Sin proyecto
                            </option>
                            {task.project_id && !projects.some((p) => p.id === task.project_id) && (
                              <option value={task.project_id} className="bg-panel text-ink">
                                Proyecto asignado ({task.project_id})
                              </option>
                            )}
                            {task.area_id && sameAreaProjects.length > 0 ? (
                              <>
                                <optgroup label={`Esta área (${area?.name || "Área"})`}>
                                  {sameAreaProjects.map((p) => (
                                    <option key={p.id} value={p.id} className="bg-panel text-ink font-medium">
                                      {p.name}
                                    </option>
                                  ))}
                                </optgroup>
                                {otherProjects.length > 0 && (
                                  <optgroup label="Otras áreas">
                                    {otherProjects.map((p) => {
                                      const pArea = p.area_id ? areaById[p.area_id] : null;
                                      return (
                                        <option key={p.id} value={p.id} className="bg-panel text-muted">
                                          {p.name} {pArea ? `(${pArea.name})` : ""}
                                        </option>
                                      );
                                    })}
                                  </optgroup>
                                )}
                              </>
                            ) : (
                              projects.map((p) => {
                                const pArea = p.area_id ? areaById[p.area_id] : null;
                                return (
                                  <option key={p.id} value={p.id} className="bg-panel text-ink">
                                    {p.name} {pArea ? `(${pArea.name})` : ""}
                                  </option>
                                );
                              })
                            )}
                          </select>
                        );
                      })()}
                    </td>

                    {/* Prioridad */}
                    <td className="py-2 px-3 text-center">
                      <span
                        className={`tag h-[18px] px-1 ${PRIORITY_COLOR[task.priority]}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    {/* Estado */}
                    <td className="py-2 px-3">
                      <span
                        className={`whitespace-nowrap text-xs ${isCompleted ? "text-done" : task.status === "en_ejecucion" ? "font-medium text-signal" : "text-muted"}`}
                      >
                        {STATUS_LABELS[task.status]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}

      {/* Modal de creación de nueva tarea */}
      {isCreating && <TaskModal onClose={() => setIsCreating(false)} />}

      {/* Modal de edición completa */}
      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function StatCell({
  label,
  value,
  hint,
  tone,
  active,
  onClick,
}: {
  label: string;
  value: number;
  hint: string;
  tone?: "danger";
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`col-span-2 min-w-0 border-b border-r border-border px-3 py-2 text-left transition-colors last:border-r-0 hover:bg-panelRaised/40 [&:nth-child(3)]:border-r-0 [&:nth-child(n+4)]:col-span-3 [&:nth-child(n+4)]:border-b-0 sm:col-span-1 sm:border-b-0 sm:border-r-0 sm:px-4 sm:py-3 sm:[&:nth-child(n+4)]:col-span-1 ${active ? "bg-panelRaised/70" : ""}`}
    >
      <span className={`block text-xs ${active ? "font-medium text-ink" : "text-muted"}`}>{label}</span>
      <span className={`font-hud mt-0.5 block text-xl font-semibold ${tone === "danger" && value > 0 ? "text-danger" : "text-ink"}`}>{value}</span>
      <span className="block truncate text-xs text-faint">{hint}</span>
    </button>
  );
}
