// Tipos de shared/planning-rules.mjs para los consumidores TypeScript (client/src).
export declare const TASK_STATUSES: readonly ['captura', 'definido', 'priorizado', 'esta_semana', 'hoy', 'en_ejecucion', 'revision', 'completado'];
export declare const PRIORITIES: readonly ['P1', 'P2', 'P3'];
export declare const GOAL_STATUSES: readonly ['activo', 'completado', 'pausado', 'archivado'];
export declare const OBJECTIVE_STATUSES: readonly ['activo', 'completado', 'pausado', 'archivado'];
export declare const GOAL_TIMEFRAMES: readonly ['mes', 'año', 'largo_plazo'];
export declare const SPRINT_STATUSES: readonly ['activo', 'cerrado'];
export declare const WIP_LIMIT: 1;
export declare const ACTIVE_LIMIT: 4;
export declare const PLANNING_TIME_ZONE: 'America/Santiago';
export declare const EXPLICIT_ORDER_STATUSES: readonly ['en_ejecucion', 'revision', 'completado'];

export type DateRangeCheck =
  | { ok: true }
  | { ok: false; code: 'INVALID_DATE' | 'INVALID_DATE_RANGE'; field?: string; message: string };

interface Dated { start_date?: string | null; due_date?: string | null }
interface WithStatus { id?: string; status: string; title?: string }

export declare function isValidDateString(value: unknown): value is string;
export declare function checkDateRange(start?: string | null, due?: string | null): DateRangeCheck;
export declare function mergeTaskDates(current: Dated | null | undefined, patch: Dated | null | undefined): { start_date: string | null; due_date: string | null; check: DateRangeCheck };
export declare function checkWipLimit<T extends WithStatus>(targetStatus: string, tasks: T[], currentTaskId?: string): { allowed: boolean; activeTask?: T; message?: string };
export declare function checkActiveLimit<T extends WithStatus>(items: T[], targetStatus: string, currentId?: string | null, limit?: number, entityLabel?: string): { allowed: boolean; activeCount: number; message?: string };
export declare function localDateInTimeZone(date?: Date, timeZone?: string): string;
export declare function addDaysToDateString(dateStr: string, days: number): string;
export declare function sprintCoversDate(sprint: { start_date?: string; end_date?: string } | null | undefined, date: string): boolean;
export declare function pickCurrentSprint<T extends { status: string; start_date?: string; end_date?: string }>(sprints: T[], today: string): T | null;
export declare function taskDateInterval(task: Dated | null | undefined): { start: string; end: string } | null;
export declare function taskOverlapsRange(task: Dated | null | undefined, rangeStart: string, rangeEnd: string): boolean;
export declare function nextCompletedAt(previousStatus: string | null | undefined, previousCompletedAt: string | null | undefined, nextStatus: string, nowIso: string): string | null;
