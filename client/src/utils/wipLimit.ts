import type { Task, TaskStatus } from "../types";
import { checkWipLimit as sharedCheckWipLimit } from "../../../shared/planning-rules.mjs";

export interface WipLimitCheckResult {
  allowed: boolean;
  activeTask?: Task;
  message?: string;
}

/**
 * Regla de WIP (máximo 1 tarea en ejecución, global). La implementación vive en shared/planning-rules.mjs
 * y es la misma que aplica el conector MCP de Codex y Claude.
 */
export function checkWipLimit(
  targetStatus: TaskStatus,
  allTasks: Task[],
  currentTaskId?: string
): WipLimitCheckResult {
  return sharedCheckWipLimit(targetStatus, allTasks, currentTaskId);
}
