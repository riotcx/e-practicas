import { Menu } from "lucide-react";
import type { View } from "../App";
import { useCustomNavIcons } from "../services/customIcons";
import { DynamicIcon } from "./DynamicIcon";

const MOBILE_ITEMS: { id: View; label: string; defaultIcon: string }[] = [
  { id: "home", label: "Inicio", defaultIcon: "Home" },
  { id: "today", label: "Hoy", defaultIcon: "Swords" },
  { id: "week", label: "Semana", defaultIcon: "Calendar" },
  { id: "tasks", label: "Tareas", defaultIcon: "ListTodo" },
];

const itemClass = "flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-2xs font-medium transition-colors";
const iconClass = "flex h-7 w-12 items-center justify-center rounded-full transition-colors";

export function MobileNav({
  view,
  onNavigate,
  onOpenMenu,
}: {
  view: View;
  onNavigate: (v: View) => void;
  onOpenMenu: () => void;
}) {
  const { icons: navIcons } = useCustomNavIcons();
  const inMenu = !MOBILE_ITEMS.some((item) => item.id === view);

  return (
    <nav aria-label="Navegación móvil" className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-border bg-panel safe-area-bottom md:hidden">
      {MOBILE_ITEMS.map((item) => {
        const active = view === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            aria-current={active ? "page" : undefined}
            className={`${itemClass} ${active ? "text-signal" : "text-muted"}`}
          >
            <span className={`${iconClass} ${active ? "bg-signal/15" : ""}`}>
              <DynamicIcon
                icon={navIcons[item.id] || item.defaultIcon}
                size={18}
                strokeWidth={active ? 2.25 : 1.75}
              />
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
      <button onClick={onOpenMenu} aria-haspopup="dialog" className={`${itemClass} ${inMenu ? "text-signal" : "text-muted"}`}>
        <span className={`${iconClass} ${inMenu ? "bg-signal/15" : ""}`}>
          <Menu size={18} strokeWidth={inMenu ? 2.25 : 1.75} />
        </span>
        <span>Más</span>
      </button>
    </nav>
  );
}
