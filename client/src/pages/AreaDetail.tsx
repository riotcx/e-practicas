import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Filter,
  Layers,
  ListTodo,
  Lock,
  Plus,
  ShieldAlert,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useWorkOS } from "../store";
import { auth } from "../firebase";
import {
  canManageArea,
  canViewArea,
  getUserByUid,
  PERMISSIONS_EVENT,
  ROLE_META,
} from "../auth";
import { DynamicIcon } from "../components/DynamicIcon";
import { AreaIconBadge } from "../components/AreaIconBadge";
import { TaskModal } from "../components/TaskModal";
import { AssigneeBadge } from "../components/AssigneeBadge";
import { ProgressBar } from "../components/ui";
import { formatShortDate } from "../components/QuickDatePicker";
import { AreaWorkspaceTab } from "./area/AreaWorkspaceTab";
import type {
  AreaMember,
  DayKey,
  DaySchedule,
  Priority,
  SaturdayRecovery,
  Task,
  TaskStatus,
} from "../types";
import { STATUS_LABELS, ACTIVE_STATUS_ORDER, PRIORITY_COLOR } from "../types";

interface AreaDetailProps {
  areaId: string;
  onNavigateToCatalog?: () => void;
  onNavigateToTasks?: () => void;
}

const DAY_LABELS: { key: DayKey; short: string; label: string }[] = [
  { key: "mon", short: "L", label: "Lunes" },
  { key: "tue", short: "M", label: "Martes" },
  { key: "wed", short: "X", label: "Miércoles" },
  { key: "thu", short: "J", label: "Jueves" },
  { key: "fri", short: "V", label: "Viernes" },
  { key: "sat", short: "S", label: "Sábado" },
];

const RECOVERY_STATUS_BADGE: Record<
  SaturdayRecovery["status"],
  { label: string; cls: string }
> = {
  programado: {
    label: "Programado",
    cls: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  },
  confirmado: {
    label: "Confirmado",
    cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  },
  completado: {
    label: "Completado",
    cls: "bg-blue-500/15 text-blue-300 border-blue-500/35",
  },
};

function defaultWeekSchedule(): Record<DayKey, DaySchedule> {
  return {
    mon: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    tue: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    wed: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    thu: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    fri: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    sat: { active: false, start: "09:00", end: "13:00", mode: "Remoto" },
  };
}

export function AreaDetail({
  areaId,
  onNavigateToCatalog,
}: AreaDetailProps) {
  const {
    areas,
    areaMembers,
    tasks,
    addTask,
    updateTask,
    updateAreaMember,
    updateMemberSaturdayRecovery,
    updateMemberSchedule,
    createAreaMember,
  } = useWorkOS();

  const [, setPermTick] = useState(0);
  useEffect(() => {
    const onPermChange = () => setPermTick((n) => n + 1);
    window.addEventListener(PERMISSIONS_EVENT, onPermChange);
    return () => window.removeEventListener(PERMISSIONS_EVENT, onPermChange);
  }, []);

  const currentUid = auth.currentUser?.uid || "";
  const currentUserProfile = getUserByUid(currentUid);

  const area = areas.find((a) => a.id === areaId);
  const hasViewAccess = canViewArea(currentUserProfile, areaId);
  const canManage = canManageArea(currentUserProfile, areaId);

  const [activeTab, setActiveTab] = useState<"workspace" | "team" | "tasks">("workspace");
  const [memberFilter, setMemberFilter] = useState<"all" | "saturday" | "pending_hours">("all");
  const [selectedAssigneeUid, setSelectedAssigneeUid] = useState<string>("all");
  const [editingMember, setEditingMember] = useState<AreaMember | null>(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Quick-assign form inside Area Tasks tab (replaces Google Sheets)
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState<string>("");
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>("P2");
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus>("esta_semana");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");

  const membersInArea = useMemo(
    () => areaMembers.filter((m) => m.area_id === areaId),
    [areaMembers, areaId]
  );

  const areaTasks = useMemo(
    () => tasks.filter((t) => t.area_id === areaId),
    [tasks, areaId]
  );

  const saturdayMembers = useMemo(
    () => membersInArea.filter((m) => m.saturday_recovery?.active),
    [membersInArea]
  );

  const filteredMembers = useMemo(() => {
    if (memberFilter === "saturday") {
      return membersInArea.filter((m) => m.saturday_recovery?.active);
    }
    if (memberFilter === "pending_hours") {
      return membersInArea.filter((m) => m.pending_recovery_hours > 0);
    }
    return membersInArea;
  }, [membersInArea, memberFilter]);

  const filteredAreaTasks = useMemo(() => {
    if (selectedAssigneeUid === "all") return areaTasks;
    if (selectedAssigneeUid === "unassigned") {
      return areaTasks.filter((t) => !t.assigned_to);
    }
    return areaTasks.filter((t) => t.assigned_to === selectedAssigneeUid);
  }, [areaTasks, selectedAssigneeUid]);

  if (!area) {
    return (
      <div className="page">
        <div className="surface p-6 text-sm text-muted">Área no encontrada.</div>
      </div>
    );
  }

  // Bloqueo explícito cuando un practicante o usuario de otra área intenta ingresar
  if (!hasViewAccess) {
    return (
      <div className="page">
        <div className="surface mx-auto mt-8 max-w-lg border-danger/30 bg-panel p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-danger/30 bg-danger/10 text-danger">
            <Lock size={22} />
          </div>
          <div className="mb-2 flex items-center justify-center gap-2">
            <DynamicIcon icon={area.icon} color={area.color} size={18} />
            <h1 className="text-lg font-semibold text-ink">Acceso bloqueado · {area.name}</h1>
          </div>
          <p className="text-sm text-muted leading-relaxed">
            Tu rol actual (<strong className="text-ink">{currentUserProfile?.roleLabel || "Practicante"}</strong>)
            no tiene permisos para operar o ver los horarios internos de <strong className="text-ink">{area.name}</strong>.
            Solo los integrantes asignados a esta área, su líder, RR.HH. o Administración pueden ingresar.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {onNavigateToCatalog && (
              <button onClick={onNavigateToCatalog} className="btn btn-primary">
                Ir al Catálogo de Áreas
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const totalPendingRecoveryHours = membersInArea.reduce(
    (sum, m) => sum + (m.pending_recovery_hours || 0),
    0
  );
  const activeTasksCount = areaTasks.filter((t) => t.status !== "completado").length;
  const doneTasksCount = areaTasks.filter((t) => t.status === "completado").length;

  const handleQuickCreateAreaTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await addTask({
      title: newTaskTitle.trim(),
      area_id: areaId,
      assigned_to: newTaskAssignee || null,
      priority: newTaskPriority,
      status: newTaskStatus,
      due_date: newTaskDueDate || null,
    });
    setNewTaskTitle("");
    setNewTaskDueDate("");
  };

  const handleQuickConfirmSaturday = async (member: AreaMember, nextStatus: SaturdayRecovery["status"]) => {
    await updateMemberSaturdayRecovery(member.id, {
      ...member.saturday_recovery,
      status: nextStatus,
    });
  };

  return (
    <div className="page">
      {/* Header del Área */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <AreaIconBadge area={area} size={26} badgeSize="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="page-title">{area.name}</h1>
              {currentUserProfile && (
                <span className={`rounded border px-2 py-0.5 text-2xs font-hud ${ROLE_META[currentUserProfile.role].colorClass}`}>
                  {canManage ? "Modo Líder / Gestión" : "Vista de Integrante"}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted">
              {area.id === "falabella"
                ? "Catálogo multi-marca en 3 cuentas de Seller Center (Abizi · Crazy Family · Ofertas) conectado a Drive."
                : "Horarios del equipo, recuperación de horas los sábados y gestión directa de tareas (reemplazo de Google Sheets)."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-lg border border-border bg-panel p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab("workspace")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === "workspace"
                  ? "bg-panelRaised text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Layers size={14} />
              Operación del Área
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("team")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === "team"
                  ? "bg-panelRaised text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Users size={14} />
              Equipo & Horarios
              {saturdayMembers.length > 0 && (
                <span className="rounded-full bg-warning/15 px-1.5 py-0.2 text-2xs font-hud text-warning">
                  {saturdayMembers.length} Sáb
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("tasks")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === "tasks"
                  ? "bg-panelRaised text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              <ListTodo size={14} />
              Tareas del Área
              <span className="rounded-full bg-panel border border-border px-1.5 text-2xs font-hud text-muted">
                {activeTasksCount}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* KPIs rápidos del Área (en Falabella se muestran en Equipo y Tareas para dejar Operación 100% limpia) */}
      {(area.id !== "falabella" || activeTab !== "workspace") && (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface p-3.5">
          <p className="text-2xs font-hud uppercase tracking-wider text-faint">Integrantes</p>
          <p className="mt-1 text-xl font-semibold text-ink font-hud">{membersInArea.length}</p>
          <p className="mt-0.5 text-xs text-muted">
            {membersInArea.filter((m) => m.role === "intern").length} practicantes activos
          </p>
        </div>

        <div className={`surface p-3.5 ${saturdayMembers.length > 0 ? "border-warning/30 bg-warning/5" : ""}`}>
          <p className="text-2xs font-hud uppercase tracking-wider text-warning flex items-center gap-1.5">
            <CalendarClock size={12} />
            Recuperan este sábado
          </p>
          <p className="mt-1 text-xl font-semibold text-warning font-hud">{saturdayMembers.length}</p>
          <p className="mt-0.5 text-xs text-muted truncate">
            {saturdayMembers.length > 0
              ? saturdayMembers.map((m) => m.name.split(" ")[0]).join(", ")
              : "Nadie programado"}
          </p>
        </div>

        <div className="surface p-3.5">
          <p className="text-2xs font-hud uppercase tracking-wider text-faint">Horas por recuperar</p>
          <p className="mt-1 text-xl font-semibold text-ink font-hud">{totalPendingRecoveryHours}h</p>
          <p className="mt-0.5 text-xs text-muted">Saldo pendiente en el área</p>
        </div>

        <div className="surface p-3.5">
          <p className="text-2xs font-hud uppercase tracking-wider text-faint">Tareas del área</p>
          <p className="mt-1 text-xl font-semibold text-ink font-hud">
            {activeTasksCount} <span className="text-xs font-normal text-muted">/ {doneTasksCount} hechas</span>
          </p>
          <p className="mt-0.5 text-xs text-muted">Gestionadas en sistema</p>
        </div>
      </div>
      )}

      {/* TAB 0: OPERACIÓN ESPECIALIZADA DEL ÁREA */}
      {activeTab === "workspace" && (
        <AreaWorkspaceTab area={area} onGoToTasks={() => setActiveTab("tasks")} />
      )}

      {/* TAB 1: EQUIPO, HORARIOS Y RECUPERACIÓN DE SÁBADOS */}
      {activeTab === "team" && (
        <div className="flex flex-col gap-4">
          {/* Banner resumen de sábados si hay gente programada */}
          {saturdayMembers.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-warning/30 bg-warning/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CalendarClock size={18} className="mt-0.5 shrink-0 text-warning" />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {saturdayMembers.length} integrante{saturdayMembers.length > 1 ? "s" : ""} recupera{saturdayMembers.length > 1 ? "n" : ""} horas este sábado
                    {saturdayMembers[0]?.saturday_recovery?.date ? ` (${formatShortDate(saturdayMembers[0].saturday_recovery.date)})` : ""}
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    {saturdayMembers
                      .map(
                        (m) =>
                          `${m.name}: ${m.saturday_recovery.start_time}–${m.saturday_recovery.end_time} (${m.saturday_recovery.hours}h · ${RECOVERY_STATUS_BADGE[m.saturday_recovery.status].label})`
                      )
                      .join("  |  ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMemberFilter(memberFilter === "saturday" ? "all" : "saturday")}
                className="btn btn-secondary btn-sm shrink-0"
              >
                {memberFilter === "saturday" ? "Ver todos" : "Filtrar solo sábado"}
              </button>
            </div>
          )}

          {/* Barra de filtros + botón agregar integrante */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 flex items-center gap-1 text-xs text-faint">
                <Filter size={12} /> Vista:
              </span>
              {[
                { id: "all", label: `Todos (${membersInArea.length})` },
                { id: "saturday", label: `Recuperan sábado (${saturdayMembers.length})` },
                {
                  id: "pending_hours",
                  label: `Con horas pendientes (${membersInArea.filter((m) => m.pending_recovery_hours > 0).length})`,
                },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMemberFilter(f.id as any)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    memberFilter === f.id
                      ? "border-signal/40 bg-signal/15 text-signal font-medium"
                      : "border-border bg-panel text-muted hover:text-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {canManage && (
              <button
                type="button"
                onClick={() => setShowAddMember(true)}
                className="btn btn-primary btn-sm"
              >
                <UserPlus size={14} /> Agregar integrante
              </button>
            )}
          </div>

          {/* Grid de tarjetas intuitivas por integrante */}
          {filteredMembers.length === 0 ? (
            <div className="surface p-8 text-center text-sm text-muted">
              No hay integrantes que coincidan con este filtro en {area.name}.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {filteredMembers.map((member) => {
                const isSelf = member.uid === currentUid;
                const canEditThisMember = canManage || isSelf;
                const memberTasks = areaTasks.filter((t) => t.assigned_to === member.uid);
                const memberPendingTasks = memberTasks.filter((t) => t.status !== "completado");
                const memberDoneTasks = memberTasks.filter((t) => t.status === "completado");
                const hoursPct =
                  member.hours_target > 0
                    ? Math.min(100, Math.round((member.hours_completed / member.hours_target) * 100))
                    : 0;
                const sat = member.saturday_recovery;
                const satActive = Boolean(sat?.active);

                // Obtener el horario habitual resumido
                const activeWeekdays = DAY_LABELS.filter(
                  (d) => d.key !== "sat" && member.weekly_schedule?.[d.key]?.active
                );
                const sampleSchedule = activeWeekdays.length > 0
                  ? member.weekly_schedule[activeWeekdays[0].key]
                  : null;

                return (
                  <div
                    key={member.id}
                    className={`surface flex flex-col gap-4 p-4 transition-colors ${
                      satActive ? "border-warning/30" : ""
                    }`}
                  >
                    {/* Header de la tarjeta */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-borderLight bg-panelRaised text-sm font-semibold text-ink">
                          {member.name
                            .split(" ")
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join("")
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="truncate text-sm font-semibold text-ink">{member.name}</h3>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-2xs font-hud ${
                                member.role === "leader"
                                  ? "border-blue-500/30 bg-blue-500/15 text-blue-300"
                                  : "border-border bg-panelRaised text-muted"
                              }`}
                            >
                              {member.role === "leader" ? "Líder" : "Practicante"}
                            </span>
                            {isSelf && (
                              <span className="rounded bg-indigo/15 px-1.5 py-0.5 text-2xs font-hud text-indigo">
                                Tú
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted mt-0.5">
                            {member.specialty}
                            {member.university ? ` · ${member.university}` : ""}
                          </p>
                        </div>
                      </div>

                      {satActive ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-warning/35 bg-warning/10 px-2.5 py-1 text-2xs font-hud font-semibold text-warning">
                          <CalendarClock size={12} />
                          Recupera Sábado
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-panelRaised px-2.5 py-1 text-2xs font-hud text-faint">
                          Sin recuperación sáb.
                        </span>
                      )}
                    </div>

                    {/* Bloque visual de horario semanal (L M X J V S) */}
                    <div className="rounded-lg border border-border bg-base/60 p-3">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-medium text-ink">
                          <Clock size={13} className="text-signal" />
                          Horario semanal
                        </span>
                        <span className="font-hud text-2xs text-muted">
                          {sampleSchedule
                            ? `${sampleSchedule.start}–${sampleSchedule.end} · ${sampleSchedule.mode}`
                            : "Sin bloque habitual"}
                        </span>
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {DAY_LABELS.map((d) => {
                          const isSat = d.key === "sat";
                          const daySched = member.weekly_schedule?.[d.key];
                          const works = isSat ? satActive : Boolean(daySched?.active);
                          return (
                            <div
                              key={d.key}
                              title={
                                isSat
                                  ? satActive
                                    ? `Sábado recuperación: ${sat.start_time}–${sat.end_time} (${sat.hours}h)`
                                    : "No recupera el sábado"
                                  : works && daySched
                                  ? `${d.label}: ${daySched.start}–${daySched.end} (${daySched.mode})`
                                  : `${d.label}: libre`
                              }
                              className={`flex flex-col items-center justify-center rounded-md border py-1.5 text-center ${
                                isSat && satActive
                                  ? "border-warning/40 bg-warning/10 text-warning"
                                  : works
                                  ? "border-indigo/30 bg-indigo/10 text-ink"
                                  : "border-border/50 bg-panel/40 text-faint"
                              }`}
                            >
                              <span className="text-2xs font-hud font-semibold">{d.short}</span>
                              <span className="mt-0.5 text-[10px] font-hud">
                                {isSat
                                  ? satActive
                                    ? `${sat.hours}h`
                                    : "—"
                                  : works && daySched
                                  ? daySched.start.slice(0, 5)
                                  : "—"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Detalle de recuperación de sábado si aplica */}
                    {satActive && (
                      <div className="rounded-lg border border-warning/30 bg-warning/5 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-ink">
                              Sábado {sat.date ? formatShortDate(sat.date) : ""} · {sat.start_time}–{sat.end_time} ({sat.hours}h)
                            </span>
                            <span className={`rounded border px-1.5 py-0.5 text-2xs font-hud ${RECOVERY_STATUS_BADGE[sat.status].cls}`}>
                              {RECOVERY_STATUS_BADGE[sat.status].label}
                            </span>
                          </div>
                          {canManage && sat.status !== "completado" && (
                            <div className="flex items-center gap-1">
                              {sat.status === "programado" && (
                                <button
                                  type="button"
                                  onClick={() => handleQuickConfirmSaturday(member, "confirmado")}
                                  className="rounded border border-done/35 bg-done/10 px-2 py-0.5 text-2xs font-medium text-done hover:bg-done/20"
                                >
                                  Confirmar
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleQuickConfirmSaturday(member, "completado")}
                                className="rounded border border-signal/35 bg-signal/15 px-2 py-0.5 text-2xs font-medium text-info hover:bg-signal/25"
                              >
                                Marcar hecha
                              </button>
                            </div>
                          )}
                        </div>
                        {sat.reason && (
                          <p className="mt-1.5 text-xs text-muted">{sat.reason}</p>
                        )}
                      </div>
                    )}

                    {/* Avance de horas & Tareas asignadas */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="text-muted">Horas práctica</span>
                          <span className="font-hud text-ink">
                            {member.hours_completed}/{member.hours_target}h ({hoursPct}%)
                          </span>
                        </div>
                        <ProgressBar value={hoursPct} />
                        {member.pending_recovery_hours > 0 && (
                          <p className="mt-1 text-2xs font-hud text-amber-300">
                            Pendiente por recuperar: {member.pending_recovery_hours}h
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col justify-between rounded-lg border border-border bg-base/40 px-3 py-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted">Tareas asignadas</span>
                          <span className="font-hud font-semibold text-ink">{memberPendingTasks.length} activas</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-2xs text-faint">
                          <span>{memberDoneTasks.length} completadas</span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAssigneeUid(member.uid);
                              setActiveTab("tasks");
                            }}
                            className="font-medium text-signal hover:underline"
                          >
                            Ver / asignar →
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Acciones de tarjeta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAssigneeUid(member.uid);
                          setActiveTab("tasks");
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        <ListTodo size={13} />
                        Gestionar tareas ({memberPendingTasks.length})
                      </button>

                      {canEditThisMember && (
                        <button
                          type="button"
                          onClick={() => setEditingMember(member)}
                          className="btn btn-ghost btn-sm text-muted hover:text-ink"
                        >
                          <Edit3 size={13} />
                          Editar horario / sábado
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GESTIÓN DE TAREAS POR INTEGRANTE (REEMPLAZO DE GOOGLE SHEETS) */}
      {activeTab === "tasks" && (
        <div className="flex flex-col gap-4">
          {/* Filtro por integrante */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedAssigneeUid("all")}
              className={`rounded-md border px-3 py-1.5 text-xs transition-colors ${
                selectedAssigneeUid === "all"
                  ? "border-signal/40 bg-signal/15 text-signal font-medium"
                  : "border-border bg-panel text-muted hover:text-ink"
              }`}
            >
              Todo el equipo ({areaTasks.length})
            </button>
            {membersInArea.map((m) => {
              const count = areaTasks.filter(
                (t) => t.assigned_to === m.uid && t.status !== "completado"
              ).length;
              return (
                <button
                  key={m.uid}
                  type="button"
                  onClick={() => {
                    setSelectedAssigneeUid(m.uid);
                    setNewTaskAssignee(m.uid);
                  }}
                  className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs transition-colors ${
                    selectedAssigneeUid === m.uid
                      ? "border-signal/40 bg-signal/15 text-signal font-medium"
                      : "border-border bg-panel text-muted hover:text-ink"
                  }`}
                >
                  <span>{m.name}</span>
                  <span className="rounded bg-panelRaised px-1.5 text-2xs font-hud text-muted">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Formulario rápido de asignación de tareas del líder */}
          {canManage ? (
            <form
              onSubmit={handleQuickCreateAreaTask}
              className="surface grid grid-cols-1 gap-2.5 p-3.5 md:grid-cols-12 md:items-end"
            >
              <div className="md:col-span-4">
                <label className="field-label">Nueva tarea para {area.name}</label>
                <input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Ej: Subir planilla de 4.580 SKUs a Falabella..."
                  className="input h-9"
                  required
                />
              </div>
              <div className="md:col-span-3">
                <label className="field-label">Integrante asignado</label>
                <select
                  value={newTaskAssignee || (selectedAssigneeUid !== "all" ? selectedAssigneeUid : "")}
                  onChange={(e) => setNewTaskAssignee(e.target.value)}
                  className="input h-9"
                >
                  <option value="">Sin asignar</option>
                  {membersInArea.map((m) => (
                    <option key={m.uid} value={m.uid}>
                      {m.name} ({m.role === "leader" ? "Líder" : "Practicante"})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="field-label">Prioridad</label>
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                  className="input h-9"
                >
                  <option value="P1">P1 · Urgente</option>
                  <option value="P2">P2 · Media</option>
                  <option value="P3">P3 · Baja</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="field-label">Fecha límite</label>
                <input
                  type="date"
                  value={newTaskDueDate}
                  onChange={(e) => setNewTaskDueDate(e.target.value)}
                  className="input h-9 [color-scheme:dark]"
                />
              </div>
              <div className="md:col-span-1">
                <button type="submit" className="btn btn-primary h-9 w-full">
                  <Plus size={15} />
                  <span className="md:hidden">Asignar tarea</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-panel px-3.5 py-2.5 text-xs text-muted">
              <Sparkles size={14} className="text-signal shrink-0" />
              <span>
                Puedes actualizar el estado de tus tareas asignadas directamente aquí. La asignación oficial la gestiona el líder del área.
              </span>
            </div>
          )}

          {/* Tabla estructurada de tareas (reemplazo directo de Google Sheets) */}
          <div className="surface overflow-hidden">
            {filteredAreaTasks.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted">
                No hay tareas registradas para esta selección.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-panelRaised/40 text-2xs font-hud uppercase tracking-wider text-faint">
                    <tr>
                      <th className="px-4 py-2.5">Estado</th>
                      <th className="px-4 py-2.5">Tarea</th>
                      <th className="px-4 py-2.5">Responsable</th>
                      <th className="px-4 py-2.5">Prioridad</th>
                      <th className="px-4 py-2.5">Plazo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredAreaTasks.map((task) => {
                      const canEditTaskStatus =
                        canManage || task.assigned_to === currentUid || !task.assigned_to;
                      return (
                        <tr
                          key={task.id}
                          className="transition-colors hover:bg-panelRaised/40"
                        >
                          <td className="px-4 py-2.5 align-middle">
                            <select
                              value={task.status}
                              disabled={!canEditTaskStatus}
                              onChange={(e) =>
                                updateTask(task.id, { status: e.target.value as TaskStatus })
                              }
                              className="rounded border border-border bg-base px-2 py-1 text-xs text-ink outline-none focus:border-signal disabled:opacity-60"
                            >
                              {ACTIVE_STATUS_ORDER.map((st) => (
                                <option key={st} value={st}>
                                  {STATUS_LABELS[st]}
                                </option>
                              ))}
                              <option value="completado">Completado</option>
                            </select>
                          </td>
                          <td className="px-4 py-2.5 align-middle">
                            <button
                              type="button"
                              onClick={() => setEditingTask(task)}
                              className={`text-left font-medium hover:text-signal ${
                                task.status === "completado"
                                  ? "line-through text-faint"
                                  : "text-ink"
                              }`}
                            >
                              {task.title}
                            </button>
                            {task.description && (
                              <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                                {task.description}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-2.5 align-middle">
                            {canManage ? (
                              <select
                                value={task.assigned_to || ""}
                                onChange={(e) =>
                                  updateTask(task.id, { assigned_to: e.target.value || null })
                                }
                                className="rounded border border-border bg-base px-2 py-1 text-xs text-ink outline-none focus:border-signal"
                              >
                                <option value="">Sin asignar</option>
                                {membersInArea.map((m) => (
                                  <option key={m.uid} value={m.uid}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <AssigneeBadge assignedTo={task.assigned_to} showLabel />
                            )}
                          </td>
                          <td className="px-4 py-2.5 align-middle">
                            <span className={`font-hud text-xs font-semibold ${PRIORITY_COLOR[task.priority]}`}>
                              {task.priority}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 align-middle font-hud text-xs text-muted">
                            {task.due_date ? formatShortDate(task.due_date) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Editar Horario Semanal y Recuperación de Sábado */}
      {editingMember && (
        <EditMemberScheduleModal
          member={editingMember}
          canManage={canManage}
          onClose={() => setEditingMember(null)}
          onSave={async (updates) => {
            await updateMemberSchedule(editingMember.id, updates.weekly_schedule);
            await updateMemberSaturdayRecovery(
              editingMember.id,
              updates.saturday_recovery,
              updates.pending_recovery_hours
            );
            if (canManage) {
              await updateAreaMember(editingMember.id, {
                specialty: updates.specialty,
                hours_completed: updates.hours_completed,
                hours_target: updates.hours_target,
              });
            }
            setEditingMember(null);
          }}
        />
      )}

      {/* Modal: Agregar Integrante al Área */}
      {showAddMember && (
        <AddMemberModal
          areaId={areaId}
          areaName={area.name}
          onClose={() => setShowAddMember(false)}
          onCreate={async (data) => {
            await createAreaMember(data);
            setShowAddMember(false);
          }}
        />
      )}

      {/* Modal de Tarea completo */}
      {editingTask && (
        <TaskModal task={editingTask} onClose={() => setEditingTask(null)} />
      )}
    </div>
  );
}

function EditMemberScheduleModal({
  member,
  canManage,
  onClose,
  onSave,
}: {
  member: AreaMember;
  canManage: boolean;
  onClose: () => void;
  onSave: (data: {
    specialty: string;
    hours_completed: number;
    hours_target: number;
    pending_recovery_hours: number;
    weekly_schedule: Record<DayKey, DaySchedule>;
    saturday_recovery: SaturdayRecovery;
  }) => Promise<void>;
}) {
  const [specialty, setSpecialty] = useState(member.specialty);
  const [hoursCompleted, setHoursCompleted] = useState(member.hours_completed);
  const [hoursTarget, setHoursTarget] = useState(member.hours_target);
  const [pendingRecovery, setPendingRecovery] = useState(member.pending_recovery_hours);
  const [schedule, setSchedule] = useState<Record<DayKey, DaySchedule>>(() => ({
    ...defaultWeekSchedule(),
    ...member.weekly_schedule,
  }));
  const [satActive, setSatActive] = useState(Boolean(member.saturday_recovery?.active));
  const [satDate, setSatDate] = useState(member.saturday_recovery?.date || "");
  const [satStart, setSatStart] = useState(member.saturday_recovery?.start_time || "09:00");
  const [satEnd, setSatEnd] = useState(member.saturday_recovery?.end_time || "13:00");
  const [satHours, setSatHours] = useState(member.saturday_recovery?.hours || 4);
  const [satReason, setSatReason] = useState(member.saturday_recovery?.reason || "");
  const [satStatus, setSatStatus] = useState<SaturdayRecovery["status"]>(
    member.saturday_recovery?.status || "programado"
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        specialty,
        hours_completed: Number(hoursCompleted) || 0,
        hours_target: Number(hoursTarget) || 360,
        pending_recovery_hours: Number(pendingRecovery) || 0,
        weekly_schedule: schedule,
        saturday_recovery: {
          active: satActive,
          date: satDate,
          start_time: satStart,
          end_time: satEnd,
          hours: satActive ? Number(satHours) || 0 : 0,
          reason: satReason,
          status: satStatus,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface my-auto flex max-h-[90dvh] w-full max-w-2xl flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Horario y Recuperación · {member.name}
            </h2>
            <p className="text-xs text-muted">
              Configura los días habituales y si recupera horas este sábado.
            </p>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-sm btn-icon" aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 overflow-y-auto p-5">
          {/* Recuperación de sábado */}
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CalendarClock size={17} className="text-amber-300" />
                <span className="text-sm font-semibold text-ink">
                  Recuperación de horas día Sábado
                </span>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={satActive}
                  onChange={(e) => setSatActive(e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
                Recupera este sábado
              </label>
            </div>

            {satActive && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="field-label">Fecha sábado</label>
                  <input
                    type="date"
                    value={satDate}
                    onChange={(e) => setSatDate(e.target.value)}
                    className="input h-9 [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="field-label">Inicio</label>
                  <input
                    type="time"
                    value={satStart}
                    onChange={(e) => setSatStart(e.target.value)}
                    className="input h-9 [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="field-label">Término</label>
                  <input
                    type="time"
                    value={satEnd}
                    onChange={(e) => setSatEnd(e.target.value)}
                    className="input h-9 [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="field-label">Horas a recuperar</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={satHours}
                    onChange={(e) => setSatHours(Number(e.target.value))}
                    className="input h-9"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="field-label">Motivo / Evidencia planificada</label>
                  <input
                    value={satReason}
                    onChange={(e) => setSatReason(e.target.value)}
                    placeholder="Ej: Recuperación por prueba universitaria / cierre de planilla"
                    className="input h-9"
                  />
                </div>
                <div>
                  <label className="field-label">Estado</label>
                  <select
                    value={satStatus}
                    onChange={(e) => setSatStatus(e.target.value as SaturdayRecovery["status"])}
                    className="input h-9"
                  >
                    <option value="programado">Programado</option>
                    <option value="confirmado">Confirmado</option>
                    <option value="completado">Completado</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Horario Lunes a Viernes */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-faint font-hud">
              Horario habitual (Lunes a Viernes)
            </h3>
            <div className="space-y-2">
              {DAY_LABELS.filter((d) => d.key !== "sat").map((d) => {
                const row = schedule[d.key];
                return (
                  <div
                    key={d.key}
                    className="grid grid-cols-12 items-center gap-2 rounded-lg border border-border bg-base/40 px-3 py-2"
                  >
                    <label className="col-span-4 flex items-center gap-2 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={row.active}
                        onChange={(e) =>
                          setSchedule({
                            ...schedule,
                            [d.key]: { ...row, active: e.target.checked },
                          })
                        }
                        className="h-3.5 w-3.5 accent-signal"
                      />
                      {d.label}
                    </label>
                    <div className="col-span-3">
                      <input
                        type="time"
                        disabled={!row.active}
                        value={row.start || "09:00"}
                        onChange={(e) =>
                          setSchedule({
                            ...schedule,
                            [d.key]: { ...row, start: e.target.value },
                          })
                        }
                        className="input h-8 text-xs [color-scheme:dark] disabled:opacity-40"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="time"
                        disabled={!row.active}
                        value={row.end || "17:00"}
                        onChange={(e) =>
                          setSchedule({
                            ...schedule,
                            [d.key]: { ...row, end: e.target.value },
                          })
                        }
                        className="input h-8 text-xs [color-scheme:dark] disabled:opacity-40"
                      />
                    </div>
                    <div className="col-span-2">
                      <select
                        disabled={!row.active}
                        value={row.mode}
                        onChange={(e) =>
                          setSchedule({
                            ...schedule,
                            [d.key]: { ...row, mode: e.target.value as DaySchedule["mode"] },
                          })
                        }
                        className="input h-8 px-1.5 text-2xs disabled:opacity-40"
                      >
                        <option value="Remoto">Remoto</option>
                        <option value="Híbrido">Híbrido</option>
                        <option value="Presencial">Presencial</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Horas y especialidad (editable por Líder / Admin) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="field-label">Horas pendientes a recuperar</label>
              <input
                type="number"
                min={0}
                value={pendingRecovery}
                onChange={(e) => setPendingRecovery(Number(e.target.value))}
                className="input h-9"
              />
            </div>
            {canManage && (
              <>
                <div>
                  <label className="field-label">Horas completadas</label>
                  <input
                    type="number"
                    min={0}
                    value={hoursCompleted}
                    onChange={(e) => setHoursCompleted(Number(e.target.value))}
                    className="input h-9"
                  />
                </div>
                <div>
                  <label className="field-label">Meta total (hrs)</label>
                  <input
                    type="number"
                    min={1}
                    value={hoursTarget}
                    onChange={(e) => setHoursTarget(Number(e.target.value))}
                    className="input h-9"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="field-label">Responsabilidad / Especialidad</label>
                  <input
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="input h-9"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              <CheckCircle2 size={14} />
              {saving ? "Guardando..." : "Guardar horario"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddMemberModal({
  areaId,
  areaName,
  onClose,
  onCreate,
}: {
  areaId: string;
  areaName: string;
  onClose: () => void;
  onCreate: (data: Omit<AreaMember, "id">) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [university, setUniversity] = useState("");
  const [hoursTarget, setHoursTarget] = useState(360);
  const [satActive, setSatActive] = useState(false);
  const [satHours, setSatHours] = useState(4);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const uid = `usr_intern_${Date.now().toString(36)}`;
    await onCreate({
      uid,
      name: name.trim(),
      email: email.trim() || `${name.trim().toLowerCase().replace(/\s+/g, ".")}@practica.local`,
      role: "intern",
      area_id: areaId,
      specialty: specialty.trim() || `Operaciones · ${areaName}`,
      university: university.trim(),
      weekly_schedule: defaultWeekSchedule(),
      hours_completed: 0,
      hours_target: Number(hoursTarget) || 360,
      pending_recovery_hours: satActive ? Number(satHours) || 4 : 0,
      saturday_recovery: {
        active: satActive,
        date: "",
        start_time: "09:00",
        end_time: "13:00",
        hours: satActive ? Number(satHours) || 4 : 0,
        reason: satActive ? "Recuperación programada al ingresar" : "",
        status: "programado",
      },
      status: "activo",
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="surface w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-base font-semibold text-ink">Agregar practicante a {areaName}</h2>
          <button onClick={onClose} className="btn btn-ghost btn-sm btn-icon" aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 p-5">
          <div>
            <label className="field-label">Nombre completo</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Catalina Muñoz"
              className="input h-9"
              required
            />
          </div>
          <div>
            <label className="field-label">Correo</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="catalina@practica.local"
              className="input h-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Especialidad</label>
              <input
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="Planillas Excel"
                className="input h-9"
              />
            </div>
            <div>
              <label className="field-label">Institución</label>
              <input
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="Duoc UC / INACAP"
                className="input h-9"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <label className="field-label">Meta horas práctica</label>
              <input
                type="number"
                value={hoursTarget}
                onChange={(e) => setHoursTarget(Number(e.target.value))}
                className="input h-9"
              />
            </div>
            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-base px-3 text-xs text-ink">
              <input
                type="checkbox"
                checked={satActive}
                onChange={(e) => setSatActive(e.target.checked)}
                className="accent-amber-400"
              />
              Recupera este sábado ({satHours}h)
            </label>
          </div>
          {satActive && (
            <div>
              <label className="field-label">Horas a recuperar sábado</label>
              <input
                type="number"
                min={1}
                max={12}
                value={satHours}
                onChange={(e) => setSatHours(Number(e.target.value))}
                className="input h-9"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              <UserCheck size={14} /> Agregar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
