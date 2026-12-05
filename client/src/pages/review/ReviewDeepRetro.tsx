import { DynamicIcon } from "../../components/DynamicIcon";
import { useState } from "react";
import {
  Sparkles,
  Zap,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Target,
  Brain,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import type { Area, Task } from "../../types";
import type { AreaExecutionMetric, WeeklyMetrics } from "../../utils/reviewMetrics";
import {
  getAreaQuestions,
  normalizeAreaKey,
  type AreaReviewBlock,
} from "../../utils/reviewQuestions";

interface ReviewDeepRetroProps {
  areas: Area[];
  areaMetrics: AreaExecutionMetric[];
  weeklyMetrics: WeeklyMetrics;
  tasks: Task[];
  areaReviews: Record<
    string,
    {
      answers: Record<string, string>;
      main_win?: string;
      main_blocker?: string;
    }
  >;
  onChangeAnswer: (areaId: string, questionId: string, answer: string) => void;
}

export function ReviewDeepRetro({
  areas,
  areaMetrics,
  weeklyMetrics,
  tasks,
  areaReviews,
  onChangeAnswer,
}: ReviewDeepRetroProps) {
  // Pestaña de área seleccionada
  const [selectedAreaId, setSelectedAreaId] = useState<string>(
    areas[0]?.id || "ser"
  );
  const [showDeepQuestions, setShowDeepQuestions] = useState<boolean>(false);

  const selectedArea = areas.find((a) => a.id === selectedAreaId) || areas[0];
  const isSelectedFinancial =
    selectedArea &&
    (selectedArea.area_type === "financial" ||
      selectedArea.name.toLowerCase().includes("ingreso") ||
      selectedArea.name.toLowerCase().includes("finanza"));

  const selectedMetric = areaMetrics.find((m) => m.areaId === selectedAreaId);
  const selectedAreaTasks = tasks.filter((t) => t.area_id === selectedAreaId);

  const areaQuestionsBlock: AreaReviewBlock = selectedArea
    ? getAreaQuestions(
        isSelectedFinancial ? "finanzas" : selectedArea.name,
        selectedMetric,
        weeklyMetrics,
        selectedAreaTasks
      )
    : getAreaQuestions("ser", selectedMetric, weeklyMetrics, selectedAreaTasks);

  const currentAreaReview = (selectedArea && areaReviews[selectedArea.id]) || {
    answers: {},
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
          <Brain size={16} className="text-signal" />
          Retrospectiva Profunda por Área
        </h2>
        <p className="text-xs text-muted mt-0.5">
          Preguntas específicas que contrastan tu percepción con la evidencia de la semana.
        </p>
      </div>

      {/* Selector de Área para la Retrospectiva */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border/60">
        {areas.map((a) => {
          const isSelected = a.id === selectedAreaId;
          const metric = areaMetrics.find((m) => m.areaId === a.id);
          const isFinancial =
            a.area_type === "financial" ||
            a.name.toLowerCase().includes("ingreso") ||
            a.name.toLowerCase().includes("finanza");
          const displayName = isFinancial ? "Finanzas" : a.name;
          const displayIcon = isFinancial ? "Landmark" : a.icon;

          return (
            <button
              key={a.id}
              onClick={() => {
                setSelectedAreaId(a.id);
                setShowDeepQuestions(false);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-hud transition-colors shrink-0 ${
                isSelected
                  ? isFinancial
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold"
                    : "bg-signal/20 text-signal border border-signal/40 font-bold"
                  : "text-muted hover:text-ink hover:bg-panelRaised border border-transparent"
              }`}
            >
              <DynamicIcon icon={displayIcon} size={14} className="shrink-0" />
              <span>{displayName}</span>
              {isFinancial && (
                <span className="text-2xs font-hud px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                  Admin
                </span>
              )}
              {metric && (
                <span
                  className={`text-2xs px-1.5 py-0.2 rounded ${
                    metric.rate >= 70
                      ? "bg-done/15 text-done"
                      : metric.rate >= 40
                      ? "bg-signal/15 text-signal"
                      : "bg-danger/15 text-danger"
                  }`}
                >
                  {metric.rate}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bloque de Contenido del Área Seleccionada */}
      {selectedArea && (
        <div className="space-y-4">
          {/* Banner de Contexto y Evidencia del Área */}
          <div className="bg-panel border border-border rounded-lg p-4 bg-panelRaised/30">
            <div className="flex items-center gap-2 mb-1">
              <DynamicIcon icon={isSelectedFinancial ? "Landmark" : selectedArea.icon} color={selectedArea.color} size={18} />
              <h3 className="text-base font-semibold text-ink">
                {isSelectedFinancial ? "Finanzas & Administración" : selectedArea.name} —{" "}
                <span className="text-signal font-normal font-sans italic text-sm">
                  "{areaQuestionsBlock.headline}"
                </span>
              </h3>
            </div>
            {selectedMetric && (
              <div className="text-xs text-muted flex items-center gap-3 font-hud mt-2">
                <span>
                  Volumen: <strong className="text-ink">{selectedMetric.total}</strong> tareas
                </span>
                <span>·</span>
                <span>
                  Completadas: <strong className="text-done">{selectedMetric.completed}</strong>
                </span>
                <span>·</span>
                <span>
                  Pendientes: <strong className="text-ink">{selectedMetric.pending}</strong>
                </span>
                {selectedMetric.overdue > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-danger font-semibold">
                      {selectedMetric.overdue} atrasada(s)
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* PREGUNTAS DINÁMICAS (Activadas por Evidencia) */}
          {areaQuestionsBlock.dynamicQuestions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-hud text-signal font-semibold">
                <Zap size={14} />
                <span>Preguntas activadas por evidencia de datos</span>
              </div>

              {areaQuestionsBlock.dynamicQuestions.map((q) => (
                <div
                  key={q.id}
                  className="bg-panel border border-signal/30 rounded-lg p-4 space-y-2 bg-signal/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <label className="text-xs font-medium text-ink leading-relaxed">
                      {q.prompt}
                    </label>
                    {q.dynamicReason && (
                      <span className="text-2xs font-hud px-2 py-0.5 rounded bg-signal/20 text-signal border border-signal/40 shrink-0 font-semibold">
                        {q.dynamicReason}
                      </span>
                    )}
                  </div>
                  {q.helpText && <p className="text-2xs text-muted">{q.helpText}</p>}
                  <textarea
                    rows={2}
                    value={currentAreaReview.answers[q.id] || ""}
                    onChange={(e) =>
                      onChangeAnswer(selectedArea.id, q.id, e.target.value)
                    }
                    placeholder="Escribe tu análisis basado en lo que realmente ocurrió..."
                    className="input resize-none"
                  />
                </div>
              ))}
            </div>
          )}

          {/* PREGUNTAS ESENCIALES */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-hud text-ink font-semibold">
              <Sparkles size={14} className="text-signal" />
              <span>Preguntas esenciales de {selectedArea.name}</span>
            </div>

            {areaQuestionsBlock.essentialQuestions.map((q) => (
              <div key={q.id} className="bg-panel border border-border rounded-lg p-4 space-y-1.5">
                <label className="text-xs font-medium text-ink leading-relaxed block">
                  {q.prompt}
                </label>
                {q.helpText && <p className="text-2xs text-faint mb-1.5">{q.helpText}</p>}
                <textarea
                  rows={2}
                  value={currentAreaReview.answers[q.id] || ""}
                  onChange={(e) =>
                    onChangeAnswer(selectedArea.id, q.id, e.target.value)
                  }
                  placeholder="Tu respuesta honesta y concreta..."
                  className="input resize-none"
                />
              </div>
            ))}
          </div>

          {/* PREGUNTAS DE PROFUNDIZACIÓN (Opcionales) */}
          {areaQuestionsBlock.deepQuestions.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowDeepQuestions(!showDeepQuestions)}
                className="flex items-center gap-1.5 text-xs font-hud text-faint hover:text-ink transition-colors"
              >
                <span>{showDeepQuestions ? "Ocultar" : "Mostrar"} preguntas de profundización</span>
                {showDeepQuestions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {showDeepQuestions && (
                <div className="mt-3 space-y-3">
                  {areaQuestionsBlock.deepQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="bg-panel border border-border/80 rounded-lg p-3.5 space-y-1.5"
                    >
                      <label className="text-xs font-medium text-ink block">{q.prompt}</label>
                      {q.helpText && <p className="text-2xs text-faint">{q.helpText}</p>}
                      <textarea
                        rows={2}
                        value={currentAreaReview.answers[q.id] || ""}
                        onChange={(e) =>
                          onChangeAnswer(selectedArea.id, q.id, e.target.value)
                        }
                        placeholder="Profundiza en la causa..."
                        className="input resize-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
