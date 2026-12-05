import { USERS } from "../auth";
import { useWorkOS } from "../store";
import type { AssignedTo } from "../types";

interface AssigneeBadgeProps {
  assignedTo?: AssignedTo;
  size?: "sm" | "md";
  showLabel?: boolean;
  className?: string;
}

export function AssigneeBadge({
  assignedTo,
  size = "sm",
  showLabel = false,
  className = "",
}: AssigneeBadgeProps) {
  const { areaMembers } = useWorkOS();
  const circle = size === "sm" ? "h-[18px] min-w-[18px] text-2xs" : "h-6 min-w-[24px] text-xs";

  if (!assignedTo) {
    return (
      <span title="Responsable: sin asignar" className={`inline-flex shrink-0 items-center gap-1.5 text-faint ${className}`}>
        <span aria-hidden="true" className={`inline-flex items-center justify-center rounded-full border border-dashed border-borderLight ${circle}`} />
        {showLabel ? <span className="text-xs">Sin asignar</span> : <span className="sr-only">Sin asignar</span>}
      </span>
    );
  }

  if (assignedTo === "ambos" || assignedTo === "equipo") {
    return (
      <span title="Responsable: Equipo" className={`inline-flex shrink-0 items-center gap-1.5 ${className}`}>
        <span className={`inline-flex items-center justify-center rounded-full bg-purple-500/15 font-semibold text-purple-300 ${circle}`}>
          <span aria-hidden="true">E</span>
          <span className="sr-only">Equipo</span>
        </span>
        {showLabel && <span className="text-xs text-muted">Equipo</span>}
      </span>
    );
  }

  const member = areaMembers.find((m) => m.uid === assignedTo || m.id === assignedTo);
  const knownUser = USERS[assignedTo];
  const displayName = member?.name || knownUser?.name || assignedTo;
  const initials = displayName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const tone =
    member?.role === "leader" || knownUser?.role === "leader"
      ? "bg-blue-500/15 text-blue-400"
      : "bg-emerald-500/15 text-emerald-400";

  return (
    <span title={`Responsable: ${displayName}`} className={`inline-flex shrink-0 items-center gap-1.5 ${className}`}>
      <span className={`inline-flex items-center justify-center rounded-full px-1 font-semibold ${circle} ${tone}`}>
        <span aria-hidden="true">{initials}</span>
        <span className="sr-only">{displayName}</span>
      </span>
      {showLabel && <span className="text-xs text-muted">{displayName}</span>}
    </span>
  );
}
