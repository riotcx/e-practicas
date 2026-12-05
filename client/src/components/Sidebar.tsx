import { useEffect, useState, type ReactNode } from "react";
import {
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  Palette,
  Search,
  Settings,
  Sparkles,
  X,
  Shield,
} from "lucide-react";
import { signOut, switchPracticeRoleByUid } from "../local/localAuth";
import { auth } from "../firebase";
import {
  canAccessAllAreas,
  canManageUsersAndPermissions,
  canViewArea,
  getAllEffectiveUsers,
  getUserByUid,
  PERMISSIONS_EVENT,
  ROLE_META,
} from "../auth";
import { useWorkOS } from "../store";
import type { View } from "../App";
import { DynamicIcon } from "./DynamicIcon";
import { BrandMark } from "./BrandMark";
import { useCustomNavIcons } from "../services/customIcons";

interface SidebarProps {
  view: View;
  onNavigate: (v: View) => void;
  onClose?: () => void;
  currentUserId?: string | null;
  onOpenCommandCenter?: () => void;
  onOpenChangelog?: () => void;
}

function useSectionCompact(key: string, defaultVal = false) {
  const [isCompact, setIsCompact] = useState<boolean>(() => {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val === "true" : defaultVal;
    } catch {
      return defaultVal;
    }
  });

  const toggle = () => {
    setIsCompact((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(key, String(next));
      } catch {}
      return next;
    });
  };

  return [isCompact, toggle] as const;
}

export function Sidebar({
  view,
  onNavigate,
  onClose,
  currentUserId = null,
  onOpenCommandCenter,
  onOpenChangelog,
}: SidebarProps) {
  const { areas, areaMembers, tasks, activeAreaId, setActiveArea } = useWorkOS();
  const { icons: navIcons } = useCustomNavIcons();

  const [, setPermTick] = useState(0);
  useEffect(() => {
    const onPermChange = () => setPermTick((n) => n + 1);
    window.addEventListener(PERMISSIONS_EVENT, onPermChange);
    return () => window.removeEventListener(PERMISSIONS_EVENT, onPermChange);
  }, []);

  const effectiveUsers = getAllEffectiveUsers();
  const currentUserProfile = getUserByUid(currentUserId || auth.currentUser?.uid);
  const isGlobalRole = canAccessAllAreas(currentUserProfile);
  const displayAreas = areas.filter((a) => canViewArea(currentUserProfile, a.id));

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("workos-sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });

  const [execCompact, toggleExecCompact] = useSectionCompact("workos-section-compact-exec", false);
  const [analyticsCompact, toggleAnalyticsCompact] = useSectionCompact("workos-section-compact-analytics", false);
  const [areasCompact, toggleAreasCompact] = useSectionCompact("workos-section-compact-areas", false);
  const [opsCompact, toggleOpsCompact] = useSectionCompact("workos-section-compact-ops", false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("workos-sidebar-collapsed", String(next));
      } catch {}
      return next;
    });
  };

  const link = (v: View) => {
    onNavigate(v);
    if (v !== "area") setActiveArea(null);
  };

  const item = (id: View, label: string, defaultIcon: string) => (
    <NavButton
      key={id}
      active={view === id}
      iconName={navIcons[id] || defaultIcon}
      label={label}
      collapsed={collapsed}
      onClick={() => link(id)}
    />
  );

  const handleRoleSwitch = async (uid: string) => {
    await switchPracticeRoleByUid(uid);
    const target = getUserByUid(uid);
    if (view === "area" && activeAreaId && !canViewArea(target, activeAreaId)) {
      setActiveArea(target?.primaryAreaId || null);
      if (!target?.primaryAreaId) onNavigate("home");
    }
  };

  return (
    <aside
      className={`${
        collapsed ? "w-[min(20rem,85vw)] md:w-14" : "w-[min(20rem,85vw)] md:w-60"
      } flex h-full shrink-0 select-none flex-col border-r border-border bg-rail pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] transition-[width] duration-200 md:pb-0 md:pt-0`}
    >
      {/* Header Marca e-prácticas */}
      <div className={`flex h-14 shrink-0 items-center border-b border-border/70 ${collapsed ? "justify-between px-3 md:justify-center md:px-0" : "justify-between pl-3.5 pr-2"}`}>
        <button
          onClick={() => link("home")}
          className={`min-w-0 rounded-md text-left ${collapsed ? "md:hidden" : ""}`}
          title="e-prácticas · Inicio"
        >
          <BrandMark />
        </button>
        <button
          onClick={toggleCollapsed}
          className="btn btn-ghost btn-sm btn-icon hidden md:inline-flex"
          aria-label={collapsed ? "Expandir barra lateral" : "Compactar barra lateral"}
          title={collapsed ? "Expandir barra lateral" : "Compactar barra lateral"}
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
        </button>
        <button onClick={onClose} aria-label="Cerrar menú" data-modal-close className="btn btn-ghost btn-icon md:hidden">
          <X size={18} />
        </button>
      </div>

      {/* Buscador rápido */}
      <div className={`shrink-0 pt-3 pb-2 ${collapsed ? "px-3 md:px-2" : "px-2.5"}`}>
        <button
          onClick={onOpenCommandCenter}
          aria-label="Buscar en e-prácticas"
          title="Buscar (⌘K / Ctrl+K)"
          className={`flex h-8 w-full items-center gap-2 rounded-lg border border-border bg-panel/70 text-xs text-muted transition-colors hover:border-borderLight hover:text-ink [@media(pointer:coarse)]:h-10 ${
            collapsed ? "justify-start px-2.5 md:justify-center md:px-0" : "px-2.5"
          }`}
        >
          <Search size={13} className="shrink-0 text-faint" />
          <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>Buscar…</span>
          <kbd className={`ml-auto hidden rounded border border-border bg-base px-1 text-[10px] text-faint md:inline ${collapsed ? "md:!hidden" : ""}`}>
            ⌘K
          </kbd>
        </button>
      </div>

      <nav aria-label="Principal" className={`flex flex-1 flex-col gap-4 overflow-y-auto py-2 scrollbar-none ${collapsed ? "px-3 md:px-2" : "px-2.5"}`}>
        <div className="flex flex-col gap-0.5">
          {item(
            "home",
            currentUserProfile?.role === "admin" ? "Torre de Control" : "Mi Jornada",
            currentUserProfile?.role === "admin" ? "Gauge" : "Home"
          )}
          {item("today", "Hoy", "Swords")}
          {item("week", "Semana", "Calendar")}
          {item("tasks", "Tareas", "ListTodo")}
        </div>

        <NavGroup label="Planificación" collapsed={collapsed} isCompact={execCompact} onToggle={toggleExecCompact}>
          {item("goals", "Objetivos", "Target")}
          {item("projects", "Proyectos", "FolderKanban")}
          {item("kanban", "Kanban", "SquareKanban")}
          {item("sprint", "Sprint", "Flag")}
        </NavGroup>

        <NavGroup
          label={isGlobalRole ? "Áreas" : "Mi Área"}
          collapsed={collapsed}
          isCompact={areasCompact}
          onToggle={toggleAreasCompact}
          action={
            <button
              type="button"
              onClick={() => link("settings")}
              aria-label="Personalizar iconos y áreas"
              title="Personalizar iconos y áreas"
              className="rounded p-1 text-faint opacity-0 transition-opacity hover:text-ink focus-visible:opacity-100 group-hover/navgroup:opacity-100"
            >
              <Palette size={12} />
            </button>
          }
        >
          {displayAreas.map((area) => {
            const count = tasks.filter((t) => t.area_id === area.id && t.status !== "completado").length;
            const satCount = areaMembers.filter(
              (m) => m.area_id === area.id && m.saturday_recovery?.active
            ).length;
            const active = view === "area" && activeAreaId === area.id;
            return (
              <button
                key={area.id}
                onClick={() => {
                  setActiveArea(area.id);
                  onNavigate("area");
                }}
                aria-current={active ? "page" : undefined}
                title={`${area.name}${count > 0 ? ` (${count} tareas)` : ""}${satCount > 0 ? ` · ${satCount} rec. sábado` : ""}`}
                className={navClass(active, collapsed)}
              >
                <DynamicIcon icon={area.icon} color={active ? "#818CF8" : area.color} size={15} className="shrink-0" />
                <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>{area.name}</span>
                {satCount > 0 && (
                  <span
                    title={`${satCount} recupera(n) el sábado`}
                    className={`ml-auto rounded border border-warning/30 bg-warning/10 px-1 text-[10px] font-hud text-warning ${collapsed ? "md:hidden" : ""}`}
                  >
                    {satCount}S
                  </span>
                )}
                {count > 0 && (
                  <span className={`font-hud text-2xs text-faint ${satCount > 0 ? "" : "ml-auto"} ${collapsed ? "md:hidden" : ""}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </NavGroup>

        <NavGroup label="Organización" collapsed={collapsed} isCompact={opsCompact} onToggle={toggleOpsCompact}>
          {item("catalog", "Catálogo de Áreas", "LayoutGrid")}
          {(currentUserProfile?.role === "admin" ||
            currentUserProfile?.role === "hr" ||
            currentUserProfile?.role === "leader") &&
            item("org_tree", "Árbol de Habilidades", "Network")}
          {canManageUsersAndPermissions(currentUserProfile) &&
            item("admin_users", "Accesos y Usuarios", "ShieldCheck")}
        </NavGroup>

        <NavGroup label="Análisis" collapsed={collapsed} isCompact={analyticsCompact} onToggle={toggleAnalyticsCompact}>
          {item("analytics", "Indicadores", "BarChart3")}
          {item("review", "Bitácora Semanal", "BookOpen")}
        </NavGroup>
      </nav>

      {/* Selector de Rol de Práctica */}
      {!collapsed && currentUserProfile && (
        <div className="shrink-0 border-t border-border/70 px-3 py-2.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-hud uppercase tracking-wider text-faint">
              <Shield size={11} className="text-indigo" />
              Vista de Rol
            </span>
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-hud ${ROLE_META[currentUserProfile.role].colorClass}`}>
              {ROLE_META[currentUserProfile.role].label}
            </span>
          </div>
          <select
            aria-label="Cambiar usuario y rol de práctica"
            value={currentUserProfile.uid}
            onChange={(e) => handleRoleSwitch(e.target.value)}
            className="w-full rounded-lg border border-border bg-panel px-2 py-1.5 text-xs text-ink outline-none transition-colors hover:border-borderLight focus:border-indigo"
          >
            {effectiveUsers.map((u) => (
              <option key={u.uid} value={u.uid}>
                {u.name} · {ROLE_META[u.role].label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Footer minimalista estilo e-prácticas */}
      <div
        className={`flex shrink-0 flex-col gap-2 border-t border-border/70 p-2.5 ${
          collapsed ? "items-center" : ""
        }`}
      >
        {!collapsed && (
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-danger/25 bg-danger/10 px-3 text-xs font-medium text-danger transition-colors hover:bg-danger/15"
          >
            <LogOut size={13} />
            Cerrar sesión
          </button>
        )}
        <div className={`flex w-full items-center ${collapsed ? "flex-col gap-1" : "justify-between px-1"}`}>
          {!collapsed && (
            <span className="font-hud text-[11px] text-faint">v2.1 · Práctica</span>
          )}
          <div className={`flex items-center gap-0.5 ${collapsed ? "flex-col" : ""}`}>
            <IconAction label="Novedades" onClick={onOpenChangelog}>
              <Sparkles size={13} />
            </IconAction>
            <IconAction label="Configuración" onClick={() => link("settings")} active={view === "settings"}>
              <Settings size={13} />
            </IconAction>
            {collapsed && (
              <IconAction label="Cerrar sesión" onClick={() => signOut(auth)}>
                <LogOut size={13} />
              </IconAction>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

function navClass(active: boolean, collapsed: boolean) {
  return `relative flex h-8 w-full min-w-0 items-center gap-2.5 rounded-lg text-[13px] transition-colors duration-150 [@media(pointer:coarse)]:h-10 ${
    collapsed ? "px-2.5 md:justify-center md:px-0" : "px-2.5"
  } ${
    active
      ? "bg-indigo/15 font-medium text-ink before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-indigo"
      : "text-muted hover:bg-panelRaised/60 hover:text-ink"
  }`;
}

function NavButton({
  active,
  iconName,
  label,
  collapsed,
  onClick,
}: {
  active: boolean;
  iconName: string;
  label: string;
  collapsed: boolean;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} title={label} aria-current={active ? "page" : undefined} className={navClass(active, collapsed)}>
      <DynamicIcon icon={iconName} size={15} strokeWidth={active ? 2 : 1.75} className={`shrink-0 ${active ? "text-indigo" : ""}`} />
      <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>{label}</span>
    </button>
  );
}

function IconAction({
  label,
  onClick,
  active = false,
  children,
}: {
  label: string;
  onClick?: () => void;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`btn btn-ghost btn-sm btn-icon ${active ? "bg-panelRaised text-ink" : ""}`}
    >
      {children}
    </button>
  );
}

function NavGroup({
  label,
  collapsed,
  isCompact,
  onToggle,
  action,
  children,
}: {
  label: string;
  collapsed: boolean;
  isCompact: boolean;
  onToggle: () => void;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="group/navgroup flex flex-col gap-0.5">
      <div className={`flex h-6 items-center [@media(pointer:coarse)]:h-8 ${collapsed ? "md:hidden" : ""}`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!isCompact}
          className="flex h-full min-w-0 flex-1 items-center gap-1 rounded px-2.5 text-[11px] font-medium uppercase tracking-wider text-faint transition-colors hover:text-muted"
        >
          <span className="truncate">{label}</span>
          <ChevronDown size={11} className={`shrink-0 transition-transform ${isCompact ? "-rotate-90" : ""}`} />
        </button>
        {action}
      </div>
      {(!isCompact || collapsed) && children}
    </div>
  );
}
