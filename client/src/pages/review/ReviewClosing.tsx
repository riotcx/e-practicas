import { DynamicIcon } from "../../components/DynamicIcon";
import { useState } from "react";
import {
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Save,
  Award,
  Sparkles,
  Layers,
  Target,
} from "lucide-react";
import type { ReviewEntry, ReviewStatus } from "../../types";
import type {
  WeeklyMetrics,
  AreaExecutionMetric,
  CriticalTaskItem,
} from "../../utils/reviewMetrics";
import { validateReviewForClosing } from "../../utils/reviewMetrics";

interface ReviewClosingProps {
  reviewData: Partial<ReviewEntry>;
  weeklyMetrics: WeeklyMetrics;
  areaMetrics: AreaExecutionMetric[];
  criticalTasks: CriticalTaskItem[];
  score: number;
  onChangeScore: (score: number) => void;
  onSaveDraft: () => Promise<void>;
  onCloseReview: () => Promise<void>;
  onReopenReview: () => Promise<void>;
  saving: boolean;
  closedAt?: string | null;
}

export function ReviewClosing({
  reviewData,
  weeklyMetrics,
  areaMetrics,
  criticalTasks,
  score,
  onChangeScore,
  onSaveDraft,
  onCloseReview,
  onReopenReview,
  saving,
  closedAt,
}: ReviewClosingProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const [closingReview, setClosingReview] = useState<boolean>(false);

  const isClosed = reviewData.status === "closed" || !!closedAt;

  const validation = validateReviewForClosing(
    {
      synthesis: reviewData.synthesis,
      next_week: reviewData.next_week,
      task_decisions: reviewData.task_decisions,
    },
    criticalTasks
  );

  // Áreas estratégicas destacadas (excluyendo administración para comparar solo frentes de negocio y vida)
  const sortedAreas = [...areaMetrics]
    .filter((a) => !a.isAdministration)
    .sort((a, b) => b.rate - a.rate);
  const topArea = sortedAreas[0];
  const lowestArea = sortedAreas[sortedAreas.length - 1];

  // Generar reporte en Markdown limpio
  const handleCopyMarkdown = () => {
    const text = `
# 🧘 Resumen Semanal — Work OS (${weeklyMetrics.weekStart} a ${weeklyMetrics.weekEnd})

**Calificación de la semana:** ${score}/10
**Tasa de Ejecución:** ${weeklyMetrics.executionRate}% (${weeklyMetrics.completedCount}/${weeklyMetrics.totalCount} tareas)
**Tasa de Éxito de lo Planificado:** ${weeklyMetrics.successRate}%

## 📊 Balance Táctico
- Planeadas al inicio: ${weeklyMetrics.plannedCount}
- Añadidas en la semana: ${weeklyMetrics.addedCount}
- Concluidas: ${weeklyMetrics.completedCount}
- Pendientes / Arrastradas: ${weeklyMetrics.pendingCount}
- Atrasadas: ${weeklyMetrics.overdueCount}

## 🎯 Síntesis Transversal
- **Mayor avance:** ${reviewData.synthesis?.biggest_progress || "—"}
- **Principal fuga de tiempo:** ${reviewData.synthesis?.time_leak || "—"}
- **Mayor bloqueo:** ${reviewData.synthesis?.biggest_blocker || "—"}
- **Aprendizaje clave:** ${reviewData.synthesis?.reusable_learning || "—"}

## 🚀 Compromisos para la Próxima Semana
- **MANTENER:** ${reviewData.next_week?.maintain || "—"}
- **ELIMINAR:** ${reviewData.next_week?.eliminate || "—"}
- **EMPEZAR:** ${reviewData.next_week?.start || "—"}
- **PRIORIDAD INNEGOCIABLE:** ${reviewData.next_week?.non_negotiable_priority || "—"}

${
  reviewData.next_week?.experiment?.hypothesis
    ? `## 🧪 Experimento Semanal
- Hipótesis: ${reviewData.next_week.experiment.hypothesis}
- Acción: ${reviewData.next_week.experiment.action}
- Métrica: ${reviewData.next_week.experiment.metric}
- Éxito: ${reviewData.next_week.experiment.success_condition}`
    : ""
}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleExecuteClose = async () => {
    if (!validation.canClose) return;
    setClosingReview(true);
    try {
      await onCloseReview();
    } finally {
      setClosingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
          <Lock size={16} className="text-signal" />
          Cierre y Congelado del Review Semanal
        </h2>
        <p className="text-xs text-muted mt-0.5">
          Consolida la calificación final, revisa la lista de chequeo y congela el snapshot inmutable.
        </p>
      </div>

      {/* Selector de Puntuación de la Semana (1 a 10) */}
      <div className="bg-panel border border-border rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Award className="text-signal" size={18} />
            <h3 className="text-ink section-title">
              Puntuación General de la Semana ({score || 5}/10)
            </h3>
          </div>
          <span className="text-xs text-muted font-hud">
            {score >= 8
              ? "Semana de alta cadencia y foco"
              : score >= 5
              ? "Ritmo moderado con fricciones a pulir"
              : "Semana de alta dispersión o bloqueos"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-1 sm:gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
            <button
              key={val}
              type="button"
              disabled={isClosed}
              onClick={() => onChangeScore(val)}
              className={`flex-1 py-2 rounded text-xs font-hud font-semibold transition-all ${
                score === val
                  ? "bg-signal text-onSignal font-bold shadow-signal scale-105"
                  : "bg-panelRaised text-muted hover:text-ink hover:bg-border"
              } disabled:cursor-not-allowed`}
            >
              {val}
            </button>
          ))}
        </div>
      </div>

      {/* Resumen Ejecutivo del Cierre */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Métricas y Áreas */}
        <div className="bg-panel border border-border rounded-lg p-4 space-y-3">
          <h4 className="text-ink flex items-center gap-2 section-title">
            <Layers size={14} className="text-signal" />
            Balance del Ciclo
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-border/50">
              <span className="text-muted">Tasa de Ejecución:</span>
              <span className="font-hud font-semibold text-done">
                {weeklyMetrics.executionRate}% ({weeklyMetrics.completedCount}/{weeklyMetrics.totalCount})
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-border/50">
              <span className="text-muted">Éxito de lo Planificado:</span>
              <span className="font-hud font-semibold text-signal">
                {weeklyMetrics.successRate}%
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-border/50">
              <span className="text-muted">Tareas que pasan a arrastre:</span>
              <span className="font-hud font-semibold text-ink">
                {weeklyMetrics.pendingCount}
              </span>
            </div>
            {topArea && (
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-muted">Área con mayor avance:</span>
                <span className="font-medium text-ink flex items-center gap-1">
                  <DynamicIcon icon={topArea.icon} color={topArea.color} size={13} className="shrink-0" />
                  <span>{topArea.name} ({topArea.rate}%)</span>
                </span>
              </div>
            )}
            {lowestArea && lowestArea.areaId !== topArea?.areaId && (
              <div className="flex justify-between py-1">
                <span className="text-muted">Área con mayor fricción:</span>
                <span className="font-medium text-ink flex items-center gap-1">
                  <DynamicIcon icon={lowestArea.icon} color={lowestArea.color} size={13} className="shrink-0" />
                  <span>{lowestArea.name} ({lowestArea.rate}%)</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Compromisos Nucleares */}
        <div className="bg-panel border border-border rounded-lg p-4 space-y-3">
          <h4 className="text-ink flex items-center gap-2 section-title">
            <Target size={14} className="text-signal" />
            Compromisos Próxima Semana
          </h4>
          <div className="space-y-2 text-xs">
            <div className="p-2 rounded bg-panelRaised/60 border border-border/40">
              <span className="text-2xs font-hud text-done block font-bold">Mantener:</span>
              <p className="text-ink truncate">
                {reviewData.next_week?.maintain || "Sin definir aún"}
              </p>
            </div>
            <div className="p-2 rounded bg-panelRaised/60 border border-border/40">
              <span className="text-2xs font-hud text-danger block font-bold">Eliminar:</span>
              <p className="text-ink truncate">
                {reviewData.next_week?.eliminate || "Sin definir aún"}
              </p>
            </div>
            <div className="p-2 rounded bg-panelRaised/60 border border-border/40">
              <span className="text-2xs font-hud text-signal block font-bold">Empezar:</span>
              <p className="text-ink truncate">
                {reviewData.next_week?.start || "Sin definir aún"}
              </p>
            </div>
            <div className="p-2 rounded bg-signal/10 border border-signal/30">
              <span className="text-2xs font-hud text-signal block font-bold">
                Prioridad innegociable:
              </span>
              <p className="text-ink font-medium truncate">
                {reviewData.next_week?.non_negotiable_priority || "Sin definir aún"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Chequeo / Validación */}
      {!isClosed && (
        <div className="bg-panel border border-border rounded-lg p-4 space-y-2.5">
          <h4 className="text-ink section-title">
            Lista de Validación Previa al Cierre
          </h4>

          {validation.errors.length > 0 ? (
            <div className="space-y-1.5">
              {validation.errors.map((err, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-danger">
                  <AlertTriangle size={13} className="shrink-0" />
                  <span>{err}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-done">
              <CheckCircle2 size={15} />
              <span>Todos los requisitos obligatorios de diagnóstico y decisión están completos.</span>
            </div>
          )}

          {validation.warnings.length > 0 && (
            <div className="pt-2 border-t border-border/50 space-y-1">
              {validation.warnings.map((w, i) => (
                <div key={i} className="flex items-center gap-2 text-2xs text-signal">
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Botones de Acción de Cierre */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={handleCopyMarkdown}
          className="btn btn-secondary btn-sm"
        >
          {copied ? <Check size={14} className="text-done" /> : <Copy size={14} />}
          <span>{copied ? "COPIADO AL PORTAPAPELES" : "COPIAR REPORTE EN MARKDOWN"}</span>
        </button>

        <div className="flex items-center gap-2">
          {!isClosed ? (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={onSaveDraft}
                className="btn btn-secondary btn-sm"
              >
                <Save size={14} />
                <span>Guardar borrador</span>
              </button>

              <button
                type="button"
                disabled={!validation.canClose || closingReview || saving}
                onClick={handleExecuteClose}
                className="btn btn-primary btn-sm"
              >
                <Lock size={14} />
                <span>{closingReview ? "CERRANDO Y CONGELANDO..." : "CERRAR Y CONGELAR REVIEW"}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={onReopenReview}
              className="btn btn-secondary btn-sm"
            >
              <Unlock size={14} />
              <span>Reabrir review para editar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
