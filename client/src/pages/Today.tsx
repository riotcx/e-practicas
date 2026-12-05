import { useState, type ReactNode } from "react";
import {
  Play,
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Flag,
  Hourglass,
  RotateCcw,
} from "lucide-react";
import { useWorkOS } from "../store";
import { auth } from "../firebase";
import { QuickAdd } from "../components/QuickAdd";
import { TaskList, TaskRow } from "../components/TaskRow";
import { TaskModal } from "../components/TaskModal";
import { DynamicIcon } from "../components/DynamicIcon";
import { EmptyState, PageHeader, Section, Segmented } from "../components/ui";
import { formatShortDate } from "../components/QuickDatePicker";
import type { Task } from "../types";
import { toLocalDateStr } from "../constants";
import type { View as AppView } from "../App";

interface TodayProps {
  onNavigate?: (v: AppView) => void;
}

function getDaysOverdue(dueDateStr: string, todayStr: string): number {
  const due = new Date(dueDateStr.slice(0, 10) + "T00:00:00");
  const today = new Date(todayStr + "T00:00:00");
  const diffTime = today.getTime() - due.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

export interface PlazoReminder {
  daysRemaining: number;
  message: string;
  badgeColor: string;
}

export function getPlazoReminder(task: Task, todayStr: string): PlazoReminder {
  const dueStr = task.due_date?.slice(0, 10) || todayStr;
  const due = new Date(dueStr + "T00:00:00");
  const today = new Date(todayStr + "T00:00:00");
  const diffTime = due.getTime() - today.getTime();
  const daysRemaining = Math.max(0, Math.round(diffTime / (1000 * 60 * 60 * 24)));
  const formattedDue = formatShortDate(dueStr);

  if (daysRemaining > 1) {
    return {
      daysRemaining,
      message: `${task.title} tiene plazo hasta el ${formattedDue} — quedan ${daysRemaining} días. Mantén el foco y el ritmo constante.`,
      badgeColor: "bg-signal/10 text-signal border-signal/30",
    };
  } else if (daysRemaining === 1) {
    return {
      daysRemaining,
      message: `${task.title} tiene plazo hasta mañana (${formattedDue}) — queda 1 día. Recta final para cerrarla con éxito.`,
      badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    };
  } else {
    return {
      daysRemaining: 0,
      message: `${task.title} tiene plazo hasta hoy (${formattedDue}) — ¡último día de ejecución! Conclúyela con fuerza.`,
      badgeColor: "bg-danger/10 text-danger border-danger/30 font-medium",
    };
  }
}

export interface TodayTaskBuckets {
  atrasadas: Task[];
  enPlazo: Task[];
  hoyTasks: Task[];
  p1: Task[];
  others: Task[];
  scheduledToday: Task[];
  completadas: Task[];
  enEjecucion?: Task;
}

/**
 * Función compartida de clasificación y filtrado de tareas para la jornada de "Hoy".
 * Reutilizada tanto por el panel principal del usuario activo como por el panel espejo del compañero.
 */
export function getTodayTaskBuckets(
  tasks: Task[],
  targetUid: string,
  todayStr: string,
  includeUnassigned: boolean = false
): TodayTaskBuckets {
  const isFor = (t: Task) => {
    if (!t.assigned_to) return includeUnassigned;
    if (t.assigned_to === "ambos") return true;
    return t.assigned_to === targetUid;
  };

  // Tareas atrasadas (vencidas antes de todayStr y no completadas)
  const atrasadas = tasks
    .filter((t) => isFor(t) && t.status !== "completado" && t.due_date && t.due_date.slice(0, 10) < todayStr)
    .sort((a, b) => (a.due_date || "").localeCompare(b.due_date || ""));

  // Tareas multidía con plazo activo en la fecha actual (start_date <= todayStr <= due_date)
  const enPlazo = tasks
    .filter(
      (t) =>
        isFor(t) &&
        t.status !== "completado" &&
        t.start_date &&
        t.due_date &&
        t.start_date.slice(0, 10) < t.due_date.slice(0, 10) &&
        t.start_date.slice(0, 10) <= todayStr &&
        todayStr <= t.due_date.slice(0, 10)
    )
    .sort((a, b) => (a.due_date || "").localeCompare(b.due_date || ""));

  const enPlazoIds = new Set(enPlazo.map((t) => t.id));

  const completadas = tasks.filter((t) => isFor(t) && t.status === "completado");
  const enEjecucion = tasks.find((t) => isFor(t) && t.status === "en_ejecucion");

  // Función que determina si una tarea pertenece a la jornada de la fecha especificada:
  // 1. Su due_date coincide exactamente con todayStr (YYYY-MM-DD)
  // 2. O tiene status "hoy" o "en_ejecucion" y no está vencida en fecha anterior
  const isScheduledForDate = (t: Task) => {
    if (t.status === "completado") return false;
    if (t.due_date && t.due_date.slice(0, 10) === todayStr) return true;
    if (
      (t.status === "hoy" || t.status === "en_ejecucion") &&
      (!t.due_date || t.due_date.slice(0, 10) >= todayStr)
    ) {
      return true;
    }
    return false;
  };

  // 🔥 PRIORIDADES P1:
  // Filtra de forma precisa TODAS las tareas activas para esta fecha con prioridad P1
  // que no estén ya destacadas en la sección de tareas con plazo activo
  const p1 = tasks.filter(
    (t) => isFor(t) && isScheduledForDate(t) && t.priority === "P1" && !enPlazoIds.has(t.id)
  );

  // Tareas con status "hoy" o "en_ejecucion"
  const hoyTasks = tasks.filter(
    (t) => isFor(t) && (t.status === "hoy" || t.status === "en_ejecucion") && !enPlazoIds.has(t.id)
  );

  // OTRAS TAREAS: Tareas con status "hoy" o "en_ejecucion" que NO son P1 ni en plazo
  const others = hoyTasks.filter((t) => !p1.some((p) => p.id === t.id) && t.status !== "completado");

  // PROGRAMADAS HOY: Tareas que tienen due_date en todayStr pero cuyo status es otro (backlog, etc.) y NO son P1 ni en plazo
  const scheduledToday = tasks.filter(
    (t) =>
      isFor(t) &&
      t.due_date &&
      t.due_date.slice(0, 10) === todayStr &&
      t.status !== "hoy" &&
      t.status !== "en_ejecucion" &&
      t.status !== "completado" &&
      t.priority !== "P1" &&
      !enPlazoIds.has(t.id)
  );

  return {
    atrasadas,
    enPlazo,
    hoyTasks,
    p1,
    others,
    scheduledToday,
    completadas,
    enEjecucion,
  };
}

export function Today(_props: TodayProps) {
  const { tasks, areas, projects, sprint, moveTask, deleteTask } = useWorkOS();
  const [editing, setEditing] = useState<Task | null>(null);
  const [mobileSide, setMobileSide] = useState<"mine" | "partner">("mine");
  const [showAllOverdue, setShowAllOverdue] = useState(false);
  const [showPartnerOverdue, setShowPartnerOverdue] = useState(false);

  // Estados para colapsar/expandir tareas completadas (colapsadas por defecto para ahorrar espacio)
  const [showCompleted, setShowCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem("workos-today-show-completed") === "true";
    } catch {
      return false;
    }
  });
  const [showPartnerCompleted, setShowPartnerCompleted] = useState<boolean>(() => {
    try {
      return localStorage.getItem("workos-today-show-partner-completed") === "true";
    } catch {
      return false;
    }
  });

  const toggleShowCompleted = () => {
    setShowCompleted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("workos-today-show-completed", String(next));
      } catch {}
      return next;
    });
  };

  const toggleShowPartnerCompleted = () => {
    setShowPartnerCompleted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("workos-today-show-partner-completed", String(next));
      } catch {}
      return next;
    });
  };

  // Navegación de fecha activa
  const [activeDate, setActiveDate] = useState<Date>(new Date());
  const todayStr = toLocalDateStr(activeDate);
  const realTodayStr = toLocalDateStr(new Date());
  const isRealToday = todayStr === realTodayStr;

  const handlePrevDay = () => {
    const prev = new Date(activeDate);
    prev.setDate(prev.getDate() - 1);
    setActiveDate(prev);
  };

  const handleNextDay = () => {
    const next = new Date(activeDate);
    next.setDate(next.getDate() + 1);
    setActiveDate(next);
  };

  const handleResetToday = () => {
    setActiveDate(new Date());
  };

  const currentUser = auth.currentUser;
  const myUid = currentUser?.uid || "";

  // Buckets del usuario activo (incluye no asignadas para no perderlas)
  const myBuckets = getTodayTaskBuckets(tasks, myUid, todayStr, true);

  const { completadas } = myBuckets;

  const ayerCompletadas = completadas.filter((t) => {
    if (!t.completed_at) return false;
    const comp = new Date(t.completed_at);
    const ayer = new Date(activeDate);
    ayer.setDate(ayer.getDate() - 1);
    return comp.toDateString() === ayer.toDateString();
  });

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const projectById = Object.fromEntries(projects.map((p) => [p.id, p]));

  const todayFormatted = activeDate.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const prioritiesEmpty = isRealToday ? "Sin prioridades P1 para hoy." : `Sin prioridades P1 para el ${todayFormatted}.`;

  const renderDay = (buckets: TodayTaskBuckets, opts: { readOnly: boolean; overdueExpanded: boolean; onToggleOverdue: () => void; completedExpanded: boolean; onToggleCompleted: () => void }) => {
    const { readOnly } = opts;
    const row = (task: Task, note?: ReactNode) => (
      <TaskRow
        key={task.id}
        task={task}
        todayStr={realTodayStr}
        note={note}
        readOnly={readOnly}
        area={task.area_id ? areaById[task.area_id] : undefined}
        project={task.project_id ? projectById[task.project_id] : undefined}
        onOpen={() => setEditing(task)}
        onToggle={() => moveTask(task.id, "completado")}
        onDelete={() => deleteTask(task.id)}
      />
    );
    const execution = buckets.enEjecucion;
    const visibleOverdue = opts.overdueExpanded ? buckets.atrasadas : buckets.atrasadas.slice(0, 3);
    const isEmpty =
      !execution &&
      buckets.atrasadas.length === 0 &&
      buckets.enPlazo.length === 0 &&
      buckets.p1.length === 0 &&
      buckets.others.length === 0 &&
      buckets.scheduledToday.length === 0 &&
      buckets.completadas.length === 0;

    return (
      <div className="flex flex-col gap-6">
        {execution && (
          <button
            onClick={() => setEditing(execution)}
            className="surface w-full border-l-2 border-l-signal px-4 py-3 text-left transition-colors hover:bg-panelRaised/50"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-signal">
              <Play size={11} fill="currentColor" />
              En ejecución
            </span>
            <span className="mt-0.5 block text-base font-semibold text-ink">{execution.title}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
              {execution.area_id && areaById[execution.area_id] && (
                <span className="flex items-center gap-1">
                  <DynamicIcon icon={areaById[execution.area_id].icon} color={areaById[execution.area_id].color} size={12} />
                  {areaById[execution.area_id].name}
                </span>
              )}
              {execution.project_id && projectById[execution.project_id] && <span>{projectById[execution.project_id].name}</span>}
            </span>
          </button>
        )}

        {!readOnly && <QuickAdd defaultStatus="hoy" defaultDueDate={todayStr} />}

        {buckets.atrasadas.length > 0 && (
          <Section
            title="Atrasadas"
            count={buckets.atrasadas.length}
            tone="danger"
            icon={<AlertTriangle size={14} />}
            actions={
              buckets.atrasadas.length > 3 && (
                <button onClick={opts.onToggleOverdue} aria-expanded={opts.overdueExpanded} className="btn btn-ghost btn-sm">
                  {opts.overdueExpanded ? "Mostrar menos" : `Ver todas`}
                  {opts.overdueExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              )
            }
          >
            <TaskList>
              {visibleOverdue.map((task) => {
                const days = getDaysOverdue(task.due_date!, todayStr);
                return row(task, `Venció hace ${days} ${days === 1 ? "día" : "días"}`);
              })}
            </TaskList>
          </Section>
        )}

        <Section
          title="Prioridades"
          count={`${buckets.p1.length}${buckets.p1.length <= 3 ? " de 3" : ""}`}
          icon={<Flag size={14} className="text-signal" />}
        >
          {buckets.p1.length === 0 ? (
            <EmptyState compact title={prioritiesEmpty} description={readOnly ? undefined : "Marca una tarea como P1 para destacarla aquí."} />
          ) : (
            <TaskList>{buckets.p1.map((task) => row(task))}</TaskList>
          )}
        </Section>

        {buckets.enPlazo.length > 0 && (
          <Section title="Con plazo activo" count={buckets.enPlazo.length} icon={<Hourglass size={14} className="text-muted" />}>
            <TaskList>
              {buckets.enPlazo.map((task) => {
                const { daysRemaining } = getPlazoReminder(task, todayStr);
                return row(task, daysRemaining === 0 ? "Último día" : daysRemaining === 1 ? "Queda 1 día" : `Quedan ${daysRemaining} días`);
              })}
            </TaskList>
          </Section>
        )}

        {buckets.others.length > 0 && (
          <Section title="Otras tareas" count={buckets.others.length}>
            <TaskList>{buckets.others.map((task) => row(task))}</TaskList>
          </Section>
        )}

        {buckets.scheduledToday.length > 0 && (
          <Section title="Programadas" count={buckets.scheduledToday.length} icon={<CalendarDays size={14} className="text-muted" />}>
            <TaskList>{buckets.scheduledToday.map((task) => row(task))}</TaskList>
          </Section>
        )}

        {buckets.completadas.length > 0 && (
          <div>
            <button
              type="button"
              onClick={opts.onToggleCompleted}
              aria-expanded={opts.completedExpanded}
              className="flex h-7 items-center gap-1.5 rounded text-sm font-semibold text-muted transition-colors hover:text-ink"
            >
              {opts.completedExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              Completadas
              <span className="font-hud font-normal">{buckets.completadas.length}</span>
            </button>
            {opts.completedExpanded && (
              <div className="mt-2">
                <TaskList>{buckets.completadas.map((task) => row(task))}</TaskList>
              </div>
            )}
          </div>
        )}

        {readOnly && isEmpty && <EmptyState compact title="Sin tareas programadas para este día" />}
      </div>
    );
  };

  return (
    <div className="page">
      <PageHeader
        title={isRealToday ? `Hoy, ${todayFormatted}` : todayFormatted.charAt(0).toUpperCase() + todayFormatted.slice(1)}
        description={
          sprint
            ? `${sprint.name.split("·")[0].trim()} · Día ${Math.min(
                7,
                Math.max(1, Math.floor((activeDate.getTime() - new Date(sprint.start_date).getTime()) / 86400000) + 1)
              )} de 7`
            : undefined
        }
        actions={
          <div className="flex items-center gap-1">
            {!isRealToday && (
              <button type="button" onClick={handleResetToday} className="btn btn-secondary">
                <RotateCcw size={13} />
                Volver a hoy
              </button>
            )}
            <button type="button" onClick={handlePrevDay} aria-label="Día anterior" title="Día anterior" className="btn btn-secondary btn-icon">
              <ChevronLeft size={15} />
            </button>
            <button type="button" onClick={handleNextDay} aria-label="Día siguiente" title="Día siguiente" className="btn btn-secondary btn-icon">
              <ChevronRight size={15} />
            </button>
          </div>
        }
      />

      {ayerCompletadas.length > 0 && (
        <p className="-mt-3 truncate text-xs text-muted" title={ayerCompletadas.map((t) => t.title).join(", ")}>
          Ayer completaste {ayerCompletadas.length}: {ayerCompletadas.map((t) => t.title).join(", ")}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-8 max-w-3xl">
        <div className="min-w-0">
          {renderDay(myBuckets, {
            readOnly: false,
            overdueExpanded: showAllOverdue,
            onToggleOverdue: () => setShowAllOverdue(!showAllOverdue),
            completedExpanded: showCompleted,
            onToggleCompleted: toggleShowCompleted,
          })}
        </div>
      </div>

      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
