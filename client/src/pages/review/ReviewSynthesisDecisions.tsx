import { useState } from "react";
import {
  Zap,
  Target,
  Plus,
  Check,
  Sparkles,
  AlertCircle,
  HelpCircle,
  Clock,
  Layers,
  FlaskConical,
} from "lucide-react";
import type { Task, Area, WeeklyExperiment } from "../../types";

interface ReviewSynthesisDecisionsProps {
  tasks: Task[];
  areas: Area[];
  synthesis: {
    biggest_progress?: string;
    biggest_blocker?: string;
    time_leak?: string;
    key_decision?: string;
    confirmed_assumption?: string;
    refuted_assumption?: string;
    reusable_learning?: string;
    evidence_task_ids?: string[];
  };
  nextWeek: {
    maintain?: string;
    eliminate?: string;
    start?: string;
    non_negotiable_priority?: string;
    experiment?: WeeklyExperiment;
    created_task_ids?: string[];
  };
  onChangeSynthesis: (field: string, value: any) => void;
  onChangeNextWeek: (field: string, value: any) => void;
  onConvertDecisionToTask: (decisionText: string, defaultPriority?: "P1" | "P2") => Promise<void>;
}

export function ReviewSynthesisDecisions({
  tasks,
  areas,
  synthesis,
  nextWeek,
  onChangeSynthesis,
  onChangeNextWeek,
  onConvertDecisionToTask,
}: ReviewSynthesisDecisionsProps) {
  const [convertingField, setConvertingField] = useState<string | null>(null);
  const [createdFeedback, setCreatedFeedback] = useState<string | null>(null);

  const handleConvert = async (field: string, text?: string, priority: "P1" | "P2" = "P2") => {
    if (!text || !text.trim()) return;
    setConvertingField(field);
    try {
      await onConvertDecisionToTask(text.trim(), priority);
      setCreatedFeedback(field);
      setTimeout(() => setCreatedFeedback(null), 3000);
    } finally {
      setConvertingField(null);
    }
  };

  const toggleEvidenceTask = (taskId: string) => {
    const current = synthesis.evidence_task_ids || [];
    const next = current.includes(taskId)
      ? current.filter((id) => id !== taskId)
      : [...current, taskId];
    onChangeSynthesis("evidence_task_ids", next);
  };

  const experiment = nextWeek.experiment || {
    hypothesis: "",
    action: "",
    metric: "",
    success_condition: "",
    review_date: "",
  };

  const updateExperiment = (k: keyof WeeklyExperiment, v: string) => {
    onChangeNextWeek("experiment", {
      ...experiment,
      [k]: v,
    });
  };

  return (
    <div className="space-y-6">
      {/* SECCIÓN 1: SÍNTESIS TRANSVERSAL */}
      <div className="space-y-4">
        <div>
          <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
            <Sparkles size={16} className="text-signal" />
            1. Síntesis Transversal de Aprendizajes
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Conecta los hallazgos de todas las áreas y rescata las conclusiones estratégicas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-panel border border-border rounded-lg p-4 space-y-1.5">
            <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
              Mayor avance de la semana:
            </label>
            <textarea
              rows={2}
              value={synthesis.biggest_progress || ""}
              onChange={(e) => onChangeSynthesis("biggest_progress", e.target.value)}
              placeholder="El hito o salto cuantitativo/cualitativo más significativo..."
              className="input resize-none"
            />
          </div>

          <div className="bg-panel border border-border rounded-lg p-4 space-y-1.5">
            <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
              Principal fuga de tiempo o dispersión:
            </label>
            <textarea
              rows={2}
              value={synthesis.time_leak || ""}
              onChange={(e) => onChangeSynthesis("time_leak", e.target.value)}
              placeholder="En qué se consumieron horas sin generar avance real..."
              className="input resize-none"
            />
          </div>

          <div className="bg-panel border border-border rounded-lg p-4 space-y-1.5">
            <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
              Mayor bloqueo u obstáculo recurrente:
            </label>
            <textarea
              rows={2}
              value={synthesis.biggest_blocker || ""}
              onChange={(e) => onChangeSynthesis("biggest_blocker", e.target.value)}
              placeholder="Qué impidió una mejor entrega o velocidad..."
              className="input resize-none"
            />
          </div>

          <div className="bg-panel border border-border rounded-lg p-4 space-y-1.5">
            <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
              Aprendizaje reutilizable para el sistema:
            </label>
            <textarea
              rows={2}
              value={synthesis.reusable_learning || ""}
              onChange={(e) => onChangeSynthesis("reusable_learning", e.target.value)}
              placeholder="Una regla o principio que debemos recordar a futuro..."
              className="input resize-none"
            />
          </div>

          <div className="bg-panel border border-border rounded-lg p-4 space-y-1.5">
            <label className="text-xs font-medium text-ink">Supuesto confirmado:</label>
            <input
              type="text"
              value={synthesis.confirmed_assumption || ""}
              onChange={(e) => onChangeSynthesis("confirmed_assumption", e.target.value)}
              placeholder="Creíamos que X y la evidencia demostró que sí..."
              className="input"
            />
          </div>

          <div className="bg-panel border border-border rounded-lg p-4 space-y-1.5">
            <label className="text-xs font-medium text-ink">Supuesto refutado o descartado:</label>
            <input
              type="text"
              value={synthesis.refuted_assumption || ""}
              onChange={(e) => onChangeSynthesis("refuted_assumption", e.target.value)}
              placeholder="Creíamos que Y pero el mercado o el producto demostró lo contrario..."
              className="input"
            />
          </div>
        </div>

        {/* Tareas de Evidencia Vinculada */}
        <div className="bg-panel border border-border rounded-lg p-4">
          <label className="text-xs font-hud text-faint block mb-2">
            Vincular tareas reales como evidencia de la semana ({synthesis.evidence_task_ids?.length || 0} seleccionadas):
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
            {tasks.slice(0, 30).map((t) => {
              const isSelected = (synthesis.evidence_task_ids || []).includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleEvidenceTask(t.id)}
                  className={`text-2xs px-2.5 py-1 rounded-full border transition-colors flex items-center gap-1 ${
                    isSelected
                      ? "bg-signal/20 text-signal border-signal/40 font-semibold"
                      : "bg-panelRaised text-muted border-border hover:text-ink"
                  }`}
                >
                  {isSelected && <Check size={10} />}
                  <span className="truncate max-w-[200px]">{t.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SECCIÓN 2: MARCO DE DECISIÓN PARA LA PRÓXIMA SEMANA */}
      <div className="space-y-4 pt-4 border-t border-border">
        <div>
          <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
            <Zap size={16} className="text-signal" />
            2. Decisiones Operativas (Próxima Semana)
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Toda reflexión debe terminar en acción. Convierte tus conclusiones directamente en tareas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* MANTENER */}
          <div className="bg-panel border border-done/30 rounded-lg p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-hud font-bold text-done">
                  Mantener
                </span>
                <span className="text-2xs text-faint">Qué funcionó</span>
              </div>
              <p className="text-2xs text-muted">
                Una práctica, comportamiento o proceso que funcionó y debe repetirse.
              </p>
              <textarea
                rows={3}
                value={nextWeek.maintain || ""}
                onChange={(e) => onChangeNextWeek("maintain", e.target.value)}
                placeholder="Ej. Bloque matutino de código sin notificaciones..."
                className="input resize-none"
              />
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleConvert("maintain", nextWeek.maintain, "P2")}
                disabled={!nextWeek.maintain || convertingField === "maintain"}
                className="text-2xs font-hud px-2.5 py-1 rounded bg-done/15 text-done border border-done/30 hover:bg-done/25 transition-colors disabled:opacity-40 flex items-center gap-1"
              >
                {createdFeedback === "maintain" ? (
                  <>
                    <Check size={11} /> Creada como tarea
                  </>
                ) : (
                  <>
                    <Plus size={11} /> Convertir a tarea
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ELIMINAR */}
          <div className="bg-panel border border-danger/30 rounded-lg p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-hud font-bold text-danger">
                  Eliminar
                </span>
                <span className="text-2xs text-faint">Qué cortar</span>
              </div>
              <p className="text-2xs text-muted">
                Una actividad, distracción, proceso o compromiso que no produjo valor.
              </p>
              <textarea
                rows={3}
                value={nextWeek.eliminate || ""}
                onChange={(e) => onChangeNextWeek("eliminate", e.target.value)}
                placeholder="Ej. Dejar de debatir opciones en chat en vez de llamar..."
                className="input resize-none"
              />
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleConvert("eliminate", `Eliminar: ${nextWeek.eliminate}`, "P2")}
                disabled={!nextWeek.eliminate || convertingField === "eliminate"}
                className="text-2xs font-hud px-2.5 py-1 rounded bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25 transition-colors disabled:opacity-40 flex items-center gap-1"
              >
                {createdFeedback === "eliminate" ? (
                  <>
                    <Check size={11} /> Creada como tarea
                  </>
                ) : (
                  <>
                    <Plus size={11} /> Convertir a tarea
                  </>
                )}
              </button>
            </div>
          </div>

          {/* EMPEZAR */}
          <div className="bg-panel border border-signal/30 rounded-lg p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-hud font-bold text-signal">
                  Empezar
                </span>
                <span className="text-2xs text-faint">Acción nueva</span>
              </div>
              <p className="text-2xs text-muted">
                Una acción o sistema nuevo, suficientemente concreto para ejecutarse.
              </p>
              <textarea
                rows={3}
                value={nextWeek.start || ""}
                onChange={(e) => onChangeNextWeek("start", e.target.value)}
                placeholder="Ej. Documentar el proceso de onboarding en Notion..."
                className="input resize-none"
              />
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleConvert("start", nextWeek.start, "P2")}
                disabled={!nextWeek.start || convertingField === "start"}
                className="btn btn-primary btn-sm"
              >
                {createdFeedback === "start" ? (
                  <>
                    <Check size={11} /> Creada como tarea
                  </>
                ) : (
                  <>
                    <Plus size={11} /> Convertir a tarea
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* PRIORIDAD INNEGOCIABLE DE LA PRÓXIMA SEMANA */}
        <div className="bg-panel border-2 border-signal/60 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-signal font-hud font-bold text-xs">
              <Target size={15} />
              <span>Prioridad innegociable de la próxima semana</span>
            </div>
            <button
              type="button"
              onClick={() =>
                handleConvert("non_negotiable", nextWeek.non_negotiable_priority, "P1")
              }
              disabled={
                !nextWeek.non_negotiable_priority || convertingField === "non_negotiable"
              }
              className="btn btn-primary btn-sm"
            >
              {createdFeedback === "non_negotiable" ? (
                <>
                  <Check size={13} /> Tarea P1 Creada
                </>
              ) : (
                <>
                  <Plus size={13} /> Programar como P1 Semanal
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-muted">
            La única entrega o hito que <strong>no puede volver a quedar pendiente</strong> bajo ninguna circunstancia.
          </p>
          <input
            type="text"
            value={nextWeek.non_negotiable_priority || ""}
            onChange={(e) => onChangeNextWeek("non_negotiable_priority", e.target.value)}
            placeholder="Ej. Cerrar despliegue de autenticación en Firebase y probar con Nicolás..."
            className="input font-medium"
          />
        </div>

        {/* EXPERIMENTO SEMANAL */}
        <div className="bg-panel border border-border rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-info font-hud text-xs font-semibold">
            <FlaskConical size={15} />
            <span>Experimento Semanal (Hipótesis Controlada)</span>
          </div>
          <p className="text-xs text-muted">
            Diseña una hipótesis que se probará en el próximo ciclo antes de adoptar una decisión definitiva.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-ink mb-1 font-medium">Qué creemos (Hipótesis):</label>
              <input
                type="text"
                value={experiment.hypothesis}
                onChange={(e) => updateExperiment("hypothesis", e.target.value)}
                placeholder="Si hacemos X, esperamos Y..."
                className="input"
              />
            </div>

            <div>
              <label className="block text-ink mb-1 font-medium">Qué acción ejecutaremos:</label>
              <input
                type="text"
                value={experiment.action}
                onChange={(e) => updateExperiment("action", e.target.value)}
                placeholder="Enviar 5 propuestas con el nuevo pitch..."
                className="input"
              />
            </div>

            <div>
              <label className="block text-ink mb-1 font-medium">Qué mediremos y cuándo:</label>
              <input
                type="text"
                value={experiment.metric}
                onChange={(e) => updateExperiment("metric", e.target.value)}
                placeholder="Tasa de respuesta en 48 horas..."
                className="input"
              />
            </div>

            <div>
              <label className="block text-ink mb-1 font-medium">Condición de éxito:</label>
              <input
                type="text"
                value={experiment.success_condition}
                onChange={(e) => updateExperiment("success_condition", e.target.value)}
                placeholder="Al menos 2 respuestas positivas..."
                className="input"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
