import { useState } from "react";
import { Edit2 } from "lucide-react";
import type { Area } from "../types";
import { useWorkOS } from "../store";
import { DynamicIcon } from "./DynamicIcon";
import { IconPickerModal } from "./IconPickerModal";

export interface AreaIconBadgeProps {
  area: Area;
  size?: number;
  interactive?: boolean;
  className?: string;
  badgeSize?: "sm" | "md" | "lg";
}

export function AreaIconBadge({
  area,
  size = 22,
  interactive = true,
  className = "",
  badgeSize = "lg",
}: AreaIconBadgeProps) {
  const { updateArea } = useWorkOS();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [toast, setToast] = useState(false);

  const handleSelect = async (newIcon: string, newColor: string) => {
    try {
      await updateArea(area.id, { icon: newIcon, color: newColor });
      setToast(true);
      setTimeout(() => setToast(false), 2500);
    } catch (err) {
      console.error("Error updating area icon:", err);
    }
  };

  return (
    <>
      <div className={`relative inline-flex items-center group ${className}`}>
        <button
          type="button"
          disabled={!interactive}
          onClick={() => interactive && setPickerOpen(true)}
          title={interactive ? `Personalizar icono de ${area.name}` : area.name}
          className={`relative rounded-xl transition-all select-none ${
            interactive
              ? "cursor-pointer focus:outline-none focus:ring-2 focus:ring-signal/40"
              : "cursor-default"
          }`}
        >
          <DynamicIcon
            icon={area.icon}
            color={area.color}
            size={size}
            badge
            badgeSize={badgeSize}
            glow
          />

          {/* Icono de edición en hover */}
          {interactive && (
            <span
              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-panel border border-border/80 text-muted group-hover:text-signal group-hover:border-signal/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-md scale-75"
              title="Personalizar icono y color"
            >
              <Edit2 size={10} />
            </span>
          )}
        </button>
      </div>

      {interactive && (
        <IconPickerModal
          isOpen={pickerOpen}
          onClose={() => setPickerOpen(false)}
          onSelect={handleSelect}
          currentIcon={area.icon}
          currentColor={area.color}
          title={`Personalizar Icono: ${area.name}`}
          subtitle={`Elige un nuevo icono y color distintivo para el área ${area.name}. Se sincronizará en toda la aplicación.`}
        />
      )}
    </>
  );
}
