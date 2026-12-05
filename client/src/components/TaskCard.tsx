import type { ReactNode } from "react";
import { Check, Trash2, Calendar, Target } from "lucide-react";
import type { Area, Task } from "../types";
import { PRIORITY_COLOR } from "../types";
import { AssigneeBadge } from "./AssigneeBadge";
import { QuickDatePicker, formatShortDate } from "./QuickDatePicker";
import { useWorkOS } from "../store";
import { DynamicIcon } from "./DynamicIcon";

interface TaskCardProps {
  task: Task;
  area?: Area;
  draggable?: boolean;
  onClick?: () => void;
  onComplete?: () => void;
  onDelete?: () => void;
  readOnly?: boolean;
  footer?: ReactNode;
}

export function TaskCard({
  task,
  area,
  draggable,
  onClick,
  onComplete,
  onDelete,
  readOnly = false,
  footer,
}: TaskCardProps) {
  const { objectives } = useWorkOS();
  const objective = task.objective_id ? objectives.find((o) => o.id === task.objective_id) : null;
  return (
    <div
      draggable={draggable && !readOnly}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/task-id", task.id);
      }}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) onClick?.();
      }}
      tabIndex={onClick ? 0 : undefined}
      className="group cursor-pointer rounded-lg border border-border bg-panelRaised px-3 py-2.5 transition-colors hover:border-borderLight"
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-sm font-medium leading-snug ${task.status === "completado" ? "text-muted line-through" : "text-ink"}`}>
          {task.title}
        </p>
        {!readOnly && (
          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(pointer:coarse)]:opacity-100">
            {onComplete && task.status !== "completado" && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onComplete();
                }}
                aria-label="Marcar como hecho"
                title="Marcar como hecho"
                className="rounded p-1 text-faint hover:bg-done/10 hover:text-done"
              >
                <Check size={13} />
              </button>
            )}
            {onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                aria-label="Eliminar"
                title="Eliminar"
                className="rounded p-1 text-faint hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        <span className={`tag h-[18px] px-1 ${PRIORITY_COLOR[task.priority]}`}>{task.priority}</span>
        {readOnly ? (
          task.due_date ? (
            <span
              title={
                task.start_date && task.start_date.slice(0, 10) < task.due_date.slice(0, 10)
                  ? `Plazo: ${task.start_date.slice(0, 10)} → ${task.due_date.slice(0, 10)}`
                  : `Vence: ${task.due_date.slice(0, 10)}`
              }
              className="font-hud flex shrink-0 items-center gap-1"
            >
              <Calendar size={11} className="shrink-0 text-faint" />
              <span className="max-w-[120px] truncate">
                {task.start_date && task.start_date.slice(0, 10) < task.due_date.slice(0, 10)
                  ? `${formatShortDate(task.start_date)} → ${formatShortDate(task.due_date)}`
                  : formatShortDate(task.due_date)}
              </span>
            </span>
          ) : null
        ) : (
          <QuickDatePicker taskId={task.id} dueDate={task.due_date} startDate={task.start_date} />
        )}
        {area && (
          <span className="flex min-w-0 items-center gap-1">
            <DynamicIcon icon={area.icon} color={area.color} size={12} className="shrink-0" />
            <span className="max-w-[90px] truncate">{area.name}</span>
          </span>
        )}
        {objective && (
          <span title={`Objetivo semanal: ${objective.title}`} className="flex min-w-0 items-center gap-1 text-signal">
            <Target size={11} className="shrink-0" />
            <span className="max-w-[120px] truncate">{objective.title}</span>
          </span>
        )}
        <AssigneeBadge assignedTo={task.assigned_to} className="ml-auto" />
      </div>
      {footer}
    </div>
  );
}
