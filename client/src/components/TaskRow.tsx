import type { ReactNode } from "react";
import { Check, Trash2, Calendar, Play } from "lucide-react";
import type { Area, Project, Task } from "../types";
import { PRIORITY_COLOR } from "../types";
import { AssigneeBadge } from "./AssigneeBadge";
import { DynamicIcon } from "./DynamicIcon";
import { QuickDatePicker, formatShortDate } from "./QuickDatePicker";

interface TaskRowProps {
  task: Task;
  area?: Area;
  project?: Project;
  todayStr: string;
  note?: ReactNode;
  readOnly?: boolean;
  onOpen?: () => void;
  onToggle?: () => void;
  onDelete?: () => void;
}

/** Fila de tarea: título en primer plano, metadatos en una sola línea ordenada y acciones al alcance. */
export function TaskRow({ task, area, project, todayStr, note, readOnly = false, onOpen, onToggle, onDelete }: TaskRowProps) {
  const isCompleted = task.status === "completado";
  const isExecuting = task.status === "en_ejecucion";
  const isOverdue = !isCompleted && !!task.due_date && task.due_date.slice(0, 10) < todayStr;

  return (
    <div className="group relative flex items-start gap-2.5 px-3 py-2 transition-colors hover:bg-panelRaised/50 focus-within:bg-panelRaised/50">
      {onToggle && !readOnly ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={isCompleted ? `Marcar como pendiente: ${task.title}` : `Completar: ${task.title}`}
          aria-pressed={isCompleted}
          className="-m-1.5 flex shrink-0 items-center justify-center p-1.5"
        >
          <span
            className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border transition-colors ${
              isCompleted
                ? "border-done bg-done text-onSignal"
                : "border-borderLight text-transparent hover:border-done hover:text-done"
            }`}
          >
            <Check size={11} strokeWidth={3} />
          </span>
        </button>
      ) : (
        <span
          aria-hidden="true"
          className={`mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${
            isCompleted ? "border-done bg-done text-onSignal" : "border-border text-transparent"
          }`}
        >
          <Check size={11} strokeWidth={3} />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpen}
          className={`block w-full rounded text-left text-sm leading-[18px] after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-signal ${
            isCompleted ? "text-muted line-through" : "font-medium text-ink"
          }`}
        >
          {task.title}
        </button>

        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
          {isExecuting && (
            <span className="flex items-center gap-1 font-medium text-signal">
              <Play size={10} fill="currentColor" />
              En ejecución
            </span>
          )}
          {!isCompleted && (
            <span className={`tag h-[18px] px-1 ${PRIORITY_COLOR[task.priority]}`}>{task.priority}</span>
          )}
          {note && <span className={isOverdue ? "font-medium text-danger" : ""}>{note}</span>}
          {readOnly || isCompleted ? (
            task.due_date && !note ? (
              <span className="font-hud flex items-center gap-1">
                <Calendar size={11} className="text-faint" />
                {formatShortDate(task.due_date)}
              </span>
            ) : null
          ) : (
            <span className="relative z-10">
              <QuickDatePicker taskId={task.id} dueDate={task.due_date} startDate={task.start_date} />
            </span>
          )}
          {area && (
            <span className="flex min-w-0 items-center gap-1">
              <DynamicIcon icon={area.icon} color={area.color} size={12} className="shrink-0" />
              <span className="max-w-[9rem] truncate">{area.name}</span>
            </span>
          )}
          {project && <span className="max-w-[10rem] truncate text-faint">{project.name}</span>}
        </div>
      </div>

      <div className="relative z-10 flex shrink-0 items-center gap-1">
        {onDelete && !readOnly && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Eliminar: ${task.title}`}
            title="Eliminar"
            className="btn btn-ghost btn-sm btn-icon opacity-0 hover:text-danger focus-visible:opacity-100 group-hover:opacity-100 [@media(pointer:coarse)]:hidden"
          >
            <Trash2 size={13} />
          </button>
        )}
        <AssigneeBadge assignedTo={task.assigned_to} />
      </div>
    </div>
  );
}

export function TaskList({ children }: { children: ReactNode }) {
  return <div className="surface divide-y divide-border overflow-visible">{children}</div>;
}
