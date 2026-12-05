import type { SystemContextSnapshot } from "./aiContext";

export interface CopilotResponse {
  reply: string;
  source: "gemini" | "local-context" | "fallback";
  model?: string;
  warning?: string;
}

function formatStatus(status?: string): string {
  if (!status) return "Pendiente";
  const map: Record<string, string> = {
    captura: "Buzón / Captura",
    definido: "Definido",
    priorizado: "Priorizado",
    esta_semana: "Esta Semana",
    hoy: "Para Hoy",
    en_ejecucion: "En Ejecución",
    revision: "En Revisión",
    completado: "Completado",
  };
  return map[status] || status;
}

export function generateLocalContextualResponse(
  message: string,
  contextSnapshot?: SystemContextSnapshot,
  notice?: string
): string {
  const query = message.toLowerCase().trim();
  const p1Tasks = contextSnapshot?.p1Tasks || [];
  const allTasks = contextSnapshot?.allTasksSample || [];
  const metrics = contextSnapshot?.metricsSummary || ({} as any);
  const saturdays = contextSnapshot?.saturdayRecoveries || [];

  const prefixNotice = notice ? `> ⚡ **Modo Analítico Local:** ${notice}\n\n` : "";

  if (query.includes("sabado") || query.includes("sábado") || query.includes("recupera") || query.includes("horario")) {
    if (saturdays.length === 0) {
      return `${prefixNotice}### 📅 Recuperación de Horas · Sábados

No hay practicantes registrados para recuperar horas este sábado en este momento.`;
    }
    const list = saturdays
      .map(
        (s) =>
          `- **${s.name}** (${s.area}) · ${s.start_time}–${s.end_time} (**${s.hours}h**) · Estado: *${s.status}*${s.reason ? ` — ${s.reason}` : ""}`
      )
      .join("\n");
    return `${prefixNotice}### 📅 Recuperación de Horas · Este Sábado (${saturdays.length} persona${saturdays.length > 1 ? "s" : ""})

${list}`;
  }

  if (
    query.includes("cuello de botella") ||
    query.includes("bloqueo") ||
    query.includes("p1") ||
    query.includes("urgente") ||
    query.includes("prioridad")
  ) {
    if (p1Tasks.length > 0) {
      const taskList = p1Tasks
        .slice(0, 10)
        .map((t) => `- **[P1] ${t.title}** (${t.area}) → *${formatStatus(t.status)}* · Responsable: _${t.assignedTo}_`)
        .join("\n");
      return `${prefixNotice}### 🚨 Prioridades Críticas P1 (${p1Tasks.length})

${taskList}`;
    }
    return `${prefixNotice}### ✅ Sin tareas P1 críticas pendientes

Todas las prioridades críticas están al día.`;
  }

  const total = metrics.totalTasks || allTasks.length || 0;
  const completed = metrics.completedTasks || 0;
  const pending = metrics.pendingTasks || 0;

  return `${prefixNotice}### 🧠 Asistente Local · Sistema de Práctica

- **Integrantes registrados:** ${metrics.totalMembers || 0}
- **Recuperan este sábado:** ${metrics.saturdayRecoveryCount || 0}
- **Tareas:** ${total} totales (${completed} completadas · ${pending} pendientes · ${p1Tasks.length} P1)

Puedes preguntar por ejemplo:
- *"¿Quiénes recuperan este sábado?"*
- *"¿Cuáles son las prioridades P1?"*`;
}

export async function askCopilot(
  message: string,
  _history: any[],
  contextSnapshot: SystemContextSnapshot
): Promise<CopilotResponse> {
  const localReply = generateLocalContextualResponse(message, contextSnapshot);
  return {
    reply: localReply,
    source: "local-context",
  };
}
