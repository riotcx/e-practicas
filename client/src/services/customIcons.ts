import { useState, useEffect, useCallback } from "react";

export interface NavIconItem {
  id: string;
  label: string;
  defaultIcon: string;
  category: "execution" | "performance" | "ops" | "system";
}

export const NAV_ITEMS_CATALOG: NavIconItem[] = [
  { id: "home", label: "Inicio", defaultIcon: "Home", category: "ops" },
  { id: "today", label: "Hoy", defaultIcon: "Swords", category: "execution" },
  { id: "week", label: "Semana", defaultIcon: "Calendar", category: "execution" },
  { id: "goals", label: "Objetivos", defaultIcon: "Target", category: "execution" },
  { id: "analytics", label: "Analytics", defaultIcon: "BarChart3", category: "performance" },
  { id: "review", label: "Review", defaultIcon: "BookOpen", category: "performance" },
  { id: "kanban", label: "Kanban", defaultIcon: "SquareKanban", category: "ops" },
  { id: "tasks", label: "Tareas", defaultIcon: "ListTodo", category: "ops" },
  { id: "projects", label: "Proyectos", defaultIcon: "FolderKanban", category: "ops" },
  { id: "catalog", label: "Catálogo de Áreas", defaultIcon: "LayoutGrid", category: "ops" },
  { id: "admin_users", label: "Accesos y Usuarios", defaultIcon: "ShieldCheck", category: "ops" },
  { id: "settings", label: "Configuración", defaultIcon: "Settings", category: "system" },
];

export const DEFAULT_NAV_ICONS: Record<string, string> = Object.fromEntries(
  NAV_ITEMS_CATALOG.map((item) => [item.id, item.defaultIcon])
);

const STORAGE_KEY = "workos-custom-nav-icons";
const EVENT_KEY = "workos-nav-icons-changed";

export function getCustomNavIcons(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_NAV_ICONS, ...JSON.parse(raw) };
    }
  } catch {}
  return DEFAULT_NAV_ICONS;
}

export function setCustomNavIcon(key: string, icon: string): void {
  try {
    const current = getCustomNavIcons();
    current[key] = icon;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent(EVENT_KEY, { detail: current }));
  } catch (err) {
    console.error("Error saving custom nav icon:", err);
  }
}

export function resetCustomNavIcons(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(EVENT_KEY, { detail: DEFAULT_NAV_ICONS }));
  } catch (err) {
    console.error("Error resetting custom nav icons:", err);
  }
}

export function useCustomNavIcons() {
  const [icons, setIcons] = useState<Record<string, string>>(() => getCustomNavIcons());

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<Record<string, string>>;
      setIcons(customEvent.detail || getCustomNavIcons());
    };
    window.addEventListener(EVENT_KEY, handler);
    return () => window.removeEventListener(EVENT_KEY, handler);
  }, []);

  const setIcon = useCallback((key: string, icon: string) => {
    setCustomNavIcon(key, icon);
  }, []);

  const resetIcons = useCallback(() => {
    resetCustomNavIcons();
  }, []);

  return {
    icons,
    setIcon,
    resetIcons,
  };
}
