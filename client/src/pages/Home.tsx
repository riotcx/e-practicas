import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  LayoutGrid,
  LogIn,
  LogOut as LogOutIcon,
  RotateCcw,
  Users,
} from "lucide-react";
import { useWorkOS } from "../store";
import { auth } from "../firebase";
import {
  canAccessAllAreas,
  canViewArea,
  getUserByUid,
  PERMISSIONS_EVENT,
  ROLE_META,
} from "../auth";
import { useAttendance, type AttendanceDayRecord } from "../services/attendance";
import { TaskModal } from "../components/TaskModal";
import { QuickAdd } from "../components/QuickAdd";
import { TaskList, TaskRow } from "../components/TaskRow";
import { EmptyState, PageHeader, ProgressBar, Section, Segmented } from "../components/ui";
import { DynamicIcon } from "../components/DynamicIcon";
import { formatShortDate } from "../components/QuickDatePicker";
import type { Task } from "../types";
import { toLocalDateStr } from "../constants";
import { getTodayTaskBuckets } from "./Today";
import { AdminExecutiveHome } from "./AdminExecutiveHome";
import type { View as AppView } from "../App";

interface HomeProps {
  onNavigate?: (view: AppView) => void;
  onOpenArea?: (areaId: string) => void;
}

const STATUS_BADGE: Record<
  AttendanceDayRecord["status"],
  { label: string; cls: string }
> = {
  sin_iniciar: { label: "Sin iniciar", cls: "border-border bg-panelRaised text-muted" },
  en_curso: { label: "En curso", cls: "border-warning/30 bg-warning/10 text-warning" },
  colacion: { label: "En colación", cls: "border-info/30 bg-info/10 text-info" },
  completa: { label: "Completa", cls: "border-done/30 bg-done/10 text-done" },
};

function HoursRing({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
      <svg className="h-20 w-20 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="rgb(var(--c-panel-raised))"
          strokeWidth="6"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="rgb(var(--c-indigo))"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <span className="font-hud text-sm font-semibold text-ink">{pct}%</span>
    </div>
  );
}

export function Home({ onNavigate, onOpenArea }: HomeProps) {
  const [, setPermTick] = useState(0);
  useEffect(() => {
    const onPermChange = () => setPermTick((n) => n + 1);
    window.addEventListener(PERMISSIONS_EVENT, onPermChange);
    return () => window.removeEventListener(PERMISSIONS_EVENT, onPermChange);
  }, []);

  const currentUid = auth.currentUser?.uid || "";
  const userProfile = getUserByUid(currentUid);

  // Don Moisés (Administrador) no marca entrada/colación/salida: ve su Torre de Control Ejecutiva
  if (userProfile?.role === "admin") {
    return <AdminExecutiveHome onNavigate={onNavigate} onOpenArea={onOpenArea} />;
  }

  return <StandardHome onNavigate={onNavigate} onOpenArea={onOpenArea} />;
}

function StandardHome({ onNavigate, onOpenArea }: HomeProps) {
  const { tasks, areas, areaMembers, projects, moveTask } = useWorkOS();
  const [editing, setEditing] = useState<Task | null>(null);
  const [taskFilter, setTaskFilter] = useState<"todas" | "pendientes" | "completadas" | "atrasadas">("todas");
  const [, setPermTick] = useState(0);
  useEffect(() => {
    const onPermChange = () => setPermTick((n) => n + 1);
    window.addEventListener(PERMISSIONS_EVENT, onPermChange);
    return () => window.removeEventListener(PERMISSIONS_EVENT, onPermChange);
  }, []);

  const currentUid = auth.currentUser?.uid || "";
  const userProfile = getUserByUid(currentUid);
  const userName = userProfile?.name || "Usuario";
  const isGlobalRole = canAccessAllAreas(userProfile);

  const { todayRecord, history, markStep } = useAttendance(currentUid);
  const [observation, setObservation] = useState(todayRecord.observation || "");

  const visibleAreas = areas.filter((a) => canViewArea(userProfile, a.id));
  const visibleAreaIds = new Set(visibleAreas.map((a) => a.id));
  const scopedMembers = areaMembers.filter((m) => visibleAreaIds.has(m.area_id));
  const saturdayRecoveries = scopedMembers.filter((m) => m.saturday_recovery?.active);
  const myMemberRecord = areaMembers.find((m) => m.uid === currentUid);

  const nowDate = new Date();
  const todayStr = toLocalDateStr(nowDate);
  const todayFormatted = nowDate.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const myBuckets = getTodayTaskBuckets(tasks, currentUid, todayStr, true);
  const { atrasadas, p1, others, scheduledToday, completadas, enEjecucion } = myBuckets;

  const pendingTodayTasks: Task[] = [
    ...(enEjecucion ? [enEjecucion] : []),
    ...p1.filter((t) => t.id !== enEjecucion?.id),
    ...others.filter((t) => t.id !== enEjecucion?.id),
    ...scheduledToday.filter((t) => t.id !== enEjecucion?.id),
  ];

  const todayCompletedTasks = completadas.filter((t) => {
    if (!t.completed_at) return true;
    return t.completed_at.slice(0, 10) === todayStr;
  });

  const totalTodayCount = pendingTodayTasks.length + todayCompletedTasks.length;
  const completedTodayCount = todayCompletedTasks.length;

  let displayedTasks: Task[] = [];
  if (taskFilter === "todas") {
    displayedTasks = [...pendingTodayTasks, ...todayCompletedTasks];
  } else if (taskFilter === "pendientes") {
    displayedTasks = pendingTodayTasks;
  } else if (taskFilter === "completadas") {
    displayedTasks = todayCompletedTasks;
  } else if (taskFilter === "atrasadas") {
    displayedTasks = atrasadas;
  }

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const projectById = Object.fromEntries(projects.map((p) => [p.id, p]));

  const handleToggleTask = (task: Task) => {
    if (task.status === "completado") {
      moveTask(task.id, "hoy");
    } else {
      moveTask(task.id, "completado");
    }
  };

  // Disponibilidad de pasos de marcaje sin vigilancia invasiva
  const canEntry = !todayRecord.entryAt;
  const canLunchOut = Boolean(todayRecord.entryAt) && !todayRecord.lunchOutAt && !todayRecord.exitAt;
  const canLunchBack = Boolean(todayRecord.lunchOutAt) && !todayRecord.lunchBackAt && !todayRecord.exitAt;
  const canExit = Boolean(todayRecord.entryAt) && !todayRecord.exitAt && (!todayRecord.lunchOutAt || Boolean(todayRecord.lunchBackAt));

  const hoursCompleted = myMemberRecord
    ? myMemberRecord.hours_completed
    : scopedMembers.reduce((sum, m) => sum + m.hours_completed, 0);
  const hoursTarget = myMemberRecord
    ? myMemberRecord.hours_target
    : Math.max(1, scopedMembers.reduce((sum, m) => sum + m.hours_target, 0));

  const steps = [
    {
      key: "entry" as const,
      num: 1,
      title: "Entrada",
      actionLabel: "Registrar entrada",
      time: todayRecord.entryAt,
      done: Boolean(todayRecord.entryAt),
      available: canEntry,
      icon: LogIn,
    },
    {
      key: "lunch_out" as const,
      num: 2,
      title: "Salida a colación",
      actionLabel: "Salida a colación",
      time: todayRecord.lunchOutAt,
      done: Boolean(todayRecord.lunchOutAt),
      available: canLunchOut,
      icon: Coffee,
    },
    {
      key: "lunch_back" as const,
      num: 3,
      title: "Vuelta de colación",
      actionLabel: "Vuelta de colación",
      time: todayRecord.lunchBackAt,
      done: Boolean(todayRecord.lunchBackAt),
      available: canLunchBack,
      icon: RotateCcw,
    },
    {
      key: "exit" as const,
      num: 4,
      title: "Fin de jornada",
      actionLabel: "Registrar salida",
      time: todayRecord.exitAt,
      done: Boolean(todayRecord.exitAt),
      available: canExit,
      icon: LogOutIcon,
    },
  ];

  const badge = STATUS_BADGE[todayRecord.status];

  return (
    <div className="page">
      <PageHeader
        title={`Hola, ${userName}`}
        description="Marcaje de jornada vinculado a tus horarios, recuperación de sábados y trazabilidad real de tareas."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {userProfile && (
              <span className={`rounded-md border px-2.5 py-1 text-xs font-hud ${ROLE_META[userProfile.role].colorClass}`}>
                {userProfile.roleLabel}
              </span>
            )}
            {userProfile?.primaryAreaId && onOpenArea && (
              <button
                type="button"
                onClick={() => onOpenArea(userProfile.primaryAreaId!)}
                className="btn btn-primary btn-sm"
              >
                Abrir mi área <ArrowRight size={13} />
              </button>
            )}
          </div>
        }
      />

      {/* Grid principal estilo e-prácticas minimalista: Jornada (8 cols) + Avance/Sábados (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Columna Izquierda: Marcaje de Jornada + Historial */}
        <div className="flex flex-col gap-5 lg:col-span-8">
          <div className="surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">
                  Jornada de hoy
                </p>
                <h2 className="mt-0.5 text-base font-semibold capitalize text-ink">
                  {todayFormatted}
                </h2>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}>
                <Clock size={12} />
                {badge.label}
              </span>
            </div>

            {/* Stepper de 4 hitos */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {steps.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.key} className="flex flex-col gap-2">
                    <div
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                        s.done
                          ? "border-done/30 bg-done/10 text-done"
                          : s.available
                          ? "border-indigo/40 bg-indigo/10 text-ink"
                          : "border-border bg-base/50 text-faint"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-medium truncate">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-hud ${
                            s.done
                              ? "bg-done text-white"
                              : s.available
                              ? "bg-indigo text-white"
                              : "bg-panelRaised text-muted"
                          }`}
                        >
                          {s.done ? <Check size={10} /> : s.num}
                        </span>
                        <span className="truncate">{s.title}</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!s.available}
                      onClick={() =>
                        markStep(s.key, {
                          observation,
                          completedTaskTitles:
                            s.key === "exit"
                              ? todayCompletedTasks.map((t) => t.title)
                              : undefined,
                        })
                      }
                      className={`flex h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-center text-xs font-medium transition-colors duration-150 ${
                        s.available
                          ? "border-signal bg-signal text-onSignal hover:bg-signalHover cursor-pointer"
                          : s.done
                          ? "border-border bg-panelRaised/50 text-muted cursor-default"
                          : "border-border/70 bg-base/40 text-faint cursor-not-allowed"
                      }`}
                    >
                      <Icon size={16} />
                      <span className="leading-tight">
                        {s.done ? s.title : s.actionLabel}
                      </span>
                      <span className={`font-hud text-[11px] ${s.available ? "text-white/80" : "text-faint"}`}>
                        {s.time ? s.time : s.available ? "Disponible ahora" : "Pendiente"}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Observación + trazabilidad de tareas */}
            <div className="mt-4">
              <label htmlFor="attendance-obs" className="field-label">
                Observación opcional (respaldo de jornada)
              </label>
              <input
                id="attendance-obs"
                maxLength={255}
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
                placeholder="Ej: Carga de planillas Falabella o trabajo en reunión de área (máx. 255 caracteres)"
                className="input h-9"
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-base/50 px-3 py-2.5">
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">Planificado</p>
                <p className="mt-0.5 font-hud text-xs font-medium text-ink">09:00 – 18:00 · Colación 14:00</p>
              </div>
              <div className="rounded-lg border border-border bg-base/50 px-3 py-2.5">
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">Trazabilidad hoy</p>
                <p className="mt-0.5 font-hud text-xs font-medium text-ink">
                  {completedTodayCount} completada{completedTodayCount === 1 ? "" : "s"} · {pendingTodayTasks.length} en curso
                </p>
              </div>
              <div className="rounded-lg border border-border bg-base/50 px-3 py-2.5">
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">Validación RR.HH.</p>
                <p className="mt-0.5 text-xs font-medium text-done">Por cumplimiento de tareas</p>
              </div>
            </div>
          </div>

          {/* Historial reciente */}
          <div className="surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">Historial reciente</p>
                <h3 className="text-sm font-semibold text-ink">Últimas jornadas registradas</h3>
              </div>
              <span className="font-hud text-xs text-muted">{history.length} registros</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-panelRaised/40 font-hud text-[11px] uppercase tracking-wider text-faint">
                  <tr>
                    <th className="px-5 py-2.5">Fecha</th>
                    <th className="px-4 py-2.5">Estado</th>
                    <th className="px-4 py-2.5">Entrada</th>
                    <th className="px-4 py-2.5">Salida</th>
                    <th className="px-4 py-2.5">Horas</th>
                    <th className="px-4 py-2.5">Tareas logradas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {history.slice(0, 4).map((rec) => {
                    const st = STATUS_BADGE[rec.status];
                    return (
                      <tr key={rec.date} className="hover:bg-panelRaised/30">
                        <td className="px-5 py-2.5 font-hud text-ink">{formatShortDate(rec.date)}</td>
                        <td className="px-4 py-2.5">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-hud text-muted">{rec.entryAt || "—"}</td>
                        <td className="px-4 py-2.5 font-hud text-muted">{rec.exitAt || "—"}</td>
                        <td className="px-4 py-2.5 font-hud font-medium text-ink">
                          {rec.workedHours > 0 ? `${rec.workedHours} hrs` : "—"}
                        </td>
                        <td className="px-4 py-2.5 font-hud text-muted">
                          {rec.completedTaskCount !== undefined ? `${rec.completedTaskCount} tareas` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Anillo de Horas + Sábados + Acceso rápido */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="surface p-5">
            <p className="text-[11px] font-hud uppercase tracking-wider text-faint">
              Avance de horas
            </p>
            <h3 className="mt-0.5 text-sm font-semibold text-ink">
              {myMemberRecord ? "Práctica activa" : "Consolidado de práctica"}
            </h3>

            <div className="mt-4 flex items-center gap-4">
              <HoursRing value={hoursCompleted} max={hoursTarget} />
              <div className="min-w-0">
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">
                  Horas acumuladas
                </p>
                <p className="mt-0.5 font-hud text-lg font-semibold text-ink">
                  {hoursCompleted} <span className="text-sm font-normal text-muted">/ {hoursTarget}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {myMemberRecord
                    ? myMemberRecord.specialty
                    : `${scopedMembers.length} integrantes activos`}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted">Cumplimiento de tareas hoy</span>
                <span className="font-hud font-medium text-ink">
                  {completedTodayCount}/{totalTodayCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Áreas accesibles</span>
                <span className="font-hud font-medium text-ink">{visibleAreas.length}</span>
              </div>
              {myMemberRecord && myMemberRecord.pending_recovery_hours > 0 && (
                <div className="flex items-center justify-between text-warning">
                  <span>Horas por recuperar</span>
                  <span className="font-hud font-medium">{myMemberRecord.pending_recovery_hours}h</span>
                </div>
              )}
            </div>
          </div>

          {/* Card Recuperación de Sábados */}
          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <CalendarClock size={15} className="text-warning" />
                Recuperación Sábados
              </span>
              <span className="rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 font-hud text-xs font-medium text-warning">
                {saturdayRecoveries.length}
              </span>
            </div>

            {saturdayRecoveries.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {saturdayRecoveries.slice(0, 4).map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-base/50 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-medium text-ink">{m.name}</p>
                      <p className="truncate text-[11px] text-muted">
                        {areaById[m.area_id]?.name || "Área"} · {m.saturday_recovery.hours}h
                      </p>
                    </div>
                    <span className="shrink-0 font-hud text-[11px] text-warning">
                      {m.saturday_recovery.start_time}–{m.saturday_recovery.end_time}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted">
                No hay recuperaciones programadas este sábado.
              </p>
            )}

            {visibleAreas[0] && onOpenArea && (
              <button
                type="button"
                onClick={() => onOpenArea(userProfile?.primaryAreaId || visibleAreas[0].id)}
                className="btn btn-secondary btn-sm mt-4 w-full"
              >
                <Users size={13} />
                Ver tarjetas de horario del equipo
              </button>
            )}
          </div>

          {/* Acceso al catálogo de áreas */}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate("catalog")}
              className="surface flex items-center justify-between p-4 text-left transition-colors hover:border-borderLight hover:bg-panelRaised/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo/15 text-indigo">
                  <LayoutGrid size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Catálogo de Áreas</p>
                  <p className="text-xs text-muted">
                    {isGlobalRole ? "Supervisar todas las áreas" : "Explorar áreas de la organización"}
                  </p>
                </div>
              </div>
              <ArrowRight size={15} className="text-muted" />
            </button>
          )}
        </div>
      </div>

      {/* Áreas visibles en tarjetas compactas */}
      <Section title={isGlobalRole ? "Áreas de la organización" : "Mi área de práctica"}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAreas.map((area) => {
            const membersCount = areaMembers.filter((m) => m.area_id === area.id).length;
            const satCount = areaMembers.filter(
              (m) => m.area_id === area.id && m.saturday_recovery?.active
            ).length;
            const openTasks = tasks.filter(
              (t) => t.area_id === area.id && t.status !== "completado"
            ).length;
            const doneTasks = tasks.filter(
              (t) => t.area_id === area.id && t.status === "completado"
            ).length;
            const totalAreaTasks = openTasks + doneTasks;
            const pct = totalAreaTasks > 0 ? Math.round((doneTasks / totalAreaTasks) * 100) : 0;

            return (
              <button
                key={area.id}
                type="button"
                onClick={() => onOpenArea?.(area.id)}
                className="surface flex flex-col gap-3 p-4 text-left transition-colors hover:border-borderLight hover:bg-panelRaised/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border"
                      style={{ backgroundColor: `${area.color}16` }}
                    >
                      <DynamicIcon icon={area.icon} color={area.color} size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{area.name}</p>
                      <p className="text-xs text-muted">
                        {membersCount} integrantes · {openTasks} pendientes
                      </p>
                    </div>
                  </div>
                  {satCount > 0 && (
                    <span className="shrink-0 rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 font-hud text-[11px] text-warning">
                      {satCount} Sáb
                    </span>
                  )}
                </div>
                <ProgressBar value={pct} tone="indigo" />
              </button>
            );
          })}
        </div>
      </Section>

      {/* Tareas de Hoy */}
      <Section
        title="Tu foco de tareas hoy"
        actions={
          <Segmented
            label="Filtrar tareas de hoy"
            value={taskFilter}
            onChange={(v) => setTaskFilter(v as any)}
            options={[
              { id: "todas", label: `Todas (${totalTodayCount})` },
              { id: "pendientes", label: `Pendientes (${pendingTodayTasks.length})` },
              { id: "completadas", label: `Hechas (${todayCompletedTasks.length})` },
              ...(atrasadas.length > 0
                ? [{ id: "atrasadas", label: `Atrasadas (${atrasadas.length})` }]
                : []),
            ]}
          />
        }
      >
        <div className="mb-3">
          <QuickAdd defaultStatus="hoy" placeholder="Agregar tarea para hoy (ej: Actualizar planilla Falabella P1)" />
        </div>

        {displayedTasks.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 size={20} />}
            title="Sin tareas pendientes en este filtro"
            description="Tus tareas asignadas por el líder aparecerán aquí para mantener trazabilidad."
          />
        ) : (
          <TaskList>
            {displayedTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                todayStr={todayStr}
                area={task.area_id ? areaById[task.area_id] : undefined}
                project={task.project_id ? projectById[task.project_id] : undefined}
                onOpen={() => setEditing(task)}
                onToggle={() => handleToggleTask(task)}
              />
            ))}
          </TaskList>
        )}
      </Section>

      {editing && <TaskModal task={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
