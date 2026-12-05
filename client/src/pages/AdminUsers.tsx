import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Eye,
  GitBranch,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useWorkOS } from "../store";
import { auth } from "../firebase";
import { switchPracticeRoleByUid } from "../local/localAuth";
import {
  canManageUsersAndPermissions,
  createCustomPracticeUser,
  getAllEffectiveUsers,
  PERMISSIONS_EVENT,
  resetAllPermissionOverrides,
  ROLE_META,
  updateUserPermissionOverride,
  type PracticeUser,
} from "../auth";
import type { DayKey, DaySchedule, UserRole } from "../types";
import { PageHeader } from "../components/ui";
import { DynamicIcon } from "../components/DynamicIcon";

type AdminPanelTab = "users" | "bpmn_roles";

function defaultSchedule(): Record<DayKey, DaySchedule> {
  return {
    mon: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    tue: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    wed: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    thu: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    fri: { active: true, start: "09:00", end: "17:00", mode: "Remoto" },
    sat: { active: false, start: "09:00", end: "13:00", mode: "Remoto" },
  };
}

const ROLE_BPMN_SPECS: Array<{
  role: UserRole;
  title: string;
  actorExample: string;
  scopeSummary: string;
  planningAccess: string;
  areaAccess: string;
  useCases: string[];
  bpmnLaneSteps: string[];
}> = [
  {
    role: "admin",
    title: "1. Administrador General (Fundador / Dirección)",
    actorExample: "Don Moisés",
    scopeSummary: "Control total de las 14 áreas, creación de usuarios, asignación de roles y auditoría ejecutiva multi-tienda.",
    planningAccess: "Completo + Supervisión global de objetivos, sprints y tableros de todas las áreas.",
    areaAccess: "Acceso total automático (14/14 áreas visibles en barra lateral + Panel Accesos y Usuarios).",
    useCases: [
      "CU-ADM-01: Registrar y crear nuevos usuarios asignando rol (Admin, RR.HH., Líder/Gestor, Practicante) y áreas habilitadas.",
      "CU-ADM-02: Simular en vivo ('Probar vista') cualquier rol del ecosistema para validar flujos y aislamiento de permisos.",
      "CU-ADM-03: Consultar el Cerebro Falabella (ProductStock, SellerPriceTemplate y Matriz de Responsables en Drive).",
      "CU-ADM-04: Auditar cumplimiento global de horas, recuperaciones de sábado y conciliación comercial.",
    ],
    bpmnLaneSteps: [
      "Define áreas y permisos por usuario",
      "Supervisa KPIs globales y cortes de tienda",
      "Aprueba discrepancias críticas (Archivo 5 Precios)",
      "Evalúa trazabilidad y cierre de período",
    ],
  },
  {
    role: "hr",
    title: "2. RR.HH. / Sub-administración",
    actorExample: "Camila Rojas",
    scopeSummary: "Supervisión transversal de asistencia e-prácticas, avance de 360 horas, recuperaciones de sábado y bienestar.",
    planningAccess: "Completo (Mi Jornada, Hoy, Semana, Tareas, Objetivos, Proyectos, Kanban, Sprint).",
    areaAccess: "Multi-área configurable por Admin (RR.HH., Bienestar, Falabella, Mercado Libre, Cencosud, Walmart).",
    useCases: [
      "CU-RRHH-01: Conciliar marcajes de jornada (Entrada, Colación, Fin Colación, Salida) contra horas objetivo (360h).",
      "CU-RRHH-02: Consolidar nómina de practicantes que recuperan horas los sábados en todas las áreas.",
      "CU-RRHH-03: Contrastar asistencia con tareas cumplidas y bitácoras semanales sin invadir notas privadas de Bienestar.",
    ],
    bpmnLaneSteps: [
      "Verifica marcaje diario e-prácticas",
      "Valida programación de recuperaciones sábado",
      "Cruza horas registradas vs entregas reales",
      "Emite reporte semanal de cumplimiento",
    ],
  },
  {
    role: "leader",
    title: "3. Líder / Gestor de Área",
    actorExample: "Brandon Burgos (Falabella) · Nicolás Mejías (ML) · Sofía Paredes (TI)",
    scopeSummary: "Gobierna la operación técnica de su área, asigna modelos/tareas, valida planillas en Drive y concilia tiendas.",
    planningAccess: "Completo + Creación y asignación directa de tareas y horarios a los practicantes de su área.",
    areaAccess: "Área principal asignada + Área transversal 'Líderes & Gestores' (Continuidad y Handoff).",
    useCases: [
      "CU-LID-01: Cruzar las 5 fuentes maestras de cada marca en Drive (Responsables, Precios, Fotos, ProductStock, SellerPriceTemplate).",
      "CU-LID-02: Asignar lotes de SKUs y tareas operativas al equipo del área y confirmar recuperaciones de sábado.",
      "CU-LID-03: Auditar cargas masivas en Abizi, Crazy Family y Ofertas Imperdibles (Stock 50 vs 0, ShopSku, Regla del 90 y errores de feed).",
      "CU-LID-04: Mantener documentado el manual operativo y bitácora para continuidad entre generaciones de práctica.",
    ],
    bpmnLaneSteps: [
      "Actualiza fuentes en Drive y asigna modelos",
      "Revisa planillas individuales y fusiona masivos",
      "Ejecuta/verifica carga en las 3 tiendas",
      "Audita ProductStock y SellerPriceTemplate",
    ],
  },
  {
    role: "intern",
    title: "4. Practicante Operativo",
    actorExample: "Matías Silva · Valentina Soto · Lucas Herrera",
    scopeSummary: "Ejecuta la planificación diaria, prepara planillas individuales/masivas de su área y registra evidencia en Drive.",
    planningAccess: "Completo y personalizable (Mi Jornada, Hoy, Semana, Tareas, Objetivos, Proyectos, Kanban, Sprint, Bitácora).",
    areaAccess: "Aislado estrictamente a su área asignada (ej. Falabella). Puede ver el Catálogo de Áreas pero las áreas ajenas muestran bloqueo de seguridad.",
    useCases: [
      "CU-PRAC-01: Marcar los 4 hitos de asistencia en 'Mi Jornada' y gestionar su motor personal de planificación (Hoy, Semana, Kanban, Sprint).",
      "CU-PRAC-02: Consultar en su área asignada (ej. Falabella) sus SKUs en Responsables, paneles de ProductStock y calculadora Regla del 90.",
      "CU-PRAC-03: Actualizar el estado de sus tareas asignadas, subir entregables a Drive y completar su Bitácora Semanal.",
      "CU-PRAC-04: Explorar el Catálogo de Áreas de la organización con bloqueo automático al intentar abrir un área no autorizada.",
    ],
    bpmnLaneSteps: [
      "Marca entrada y revisa tareas en Hoy/Semana",
      "Prepara planillas con Regla del 90 y fotos",
      "Entrega evidencia en Drive y actualiza tarea",
      "Cierra jornada y registra bitácora",
    ],
  },
];

export function AdminUsers() {
  const uid = useId();
  const { areas, createAreaMember } = useWorkOS();
  const [users, setUsers] = useState<PracticeUser[]>(() => getAllEffectiveUsers());
  const [activeTab, setActiveTab] = useState<AdminPanelTab>("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");

  // Formulario para registrar / crear un nuevo usuario desde el panel Admin
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("intern");
  const [newPrimaryArea, setNewPrimaryArea] = useState<string>("falabella");
  const [newSpecialty, setNewSpecialty] = useState("Planillas & Catálogo Seller Center");
  const [newUniversity, setNewUniversity] = useState("Práctica Profesional");
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setUsers(getAllEffectiveUsers());
    window.addEventListener(PERMISSIONS_EVENT, sync);
    return () => window.removeEventListener(PERMISSIONS_EVENT, sync);
  }, []);

  const currentUser = users.find((u) => u.uid === auth.currentUser?.uid) || null;
  const isAdmin = canManageUsersAndPermissions(currentUser);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.roleLabel.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;

    const areaIds =
      newRole === "admin"
        ? areas.map((a) => a.id)
        : newRole === "leader"
        ? Array.from(new Set([newPrimaryArea, "lideres"]))
        : newRole === "hr"
        ? Array.from(new Set([newPrimaryArea, "rrhh", "bienestar"]))
        : [newPrimaryArea];

    const created = createCustomPracticeUser({
      name: newName,
      email: newEmail,
      role: newRole,
      primaryAreaId: newRole === "admin" ? null : newPrimaryArea,
      areaIds,
    });

    // También lo registramos como integrante del área para que aparezca en Equipo & Horarios y Tareas
    if (newPrimaryArea) {
      await createAreaMember({
        uid: created.uid,
        name: created.name,
        email: created.email,
        role: newRole === "admin" ? "leader" : newRole,
        area_id: newPrimaryArea,
        specialty: newSpecialty.trim() || ROLE_META[newRole].label,
        university: newUniversity.trim(),
        weekly_schedule: defaultSchedule(),
        hours_completed: 0,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: {
          active: false,
          date: new Date().toISOString().slice(0, 10),
          start_time: "09:00",
          end_time: "13:00",
          hours: 0,
          reason: "",
          status: "programado",
        },
        status: "activo",
      });
    }

    setUsers(getAllEffectiveUsers());
    setCreatedBanner(
      `Usuario "${created.name}" (${ROLE_META[created.role].label}) creado y vinculado a ${
        areas.find((a) => a.id === newPrimaryArea)?.name || "su área"
      }. Puedes pulsar "Probar vista" para usar su sesión.`
    );
    setNewName("");
    setNewEmail("");
    setShowCreateForm(false);
  };

  if (!isAdmin) {
    return (
      <div className="page">
        <div className="surface mx-auto mt-8 max-w-lg border-danger/30 p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-danger/30 bg-danger/10 text-danger">
            <Lock size={22} />
          </div>
          <h1 className="text-lg font-semibold text-ink">
            Estás simulando la vista de {currentUser?.name} ({currentUser?.roleLabel})
          </h1>
          <p className="mt-2 text-sm text-muted leading-relaxed">
            Como <strong className="text-ink">{currentUser?.roleLabel || "Practicante"}</strong>, esta pantalla está bloqueada.
            Para volver al panel de control total de <strong className="text-ink">Don Moisés (Administrador)</strong> o cambiar a otro rol:
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => switchPracticeRoleByUid("usr_admin_moises")}
              className="btn btn-primary"
            >
              <ShieldCheck size={15} />
              Volver a Admin (Don Moisés)
            </button>
            <button
              type="button"
              onClick={() => switchPracticeRoleByUid("usr_leader_falabella")}
              className="btn btn-secondary"
            >
              Cambiar a Brandon (Gestor Falabella)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const toggleAreaForUser = (user: PracticeUser, areaId: string) => {
    if (user.role === "admin") return;
    const exists = user.areaIds.includes(areaId);
    const nextAreas = exists
      ? user.areaIds.filter((id) => id !== areaId)
      : [...user.areaIds, areaId];
    const nextPrimary =
      user.primaryAreaId && nextAreas.includes(user.primaryAreaId)
        ? user.primaryAreaId
        : nextAreas[0] || null;
    updateUserPermissionOverride(user.uid, {
      areaIds: nextAreas,
      primaryAreaId: nextPrimary,
    });
  };

  const setUserRole = (user: PracticeUser, role: UserRole) => {
    const nextAreas =
      role === "admin"
        ? areas.map((a) => a.id)
        : user.areaIds.length > 0
        ? user.areaIds
        : user.primaryAreaId
        ? [user.primaryAreaId]
        : [];
    updateUserPermissionOverride(user.uid, {
      role,
      areaIds: nextAreas,
    });
  };

  return (
    <div className="page">
      <PageHeader
        title="Panel Administrador · Usuarios, Roles, BPMN y Permisos"
        description="Registra usuarios de cualquier rol, configura qué áreas ven en la barra lateral, prueba todos los roles en tiempo real y consulta el flujo BPMN y casos de uso."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm((prev) => !prev)}
              className="btn btn-primary btn-sm"
            >
              <UserPlus size={13} />
              {showCreateForm ? "Cerrar registro" : "Registrar nuevo usuario"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirm("¿Restablecer todos los permisos, roles y usuarios de prueba por defecto?")) {
                  resetAllPermissionOverrides();
                }
              }}
              className="btn btn-secondary btn-sm"
            >
              <RotateCcw size={13} />
              Restablecer permisos
            </button>
          </div>
        }
      />

      {createdBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-done/35 bg-done/10 px-4 py-3 text-xs text-ink">
          <span>{createdBanner}</span>
          <button
            type="button"
            onClick={() => setCreatedBanner(null)}
            className="font-medium text-muted hover:text-ink"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* FORMULARIO DE REGISTRO / CREACIÓN DE USUARIO MULTI-ROL */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateUser}
          className="surface grid grid-cols-1 gap-3 border-indigo/35 p-4 sm:grid-cols-12"
        >
          <div className="sm:col-span-12 flex items-center justify-between border-b border-border/70 pb-2.5">
            <div className="flex items-center gap-2">
              <UserPlus size={15} className="text-indigo" />
              <h2 className="text-sm font-semibold text-ink">
                Registrar Nuevo Usuario en el Ecosistema e-prácticas
              </h2>
            </div>
            <span className="text-[11px] font-hud text-muted">
              Se habilita inmediatamente en el selector de rol y en su área
            </span>
          </div>

          <div className="sm:col-span-3">
            <label className="field-label">Nombre completo</label>
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ej: Esteban Muñoz"
              className="input h-9"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="field-label">Correo institucional</label>
            <input
              required
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="esteban.munoz@practica.local"
              className="input h-9"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="field-label">Rol del sistema</label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
              className="input h-9"
            >
              <option value="intern">Practicante</option>
              <option value="leader">Líder / Gestor</option>
              <option value="hr">RR.HH. / Sub-admin</option>
              <option value="admin">Administrador</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="field-label">Área principal</label>
            <select
              value={newPrimaryArea}
              onChange={(e) => setNewPrimaryArea(e.target.value)}
              className="input h-9"
              disabled={newRole === "admin"}
            >
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="field-label">Especialidad / Lote</label>
            <input
              value={newSpecialty}
              onChange={(e) => setNewSpecialty(e.target.value)}
              placeholder="Ej: Alpargatas Iberia 15"
              className="input h-9"
            />
          </div>

          <div className="sm:col-span-12 flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="btn btn-ghost btn-sm"
            >
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={14} />
              Crear usuario y habilitar rol
            </button>
          </div>
        </form>
      )}

      {/* Resumen de roles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface p-4">
          <p className="text-[11px] font-hud uppercase tracking-wider text-faint">Total usuarios</p>
          <p className="mt-1 font-hud text-xl font-semibold text-ink">{users.length}</p>
          <p className="mt-0.5 text-xs text-muted">{areas.length} áreas operativas</p>
        </div>
        <div className="surface p-4">
          <p className="text-[11px] font-hud uppercase tracking-wider text-faint">Líderes / Gestores</p>
          <p className="mt-1 font-hud text-xl font-semibold text-indigo">
            {users.filter((u) => u.role === "leader").length}
          </p>
          <p className="mt-0.5 text-xs text-muted">Con gestión de su área y Drive</p>
        </div>
        <div className="surface p-4">
          <p className="text-[11px] font-hud uppercase tracking-wider text-faint">Practicantes</p>
          <p className="mt-1 font-hud text-xl font-semibold text-done">
            {users.filter((u) => u.role === "intern").length}
          </p>
          <p className="mt-0.5 text-xs text-muted">Planificación completa + Área aislada</p>
        </div>
        <div className="surface p-4">
          <p className="text-[11px] font-hud uppercase tracking-wider text-faint">RR.HH. & Admin</p>
          <p className="mt-1 font-hud text-xl font-semibold text-warning">
            {users.filter((u) => u.role === "admin" || u.role === "hr").length}
          </p>
          <p className="mt-0.5 text-xs text-muted">Supervisión institucional</p>
        </div>
      </div>

      {/* Pestañas: Gestión de Usuarios vs Arquitectura BPMN & Casos de Uso (cumple guía 'tabs') */}
      <div className="surface p-1.5">
        <div
          role="tablist"
          aria-label="Secciones del panel de administración"
          className="flex items-center gap-1 overflow-x-auto scrollbar-none"
        >
          {[
            {
              id: "users" as const,
              icon: <Users size={14} />,
              label: "1. Usuarios, Permisos por Área y Simulador de Roles",
              badge: `${users.length} cuentas`,
            },
            {
              id: "bpmn_roles" as const,
              icon: <GitBranch size={14} />,
              label: "2. Arquitectura Teórica: Flujo BPMN, Casos de Uso y Matriz de Roles",
              badge: "4 Roles conectados",
            },
          ].map((t) => {
            const selected = activeTab === t.id;
            return (
              <button
                key={t.id}
                id={`${uid}-admintab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(t.id)}
                className={`relative flex flex-none items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-colors ${
                  selected
                    ? "bg-panelRaised text-ink after:absolute after:inset-x-2 after:bottom-0 after:border-b-[3px] after:border-indigo"
                    : "text-muted hover:bg-panelRaised/50 hover:text-ink"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                <span className="rounded border border-border bg-base px-1.5 py-0.5 text-[10px] font-hud text-muted">
                  {t.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* PESTAÑA 1: GESTIÓN DE USUARIOS Y PERMISOS */}
      <div
        role="tabpanel"
        aria-labelledby={`${uid}-admintab-users`}
        hidden={activeTab !== "users"}
      >
        {activeTab === "users" && (
          <div className="flex flex-col gap-4">
            {/* Filtros */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-sm">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
                />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar usuario por nombre o correo..."
                  className="input h-9 pl-9"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: "Todos" },
                  { id: "admin", label: "Admin" },
                  { id: "hr", label: "RR.HH. / Sub-admin" },
                  { id: "leader", label: "Líderes / Gestores" },
                  { id: "intern", label: "Practicantes" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRoleFilter(f.id as any)}
                    className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                      roleFilter === f.id
                        ? "border-indigo/40 bg-indigo/15 text-ink font-medium"
                        : "border-border bg-panel text-muted hover:text-ink"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tarjetas de gestión de permisos por usuario */}
            <div className="flex flex-col gap-4">
              {filteredUsers.map((u) => {
                const isTargetAdmin = u.role === "admin";
                return (
                  <div key={u.uid} className="surface flex flex-col gap-4 p-4 sm:p-5">
                    <div className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-borderLight bg-panelRaised text-xs font-semibold text-ink">
                          {u.badgeLabel}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-sm font-semibold text-ink">{u.name}</h2>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-hud ${ROLE_META[u.role].colorClass}`}
                            >
                              {ROLE_META[u.role].label}
                            </span>
                          </div>
                          <p className="truncate text-xs text-muted">{u.email}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Rol de ${u.name}`}
                          value={u.role}
                          onChange={(e) => setUserRole(u, e.target.value as UserRole)}
                          className="h-8 rounded-lg border border-border bg-base px-2.5 text-xs text-ink outline-none focus:border-indigo"
                        >
                          <option value="admin">Administrador</option>
                          <option value="hr">RR.HH. / Sub-admin</option>
                          <option value="leader">Líder / Gestor</option>
                          <option value="intern">Practicante</option>
                        </select>

                        {!isTargetAdmin && (
                          <select
                            aria-label={`Área principal de ${u.name}`}
                            value={u.primaryAreaId || ""}
                            onChange={(e) => {
                              const nextPrimary = e.target.value || null;
                              const nextAreas =
                                nextPrimary && !u.areaIds.includes(nextPrimary)
                                  ? [nextPrimary, ...u.areaIds]
                                  : u.areaIds;
                              updateUserPermissionOverride(u.uid, {
                                primaryAreaId: nextPrimary,
                                areaIds: nextAreas,
                              });
                            }}
                            className="h-8 rounded-lg border border-border bg-base px-2.5 text-xs text-ink outline-none focus:border-indigo"
                          >
                            <option value="">Sin área principal</option>
                            {areas.map((a) => (
                              <option key={a.id} value={a.id}>
                                Principal: {a.name}
                              </option>
                            ))}
                          </select>
                        )}

                        <button
                          type="button"
                          onClick={() => switchPracticeRoleByUid(u.uid)}
                          className="btn btn-secondary btn-sm"
                          title="Cambiar sesión temporalmente a este usuario para verificar su vista"
                        >
                          <Eye size={13} />
                          Probar vista
                        </button>
                      </div>
                    </div>

                    {/* Matriz de áreas permitidas en barra lateral y navegación */}
                    <div>
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                          {isTargetAdmin ? (
                            <>
                              <ShieldCheck size={14} className="text-warning" />
                              Acceso total automático a todas las áreas ({areas.length}/{areas.length})
                            </>
                          ) : (
                            <>
                              <Shield size={14} className="text-indigo" />
                              Áreas visibles en su barra lateral y con acceso habilitado ({u.areaIds.length}/{areas.length})
                            </>
                          )}
                        </span>

                        {!isTargetAdmin && (
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() =>
                                updateUserPermissionOverride(u.uid, {
                                  areaIds: u.primaryAreaId ? [u.primaryAreaId] : [],
                                })
                              }
                              className="rounded border border-border bg-base px-2 py-0.5 text-muted hover:text-ink"
                            >
                              Solo principal
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateUserPermissionOverride(u.uid, {
                                  areaIds: areas.map((a) => a.id),
                                })
                              }
                              className="rounded border border-border bg-base px-2 py-0.5 text-muted hover:text-ink"
                            >
                              Todas
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateUserPermissionOverride(u.uid, {
                                  areaIds: [],
                                  primaryAreaId: null,
                                })
                              }
                              className="rounded border border-border bg-base px-2 py-0.5 text-muted hover:text-danger"
                            >
                              Ninguna
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {areas.map((area) => {
                          const enabled = isTargetAdmin || u.areaIds.includes(area.id);
                          const isPrimary = u.primaryAreaId === area.id;
                          return (
                            <button
                              key={area.id}
                              type="button"
                              disabled={isTargetAdmin}
                              onClick={() => toggleAreaForUser(u, area.id)}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                                enabled
                                  ? "border-indigo/40 bg-indigo/10 text-ink"
                                  : "border-border bg-base/40 text-faint hover:border-borderLight hover:text-muted"
                              } ${isTargetAdmin ? "cursor-default opacity-80" : "cursor-pointer"}`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <DynamicIcon
                                  icon={area.icon}
                                  color={area.color}
                                  size={14}
                                  className="shrink-0"
                                />
                                <span className="truncate font-medium">
                                  {area.name}
                                  {isPrimary ? " ★" : ""}
                                </span>
                              </span>
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  enabled
                                    ? "border-indigo bg-indigo text-white"
                                    : "border-border bg-panel"
                                }`}
                              >
                                {enabled && <Check size={11} />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredUsers.length === 0 && (
                <div className="surface flex flex-col items-center gap-2 p-8 text-center">
                  <Users size={20} className="text-faint" />
                  <p className="text-sm text-muted">No se encontraron usuarios con ese filtro.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* PESTAÑA 2: ARQUITECTURA TEÓRICA BPMN, CASOS DE USO Y MATRIZ DE ROLES */}
      <div
        role="tabpanel"
        aria-labelledby={`${uid}-admintab-bpmn_roles`}
        hidden={activeTab !== "bpmn_roles"}
      >
        {activeTab === "bpmn_roles" && (
          <div className="flex flex-col gap-5">
            {/* Diagrama de Carriles BPMN (Swimlanes) */}
            <div className="surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-hud uppercase tracking-wider text-indigo">
                    Modelo de Procesos de Negocio (BPMN 2.0 · Swimlanes)
                  </span>
                  <h2 className="mt-1 text-base font-semibold text-ink">
                    Flujo Conectado Multi-Rol: De las 5 Fuentes en Drive a la Publicación y Auditoría en Falabella
                  </h2>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {ROLE_BPMN_SPECS.map((spec) => (
                  <div
                    key={spec.role}
                    className="rounded-xl border border-border bg-base/50 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-hud font-semibold ${ROLE_META[spec.role].colorClass}`}
                        >
                          {ROLE_META[spec.role].label}
                        </span>
                        <span className="text-xs font-semibold text-ink">{spec.title}</span>
                      </div>
                      <span className="text-[11px] font-hud text-muted">
                        Referencia: {spec.actorExample}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
                      {spec.bpmnLaneSteps.map((step, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-border bg-panel px-3 py-2 text-xs text-ink"
                        >
                          <span className="block font-hud text-[10px] text-faint">
                            Fase {idx + 1}
                          </span>
                          <span className="mt-0.5 block font-medium">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Casos de Uso y Matriz de Permisos por Rol */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {ROLE_BPMN_SPECS.map((spec) => (
                <div key={spec.role} className="surface flex flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink">{spec.title}</h3>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-hud ${ROLE_META[spec.role].colorClass}`}
                      >
                        {ROLE_META[spec.role].label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">{spec.scopeSummary}</p>

                    <div className="mt-3 space-y-1.5 rounded-lg border border-border bg-base/40 p-2.5 text-xs">
                      <div>
                        <strong className="text-ink">Motor de Planificación:</strong>{" "}
                        <span className="text-muted">{spec.planningAccess}</span>
                      </div>
                      <div>
                        <strong className="text-ink">Visibilidad de Áreas:</strong>{" "}
                        <span className="text-muted">{spec.areaAccess}</span>
                      </div>
                    </div>

                    <div className="mt-3">
                      <p className="text-[11px] font-hud uppercase tracking-wider text-faint">
                        Casos de Uso Conectados
                      </p>
                      <ul className="mt-1.5 space-y-1.5 text-xs text-ink">
                        {spec.useCases.map((uc) => (
                          <li
                            key={uc}
                            className="rounded-lg border border-border/70 bg-base/30 px-2.5 py-1.5 leading-snug"
                          >
                            {uc}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
