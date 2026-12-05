import { DynamicIcon } from "../components/DynamicIcon";
import { useState, useMemo } from "react";
import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
  Target,
  Folder,
  Zap,
  ShieldCheck,
  HelpCircle,
  Info,
  Sparkles,
  Layers,
  Users,
  Activity,
  Award,
} from "lucide-react";
import { useWorkOS } from "../store";
import { AssigneeBadge } from "../components/AssigneeBadge";
import { formatShortDate } from "../components/QuickDatePicker";
import { toLocalDateStr, SPRINT_CAPACITY } from "../constants";
import { USERS } from "../auth";
import type { AssignedTo } from "../types";

export function Analytics() {
  const { tasks, sprints, sprint, goals, objectives, projects, areas, areaMembers, loading } = useWorkOS();
  const [days, setDays] = useState<7 | 30 | 90>(30);

  const todayStr = useMemo(() => toLocalDateStr(new Date()), []);

  // 1. Métricas Globales (KPIs)
  const kpis = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completado");
    const pending = tasks.filter((t) => t.status !== "completado");
    const overdue = tasks.filter(
      (t) => t.status !== "completado" && !!t.due_date && t.due_date.slice(0, 10) < todayStr
    );
    const completedToday = tasks.filter(
      (t) =>
        t.status === "completado" &&
        !!t.completed_at &&
        toLocalDateStr(new Date(t.completed_at)) === todayStr
    );
    const enPlazo = tasks.filter(
      (t) =>
        t.status !== "completado" &&
        !!t.start_date &&
        !!t.due_date &&
        t.start_date.slice(0, 10) < t.due_date.slice(0, 10) &&
        t.start_date.slice(0, 10) <= todayStr &&
        todayStr <= t.due_date.slice(0, 10)
    );

    const activeGoals = goals.filter((g) => g.status === "activo");
    const activeObjectives = objectives.filter((o) => o.status === "activo");
    const activeProjects = projects.filter((p) => p.status === "activo");

    const executionRate = total > 0 ? Math.round((completed.length / total) * 100) : 0;

    return {
      total,
      completedCount: completed.length,
      pendingCount: pending.length,
      overdueCount: overdue.length,
      completedTodayCount: completedToday.length,
      enPlazoCount: enPlazo.length,
      activeGoalsCount: activeGoals.length,
      activeObjectivesCount: activeObjectives.length,
      activeProjectsCount: activeProjects.length,
      executionRate,
    };
  }, [tasks, goals, objectives, projects, todayStr]);

  // 2. Sprint Activo
  const activeSprintMetrics = useMemo(() => {
    if (!sprint) return null;
    const sprintTasks = tasks.filter((t) => t.sprint_id === sprint.id);
    const completed = sprintTasks.filter((t) => t.status === "completado");
    const pending = sprintTasks.filter((t) => t.status !== "completado");
    const overdue = sprintTasks.filter(
      (t) => t.status !== "completado" && !!t.due_date && t.due_date.slice(0, 10) < todayStr
    );
    const total = sprintTasks.length;
    const rate = total > 0 ? Math.round((completed.length / total) * 100) : 0;

    return {
      sprint,
      total,
      completedCount: completed.length,
      pendingCount: pending.length,
      overdueCount: overdue.length,
      rate,
    };
  }, [sprint, tasks, todayStr]);

  // 3. Tendencia Temporal (7d, 30d, 90d) con fechas exactas
  const trendsData = useMemo(() => {
    const completedTasks = tasks.filter((t) => t.status === "completado");
    const legacyWithoutDate = completedTasks.filter((t) => !t.completed_at).length;

    const now = new Date();
    const dailyPoints: { date: string; label: string; count: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = toLocalDateStr(d);
      const count = completedTasks.filter(
        (t) => !!t.completed_at && toLocalDateStr(new Date(t.completed_at)) === dateStr
      ).length;
      dailyPoints.push({
        date: dateStr,
        label: formatShortDate(dateStr),
        count,
      });
    }

    const periodTotal = dailyPoints.reduce((acc, p) => acc + p.count, 0);
    const dailyAvg = (periodTotal / days).toFixed(1);
    const zeroDays = dailyPoints.filter((p) => p.count === 0).length;

    let peak = dailyPoints[0] || { date: "", label: "", count: 0 };
    for (const p of dailyPoints) {
      if (p.count > peak.count) peak = p;
    }

    // Racha actual de días sin completadas
    let consecutiveZeroDays = 0;
    for (let i = dailyPoints.length - 1; i >= 0; i--) {
      if (dailyPoints[i].count === 0) {
        consecutiveZeroDays++;
      } else {
        break;
      }
    }

    const maxCount = Math.max(...dailyPoints.map((p) => p.count), 1);

    return {
      dailyPoints,
      periodTotal,
      dailyAvg,
      zeroDays,
      peak,
      legacyWithoutDate,
      consecutiveZeroDays,
      maxCount,
    };
  }, [tasks, days]);

  // 4. Trabajo por Área
  const areaBreakdown = useMemo(() => {
    const list = areas.map((a) => {
      const areaTasks = tasks.filter((t) => t.area_id === a.id);
      const completed = areaTasks.filter((t) => t.status === "completado").length;
      const overdue = areaTasks.filter(
        (t) => t.status !== "completado" && !!t.due_date && t.due_date.slice(0, 10) < todayStr
      ).length;
      const pending = areaTasks.length - completed;
      const rate = areaTasks.length > 0 ? Math.round((completed / areaTasks.length) * 100) : 0;
      return {
        id: a.id,
        name: a.name,
        icon: a.icon || "📁",
        color: a.color || "#8B92A3",
        total: areaTasks.length,
        completed,
        pending,
        overdue,
        rate,
      };
    });

    const unassignedTasks = tasks.filter(
      (t) => !t.area_id || !areas.some((a) => a.id === t.area_id)
    );
    if (unassignedTasks.length > 0) {
      const completed = unassignedTasks.filter((t) => t.status === "completado").length;
      const overdue = unassignedTasks.filter(
        (t) => t.status !== "completado" && !!t.due_date && t.due_date.slice(0, 10) < todayStr
      ).length;
      const pending = unassignedTasks.length - completed;
      const rate = unassignedTasks.length > 0 ? Math.round((completed / unassignedTasks.length) * 100) : 0;
      list.push({
        id: "sin_area",
        name: "Sin área asignada",
        icon: "📁",
        color: "#565D6B",
        total: unassignedTasks.length,
        completed,
        pending,
        overdue,
        rate,
      });
    }

    return list.sort((a, b) => b.total - a.total);
  }, [areas, tasks, todayStr]);

  // 5. Alineación Estratégica
  const strategicAlignment = useMemo(() => {
    const activeTasks = tasks.filter((t) => t.status !== "completado");
    const totalActive = activeTasks.length;

    let alignedCount = 0; // Con Proyecto Y con Objetivo/Meta
    let onlyProjectCount = 0; // Solo con Proyecto
    let onlyObjectiveCount = 0; // Solo con Objetivo/Meta
    let orphanCount = 0; // Sin Proyecto ni Objetivo

    activeTasks.forEach((t) => {
      const hasProject = Boolean(t.project_id && projects.some((p) => p.id === t.project_id));
      const hasObjective = Boolean(
        t.objective_id || (t.area_id && goals.some((g) => g.area_id === t.area_id))
      );

      if (hasProject && hasObjective) {
        alignedCount++;
      } else if (hasProject) {
        onlyProjectCount++;
      } else if (hasObjective) {
        onlyObjectiveCount++;
      } else {
        orphanCount++;
      }
    });

    const anyAnchorCount = alignedCount + onlyProjectCount + onlyObjectiveCount;
    const overallRate = totalActive > 0 ? Math.round((anyAnchorCount / totalActive) * 100) : 0;
    const fullRate = totalActive > 0 ? Math.round((alignedCount / totalActive) * 100) : 0;
    const orphanRate = totalActive > 0 ? Math.round((orphanCount / totalActive) * 100) : 0;

    return {
      totalActive,
      alignedCount,
      onlyProjectCount,
      onlyObjectiveCount,
      orphanCount,
      overallRate,
      fullRate,
      orphanRate,
    };
  }, [tasks, projects, goals]);

  // 6. Distribución por Responsable
  const assigneeBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        assignedTo: AssignedTo;
        total: number;
        completed: number;
        pending: number;
        overdue: number;
        rate: number;
      }
    >();

    for (const m of areaMembers) {
      map.set(m.uid, {
        key: m.uid,
        label: m.name,
        assignedTo: m.uid,
        total: 0,
        completed: 0,
        pending: 0,
        overdue: 0,
        rate: 0,
      });
    }
    map.set("equipo", {
      key: "equipo",
      label: "Equipo",
      assignedTo: "equipo",
      total: 0,
      completed: 0,
      pending: 0,
      overdue: 0,
      rate: 0,
    });
    map.set("unassigned", {
      key: "unassigned",
      label: "Sin asignar",
      assignedTo: null,
      total: 0,
      completed: 0,
      pending: 0,
      overdue: 0,
      rate: 0,
    });

    tasks.forEach((t) => {
      let key = "unassigned";
      if (t.assigned_to === "ambos" || t.assigned_to === "equipo") {
        key = "equipo";
      } else if (t.assigned_to) {
        key = t.assigned_to;
        if (!map.has(key)) {
          map.set(key, {
            key,
            label: USERS[key]?.name || key,
            assignedTo: key,
            total: 0,
            completed: 0,
            pending: 0,
            overdue: 0,
            rate: 0,
          });
        }
      }
      const g = map.get(key)!;
      g.total++;
      if (t.status === "completado") {
        g.completed++;
      } else {
        g.pending++;
        if (t.due_date && t.due_date.slice(0, 10) < todayStr) {
          g.overdue++;
        }
      }
    });

    const groups = [...map.values()].filter((g) => g.total > 0 || g.key === "unassigned");
    groups.forEach((g) => {
      g.rate = g.total > 0 ? Math.round((g.completed / g.total) * 100) : 0;
    });

    return groups;
  }, [tasks, areaMembers, todayStr]);

  // 7. Historial de Sprints Cerrados
  const closedSprints = useMemo(() => {
    return sprints
      .filter((s) => s.status === "cerrado")
      .map((s) => {
        const closedTasks = tasks.filter((t) => t.sprint_id === s.id);
        const total = s.total_count ?? closedTasks.length;
        const completed =
          s.completed_count ?? closedTasks.filter((t) => t.status === "completado").length;
        const rate =
          s.completion_rate ?? (total > 0 ? Math.round((completed / total) * 100) : 0);
        return {
          ...s,
          effectiveTotal: total,
          effectiveCompleted: completed,
          effectiveRate: rate,
        };
      })
      .sort((a, b) => {
        const dateA = a.closed_at || a.end_date || a.start_date || "";
        const dateB = b.closed_at || b.end_date || b.start_date || "";
        return dateB.localeCompare(dateA);
      });
  }, [sprints, tasks]);

  // 8. Insights Deterministas Locales
  const deterministicInsights = useMemo(() => {
    const list: { id: string; type: "alert" | "warning" | "success" | "info"; text: string }[] = [];

    // Tareas atrasadas
    if (kpis.overdueCount > 0) {
      list.push({
        id: "overdue",
        type: "alert",
        text: `Hay ${kpis.overdueCount} tarea(s) atrasada(s) que superaron su fecha límite. Reprogramar o ejecutar con urgencia para evitar arrastre de deuda operativa.`,
      });
    }

    // Tareas huérfanas
    if (strategicAlignment.orphanCount > 0 && strategicAlignment.orphanRate >= 25) {
      list.push({
        id: "orphans",
        type: "warning",
        text: `El ${strategicAlignment.orphanRate}% de las tareas activas (${strategicAlignment.orphanCount}) no están vinculadas a ningún proyecto ni objetivo. Asociarlas garantiza coherencia estratégica.`,
      });
    }

    // Tareas sin responsable
    const unassigned = assigneeBreakdown.find((g) => g.key === "unassigned");
    if (unassigned && unassigned.pending > 0) {
      list.push({
        id: "unassigned",
        type: "warning",
        text: `Hay ${unassigned.pending} tarea(s) pendiente(s) sin responsable asignado. Distribuirlas entre Brandon y Nicolás evita que queden en el limbo.`,
      });
    }

    // Sprint activo
    if (activeSprintMetrics) {
      if (activeSprintMetrics.rate >= 80) {
        list.push({
          id: "sprint_success",
          type: "success",
          text: `Sprint activo en gran nivel: '${activeSprintMetrics.sprint.name}' alcanza un ${activeSprintMetrics.rate}% de efectividad.`,
        });
      } else if (activeSprintMetrics.overdueCount > 0) {
        list.push({
          id: "sprint_overdue",
          type: "alert",
          text: `El sprint activo tiene ${activeSprintMetrics.overdueCount} tarea(s) vencida(s) dentro de su alcance semanal.`,
        });
      }
    }

    // Ritmo de cierre diario
    if (trendsData.consecutiveZeroDays >= 3) {
      list.push({
        id: "rhythm_lag",
        type: "info",
        text: `Llevas ${trendsData.consecutiveZeroDays} días consecutivos sin registrar tareas completadas. Enfócate en finalizar y cerrar tareas en progreso.`,
      });
    } else if (kpis.completedTodayCount > 0) {
      list.push({
        id: "today_traction",
        type: "success",
        text: `¡Excelente ritmo hoy! Se han completado ${kpis.completedTodayCount} tarea(s) durante la jornada actual.`,
      });
    }

    // Efectividad global
    if (kpis.executionRate >= 70 && kpis.total >= 10) {
      list.push({
        id: "global_rate",
        type: "success",
        text: `Tracción operativa sólida: Tasa global de ejecución del ${kpis.executionRate}% sobre ${kpis.total} tareas registradas.`,
      });
    }

    if (list.length === 0) {
      list.push({
        id: "all_clear",
        type: "success",
        text: "Ecosistema sincronizado y balanceado: No hay tareas atrasadas críticas ni desvíos operativos detectados.",
      });
    }

    return list;
  }, [kpis, strategicAlignment, assigneeBreakdown, activeSprintMetrics, trendsData]);

  if (loading) {
    return (
      <div className="page animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-7 w-48 bg-panelRaised rounded" />
          <div className="h-8 w-32 bg-panelRaised rounded" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-20 bg-panel border border-border rounded-lg" />
          ))}
        </div>
        <div className="h-44 bg-panel border border-border rounded-lg" />
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="page">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title flex items-center gap-2">
                            Analytics
            </h1>
            <p className="text-sm text-muted">Inteligencia de ejecución y rendimiento empresarial.</p>
          </div>
        </div>
        <div className="surface py-16 text-center">
          <Activity className="mx-auto text-muted mb-3" size={32} />
          <p className="text-base font-medium text-ink">Aún no hay tareas cargadas en Work OS</p>
          <p className="text-xs text-muted mt-1 max-w-md mx-auto">
            Comienza creando tareas en Hoy, Kanban o Sprint para que el motor de analytics compute
            métricas, alineación y tendencias de rendimiento en tiempo real.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      {/* Encabezado con selector de período */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="page-title flex items-center gap-2">
                            Analytics
            </h1>
            <span className="inline-flex items-center gap-1 text-2xs font-hud px-2 py-0.5 rounded bg-done/10 text-done border border-done/20">
              <span className="w-1.5 h-1.5 rounded-full bg-done" />
              Tiempo real
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Rendimiento operativo de Brandon y Nicolás, calculado sobre las tareas en tiempo real.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs text-muted">Ventana</span>
          <div className="flex items-center rounded-lg bg-base p-0.5">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                aria-pressed={days === d}
                className={`font-hud h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${days === d ? "bg-panelRaised text-ink" : "text-muted hover:text-ink"}`}
              >
                {d} días
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid de KPIs Principales */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="bg-panel border border-border rounded-lg p-3">
          <div className="flex items-center justify-between text-faint mb-1">
            <span className="text-2xs font-hud">Total tareas</span>
            <Layers size={13} />
          </div>
          <div className="text-xl font-semibold text-ink font-hud">{kpis.total}</div>
          <div className="text-2xs text-muted mt-0.5">{kpis.pendingCount} pendientes</div>
        </div>

        <div className="bg-panel border border-border rounded-lg p-3">
          <div className="flex items-center justify-between text-faint mb-1">
            <span className="text-2xs font-hud">Ejecución</span>
            <CheckCircle2 size={13} className="text-done" />
          </div>
          <div className="text-xl font-semibold text-done font-hud">{kpis.executionRate}%</div>
          <div className="text-2xs text-muted mt-0.5">{kpis.completedCount} concluidas</div>
        </div>

        <div className="bg-panel border border-border rounded-lg p-3">
          <div className="flex items-center justify-between text-faint mb-1">
            <span className="text-2xs font-hud">Completadas hoy</span>
            <Sparkles size={13} className="text-signal" />
          </div>
          <div className="text-xl font-semibold text-ink font-hud">{kpis.completedTodayCount}</div>
          <div className="text-2xs text-muted mt-0.5">en la jornada actual</div>
        </div>

        <div className="bg-panel border border-border rounded-lg p-3">
          <div className="flex items-center justify-between text-faint mb-1">
            <span className="text-2xs font-hud">Atrasadas</span>
            <AlertTriangle size={13} className={kpis.overdueCount > 0 ? "text-danger" : "text-muted"} />
          </div>
          <div
            className={`text-xl font-semibold font-hud ${
              kpis.overdueCount > 0 ? "text-danger" : "text-muted"
            }`}
          >
            {kpis.overdueCount}
          </div>
          <div className="text-2xs text-muted mt-0.5">
            {kpis.overdueCount > 0 ? "requieren foco" : "al día"}
          </div>
        </div>

        <div className="bg-panel border border-border rounded-lg p-3">
          <div className="flex items-center justify-between text-faint mb-1">
            <span className="text-2xs font-hud">En plazo hoy</span>
            <Calendar size={13} className="text-info" />
          </div>
          <div className="text-xl font-semibold text-info font-hud">{kpis.enPlazoCount}</div>
          <div className="text-2xs text-muted mt-0.5">multidía activas</div>
        </div>

        <div className="bg-panel border border-border rounded-lg p-3">
          <div className="flex items-center justify-between text-faint mb-1">
            <span className="text-2xs font-hud">Proyectos</span>
            <Folder size={13} />
          </div>
          <div className="text-xl font-semibold text-ink font-hud">{kpis.activeProjectsCount}</div>
          <div className="text-2xs text-muted mt-0.5">en curso activo</div>
        </div>

        <div className="bg-panel border border-border rounded-lg p-3">
          <div className="flex items-center justify-between text-faint mb-1">
            <span className="text-2xs font-hud">Metas activas</span>
            <Target size={13} />
          </div>
          <div className="text-xl font-semibold text-ink font-hud">{kpis.activeGoalsCount}</div>
          <div className="text-2xs text-muted mt-0.5">de áreas y visión</div>
        </div>

        <div className="bg-panel border border-border rounded-lg p-3">
          <div className="flex items-center justify-between text-faint mb-1">
            <span className="text-2xs font-hud">Objetivos</span>
            <Award size={13} />
          </div>
          <div className="text-xl font-semibold text-ink font-hud">{kpis.activeObjectivesCount}</div>
          <div className="text-2xs text-muted mt-0.5">metas semanales</div>
        </div>
      </div>

      {/* Card: Sprint Activo */}
      <div className="bg-panel border border-border rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Zap className="text-signal" size={16} />
            <h2 className="text-ink section-title">
              {activeSprintMetrics
                ? activeSprintMetrics.sprint.name
                : "SPRINT ACTUAL"}
            </h2>
            {activeSprintMetrics && (
              <span className="text-2xs font-hud px-2 py-0.5 rounded bg-signal/15 text-signal border border-signal/30 font-semibold">
                Activo
              </span>
            )}
          </div>
          {activeSprintMetrics && (
            <span className="text-xs text-muted font-hud">
              {activeSprintMetrics.sprint.start_date} → {activeSprintMetrics.sprint.end_date}
            </span>
          )}
        </div>

        {activeSprintMetrics ? (
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="flex-1 h-2.5 bg-panelRaised rounded-full overflow-hidden border border-border">
                <div
                  className="h-full bg-signal transition-all duration-500 rounded-full"
                  style={{ width: `${activeSprintMetrics.rate}%` }}
                />
              </div>
              <span className="text-sm font-semibold font-hud text-signal">
                {activeSprintMetrics.rate}%
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-panelRaised/60 rounded p-2 border border-border/50">
                <span className="text-faint text-2xs font-hud block">Completadas</span>
                <span className="font-semibold text-done font-hud text-sm">
                  {activeSprintMetrics.completedCount}
                </span>
                <span className="text-faint text-2xs ml-1">/ {activeSprintMetrics.total}</span>
              </div>
              <div className="bg-panelRaised/60 rounded p-2 border border-border/50">
                <span className="text-faint text-2xs font-hud block">Pendientes</span>
                <span className="font-semibold text-ink font-hud text-sm">
                  {activeSprintMetrics.pendingCount}
                </span>
              </div>
              <div className="bg-panelRaised/60 rounded p-2 border border-border/50">
                <span className="text-faint text-2xs font-hud block">Atrasadas en sprint</span>
                <span
                  className={`font-semibold font-hud text-sm ${
                    activeSprintMetrics.overdueCount > 0 ? "text-danger" : "text-muted"
                  }`}
                >
                  {activeSprintMetrics.overdueCount}
                </span>
              </div>
              <div className="bg-panelRaised/60 rounded p-2 border border-border/50">
                <span className="text-faint text-2xs font-hud block">Carga / capacidad</span>
                <span className="font-semibold text-ink font-hud text-sm">
                  {activeSprintMetrics.total}
                </span>
                <span className="text-faint text-2xs ml-1">/ {SPRINT_CAPACITY} límite</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 px-4 text-center bg-panelRaised/40 rounded border border-border/60">
            <Zap className="mx-auto text-faint mb-2" size={24} />
            <p className="text-sm text-ink font-medium">No hay un sprint activo actualmente</p>
            <p className="text-xs text-muted mt-0.5">
              Inicia un ciclo semanal en el módulo Sprint para vincular tareas y medir el avance de entrega.
            </p>
          </div>
        )}
      </div>

      {/* Tendencia Temporal (Gráfico de Barras y Resumen del Período) */}
      <div className="bg-panel border border-border rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-ink flex items-center gap-2 section-title">
              <TrendingUp className="text-signal" size={15} />
              Tendencia de ejecución (últimos {days} días)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Tareas completadas por día según marca temporal real (`completed_at`).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-hud">
            <span className="text-muted">
              Total período: <strong className="text-ink">{trendsData.periodTotal}</strong>
            </span>
            <span className="text-faint">|</span>
            <span className="text-muted">
              Promedio: <strong className="text-signal">{trendsData.dailyAvg}</strong>/día
            </span>
            <span className="text-faint">|</span>
            <span className="text-muted">
              Récord: <strong className="text-done">{trendsData.peak.count}</strong>{" "}
              {trendsData.peak.count > 0 && `(${trendsData.peak.label})`}
            </span>
          </div>
        </div>

        {/* Gráfico de Barras interactivo */}
        <div className="h-36 flex items-end gap-1 pt-4 pb-2 border-b border-border/60">
          {trendsData.dailyPoints.map((point, idx) => {
            const h = (point.count / trendsData.maxCount) * 100;
            const isZero = point.count === 0;

            return (
              <div
                key={point.date}
                className="flex-1 flex flex-col items-center h-full justify-end group relative"
              >
                {/* Tooltip flotante al hacer hover */}
                <div className="absolute -top-9 hidden group-hover:flex flex-col items-center z-20 pointer-events-none">
                  <div className="bg-panelRaised border border-borderLight text-ink font-hud text-2xs px-2 py-0.5 rounded shadow-lg whitespace-nowrap">
                    {point.label}: <strong>{point.count}</strong> concluida(s)
                  </div>
                  <div className="w-1.5 h-1.5 bg-panelRaised border-r border-b border-borderLight rotate-45 -mt-1" />
                </div>

                {/* Barra */}
                <div
                  className={`w-full rounded-t transition-all duration-200 ${
                    isZero
                      ? "bg-border/60 hover:bg-muted/40 h-1.5"
                      : "bg-signal/70 hover:bg-signal hover:shadow-signal"
                  }`}
                  style={{ height: isZero ? "6px" : `${Math.max(12, h)}%` }}
                />
              </div>
            );
          })}
        </div>

        {/* Eje X de Fechas */}
        <div className="flex justify-between text-2xs font-hud text-faint mt-1.5 px-1">
          <span>{trendsData.dailyPoints[0]?.label}</span>
          {days === 30 && (
            <>
              <span>{trendsData.dailyPoints[10]?.label}</span>
              <span>{trendsData.dailyPoints[20]?.label}</span>
            </>
          )}
          {days === 90 && (
            <>
              <span>{trendsData.dailyPoints[30]?.label}</span>
              <span>{trendsData.dailyPoints[60]?.label}</span>
            </>
          )}
          <span>Hoy ({trendsData.dailyPoints[trendsData.dailyPoints.length - 1]?.label})</span>
        </div>

        {/* Aviso de tareas históricas sin timestamp */}
        {trendsData.legacyWithoutDate > 0 && (
          <div className="mt-3 text-2xs text-faint flex items-center gap-1.5 bg-panelRaised/40 px-3 py-1.5 rounded border border-border/40">
            <Info size={13} className="text-muted shrink-0" />
            <span>
              Nota: Hay <strong>{trendsData.legacyWithoutDate}</strong> tareas completadas históricas
              anteriores a la migración que no registraron fecha exacta y no se grafican en esta línea de tiempo.
            </span>
          </div>
        )}
      </div>

      {/* Grid: Trabajo por Área & Alineación Estratégica */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Trabajo por Área */}
        <div className="bg-panel border border-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-ink flex items-center gap-2 section-title">
              <Folder className="text-signal" size={15} />
              Trabajo por área
            </h2>
            <span className="text-2xs font-hud text-faint">
              {areaBreakdown.length} áreas analizadas
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {areaBreakdown.map((a) => (
              <div key={a.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 truncate max-w-[65%]">
                    <DynamicIcon icon={a.icon} color={a.color} size={13} className="shrink-0" />
                    <span className="text-ink font-medium truncate">{a.name}</span>
                    {a.overdue > 0 && (
                      <span className="text-2xs font-hud px-1.5 py-0.2 rounded bg-danger/15 text-danger border border-danger/30">
                        {a.overdue} atrasada(s)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-hud text-xs">
                    <span className="text-muted">
                      {a.completed}/{a.total}
                    </span>
                    <span className="text-ink font-semibold w-9 text-right">{a.rate}%</span>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-panelRaised rounded-full overflow-hidden border border-border/60">
                  <div
                    className="h-full bg-signal transition-all duration-300 rounded-full"
                    style={{ width: `${a.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Alineación Estratégica */}
        <div className="bg-panel border border-border rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-ink flex items-center gap-2 section-title">
                <Target className="text-signal" size={15} />
                Alineación estratégica (tareas activas)
              </h2>
              <span className="text-xs font-hud font-semibold text-done">
                {strategicAlignment.overallRate}% conectadas
              </span>
            </div>
            <p className="text-xs text-muted mb-4">
              Mide si las tareas activas ({strategicAlignment.totalActive}) están ancladas a iniciativas de
              negocio reales o se ejecutan de forma aislada.
            </p>

            {/* Segmented Progress Bar */}
            <div className="w-full h-3 bg-panelRaised rounded-full overflow-hidden flex border border-border mb-4">
              <div
                title={`Alineación Total: ${strategicAlignment.alignedCount}`}
                className="bg-done transition-all"
                style={{
                  width: `${(strategicAlignment.alignedCount / Math.max(1, strategicAlignment.totalActive)) * 100}%`,
                }}
              />
              <div
                title={`Solo Proyecto: ${strategicAlignment.onlyProjectCount}`}
                className="bg-signal transition-all"
                style={{
                  width: `${(strategicAlignment.onlyProjectCount / Math.max(1, strategicAlignment.totalActive)) * 100}%`,
                }}
              />
              <div
                title={`Solo Objetivo: ${strategicAlignment.onlyObjectiveCount}`}
                className="bg-info transition-all"
                style={{
                  width: `${(strategicAlignment.onlyObjectiveCount / Math.max(1, strategicAlignment.totalActive)) * 100}%`,
                }}
              />
              <div
                title={`Huérfanas: ${strategicAlignment.orphanCount}`}
                className="bg-muted/40 transition-all"
                style={{
                  width: `${(strategicAlignment.orphanCount / Math.max(1, strategicAlignment.totalActive)) * 100}%`,
                }}
              />
            </div>

            {/* Desglose de categorías */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-panelRaised/40 border border-border/40">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-done" />
                  <span className="text-ink">Alineación Total (Proyecto + Objetivo/Meta)</span>
                </div>
                <span className="font-hud font-semibold text-done">
                  {strategicAlignment.alignedCount}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-panelRaised/40 border border-border/40">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-signal" />
                  <span className="text-ink">Solo Proyecto (Iniciativa operativa)</span>
                </div>
                <span className="font-hud font-semibold text-signal">
                  {strategicAlignment.onlyProjectCount}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-panelRaised/40 border border-border/40">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-info" />
                  <span className="text-ink">Solo Objetivo de Área (Meta directa)</span>
                </div>
                <span className="font-hud font-semibold text-info">
                  {strategicAlignment.onlyObjectiveCount}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-panelRaised/40 border border-border/40">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-muted/60" />
                  <span className="text-muted">Huérfanas (Sin proyecto ni objetivo)</span>
                </div>
                <span className="font-hud font-semibold text-muted">
                  {strategicAlignment.orphanCount}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border/60 text-2xs text-faint font-hud">
            FÓRMULA: Tasa de Alineación = ((Total Activas − Huérfanas) ÷ Total Activas) × 100
          </div>
        </div>
      </div>

      {/* Grid: Distribución por Responsable & Historial de Sprints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Distribución por Responsable */}
        <div className="bg-panel border border-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-ink flex items-center gap-2 section-title">
              <Users className="text-signal" size={15} />
              Distribución por responsable
            </h2>
            <span className="text-2xs font-hud text-faint">Brandon & Nicolás</span>
          </div>

          <div className="space-y-3.5">
            {assigneeBreakdown.map((g) => (
              <div
                key={g.key}
                className="bg-panelRaised/50 border border-border/60 rounded-lg p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AssigneeBadge assignedTo={g.assignedTo} size="md" showLabel />
                    {g.overdue > 0 && (
                      <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-danger/15 text-danger border border-danger/30">
                        {g.overdue} atrasada(s)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-hud text-xs">
                    <span className="text-done font-semibold">{g.completed} completadas</span>
                    <span className="text-faint">·</span>
                    <span className="text-muted">{g.pending} pendientes</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-base rounded-full overflow-hidden border border-border/40">
                    <div
                      className="h-full bg-signal rounded-full transition-all duration-300"
                      style={{ width: `${g.rate}%` }}
                    />
                  </div>
                  <span className="text-xs font-hud font-semibold text-ink w-8 text-right">
                    {g.rate}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Historial de Sprints Cerrados */}
        <div className="bg-panel border border-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-ink flex items-center gap-2 section-title">
              <Clock className="text-signal" size={15} />
              Historial de sprints cerrados
            </h2>
            <span className="text-2xs font-hud text-faint">
              {closedSprints.length} ciclos finalizados
            </span>
          </div>

          {closedSprints.length === 0 ? (
            <div className="py-10 text-center bg-panelRaised/30 rounded border border-border/40">
              <Clock className="mx-auto text-faint mb-2" size={24} />
              <p className="text-sm text-ink font-medium">No hay sprints archivados todavía</p>
              <p className="text-xs text-muted mt-0.5">
                Al cerrar un sprint semanal, sus métricas finales quedarán congeladas en este historial.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {closedSprints.map((s) => (
                <div
                  key={s.id}
                  className="bg-panelRaised/40 border border-border/60 rounded p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="truncate">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink truncate">{s.name}</span>
                      <span className="text-2xs font-hud px-1.5 py-0.2 rounded bg-panel text-muted border border-border">
                        Cerrado
                      </span>
                    </div>
                    <div className="text-2xs text-faint mt-0.5">
                      {s.start_date} → {s.end_date}
                      {s.closed_at && ` · Cerrado: ${formatShortDate(s.closed_at.slice(0, 10))}`}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-hud font-semibold text-ink text-xs">
                      {s.effectiveCompleted} / {s.effectiveTotal}
                    </div>
                    <div className="text-2xs font-hud text-done font-medium">
                      {s.effectiveRate}% éxito
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Insights Deterministas Locales */}
      <div className="bg-panel border border-border rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-ink flex items-center gap-2 section-title">
            <Sparkles className="text-signal" size={15} />
            Insights de ejecución (inteligencia basada en datos reales)
          </h2>
          <span className="text-2xs font-hud text-faint">
            {deterministicInsights.length} observaciones
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {deterministicInsights.map((insight) => {
            const badgeStyles = {
              alert: "border-danger/40 bg-danger/10 text-danger",
              warning: "border-signal/40 bg-signal/10 text-signal",
              success: "border-done/40 bg-done/10 text-done",
              info: "border-info/40 bg-info/10 text-info",
            }[insight.type];

            return (
              <div
                key={insight.id}
                className="bg-panelRaised/50 border border-border/60 rounded-lg p-3 flex items-start gap-2.5 text-xs text-muted"
              >
                <span
                  className={`px-1.5 py-0.5 rounded font-hud text-2xs font-semibold shrink-0 mt-0.5 border ${badgeStyles}`}
                >
                  {insight.type === "alert"
                    ? "Alerta"
                    : insight.type === "warning"
                    ? "Aviso"
                    : insight.type === "success"
                    ? "Éxito"
                    : "Ritmo"}
                </span>
                <span className="text-ink/90 leading-relaxed">{insight.text}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECCIÓN ROADMAP: PRÓXIMAS MÉTRICAS CON HISTORIAL ACUMULADO */}
      <div className="bg-panel border border-border/80 rounded-xl p-5 sm:p-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-border/80">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="text-signal" size={18} />
              <h2 className="font-hud text-sm text-ink font-semibold">
                Próximas métricas — roadmap analítico con historial acumulado
              </h2>
            </div>
            <p className="text-xs text-muted mt-1 max-w-3xl leading-relaxed">
              Métricas avanzadas de ingeniería y producto que se desbloquearán a medida que Work OS
              acumule más sprints y telemetría de eventos. Diseñadas bajo rigor metodológico para
              evitar falsos positivos.
            </p>
          </div>
          <span className="text-2xs font-hud px-2.5 py-1 rounded bg-panelRaised text-faint border border-border self-start sm:self-auto">
            Producción transparente
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Card 1: Velocidad Promedio */}
          <div className="bg-panelRaised/40 border border-border/60 rounded-lg p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-ink">Velocidad Promedio por Sprint</h3>
                <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-signal/15 text-signal border border-signal/30 font-medium">
                  Prioridad alta
                </span>
              </div>
              <p className="text-2xs text-muted leading-relaxed mb-3">
                <strong>Propósito:</strong> Establecer la capacidad real de entrega (throughput en
                tareas o puntos de esfuerzo) para predecir cuánta carga asumir en futuros sprints.
              </p>
              <div className="space-y-1.5 text-2xs text-faint mb-3">
                <div>
                  <strong className="text-ink/80">Datos necesarios:</strong> Mínimo 3 a 5 sprints
                  cerrados consecutivamente.
                </div>
                <div>
                  <strong className="text-ink/80">Campos faltantes:</strong> Estimación de esfuerzo
                  (Story Points / T-Shirt sizes).
                </div>
              </div>
            </div>
            <div className="pt-2.5 border-t border-border/40 text-2xs text-signal/90 leading-tight">
              <strong>Riesgo de sesgo:</strong> Calcular velocidad con solo 1 ciclo distorsiona la
              capacidad del equipo e infla o castiga falsamente la planificación.
            </div>
          </div>

          {/* Card 2: Carryover Histórico */}
          <div className="bg-panelRaised/40 border border-border/60 rounded-lg p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-ink">Carryover Histórico (Deuda de Sprint)</h3>
                <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-signal/15 text-signal border border-signal/30 font-medium">
                  Prioridad alta
                </span>
              </div>
              <p className="text-2xs text-muted leading-relaxed mb-3">
                <strong>Propósito:</strong> Medir qué porcentaje del trabajo planificado rueda entre
                sprints consecutivos y diagnosticar sobrecompromiso o cuellos de botella no previstos.
              </p>
              <div className="space-y-1.5 text-2xs text-faint mb-3">
                <div>
                  <strong className="text-ink/80">Datos necesarios:</strong> Trazabilidad de origen y
                  destino de tareas rodadas.
                </div>
                <div>
                  <strong className="text-ink/80">Campos faltantes:</strong> Contador `carryover_count`
                  o snapshot de migración formal de sprint.
                </div>
              </div>
            </div>
            <div className="pt-2.5 border-t border-border/40 text-2xs text-signal/90 leading-tight">
              <strong>Riesgo de sesgo:</strong> Sin discriminar tareas canceladas o re-alcance
              voluntario, se penaliza erróneamente el ajuste estratégico.
            </div>
          </div>

          {/* Card 3: Cycle Time & Lead Time */}
          <div className="bg-panelRaised/40 border border-border/60 rounded-lg p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-ink">Cycle Time & Lead Time</h3>
                <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-info/15 text-info border border-info/30 font-medium">
                  Prioridad media
                </span>
              </div>
              <p className="text-2xs text-muted leading-relaxed mb-3">
                <strong>Propósito:</strong> Conocer los días reales de desarrollo activo (Cycle Time)
                y los días transcurridos desde que surge una idea hasta que se entrega (Lead Time).
              </p>
              <div className="space-y-1.5 text-2xs text-faint mb-3">
                <div>
                  <strong className="text-ink/80">Datos necesarios:</strong> Registro del momento
                  exacto de paso a `en_ejecucion`.
                </div>
                <div>
                  <strong className="text-ink/80">Campos faltantes:</strong> Campo `started_at`
                  persistido en la colección `tasks`.
                </div>
              </div>
            </div>
            <div className="pt-2.5 border-t border-border/40 text-2xs text-signal/90 leading-tight">
              <strong>Riesgo de sesgo:</strong> Usar `created_at` como sustituto de inicio penaliza
              injustamente tareas que esperaron en captura o backlog legítimamente.
            </div>
          </div>

          {/* Card 4: Frecuencia & Aging de Bloqueos */}
          <div className="bg-panelRaised/40 border border-border/60 rounded-lg p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-ink">Aging de Estados & Bloqueos</h3>
                <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-info/15 text-info border border-info/30 font-medium">
                  Prioridad media
                </span>
              </div>
              <p className="text-2xs text-muted leading-relaxed mb-3">
                <strong>Propósito:</strong> Detectar en qué columnas (ej. `revision`, `definido`) las
                tareas sufren mayor estancamiento y fricción antes de cerrarse.
              </p>
              <div className="space-y-1.5 text-2xs text-faint mb-3">
                <div>
                  <strong className="text-ink/80">Datos necesarios:</strong> Auditoría de transiciones
                  temporales por columna.
                </div>
                <div>
                  <strong className="text-ink/80">Campos faltantes:</strong> Subcolección de eventos o
                  historial de estados por tarea.
                </div>
              </div>
            </div>
            <div className="pt-2.5 border-t border-border/40 text-2xs text-signal/90 leading-tight">
              <strong>Riesgo de sesgo:</strong> Tareas detenidas por clientes externos se
              computarían erróneamente como fallas de ejecución interna.
            </div>
          </div>

          {/* Card 5: Evolución de Power Level */}
          <div className="bg-panelRaised/40 border border-border/60 rounded-lg p-4 flex flex-col justify-between md:col-span-2 lg:col-span-2">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-ink">Evolución de Power Level & XP</h3>
                <span className="text-2xs font-hud px-1.5 py-0.5 rounded bg-muted/20 text-muted border border-border font-medium">
                  Fase evolutiva
                </span>
              </div>
              <p className="text-2xs text-muted leading-relaxed mb-3">
                <strong>Propósito:</strong> Curva histórica de consistencia y energía de cada socio
                (Brandon y Nicolás) a lo largo del tiempo basada en tareas P1 concluidas, días activos y
                hábitos cumplidos.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-2xs text-faint mb-3">
                <div>
                  <strong className="text-ink/80">Datos necesarios:</strong> Telemetría diaria de XP
                  acumulada y niveles alcanzados.
                </div>
                <div>
                  <strong className="text-ink/80">Campos faltantes:</strong> Snapshots diarios de XP
                  en colección `user_xp_history`.
                </div>
              </div>
            </div>
            <div className="pt-2.5 border-t border-border/40 text-2xs text-signal/90 leading-tight">
              <strong>Riesgo de sesgo:</strong> Gamificar sin ponderar el impacto económico o
              estratégico de las tareas premia el volumen superficial sobre el valor real de la empresa.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
