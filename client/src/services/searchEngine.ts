import type { Area, Task, Project, Goal } from "../types";
import { auth } from "../firebase";
import { canManageUsersAndPermissions, canViewArea, getUserByUid } from "../auth";

export type SearchCategory =
  | "navigation"
  | "tasks"
  | "company"
  | "manuals"
  | "actions";

export interface SearchItem {
  id: string;
  title: string;
  subtitle?: string;
  category: SearchCategory;
  icon: string;
  color?: string;
  badge?: string;
  badgeColor?: string;
  keywords?: string[];
  onSelect: () => void;
}

export interface BuildSearchIndexParams {
  areas: Area[];
  tasks: Task[];
  projects: Project[];
  goals: Goal[];
  onNavigate: (view: string, subview?: string, areaId?: string) => void;
  onOpenTaskModal?: (taskId?: string) => void;
  onOpenManualModal?: (manualId: string) => void;
  onToggleTheme?: () => void;
}

export function buildSearchIndex({
  areas,
  tasks,
  projects,
  goals,
  onNavigate,
  onOpenTaskModal,
  onToggleTheme,
}: BuildSearchIndexParams): SearchItem[] {
  const currentProfile = getUserByUid(auth.currentUser?.uid);
  const items: SearchItem[] = [];

  const mainViews: Array<{
    id: string;
    title: string;
    subtitle: string;
    icon: string;
    view: string;
    keywords: string[];
  }> = [
    { id: "nav-home", title: "Inicio", subtitle: "Resumen general, sábados y foco de hoy", icon: "Home", view: "home", keywords: ["inicio", "home", "resumen"] },
    { id: "nav-today", title: "Hoy (Tablero de Ejecución)", subtitle: "Foco diario y tareas activas", icon: "Swords", view: "today", keywords: ["hoy", "today", "foco", "diario"] },
    { id: "nav-week", title: "Semana (Planificación)", subtitle: "Matriz semanal de sprints y tareas", icon: "Calendar", view: "week", keywords: ["semana", "week", "plan", "calendario"] },
    { id: "nav-kanban", title: "Kanban Board", subtitle: "Tablero ágil por columnas de estado", icon: "SquareKanban", view: "kanban", keywords: ["kanban", "tablero", "tareas", "sprint"] },
    { id: "nav-tasks", title: "Lista de Tareas", subtitle: "Centro de gestión de tareas operacionales", icon: "ListTodo", view: "tasks", keywords: ["tareas", "tasks", "lista", "pendientes"] },
    { id: "nav-catalog", title: "Catálogo de Áreas", subtitle: "Todas las áreas de práctica y programas", icon: "LayoutGrid", view: "catalog", keywords: ["catalogo", "areas", "programas", "equipos"] },
    ...(canManageUsersAndPermissions(currentProfile)
      ? [{ id: "nav-admin-users", title: "Accesos y Usuarios", subtitle: "Panel Admin para gestionar áreas visibles por usuario", icon: "ShieldCheck", view: "admin_users", keywords: ["admin", "accesos", "usuarios", "permisos", "sidebar"] }]
      : []),
    { id: "nav-projects", title: "Proyectos", subtitle: "Iniciativas y entregables por área", icon: "FolderKanban", view: "projects", keywords: ["proyectos", "projects", "iniciativas"] },
    { id: "nav-goals", title: "Metas & Objetivos", subtitle: "Objetivos mensuales y semanales", icon: "Target", view: "goals", keywords: ["metas", "goals", "objetivos"] },
    { id: "nav-sprint", title: "Sprint", subtitle: "Seguimiento del sprint semanal activo", icon: "Flag", view: "sprint", keywords: ["sprint", "semana", "ciclo"] },
    { id: "nav-analytics", title: "Analytics", subtitle: "Métricas de rendimiento y tasas de completitud", icon: "BarChart3", view: "analytics", keywords: ["analytics", "metricas", "kpi"] },
    { id: "nav-review", title: "Review Semanal", subtitle: "Bitácora, balance y cierre semanal", icon: "BookOpen", view: "review", keywords: ["review", "bitacora", "semanal", "retro"] },
    { id: "nav-settings", title: "Configuración", subtitle: "Personalización de iconos, temas y respaldo local", icon: "Settings", view: "settings", keywords: ["configuracion", "settings", "ajustes"] },
  ];

  for (const v of mainViews) {
    items.push({
      id: v.id,
      title: v.title,
      subtitle: v.subtitle,
      category: "navigation",
      icon: v.icon,
      color: "#6366F1",
      badge: "VISTA",
      keywords: v.keywords,
      onSelect: () => onNavigate(v.view),
    });
  }

  for (const area of areas) {
    if (!canViewArea(currentProfile, area.id)) continue;
    items.push({
      id: `area-${area.id}`,
      title: area.name,
      subtitle: "Operación del área, horarios de equipo, sábados y tareas",
      category: "navigation",
      icon: area.icon || "Building2",
      color: area.color || "#5AC8FA",
      badge: "ÁREA",
      keywords: [area.name.toLowerCase(), area.area_type, "area", "horarios", "sabado"],
      onSelect: () => onNavigate("area", undefined, area.id),
    });
  }

  for (const t of tasks.slice(0, 50)) {
    const areaName = areas.find((a) => a.id === t.area_id)?.name || "General";
    items.push({
      id: `task-${t.id}`,
      title: t.title,
      subtitle: `${areaName} · ${t.status?.toUpperCase() || "PENDIENTE"} ${t.due_date ? `· Vence: ${t.due_date}` : ""}`,
      category: "tasks",
      icon: t.priority === "P1" ? "Flame" : "Pin",
      color: t.priority === "P1" ? "#E5484D" : "#5AC8FA",
      badge: t.priority || "P2",
      badgeColor: t.priority === "P1" ? "#E5484D" : "#5AC8FA",
      keywords: [t.title.toLowerCase(), t.priority || "p2", t.status || "pendiente", areaName.toLowerCase()],
      onSelect: () => {
        if (onOpenTaskModal) onOpenTaskModal(t.id);
        else onNavigate("tasks");
      },
    });
  }

  for (const p of projects) {
    items.push({
      id: `proj-${p.id}`,
      title: p.name,
      subtitle: `Proyecto · Estado: ${p.status?.toUpperCase() || "ACTIVO"}`,
      category: "company",
      icon: "Rocket",
      color: "#2563EB",
      badge: "PROYECTO",
      keywords: [p.name.toLowerCase(), "proyecto", p.status || "activo"],
      onSelect: () => onNavigate("projects"),
    });
  }

  for (const g of goals) {
    items.push({
      id: `goal-${g.id}`,
      title: g.title,
      subtitle: `Meta ${g.timeframe || "mes"} · Estado: ${g.status || "activo"}`,
      category: "company",
      icon: "Target",
      color: "#3DDC97",
      badge: "META",
      keywords: [g.title.toLowerCase(), "meta", "objetivo", g.timeframe || "mes"],
      onSelect: () => onNavigate("goals"),
    });
  }

  items.push({
    id: "action-new-task",
    title: "+ Crear Nueva Tarea",
    subtitle: "Añadir una tarea al backlog o sprint activo",
    category: "actions",
    icon: "Zap",
    color: "#5AC8FA",
    badge: "ACCIÓN",
    keywords: ["crear", "nueva", "tarea", "add", "task"],
    onSelect: () => {
      if (onOpenTaskModal) onOpenTaskModal();
      else onNavigate("tasks");
    },
  });

  if (onToggleTheme) {
    items.push({
      id: "action-toggle-theme",
      title: "Alternar Tema Visual (Dark / Light)",
      subtitle: "Cambiar entre paleta oscura y clara",
      category: "actions",
      icon: "Sun",
      color: "#B58AF5",
      badge: "ACCIÓN",
      keywords: ["tema", "dark", "light", "oscuro", "claro", "apariencia"],
      onSelect: onToggleTheme,
    });
  }

  return items;
}

export function filterSearchItems(items: SearchItem[], query: string): SearchItem[] {
  const q = query.toLowerCase().trim();
  if (!q) return items.slice(0, 40);

  const tokens = q.split(/\s+/).filter(Boolean);

  const scored = items.map((item) => {
    let score = 0;
    const titleLower = item.title.toLowerCase();
    const subLower = (item.subtitle || "").toLowerCase();
    const keywords = (item.keywords || []).join(" ").toLowerCase();

    if (titleLower.startsWith(q)) score += 100;
    else if (titleLower.includes(q)) score += 50;

    for (const token of tokens) {
      if (titleLower.includes(token)) score += 20;
      if (subLower.includes(token)) score += 10;
      if (keywords.includes(token)) score += 15;
    }

    if (item.category === "actions") score += 5;
    if (item.badge === "P1") score += 15;

    return { item, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.item)
    .slice(0, 35);
}
