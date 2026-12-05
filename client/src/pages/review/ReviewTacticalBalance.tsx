import { DynamicIcon } from "../../components/DynamicIcon";
import { useState } from "react";
import {
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  Info,
  X,
  Target,
} from "lucide-react";
import type { Task, Area } from "../../types";
import { AssigneeBadge } from "../../components/AssigneeBadge";
import { STATUS_LABELS, PRIORITY_COLOR } from "../../types";
import type { WeeklyMetrics } from "../../utils/reviewMetrics";

interface ReviewTacticalBalanceProps {
  metrics: WeeklyMetrics;
  areas: Area[];
}

export function ReviewTacticalBalance({ metrics, areas }: ReviewTacticalBalanceProps) {
  const [inspectMetric, setInspectMetric] = useState<{
    title: string;
    description: string;
    tasks: Task[];
  } | null>(null);

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));

  const kpis = [
    {
      id: "planned",
      label: "Planeadas al inicio",
      value: metrics.plannedCount,
      subtext: "previstas al arrancar",
      icon: Target,
      color: "text-ink",
      tasks: metrics.plannedAtStartTasks,
      formula: "Tareas programadas creadas antes o durante el lunes de la semana",
    },
    {
      id: "added",
      label: "Añadidas (no planificadas)",
      value: metrics.addedCount,
      subtext: `${metrics.unplannedRate}% del volumen`,
      icon: Sparkles,
      color: "text-info",
      tasks: metrics.addedDuringWeekTasks,
      formula: "Tareas creadas de martes a domingo que no estaban en el plan original",
    },
    {
      id: "completed",
      label: "Completadas",
      value: metrics.completedCount,
      subtext: `${metrics.executionRate}% de ejecución`,
      icon: CheckCircle2,
      color: "text-done",
      tasks: metrics.completedTasks,
      formula: "Tareas que alcanzaron el estado 'completado' dentro de la semana",
    },
    {
      id: "pending",
      label: "Pendientes",
      value: metrics.pendingCount,
      subtext: "no finalizadas",
      icon: Clock,
      color: "text-muted",
      tasks: metrics.pendingTasks,
      formula: "Tareas que quedaron en cualquier estado distinto a completado",
    },
    {
      id: "overdue",
      label: "Atrasadas",
      value: metrics.overdueCount,
      subtext: metrics.overdueCount > 0 ? "requieren triaje" : "al día",
      icon: AlertTriangle,
      color: metrics.overdueCount > 0 ? "text-danger" : "text-faint",
      tasks: metrics.overdueTasks,
      formula: "Tareas no concluidas cuya fecha límite expiró",
    },
    {
      id: "carried",
      label: "Arrastradas",
      value: metrics.carriedOverCount,
      subtext: `${metrics.carriedOverRate}% de arrastre`,
      icon: Layers,
      color: metrics.carriedOverCount > 0 ? "text-danger" : "text-faint",
      tasks: metrics.carriedOverTasks,
      formula: "Tareas que pasan a semanas siguientes sin resolverse",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Intro y Fórmulas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
            <TrendingUp size={16} className="text-signal" />
            Balance Táctico de Ejecución
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Distingue el trabajo planificado al inicio de las interrupciones y tareas arrastradas.
          </p>
        </div>
        <div className="text-2xs text-faint font-hud">
          Haz clic en cualquier métrica para auditar sus tareas ↗
        </div>
      </div>

      {/* Grid de 6 KPIs con Auditoría */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.id}
              onClick={() =>
                setInspectMetric({
                  title: kpi.label,
                  description: kpi.formula,
                  tasks: kpi.tasks,
                })
              }
              className="bg-panel border border-border hover:border-signal/40 hover:bg-panelRaised/40 transition-all rounded-lg p-3 text-left group"
            >
              <div className="flex items-center justify-between text-faint mb-1">
                <span className="text-2xs font-hud truncate">{kpi.label}</span>
                <Icon size={12} className={kpi.color} />
              </div>
              <div className={`text-2xl font-bold font-hud ${kpi.color}`}>{kpi.value}</div>
              <div className="text-2xs text-muted mt-0.5 truncate group-hover:text-ink transition-colors">
                {kpi.subtext}
              </div>
            </button>
          );
        })}
      </div>

      {/* Tarjetas de Fórmulas y Rendimiento Real */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Tasa de Éxito de lo Planificado */}
        <div className="bg-panel border border-border rounded-lg p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-ink">
                Tasa de Éxito de lo Planificado
              </span>
              <span className="text-lg font-bold font-hud text-signal">
                {metrics.successRate}%
              </span>
            </div>
            <div className="w-full h-2 bg-panelRaised rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-signal transition-all rounded-full"
                style={{ width: `${metrics.successRate}%` }}
              />
            </div>
            <p className="text-2xs text-muted leading-relaxed">
              Mide qué porcentaje de las <strong>{metrics.plannedCount}</strong> tareas previstas
              originalmente al abrir la semana fueron efectivamente entregadas.
            </p>
          </div>
          <div className="mt-3 pt-2 border-t border-border/60 text-2xs text-faint font-hud">
            FÓRMULA: (Planeadas Completadas ÷ Total Planeadas) × 100
          </div>
        </div>

        {/* Tasa Global de Ejecución y Desvío */}
        <div className="bg-panel border border-border rounded-lg p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-ink">
                Tasa Global de Ejecución
              </span>
              <span className="text-lg font-bold font-hud text-done">
                {metrics.executionRate}%
              </span>
            </div>
            <div className="w-full h-2 bg-panelRaised rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-done transition-all rounded-full"
                style={{ width: `${metrics.executionRate}%` }}
              />
            </div>
            <p className="text-2xs text-muted leading-relaxed">
              Sobre un volumen total de <strong>{metrics.totalCount}</strong> tareas gestionadas en la
              semana (planeadas + añadidas), se cerraron <strong>{metrics.completedCount}</strong>.
            </p>
          </div>
          <div className="mt-3 pt-2 border-t border-border/60 text-2xs text-faint font-hud">
            FÓRMULA: (Total Completadas ÷ Total Programadas) × 100
          </div>
        </div>
      </div>

      {/* Modal / Drawer de Auditoría de Tareas */}
      {inspectMetric && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-panel border border-border rounded-xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            {/* Header Modal */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div>
                <h3 className="text-sm font-semibold text-ink font-hud flex items-center gap-2">
                  <Info size={15} className="text-signal" />
                  {inspectMetric.title} ({inspectMetric.tasks.length})
                </h3>
                <p className="text-xs text-muted mt-0.5">{inspectMetric.description}</p>
              </div>
              <button
                onClick={() => setInspectMetric(null)}
                className="p-1 rounded hover:bg-panelRaised text-muted hover:text-ink transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Lista de Tareas */}
            <div className="p-4 overflow-y-auto space-y-2 flex-1">
              {inspectMetric.tasks.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted">
                  No hay tareas en esta categoría para la semana.
                </div>
              ) : (
                inspectMetric.tasks.map((task) => {
                  const area = task.area_id ? areaById[task.area_id] : null;
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 bg-panelRaised/60 border border-border/60 rounded-md px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`text-2xs font-hud px-1.5 py-0.5 rounded border shrink-0 ${
                            PRIORITY_COLOR[task.priority] || "text-muted border-border"
                          }`}
                        >
                          {task.priority}
                        </span>
                        <span className="text-ink font-medium truncate">{task.title}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {area && (() => {
                          const isFinancial =
                            area.area_type === "financial" ||
                            area.name.toLowerCase().includes("ingreso") ||
                            area.name.toLowerCase().includes("finanza");
                          const displayName = isFinancial ? "Finanzas" : area.name;
                          const displayIcon = isFinancial ? "Landmark" : area.icon;

                          return (
                            <span className="text-2xs text-muted flex items-center gap-1">
                              <DynamicIcon icon={displayIcon} size={14} className="shrink-0" />
                              <span>{displayName}</span>
                            </span>
                          );
                        })()}
                        <AssigneeBadge assignedTo={task.assigned_to} size="sm" />
                        <span className="text-2xs font-hud px-2 py-0.5 rounded bg-panel border border-border text-muted">
                          {STATUS_LABELS[task.status] || task.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Modal */}
            <div className="p-3 border-t border-border flex justify-end">
              <button
                onClick={() => setInspectMetric(null)}
                className="btn btn-secondary btn-sm"
              >
                Cerrar auditoría
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
