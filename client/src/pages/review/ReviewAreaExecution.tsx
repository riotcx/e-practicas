import { DynamicIcon } from "../../components/DynamicIcon";
import { useState } from "react";
import {
  Folder,
  ChevronDown,
  ChevronUp,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Landmark,
} from "lucide-react";
import type { Task, Area } from "../../types";
import { AssigneeBadge } from "../../components/AssigneeBadge";
import { STATUS_LABELS, PRIORITY_COLOR } from "../../types";
import type { AreaExecutionMetric } from "../../utils/reviewMetrics";

interface ReviewAreaExecutionProps {
  areaMetrics: AreaExecutionMetric[];
  areaReviews: Record<
    string,
    {
      answers: Record<string, string>;
      main_win?: string;
      main_blocker?: string;
    }
  >;
  onChangeAreaReview: (
    areaId: string,
    field: "main_win" | "main_blocker",
    value: string
  ) => void;
}

export function ReviewAreaExecution({
  areaMetrics,
  areaReviews,
  onChangeAreaReview,
}: ReviewAreaExecutionProps) {
  const [expandedAreaId, setExpandedAreaId] = useState<string | null>(null);

  const toggleExpand = (areaId: string) => {
    setExpandedAreaId((prev) => (prev === areaId ? null : areaId));
  };

  // Separación: Áreas nucleares de Negocio & Vida vs. Administración Central / Finanzas
  const strategicAreas = areaMetrics.filter((m) => !m.isAdministration);
  const adminAreas = areaMetrics.filter((m) => m.isAdministration);

  const renderAreaCard = (area: AreaExecutionMetric, isAdministration = false) => {
    const isExpanded = expandedAreaId === area.areaId;
    const reviewData = areaReviews[area.areaId] || { answers: {} };

    return (
      <div
        key={area.areaId}
        className={`bg-panel border rounded-lg overflow-hidden transition-colors ${
          isAdministration
            ? "border-emerald-500/30 bg-panelRaised/20"
            : "border-border"
        }`}
      >
        {/* Header de Tarjeta */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-panelRaised/30">
          <div className="flex items-center gap-2.5">
            <DynamicIcon icon={area.icon} color={area.color} size={13} className="shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-ink">{area.name}</h3>
                {isAdministration && (
                  <span className="text-2xs font-hud px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold">
                    Administración
                  </span>
                )}
                {area.overdue > 0 && (
                  <span className="text-2xs font-hud px-1.5 py-0.2 rounded bg-danger/15 text-danger border border-danger/30">
                    {area.overdue} atrasada(s)
                  </span>
                )}
              </div>
              <div className="text-2xs text-muted flex items-center gap-2 mt-0.5 font-hud">
                <span>{area.completed}/{area.total} completadas</span>
                <span>·</span>
                <span>{area.pending} pendientes</span>
                <span>·</span>
                <span className="text-faint">{area.planned} planeadas</span>
              </div>
            </div>
          </div>

          {/* Barra de progreso + Botón expandir */}
          <div className="flex items-center gap-3 self-end sm:self-center">
            <div className="w-24 sm:w-32 flex flex-col gap-1">
              <div className="flex justify-between text-2xs font-hud">
                <span className="text-faint">Avance</span>
                <span className="text-ink font-semibold">{area.rate}%</span>
              </div>
              <div className="w-full h-1.5 bg-base rounded-full overflow-hidden border border-border/60">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isAdministration ? "bg-emerald-400" : "bg-signal"
                  }`}
                  style={{ width: `${area.rate}%` }}
                />
              </div>
            </div>

            <button
              onClick={() => toggleExpand(area.areaId)}
              className="p-1.5 rounded hover:bg-panelRaised text-muted hover:text-ink transition-colors flex items-center gap-1 text-xs font-hud"
            >
              <span>{isExpanded ? "Ocultar" : "Ver tareas"}</span>
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        {/* Inputs de Principal Avance y Principal Bloqueo */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-border/40">
          <div>
            <label className="text-2xs font-medium text-ink flex items-center gap-1.5 mb-1">
              <Sparkles size={12} className={isAdministration ? "text-emerald-400" : "text-done"} />
              <span>
                {isAdministration
                  ? "Principal avance financiero o administrativo:"
                  : `Principal avance en ${area.name}:`}
              </span>
            </label>
            <input
              type="text"
              value={reviewData.main_win || ""}
              onChange={(e) =>
                onChangeAreaReview(area.areaId, "main_win", e.target.value)
              }
              placeholder={
                isAdministration
                  ? "Cobro cerrado, conciliación cuadrada o ahorro conseguido..."
                  : "Logro destacado, hito completado o decisión clave..."
              }
              className="input"
            />
          </div>

          <div>
            <label className="text-2xs font-medium text-ink flex items-center gap-1.5 mb-1">
              <AlertCircle size={12} className="text-danger" />
              <span>
                {isAdministration
                  ? "Principal fricción o cuello de botella financiero:"
                  : "Principal bloqueo o fricción:"}
              </span>
            </label>
            <input
              type="text"
              value={reviewData.main_blocker || ""}
              onChange={(e) =>
                onChangeAreaReview(area.areaId, "main_blocker", e.target.value)
              }
              placeholder={
                isAdministration
                  ? "Cobro demorado, gasto imprevisto o factura pendiente..."
                  : "Cuello de botella, subestimación o dependencia no resuelta..."
              }
              className="input"
            />
          </div>
        </div>

        {/* Acordeón Expandible de Tareas */}
        {isExpanded && (
          <div className="px-4 pb-4 border-t border-border/40 pt-3 bg-panelRaised/20">
            <div className="text-2xs font-hud text-faint mb-2">
              Tareas que componen esta métrica ({area.tasks.length}):
            </div>
            {area.tasks.length === 0 ? (
              <div className="text-xs text-muted py-2">
                Sin tareas registradas en esta sección para la semana.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {area.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2 bg-panelRaised/70 border border-border/50 rounded px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className={`text-2xs font-hud px-1 py-0.2 rounded border shrink-0 ${
                          PRIORITY_COLOR[task.priority] || "text-muted border-border"
                        }`}
                      >
                        {task.priority}
                      </span>
                      <span className="text-ink truncate">{task.title}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <AssigneeBadge assignedTo={task.assigned_to} size="sm" />
                      <span className="text-2xs font-hud text-muted">
                        {STATUS_LABELS[task.status] || task.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Bloque: Áreas Estratégicas (Negocio & Vida) */}
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
            <Folder size={16} className="text-signal" />
            <span>Áreas Estratégicas (Negocio & Vida)</span>
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Audita el avance de los 4 frentes nucleares: Marca Personal, Vision Nex, El Titán y Personal / SER.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {strategicAreas.map((area) => renderAreaCard(area, false))}
        </div>
      </div>

      {/* 2. Bloque: Administración & Finanzas (Soporte Operativo) */}
      {adminAreas.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-border/70">
          <div>
            <h2 className="text-sm font-hud text-ink font-semibold flex items-center gap-2">
              <Landmark size={16} className="text-emerald-400" />
              <span>Administración Central & Finanzas</span>
              <span className="text-2xs font-hud px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                Soporte operativo
              </span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Control financiero, tesorería y gestión contable del holding. Base de soporte y gobierno empresarial.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {adminAreas.map((area) => renderAreaCard(area, true))}
          </div>
        </div>
      )}
    </div>
  );
}
