import type { Area, Priority, Task, ReviewSnapshot } from "../types";

export interface WeeklyMetrics {
  weekStart: string;
  weekEnd: string;
  // Conjuntos de tareas
  allScheduledTasks: Task[];
  plannedAtStartTasks: Task[];
  addedDuringWeekTasks: Task[];
  completedTasks: Task[];
  pendingTasks: Task[];
  overdueTasks: Task[];
  carriedOverTasks: Task[];
  // Contadores numéricos
  totalCount: number;
  plannedCount: number;
  addedCount: number;
  completedCount: number;
  pendingCount: number;
  overdueCount: number;
  carriedOverCount: number;
  // Tasas porcentuales
  executionRate: number; // completadas / total programadas
  successRate: number; // planeadas al inicio completadas / planeadas al inicio
  unplannedRate: number; // añadidas durante la semana / total programadas
  carriedOverRate: number; // arrastradas / total programadas
}

export interface AreaExecutionMetric {
  areaId: string;
  name: string;
  icon: string;
  color: string;
  total: number;
  planned: number;
  added: number;
  completed: number;
  pending: number;
  overdue: number;
  rate: number;
  tasks: Task[];
  isAdministration?: boolean;
}

export interface CriticalTaskItem {
  task: Task;
  reasons: Array<
    "atrasada" | "arrastrada" | "p1_pendiente" | "sin_responsable" | "huerfana"
  >;
  daysOverdue?: number;
}

export interface ClosingValidationResult {
  canClose: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Determina si una tarea pertenece a la ventana semanal especificada.
 * Una tarea pertenece a la semana si:
 * 1. Su due_date cae dentro de [weekStart, weekEnd]
 * 2. Su start_date cae dentro de [weekStart, weekEnd]
 * 3. O su rango [start_date, due_date] abarca la semana
 */
export function isTaskScheduledForWeek(
  task: Task,
  weekStart: string,
  weekEnd: string
): boolean {
  const due = task.due_date ? task.due_date.slice(0, 10) : null;
  const start = task.start_date ? task.start_date.slice(0, 10) : null;

  if (due && due >= weekStart && due <= weekEnd) return true;
  if (start && start >= weekStart && start <= weekEnd) return true;
  if (start && due && start <= weekEnd && due >= weekStart) return true;

  // Tarea completada durante la semana aunque no tuviese due_date exacto
  if (
    task.status === "completado" &&
    task.completed_at &&
    task.completed_at.slice(0, 10) >= weekStart &&
    task.completed_at.slice(0, 10) <= weekEnd
  ) {
    return true;
  }

  return false;
}

/**
 * Calcula las métricas del Balance Táctico para la semana seleccionada.
 */
export function calculateWeeklyMetrics(
  tasks: Task[],
  weekStart: string,
  weekEnd: string,
  todayStr: string
): WeeklyMetrics {
  const allScheduledTasks = tasks.filter((t) =>
    isTaskScheduledForWeek(t, weekStart, weekEnd)
  );

  const evaluationDate = todayStr < weekEnd ? todayStr : weekEnd;

  // Planeadas al inicio (creadas antes de o en el primer día de la semana)
  const plannedAtStartTasks = allScheduledTasks.filter((t) => {
    if (!t.created_at) return true;
    const created = t.created_at.slice(0, 10);
    return created <= weekStart;
  });

  // Añadidas durante la semana (trabajo no planificado, martes en adelante)
  const addedDuringWeekTasks = allScheduledTasks.filter((t) => {
    if (!t.created_at) return false;
    const created = t.created_at.slice(0, 10);
    return created > weekStart && created <= weekEnd;
  });

  // Completadas
  const completedTasks = allScheduledTasks.filter(
    (t) => t.status === "completado"
  );

  // Pendientes
  const pendingTasks = allScheduledTasks.filter(
    (t) => t.status !== "completado"
  );

  // Atrasadas (fecha límite superada en relación a la fecha de evaluación)
  const overdueTasks = allScheduledTasks.filter((t) => {
    if (t.status === "completado") return false;
    if (!t.due_date) return false;
    return t.due_date.slice(0, 10) < evaluationDate;
  });

  // Arrastradas (quedaron abiertas al terminar o avanzar la semana)
  const carriedOverTasks = pendingTasks;

  const totalCount = allScheduledTasks.length;
  const plannedCount = plannedAtStartTasks.length;
  const addedCount = addedDuringWeekTasks.length;
  const completedCount = completedTasks.length;
  const pendingCount = pendingTasks.length;
  const overdueCount = overdueTasks.length;
  const carriedOverCount = carriedOverTasks.length;

  // Tasa de ejecución global
  const executionRate =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Tasa de éxito de lo planificado (cuántas de las tareas previstas al inicio se concluyeron)
  const plannedCompleted = plannedAtStartTasks.filter(
    (t) => t.status === "completado"
  ).length;
  const successRate =
    plannedCount > 0
      ? Math.round((plannedCompleted / plannedCount) * 100)
      : executionRate;

  // Tasa de trabajo no planificado
  const unplannedRate =
    totalCount > 0 ? Math.round((addedCount / totalCount) * 100) : 0;

  // Tasa de arrastre
  const carriedOverRate =
    totalCount > 0 ? Math.round((carriedOverCount / totalCount) * 100) : 0;

  return {
    weekStart,
    weekEnd,
    allScheduledTasks,
    plannedAtStartTasks,
    addedDuringWeekTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    carriedOverTasks,
    totalCount,
    plannedCount,
    addedCount,
    completedCount,
    pendingCount,
    overdueCount,
    carriedOverCount,
    executionRate,
    successRate,
    unplannedRate,
    carriedOverRate,
  };
}

/**
 * Calcula las métricas de ejecución por área para la semana seleccionada.
 */
export function calculateAreaMetrics(
  tasks: Task[],
  areas: Area[],
  weekStart: string,
  weekEnd: string,
  todayStr: string
): AreaExecutionMetric[] {
  const areaById = new Map<string, Area>(areas.map((a) => [a.id, a]));
  const scheduledTasks = tasks.filter((t) =>
    isTaskScheduledForWeek(t, weekStart, weekEnd)
  );
  const evaluationDate = todayStr < weekEnd ? todayStr : weekEnd;

  // Bucket para áreas reconocidas
  const result: AreaExecutionMetric[] = areas.map((a) => {
    const areaTasks = scheduledTasks.filter((t) => t.area_id === a.id);
    const completed = areaTasks.filter((t) => t.status === "completado");
    const pending = areaTasks.filter((t) => t.status !== "completado");
    const overdue = areaTasks.filter(
      (t) => t.status !== "completado" && !!t.due_date && t.due_date.slice(0, 10) < evaluationDate
    );
    const planned = areaTasks.filter(
      (t) => !t.created_at || t.created_at.slice(0, 10) <= weekStart
    );
    const added = areaTasks.filter(
      (t) => !!t.created_at && t.created_at.slice(0, 10) > weekStart && t.created_at.slice(0, 10) <= weekEnd
    );
    const total = areaTasks.length;
    const rate = total > 0 ? Math.round((completed.length / total) * 100) : 0;

    const isFinancial =
      a.area_type === "financial" ||
      a.name.toLowerCase().includes("ingreso") ||
      a.name.toLowerCase().includes("finanza");

    const displayName = isFinancial ? "Finanzas" : a.name;
    const displayIcon = isFinancial ? (a.icon || "Landmark") : (a.icon || "📁");
    const displayColor = isFinancial ? (a.color || "#3DDC97") : (a.color || "#8B92A3");

    return {
      areaId: a.id,
      name: displayName,
      icon: displayIcon,
      color: displayColor,
      total,
      planned: planned.length,
      added: added.length,
      completed: completed.length,
      pending: pending.length,
      overdue: overdue.length,
      rate,
      tasks: areaTasks,
      isAdministration: isFinancial,
    };
  });

  // Tareas sin área o con área desconocida
  const unassignedAreaTasks = scheduledTasks.filter(
    (t) => !t.area_id || !areaById.has(t.area_id)
  );

  if (unassignedAreaTasks.length > 0) {
    const completed = unassignedAreaTasks.filter((t) => t.status === "completado");
    const pending = unassignedAreaTasks.filter((t) => t.status !== "completado");
    const overdue = unassignedAreaTasks.filter(
      (t) => t.status !== "completado" && !!t.due_date && t.due_date.slice(0, 10) < evaluationDate
    );
    const planned = unassignedAreaTasks.filter(
      (t) => !t.created_at || t.created_at.slice(0, 10) <= weekStart
    );
    const added = unassignedAreaTasks.filter(
      (t) => !!t.created_at && t.created_at.slice(0, 10) > weekStart && t.created_at.slice(0, 10) <= weekEnd
    );
    const total = unassignedAreaTasks.length;
    const rate = total > 0 ? Math.round((completed.length / total) * 100) : 0;

    result.push({
      areaId: "sin_area",
      name: "Sin área asignada",
      icon: "📁",
      color: "#565D6B",
      total,
      planned: planned.length,
      added: added.length,
      completed: completed.length,
      pending: pending.length,
      overdue: overdue.length,
      rate,
      tasks: unassignedAreaTasks,
    });
  }

  // Ordenar por volumen total descendente
  return result.sort((a, b) => b.total - a.total);
}

/**
 * Identifica y prioriza tareas críticas que exigen una decisión explícita de triaje.
 */
export function identifyCriticalTasks(
  tasks: Task[],
  weekStart: string,
  weekEnd: string,
  todayStr: string
): CriticalTaskItem[] {
  const scheduledTasks = tasks.filter((t) =>
    isTaskScheduledForWeek(t, weekStart, weekEnd)
  );
  const evaluationDate = todayStr < weekEnd ? todayStr : weekEnd;

  const map = new Map<string, CriticalTaskItem>();

  for (const t of scheduledTasks) {
    if (t.status === "completado") continue;

    const reasons: CriticalTaskItem["reasons"] = [];
    let daysOverdue: number | undefined;

    // Atrasada
    if (t.due_date && t.due_date.slice(0, 10) < evaluationDate) {
      reasons.push("atrasada");
      const dueMs = new Date(t.due_date.slice(0, 10) + "T00:00:00").getTime();
      const evalMs = new Date(evaluationDate + "T00:00:00").getTime();
      daysOverdue = Math.max(1, Math.round((evalMs - dueMs) / (1000 * 60 * 60 * 24)));
    }

    // Arrastrada
    reasons.push("arrastrada");

    // P1 Pendiente
    if (t.priority === "P1") {
      reasons.push("p1_pendiente");
    }

    // Sin responsable
    if (!t.assigned_to) {
      reasons.push("sin_responsable");
    }

    // Huérfana (sin proyecto ni objetivo)
    if (!t.project_id && !t.objective_id) {
      reasons.push("huerfana");
    }

    map.set(t.id, {
      task: t,
      reasons,
      daysOverdue,
    });
  }

  // Ordenar: P1 primero, luego mayor número de días de atraso, luego cantidad de motivos
  return Array.from(map.values()).sort((a, b) => {
    const aP1 = a.task.priority === "P1" ? 1 : 0;
    const bP1 = b.task.priority === "P1" ? 1 : 0;
    if (aP1 !== bP1) return bP1 - aP1;

    const aOver = a.daysOverdue || 0;
    const bOver = b.daysOverdue || 0;
    if (aOver !== bOver) return bOver - aOver;

    return b.reasons.length - a.reasons.length;
  });
}

/**
 * Valida si la retrospectiva cumple con los requisitos obligatorios para cerrarse formalmente.
 */
export function validateReviewForClosing(
  reviewData: {
    synthesis?: {
      biggest_progress?: string;
      biggest_blocker?: string;
      reusable_learning?: string;
    };
    next_week?: {
      maintain?: string;
      eliminate?: string;
      start?: string;
      non_negotiable_priority?: string;
    };
    task_decisions?: Record<string, any>;
  },
  criticalTasks: CriticalTaskItem[]
): ClosingValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Síntesis obligatoria
  if (!reviewData.synthesis?.biggest_progress?.trim()) {
    errors.push("Falta definir el 'Mayor avance de la semana' en la Síntesis.");
  }
  if (!reviewData.synthesis?.biggest_blocker?.trim()) {
    errors.push("Falta definir el 'Mayor bloqueo' en la Síntesis.");
  }
  if (!reviewData.synthesis?.reusable_learning?.trim()) {
    errors.push("Falta definir el 'Aprendizaje reutilizable' en la Síntesis.");
  }

  // Marco Mantener - Eliminar - Empezar
  if (!reviewData.next_week?.maintain?.trim()) {
    errors.push("Falta definir qué práctica 'MANTENER' para la próxima semana.");
  }
  if (!reviewData.next_week?.eliminate?.trim()) {
    errors.push("Falta definir qué distracción o compromiso 'ELIMINAR'.");
  }
  if (!reviewData.next_week?.start?.trim()) {
    errors.push("Falta definir qué acción o hábito 'EMPEZAR'.");
  }

  // Prioridad Innegociable
  if (!reviewData.next_week?.non_negotiable_priority?.trim()) {
    errors.push("Falta definir la 'Prioridad Innegociable' para el siguiente ciclo.");
  }

  // Tareas críticas sin decisión
  const unhandledCritical = criticalTasks.filter(
    (c) => !reviewData.task_decisions?.[c.task.id]
  );
  if (unhandledCritical.length > 0) {
    warnings.push(
      `Hay ${unhandledCritical.length} tarea(s) crítica(s) arrastrada(s) sin decisión explícita en el Triaje.`
    );
  }

  return {
    canClose: errors.length === 0,
    errors,
    warnings,
  };
}
