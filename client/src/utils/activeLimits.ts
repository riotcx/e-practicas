import { ACTIVE_LIMIT, checkActiveLimit as sharedCheckActiveLimit } from "../../../shared/planning-rules.mjs";

/**
 * Límite de elementos activos (máximo 4 metas y 4 objetivos). La implementación vive en shared/planning-rules.mjs
 * y es la misma que aplica el conector MCP de Codex y Claude.
 */
export function checkActiveLimit<T extends { id?: string; status: string }>(
  items: T[],
  targetStatus: string,
  currentId?: string | null,
  limit: number = ACTIVE_LIMIT,
  entityLabel: string = "elementos activos"
): { allowed: boolean; activeCount: number; message?: string } {
  return sharedCheckActiveLimit(items, targetStatus, currentId, limit, entityLabel);
}
