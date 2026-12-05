import { useState, useMemo } from "react";
import {
  History,
  Calendar,
  Lock,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  Award,
  CheckCircle2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import type { ReviewEntry } from "../../types";
import { formatShortDate } from "../../components/QuickDatePicker";

interface ReviewHistoryProps {
  allReviews: ReviewEntry[];
  onSelectReviewWeek: (weekStart: string) => void;
}

export function ReviewHistory({
  allReviews,
  onSelectReviewWeek,
}: ReviewHistoryProps) {
  const [inspectingReview, setInspectingReview] = useState<ReviewEntry | null>(
    allReviews[0] || null
  );

  // Análisis determinista de patrones recurrentes
  const recurringPatterns = useMemo(() => {
    const list: { id: string; title: string; text: string; severity: "alert" | "warning" | "success" }[] = [];

    if (allReviews.length >= 2) {
      // Promedio histórico de ejecución
      const rates = allReviews
        .map((r) => r.snapshot?.completion_rate)
        .filter((r): r is number => typeof r === "number");

      if (rates.length > 0) {
        const avgRate = Math.round(rates.reduce((a, b) => a + b, 0) / rates.length);
        if (avgRate >= 70) {
          list.push({
            id: "high_cadence",
            title: "Consistencia operativa sostenida",
            text: `El promedio de ejecución en los últimos ${rates.length} ciclos cerrados es del ${avgRate}%, demostrando estabilidad en la cadencia del equipo.`,
            severity: "success",
          });
        } else if (avgRate < 50) {
          list.push({
            id: "low_cadence",
            title: "Capacidad sobreestimada de forma recurrente",
            text: `El promedio de ejecución se sitúa en ${avgRate}%. El patrón sugiere que el equipo asume más tareas de las que puede cerrar por ciclo. Se recomienda reducir el WIP semanal un 20%.`,
            severity: "alert",
          });
        }
      }

      // Fugas de tiempo repetidas
      const timeLeaks = allReviews
        .map((r) => r.synthesis?.time_leak)
        .filter((t): t is string => Boolean(t && t.trim().length > 5));

      if (timeLeaks.length >= 2) {
        list.push({
          id: "leaks_attention",
          title: "Vigilancia de fugas de tiempo",
          text: `Se han documentado ${timeLeaks.length} registros de dispersión en ciclos anteriores. Cotejar si las decisiones de 'Eliminar' han resuelto estos focos.`,
          severity: "warning",
        });
      }
    }

    if (list.length === 0) {
      list.push({
        id: "baseline",
        title: "Historial en fase de acumulación",
        text: "Continúa cerrando reviews semanales para desbloquear la detección automática de patrones de dispersión y tendencias de rendimiento por área.",
        severity: "success",
      });
    }

    return list;
  }, [allReviews]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
          <History size={16} className="text-signal" />
          Historial y Registro de Retrospectivas
        </h2>
        <p className="text-xs text-muted mt-0.5">
          Consulta las decisiones, snapshots congelados y compromisos históricos para verificar si se cumplieron.
        </p>
      </div>

      {/* Patrones Recurrentes */}
      <div className="bg-panel border border-border rounded-lg p-4 space-y-3">
        <h3 className="text-ink flex items-center gap-2 section-title">
          <Sparkles size={14} className="text-signal" />
          Patrones Recurrentes Basados en Datos Históricos
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recurringPatterns.map((p) => {
            const badge =
              p.severity === "alert"
                ? "border-danger/30 bg-danger/10 text-danger"
                : p.severity === "warning"
                ? "border-signal/30 bg-signal/10 text-signal"
                : "border-done/30 bg-done/10 text-done";

            return (
              <div
                key={p.id}
                className="bg-panelRaised/40 border border-border/60 rounded-lg p-3 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">{p.title}</span>
                  <span className={`text-2xs font-hud px-1.5 py-0.2 rounded border ${badge}`}>
                    {p.severity}
                  </span>
                </div>
                <p className="text-muted leading-relaxed text-2xs">{p.text}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid: Lista de Semanas a la izquierda, Detalle a la derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Lista de Reviews pasadas */}
        <div className="bg-panel border border-border rounded-lg p-4 space-y-2">
          <h3 className="text-faint mb-2 section-title">
            Semanas Registradas ({allReviews.length})
          </h3>

          {allReviews.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted">
              No hay retrospectivas registradas todavía en Firestore.
            </div>
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {allReviews.map((rev) => {
                const isSelected =
                  inspectingReview?.week_start === rev.week_start;
                const isClosed = rev.status === "closed" || !!rev.closed_at;

                return (
                  <button
                    key={rev.week_start}
                    onClick={() => setInspectingReview(rev)}
                    className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? "bg-signal/15 border-signal/40 shadow-sm"
                        : "bg-panelRaised/40 border-border/60 hover:bg-panelRaised hover:border-border"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Calendar size={12} className="text-signal" />
                        <span className="font-hud font-semibold text-xs text-ink">
                          {rev.week_start} → {rev.week_end}
                        </span>
                      </div>
                      <div className="text-2xs text-faint font-hud mt-0.5 flex items-center gap-2">
                        {isClosed ? (
                          <span className="text-done flex items-center gap-1">
                            <Lock size={10} /> Cerrado
                          </span>
                        ) : (
                          <span className="text-signal">Borrador</span>
                        )}
                        {typeof rev.score === "number" && <span>· {rev.score}/10 pts</span>}
                        {typeof rev.snapshot?.completion_rate === "number" && (
                          <span>· {rev.snapshot.completion_rate}% éxito</span>
                        )}
                      </div>
                    </div>

                    <ChevronRight
                      size={15}
                      className={isSelected ? "text-signal" : "text-faint"}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Panel de Inspección de la Review Seleccionada */}
        <div className="lg:col-span-2 bg-panel border border-border rounded-lg p-5">
          {inspectingReview ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-ink font-hud">
                      Semana {inspectingReview.week_start}
                    </h3>
                    {inspectingReview.status === "closed" && (
                      <span className="text-2xs font-hud px-2 py-0.5 rounded bg-done/15 text-done border border-done/30 font-bold">
                        Snapshot congelado
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted mt-0.5">
                    {inspectingReview.closed_at
                      ? `Cerrado el ${formatShortDate(inspectingReview.closed_at.slice(0, 10))}`
                      : "Estado en borrador activo"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectReviewWeek(inspectingReview.week_start)}
                  className="btn btn-primary self-start sm:self-auto"
                >
                  <span>Abrir en Editor de Review</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              {/* Snapshot Métricas Congeladas */}
              {inspectingReview.snapshot && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-panelRaised/60 rounded p-2.5 border border-border/50">
                    <span className="text-2xs font-hud text-faint block">Total tareas</span>
                    <span className="font-hud font-bold text-sm text-ink">
                      {inspectingReview.snapshot.total}
                    </span>
                  </div>
                  <div className="bg-panelRaised/60 rounded p-2.5 border border-border/50">
                    <span className="text-2xs font-hud text-faint block">Completadas</span>
                    <span className="font-hud font-bold text-sm text-done">
                      {inspectingReview.snapshot.done}
                    </span>
                  </div>
                  <div className="bg-panelRaised/60 rounded p-2.5 border border-border/50">
                    <span className="text-2xs font-hud text-faint block">Arrastradas</span>
                    <span className="font-hud font-bold text-sm text-danger">
                      {inspectingReview.snapshot.pending}
                    </span>
                  </div>
                  <div className="bg-panelRaised/60 rounded p-2.5 border border-border/50">
                    <span className="text-2xs font-hud text-faint block">Tasa éxito</span>
                    <span className="font-hud font-bold text-sm text-signal">
                      {inspectingReview.snapshot.completion_rate}%
                    </span>
                  </div>
                </div>
              )}

              {/* Síntesis Histórica */}
              <div className="space-y-2 text-xs">
                <h4 className="text-faint section-title">
                  Síntesis Documentada
                </h4>
                <div className="bg-panelRaised/40 rounded p-3 border border-border/50 space-y-2">
                  <div>
                    <strong className="text-done font-medium">Mayor avance:</strong>{" "}
                    <span className="text-ink">
                      {inspectingReview.synthesis?.biggest_progress || inspectingReview.what_worked || "—"}
                    </span>
                  </div>
                  <div>
                    <strong className="text-danger font-medium">Fuga de tiempo:</strong>{" "}
                    <span className="text-ink">
                      {inspectingReview.synthesis?.time_leak || inspectingReview.what_didnt || "—"}
                    </span>
                  </div>
                  <div>
                    <strong className="text-signal font-medium">Mayor bloqueo:</strong>{" "}
                    <span className="text-ink">
                      {inspectingReview.synthesis?.biggest_blocker || "—"}
                    </span>
                  </div>
                  <div>
                    <strong className="text-info font-medium">Aprendizaje clave:</strong>{" "}
                    <span className="text-ink">
                      {inspectingReview.synthesis?.reusable_learning || inspectingReview.what_learned || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Decisiones Tomadas en esa Semana */}
              <div className="space-y-2 text-xs">
                <h4 className="text-faint section-title">
                  Decisiones & Compromisos Asumidos
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="bg-panelRaised/40 rounded p-2.5 border border-done/25">
                    <span className="text-2xs font-hud text-done block font-bold">Mantener:</span>
                    <p className="text-ink text-2xs mt-0.5">
                      {inspectingReview.next_week?.maintain || "—"}
                    </p>
                  </div>
                  <div className="bg-panelRaised/40 rounded p-2.5 border border-danger/25">
                    <span className="text-2xs font-hud text-danger block font-bold">Eliminar:</span>
                    <p className="text-ink text-2xs mt-0.5">
                      {inspectingReview.next_week?.eliminate || "—"}
                    </p>
                  </div>
                  <div className="bg-panelRaised/40 rounded p-2.5 border border-signal/25">
                    <span className="text-2xs font-hud text-signal block font-bold">Empezar:</span>
                    <p className="text-ink text-2xs mt-0.5">
                      {inspectingReview.next_week?.start || inspectingReview.what_change || "—"}
                    </p>
                  </div>
                </div>

                {inspectingReview.next_week?.non_negotiable_priority && (
                  <div className="bg-signal/10 border border-signal/30 rounded p-2.5 text-xs">
                    <span className="text-2xs font-hud text-signal block font-bold">
                      Prioridad innegociable de ese ciclo:
                    </span>
                    <p className="text-ink font-medium mt-0.5">
                      {inspectingReview.next_week.non_negotiable_priority}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-xs text-muted">
              Selecciona una semana de la lista para inspeccionar sus decisiones y métricas congeladas.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
