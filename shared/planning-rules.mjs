// Reglas de planificación compartidas por la PWA (client/src) y el conector MCP (integrations/codex-mcp).
// Módulo puro: sin red, sin Firestore y sin estado. Cualquier cambio de política se hace aquí una sola vez.

export const TASK_STATUSES = Object.freeze(['captura', 'definido', 'priorizado', 'esta_semana', 'hoy', 'en_ejecucion', 'revision', 'completado']);
export const PRIORITIES = Object.freeze(['P1', 'P2', 'P3']);
export const GOAL_STATUSES = Object.freeze(['activo', 'completado', 'pausado', 'archivado']);
export const OBJECTIVE_STATUSES = GOAL_STATUSES;
export const GOAL_TIMEFRAMES = Object.freeze(['mes', 'año', 'largo_plazo']);
export const SPRINT_STATUSES = Object.freeze(['activo', 'cerrado']);

// Política vigente (decisión del usuario del 27-10-2026): WIP global de una tarea y máximo de cuatro metas y cuatro objetivos activos.
export const WIP_LIMIT = 1;
export const ACTIVE_LIMIT = 4;
export const PLANNING_TIME_ZONE = 'America/Santiago';
// Estados que solo se asignan ante una orden explícita del usuario, nunca por defecto.
export const EXPLICIT_ORDER_STATUSES = Object.freeze(['en_ejecucion', 'revision', 'completado']);

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** true si value es una fecha de calendario real con formato YYYY-MM-DD. */
export function isValidDateString(value) {
  if (typeof value !== 'string') return false;
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** Comprueba start <= due cuando ambas existen. Las fechas nulas no se comparan. */
export function checkDateRange(start, due) {
  for (const [field, value] of [['start_date', start], ['due_date', due]]) {
    if (value !== null && value !== undefined && !isValidDateString(value)) {
      return { ok: false, code: 'INVALID_DATE', field, message: `${field} debe ser una fecha real YYYY-MM-DD` };
    }
  }
  if (start && due && start > due) {
    return { ok: false, code: 'INVALID_DATE_RANGE', message: 'La fecha de inicio no puede ser posterior a la fecha de vencimiento' };
  }
  return { ok: true };
}

/**
 * Fechas finales de una tarea combinando el documento actual con un patch parcial.
 * Una clave ausente (undefined) conserva el valor actual; null la limpia explícitamente.
 */
export function mergeTaskDates(current, patch) {
  const pick = (key) => (patch && Object.prototype.hasOwnProperty.call(patch, key) && patch[key] !== undefined ? patch[key] : (current?.[key] ?? null));
  const start_date = pick('start_date') || null;
  const due_date = pick('due_date') || null;
  return { start_date, due_date, check: checkDateRange(start_date, due_date) };
}

/** WIP global: como máximo WIP_LIMIT tareas en_ejecucion, sin contar la tarea editada. */
export function checkWipLimit(targetStatus, tasks, currentTaskId) {
  if (targetStatus !== 'en_ejecucion') return { allowed: true };
  const others = (tasks || []).filter((t) => t.status === 'en_ejecucion' && t.id !== currentTaskId);
  if (others.length >= WIP_LIMIT) {
    const activeTask = others[0];
    return {
      allowed: false,
      activeTask,
      message: `Ya tienes una tarea en ejecución ("${activeTask.title ?? activeTask.id}"). Finalízala, páusala o reemplázala antes de iniciar otra.`,
    };
  }
  return { allowed: true };
}

/** Límite de elementos activos (metas u objetivos), sin contar el elemento editado. */
export function checkActiveLimit(items, targetStatus, currentId, limit = ACTIVE_LIMIT, entityLabel = 'elementos activos') {
  if (targetStatus !== 'activo') return { allowed: true, activeCount: 0 };
  const others = (items || []).filter((item) => item.status === 'activo' && (!currentId || item.id !== currentId));
  if (others.length >= limit) {
    return {
      allowed: false,
      activeCount: others.length,
      message: `Has alcanzado el límite máximo de ${limit} ${entityLabel}. Completa, pausa o archiva uno antes de activar otro.`,
    };
  }
  return { allowed: true, activeCount: others.length };
}

/** Fecha local YYYY-MM-DD de un instante en la zona indicada (por defecto America/Santiago). */
export function localDateInTimeZone(date = new Date(), timeZone = PLANNING_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Suma días de calendario a una fecha YYYY-MM-DD sin depender de la zona horaria del proceso. */
export function addDaysToDateString(dateStr, days) {
  if (!isValidDateString(dateStr)) throw new Error('INVALID_DATE');
  const [y, m, d] = dateStr.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

/** true si el sprint cubre la fecha (inclusive). */
export function sprintCoversDate(sprint, date) {
  return Boolean(sprint && date && sprint.start_date && sprint.end_date && sprint.start_date <= date && date <= sprint.end_date);
}

/**
 * Sprint vigente para una fecha: estado activo y rango que contiene la fecha.
 * Nunca devuelve un sprint activo vencido o futuro: si ninguno cubre la fecha, devuelve null.
 */
export function pickCurrentSprint(sprints, today) {
  const candidates = (sprints || []).filter((s) => s.status === 'activo' && sprintCoversDate(s, today));
  candidates.sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
  return candidates[0] ?? null;
}

/**
 * Intervalo efectivo de una tarea para el calendario: [start_date || due_date, due_date || start_date].
 * Devuelve null si la tarea no tiene fechas.
 */
export function taskDateInterval(task) {
  const start = task?.start_date || task?.due_date || null;
  const end = task?.due_date || task?.start_date || null;
  if (!start || !end) return null;
  return start <= end ? { start, end } : { start: end, end: start };
}

/** true si el intervalo de la tarea se solapa con [rangeStart, rangeEnd] (inclusive). */
export function taskOverlapsRange(task, rangeStart, rangeEnd) {
  const interval = taskDateInterval(task);
  return Boolean(interval && interval.start <= rangeEnd && interval.end >= rangeStart);
}

/**
 * completed_at estable: se fija una sola vez al entrar en completado, se conserva si la tarea ya estaba completada
 * (reintentos incluidos) y se limpia al reabrir.
 */
export function nextCompletedAt(previousStatus, previousCompletedAt, nextStatus, nowIso) {
  if (nextStatus !== 'completado') return null;
  if (previousStatus === 'completado' && previousCompletedAt) return previousCompletedAt;
  return nowIso;
}
