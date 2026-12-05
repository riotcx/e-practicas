import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Lock,
  Layers,
  Sparkles,
  Zap,
  History,
} from "lucide-react";
import type { ReviewStatus, Sprint } from "../../types";

export type ReviewTab =
  | "balance"
  | "areas"
  | "critical"
  | "retro"
  | "decisions"
  | "closing"
  | "history";

interface ReviewHeaderProps {
  weekLabel: string;
  weekOffset: number;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onCurrentWeek: () => void;
  reviewStatus: ReviewStatus;
  matchingSprint?: Sprint | null;
  activeTab: ReviewTab;
  onSelectTab: (tab: ReviewTab) => void;
  criticalTasksCount: number;
  saving: boolean;
  savedSuccess: boolean;
  saveError: string | null;
}

export function ReviewHeader({
  weekLabel,
  weekOffset,
  onPrevWeek,
  onNextWeek,
  onCurrentWeek,
  reviewStatus,
  matchingSprint,
  activeTab,
  onSelectTab,
  criticalTasksCount,
  saving,
  savedSuccess,
  saveError,
}: ReviewHeaderProps) {
  const getOffsetLabel = (offset: number) => {
    if (offset === 0) return "Esta semana";
    if (offset === -1) return "Semana pasada";
    if (offset < -1) return `Hace ${Math.abs(offset)} semanas`;
    if (offset === 1) return "Próxima semana";
    return `En ${offset} semanas`;
  };

  const tabs: { id: ReviewTab; label: string; icon: any; badge?: number }[] = [
    { id: "balance", label: "1. Balance", icon: Layers },
    { id: "areas", label: "2. Áreas", icon: Sparkles },
    {
      id: "critical",
      label: "3. Tareas Críticas",
      icon: Clock,
      badge: criticalTasksCount > 0 ? criticalTasksCount : undefined,
    },
    { id: "retro", label: "4. Retrospectiva", icon: CheckCircle2 },
    { id: "decisions", label: "5. Decisiones", icon: Zap },
    { id: "closing", label: "6. Cierre", icon: Lock },
    { id: "history", label: "Historial", icon: History },
  ];

  return (
    <div className="space-y-4 border-b border-border pb-4">
      {/* Top bar: Título + Estado + Controles de Semana */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="page-title flex items-center gap-2">
              Review Semanal
            </h1>

            {/* Badge de Semana */}
            <span className="text-2xs font-hud px-2 py-0.5 rounded bg-panelRaised border border-border text-muted">
              {getOffsetLabel(weekOffset)}
            </span>

            {/* Badge de Estado de Review */}
            {reviewStatus === "closed" ? (
              <span className="text-2xs font-hud px-2 py-0.5 rounded bg-done/15 text-done border border-done/30 flex items-center gap-1 font-semibold">
                <Lock size={10} /> CERRADO CON SNAPSHOT
              </span>
            ) : (
              <span className="text-2xs font-hud px-2 py-0.5 rounded bg-signal/15 text-signal border border-signal/30 font-semibold">
                Borrador en progreso
              </span>
            )}
          </div>

          <p className="text-xs text-muted mt-1">
            Revisar la evidencia de la semana, comprender sus causas y convertir el aprendizaje en
            decisiones.
          </p>

          {/* Sprint asociado si existe */}
          {matchingSprint && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-faint font-hud">
              <Zap size={12} className="text-signal" />
              <span>Sprint vinculado:</span>
              <strong className="text-ink">{matchingSprint.name}</strong>
              <span className="text-muted">({matchingSprint.status})</span>
            </div>
          )}
        </div>

        {/* Controles de Semana & Estado de Guardado */}
        <div className="flex flex-col sm:items-end gap-1.5">
          <div className="flex items-center gap-1 bg-panel border border-border rounded-lg p-1">
            <button
              onClick={onPrevWeek}
              title="Semana anterior"
              className="p-1.5 rounded hover:bg-panelRaised text-muted hover:text-ink transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-1.5 px-2 text-xs font-hud text-ink">
              <Calendar size={13} className="text-signal" />
              <span>{weekLabel}</span>
            </div>
            {weekOffset !== 0 && (
              <button
                onClick={onCurrentWeek}
                className="btn btn-primary btn-sm"
              >
                Hoy
              </button>
            )}
            <button
              onClick={onNextWeek}
              title="Semana siguiente"
              className="p-1.5 rounded hover:bg-panelRaised text-muted hover:text-ink transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Indicador de Autoguardado */}
          <div className="text-2xs font-hud h-4 flex items-center">
            {saving ? (
              <span className="text-signal flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-signal" /> Guardando cambios...
              </span>
            ) : savedSuccess ? (
              <span className="text-done flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-done" /> Guardado en Firestore
              </span>
            ) : saveError ? (
              <span className="text-danger flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-danger" /> Error al guardar
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Tabs de Navegación por Pasos */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-t border-border/60 pt-2 no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 font-hud text-xs px-3 py-1.5 rounded-md whitespace-nowrap transition-colors shrink-0 ${
                isActive
                  ? "bg-signal/15 text-signal border border-signal/40 font-semibold"
                  : "text-muted hover:text-ink hover:bg-panelRaised border border-transparent"
              }`}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="text-2xs px-1.5 py-0.2 rounded-full bg-danger/20 text-danger border border-danger/40 font-semibold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
