import { DynamicIcon } from "../components/DynamicIcon";
import { useState, useMemo, type FormEvent } from "react";
import {
  Plus,
  Trash2,
  X,
  Target,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Edit2,
  Check,
  Trophy,
  Layers,
  Calendar,
  ChevronRight,
  ListTodo,
} from "lucide-react";
import { useWorkOS } from "../store";
import { PageHeader } from "../components/ui";
import type { Goal, GoalTimeframe, Objective, ObjectiveStatus, Task } from "../types";
import { checkActiveLimit } from "../utils/activeLimits";

const TIMEFRAME_LABELS: Record<GoalTimeframe, string> = {
  mes: "Mensual",
  año: "Anual",
  largo_plazo: "Largo plazo",
};

/**
 * Determina si un objetivo semanal está cumplido:
 * - Si su estado manual es "completado", o
 * - Si la cantidad de tareas completadas vinculadas alcanza o supera la meta de tareas requeridas.
 */
export function isObjectiveCompleted(obj: Objective, tasks: Task[]): boolean {
  if (obj.status === "completado") return true;
  const linkedTasks = tasks.filter((t) => t.objective_id === obj.id);
  const doneTasks = linkedTasks.filter((t) => t.status === "completado");
  const targetTasks = obj.target_tasks || (obj.target ? parseInt(obj.target, 10) : 0) || 0;
  if (targetTasks > 0 && doneTasks.length >= targetTasks) return true;
  return false;
}

/**
 * Calcula el progreso de una Meta Mensual a partir de sus 4 objetivos semanales (1 por semana del mes).
 */
export function getGoalProgress(goal: Goal, objectives: Objective[], tasks: Task[]) {
  const linkedObjs = objectives.filter((o) => o.goal_id === goal.id);
  const completedObjs = linkedObjs.filter((o) => isObjectiveCompleted(o, tasks));
  const completedCount = completedObjs.length;
  // Cada meta mensual se estructura en 4 semanas / 4 objetivos
  const targetWeeks = 4;
  const pct = Math.min(100, Math.round((completedCount / targetWeeks) * 100));
  const isGoalDone = goal.status === "completado" || completedCount >= targetWeeks;

  return {
    linkedObjs,
    completedObjs,
    completedCount,
    targetWeeks,
    pct,
    isGoalDone,
  };
}

export function Goals() {
  const {
    goals,
    objectives,
    tasks,
    areas,
    addGoal,
    updateGoal,
    deleteGoal,
    addObjective,
    updateObjective,
    deleteObjective,
  } = useWorkOS();

  // Filtro de visualización para metas
  const [goalTab, setGoalTab] = useState<"mes" | "otras" | "todas">("mes");

  // Estado del formulario de creación de META
  const [creatingGoal, setCreatingGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDesc, setGoalDesc] = useState("");
  const [goalAreaId, setGoalAreaId] = useState("");
  const [goalTimeframe, setGoalTimeframe] = useState<GoalTimeframe>("mes");
  const [goalError, setGoalError] = useState<string | null>(null);

  // Estado de EDICIÓN de META
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  // Estado del formulario de creación de OBJETIVO SEMANAL
  const [creatingObj, setCreatingObj] = useState(false);
  const [objTitle, setObjTitle] = useState("");
  const [objDesc, setObjDesc] = useState("");
  const [objAreaId, setObjAreaId] = useState("");
  const [objGoalId, setObjGoalId] = useState("");
  const [objTargetTasks, setObjTargetTasks] = useState<number>(4);
  const [objError, setObjError] = useState<string | null>(null);

  // Estado de EDICIÓN de OBJETIVO
  const [editingObj, setEditingObj] = useState<Objective | null>(null);

  // Diccionarios para búsquedas O(1)
  const areaById = useMemo(
    () => Object.fromEntries(areas.map((a) => [a.id, a])),
    [areas]
  );
  const goalById = useMemo(
    () => Object.fromEntries(goals.map((g) => [g.id, g])),
    [goals]
  );

  // Metas activas (máximo 4)
  const activeGoals = useMemo(
    () => goals.filter((g) => g.status === "activo"),
    [goals]
  );

  // Objetivos activos (máximo 4)
  const activeObjectives = useMemo(
    () => objectives.filter((o) => o.status === "activo"),
    [objectives]
  );

  // Metas filtradas para la vista
  const visibleGoals = useMemo(() => {
    if (goalTab === "mes") return goals.filter((g) => g.timeframe === "mes");
    if (goalTab === "otras") return goals.filter((g) => g.timeframe !== "mes");
    return goals;
  }, [goals, goalTab]);

  // Manejo de creación de META
  const handleCreateGoal = async (e: FormEvent) => {
    e.preventDefault();
    setGoalError(null);

    const title = goalTitle.trim();
    if (!title) {
      setGoalError("El título de la meta es requerido.");
      return;
    }

    const limitCheck = checkActiveLimit(
      goals,
      "activo",
      null,
      4,
      "metas activas"
    );
    if (!limitCheck.allowed) {
      setGoalError(limitCheck.message || "Límite de 4 metas activas alcanzado.");
      return;
    }

    try {
      await addGoal({
        title,
        description: goalDesc.trim(),
        area_id: goalAreaId || null,
        target: "4 objetivos",
        current: "0",
        timeframe: goalTimeframe,
        status: "activo",
      });

      setGoalTitle("");
      setGoalDesc("");
      setGoalAreaId("");
      setGoalTimeframe("mes");
      setCreatingGoal(false);
    } catch (err: any) {
      setGoalError(err?.message || "Error al crear la meta.");
    }
  };

  // Manejo de guardado en edición de META
  const handleSaveEditGoal = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingGoal) return;
    try {
      await updateGoal(editingGoal.id, {
        title: editingGoal.title.trim(),
        description: (editingGoal.description || "").trim(),
        area_id: editingGoal.area_id || null,
        timeframe: editingGoal.timeframe || "mes",
        status: editingGoal.status,
      });
      setEditingGoal(null);
    } catch (err: any) {
      alert("Error al actualizar la meta: " + (err?.message || "Error desconocido"));
    }
  };

  // Manejo de creación de OBJETIVO SEMANAL
  const handleCreateObjective = async (e: FormEvent) => {
    e.preventDefault();
    setObjError(null);

    const title = objTitle.trim();
    if (!title) {
      setObjError("El título del objetivo semanal es requerido.");
      return;
    }
    if (!objAreaId) {
      setObjError("Debes seleccionar un área para el objetivo.");
      return;
    }

    const limitCheck = checkActiveLimit(
      objectives,
      "activo",
      null,
      4,
      "objetivos semanales activos"
    );
    if (!limitCheck.allowed) {
      setObjError(
        limitCheck.message || "Límite de 4 objetivos activos alcanzado."
      );
      return;
    }

    const validTasks = Math.max(1, objTargetTasks || 4);

    try {
      await addObjective({
        title,
        description: objDesc.trim(),
        area_id: objAreaId,
        target: `${validTasks} tareas`,
        current: "0",
        target_tasks: validTasks,
        goal_id: objGoalId || null,
        status: "activo",
      });

      setObjTitle("");
      setObjDesc("");
      setObjAreaId("");
      setObjGoalId("");
      setObjTargetTasks(4);
      setCreatingObj(false);
    } catch (err: any) {
      setObjError(err?.message || "Error al crear el objetivo semanal.");
    }
  };

  // Manejo de guardado en edición de OBJETIVO
  const handleSaveEditObjective = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingObj) return;
    try {
      const validTasks = Math.max(1, editingObj.target_tasks || 4);
      await updateObjective(editingObj.id, {
        title: editingObj.title.trim(),
        description: (editingObj.description || "").trim(),
        area_id: editingObj.area_id,
        goal_id: editingObj.goal_id || null,
        target_tasks: validTasks,
        target: `${validTasks} tareas`,
        status: editingObj.status,
      });
      setEditingObj(null);
    } catch (err: any) {
      alert("Error al actualizar el objetivo: " + (err?.message || "Error desconocido"));
    }
  };

  return (
    <div className="page gap-8">
      <PageHeader
        title="Metas y objetivos"
        description="Cada meta mensual se cumple logrando 4 objetivos semanales, y cada objetivo, completando sus tareas vinculadas."
      />

      {/* ========================================================= */}
      {/* SECCIÓN 1: METAS MENSUALES                                */}
      {/* ========================================================= */}
      <section className="space-y-3.5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-ink flex items-center gap-1.5 section-title">
                <Target size={15} className="text-signal" /> Metas mensuales
              </h2>
              <span
                className={`tag ${activeGoals.length >= 4 ? "border-signal/40 text-signal" : ""}`}
              >
                {activeGoals.length} / 4 activas
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              4 metas máximas por mes. Cada meta se cumple logrando sus 4 objetivos semanales (1/4 por semana).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Selector de Tabs de Meta */}
            <div className="flex rounded-lg bg-base p-0.5 text-xs font-medium">
              <button
                onClick={() => setGoalTab("mes")}
                aria-pressed={goalTab === "mes"}
                className={`h-7 rounded-md px-2.5 transition-colors ${goalTab === "mes" ? "bg-panelRaised text-ink" : "text-muted hover:text-ink"}`}
              >
                Mes ({goals.filter((g) => g.timeframe === "mes").length})
              </button>
              <button
                onClick={() => setGoalTab("otras")}
                aria-pressed={goalTab === "otras"}
                className={`h-7 rounded-md px-2.5 transition-colors ${goalTab === "otras" ? "bg-panelRaised text-ink" : "text-muted hover:text-ink"}`}
              >
                Otras ({goals.filter((g) => g.timeframe !== "mes").length})
              </button>
              <button
                onClick={() => setGoalTab("todas")}
                aria-pressed={goalTab === "todas"}
                className={`h-7 rounded-md px-2.5 transition-colors ${goalTab === "todas" ? "bg-panelRaised text-ink" : "text-muted hover:text-ink"}`}
              >
                Todas ({goals.length})
              </button>
            </div>

            <button
              onClick={() => {
                setCreatingGoal(true);
                setGoalError(null);
              }}
              className="btn btn-primary"
            >
              <Plus size={13} />
              Nueva meta
            </button>
          </div>
        </div>

        {/* Formulario Crear Meta */}
        {creatingGoal && (
          <form
            onSubmit={handleCreateGoal}
            className="bg-panel border border-signal/40 rounded-xl p-4 sm:p-5 space-y-3.5 shadow-xl animate-in slide-in-from-top-2 duration-200"
          >
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="font-hud text-xs text-signal font-semibold flex items-center gap-1.5">
                <Plus size={14} /> Nueva Meta Mensual
              </span>
              <button
                type="button"
                onClick={() => setCreatingGoal(false)}
                className="text-faint hover:text-ink p-1"
              >
                <X size={15} />
              </button>
            </div>

            {goalError && (
              <div className="p-2.5 bg-danger/10 border border-danger/30 rounded-md text-xs text-danger font-medium flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0" />
                <span>{goalError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-2xs font-hud text-muted block mb-1">
                  Título de la meta *
                </label>
                <input
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Ej: 100 seguidores total en Vision Nex mensual"
                  autoFocus
                  className="input sm:text-sm"
                />
              </div>

              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Área vinculada (opcional)
                </label>
                <select
                  value={goalAreaId}
                  onChange={(e) => setGoalAreaId(e.target.value)}
                  className="input"
                >
                  <option value="">Sin área específica</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Horizonte temporal
                </label>
                <select
                  value={goalTimeframe}
                  onChange={(e) =>
                    setGoalTimeframe(e.target.value as GoalTimeframe)
                  }
                  className="input"
                >
                  <option value="mes">Mensual (4 objetivos semanales)</option>
                  <option value="año">Anual</option>
                  <option value="largo_plazo">Largo plazo</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-2xs font-hud text-muted block mb-1">
                  Descripción o criterios de éxito (opcional)
                </label>
                <textarea
                  value={goalDesc}
                  onChange={(e) => setGoalDesc(e.target.value)}
                  placeholder="Detalles sobre cómo se medirá o qué impacto tiene en el negocio..."
                  rows={2}
                  className="input resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setCreatingGoal(false)}
                className="px-3 py-1.5 text-xs text-muted hover:text-ink rounded"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary"
              >
                Crear meta
              </button>
            </div>
          </form>
        )}

        {/* Grid de Metas */}
        {visibleGoals.length === 0 ? (
          <div className="text-center py-8 bg-panel border border-border rounded-xl text-xs text-muted">
            No hay metas en esta categoría. Crea una con el botón "+ NUEVA META".
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {visibleGoals.map((goal) => {
              const area = goal.area_id ? areaById[goal.area_id] : null;
              const { linkedObjs, completedCount, targetWeeks, pct, isGoalDone } =
                getGoalProgress(goal, objectives, tasks);

              return (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  area={area}
                  linkedObjectives={linkedObjs}
                  completedCount={completedCount}
                  targetWeeks={targetWeeks}
                  progressPct={pct}
                  isGoalDone={isGoalDone}
                  onEdit={() => setEditingGoal(goal)}
                  onUpdate={(data) => updateGoal(goal.id, data)}
                  onDelete={() => deleteGoal(goal.id)}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* SECCIÓN 2: OBJETIVOS SEMANALES                            */}
      {/* ========================================================= */}
      <section className="space-y-3.5 pt-2 border-t border-border/70">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-ink flex items-center gap-1.5 section-title">
                <Zap size={15} className="text-amber-400" /> Objetivos semanales
              </h2>
              <span
                className={`tag ${activeObjectives.length >= 4 ? "border-signal/40 text-signal" : ""}`}
              >
                {activeObjectives.length} / 4 activos
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              1 objetivo por semana por meta. Se cumplen automáticamente al completar las tareas requeridas.
            </p>
          </div>

          <button
            onClick={() => {
              setCreatingObj(true);
              setObjError(null);
            }}
            className="flex items-center gap-1 font-hud text-xs px-3 py-1.5 rounded-md bg-amber-500/15 text-amber-400 border border-amber-500/40 hover:bg-amber-500/25 transition-colors self-start sm:self-auto shadow-sm"
          >
            <Plus size={13} />
            Nuevo objetivo
          </button>
        </div>

        {/* Formulario Crear Objetivo Semanal */}
        {creatingObj && (
          <form
            onSubmit={handleCreateObjective}
            className="bg-panel border border-amber-500/40 rounded-xl p-4 sm:p-5 space-y-3.5 shadow-xl animate-in slide-in-from-top-2 duration-200"
          >
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="font-hud text-xs text-amber-400 font-semibold flex items-center gap-1.5">
                <Zap size={14} /> Nuevo Objetivo Semanal
              </span>
              <button
                type="button"
                onClick={() => setCreatingObj(false)}
                className="text-faint hover:text-ink p-1"
              >
                <X size={15} />
              </button>
            </div>

            {objError && (
              <div className="p-2.5 bg-danger/10 border border-danger/30 rounded-md text-xs text-danger font-medium flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0" />
                <span>{objError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-2xs font-hud text-muted block mb-1">
                  Título del objetivo semanal *
                </label>
                <input
                  value={objTitle}
                  onChange={(e) => setObjTitle(e.target.value)}
                  placeholder="Ej: Publicar 10 fotos y videos para Vision Nex"
                  autoFocus
                  className="input sm:text-sm"
                />
              </div>

              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Área responsable * (Requerida)
                </label>
                <select
                  value={objAreaId}
                  onChange={(e) => setObjAreaId(e.target.value)}
                  required
                  className="input"
                >
                  <option value="">Selecciona un área...</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Meta mensual padre (Suma 1/4 al cumplirse)
                </label>
                <select
                  value={objGoalId}
                  onChange={(e) => setObjGoalId(e.target.value)}
                  className="input"
                >
                  <option value="">Sin meta padre (Objetivo suelto)</option>
                  {activeGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title} ({TIMEFRAME_LABELS[g.timeframe]})
                    </option>
                  ))}
                </select>
              </div>

              {/* Selector de Tareas Totales Requeridas */}
              <div className="sm:col-span-2 bg-panelRaised/40 border border-border rounded-lg p-3">
                <label className="text-2xs font-hud text-amber-400 block mb-1.5 font-semibold flex items-center justify-between">
                  <span>Tareas requeridas para cumplir este objetivo:</span>
                  <span className="text-ink font-bold text-xs">{objTargetTasks} tareas</span>
                </label>
                <p className="text-2xs text-faint mb-2">
                  Al completar esta cantidad de tareas vinculadas desde el modal de tareas, el objetivo se marcará automáticamente como cumplido.
                </p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[2, 3, 4, 5, 8, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setObjTargetTasks(num)}
                      className={`px-3 py-1 rounded text-xs font-hud transition-colors ${
                        objTargetTasks === num
                          ? "bg-amber-500 text-onSignal font-semibold"
                          : "bg-panelRaised border border-border text-muted hover:text-ink"
                      }`}
                    >
                      {num} tareas
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={objTargetTasks}
                    onChange={(e) => setObjTargetTasks(parseInt(e.target.value, 10) || 1)}
                    className="input w-20 font-hud text-center"
                    placeholder="Otro..."
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="text-2xs font-hud text-muted block mb-1">
                  Descripción o criterios de validación (opcional)
                </label>
                <textarea
                  value={objDesc}
                  onChange={(e) => setObjDesc(e.target.value)}
                  placeholder="Detalles sobre los entregables esperados esta semana..."
                  rows={2}
                  className="input resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setCreatingObj(false)}
                className="px-3 py-1.5 text-xs text-muted hover:text-ink rounded"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="font-hud text-xs px-4 py-1.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/40 font-semibold hover:bg-amber-500/30 transition-colors"
              >
                Crear objetivo
              </button>
            </div>
          </form>
        )}

        {/* Grid de Objetivos semanales */}
        {objectives.length === 0 ? (
          <div className="text-center py-8 bg-panel border border-border rounded-xl text-xs text-muted">
            No hay objetivos semanales definidos. Crea el primero con el botón "+ NUEVO OBJETIVO".
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {objectives.map((obj) => {
              const area = areaById[obj.area_id];
              const parentGoal = obj.goal_id ? goalById[obj.goal_id] : null;
              const linkedTasks = tasks.filter((t) => t.objective_id === obj.id);
              const doneTasks = linkedTasks.filter((t) => t.status === "completado");
              const requiredTasks = obj.target_tasks || (obj.target ? parseInt(obj.target, 10) : 0) || Math.max(linkedTasks.length, 1);
              const isCompleted = isObjectiveCompleted(obj, tasks);
              const pct = Math.min(100, Math.round((doneTasks.length / requiredTasks) * 100));

              return (
                <ObjectiveCard
                  key={obj.id}
                  objective={obj}
                  area={area}
                  parentGoal={parentGoal}
                  linkedTasks={linkedTasks}
                  doneTasksCount={doneTasks.length}
                  requiredTasksCount={requiredTasks}
                  progressPct={pct}
                  isCompleted={isCompleted}
                  onEdit={() => setEditingObj(obj)}
                  onUpdate={(data) => updateObjective(obj.id, data)}
                  onDelete={() => deleteObjective(obj.id)}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* MODAL DE EDICIÓN DE META                                  */}
      {/* ========================================================= */}
      {editingGoal && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto"
          onClick={() => setEditingGoal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-panel border border-border rounded-xl w-full max-w-md flex flex-col shadow-2xl my-auto animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="font-hud text-xs text-signal font-semibold flex items-center gap-1.5">
                <Edit2 size={13} /> Editar Meta Mensual
              </span>
              <button
                onClick={() => setEditingGoal(null)}
                className="text-faint hover:text-ink p-1"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveEditGoal} className="p-4 flex flex-col gap-3">
              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Título de la meta *
                </label>
                <input
                  value={editingGoal.title}
                  onChange={(e) =>
                    setEditingGoal({ ...editingGoal, title: e.target.value })
                  }
                  required
                  className="input sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-2xs font-hud text-muted block mb-1">
                    Área vinculada
                  </label>
                  <select
                    value={editingGoal.area_id || ""}
                    onChange={(e) =>
                      setEditingGoal({
                        ...editingGoal,
                        area_id: e.target.value || null,
                      })
                    }
                    className="input"
                  >
                    <option value="">Sin área</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-2xs font-hud text-muted block mb-1">
                    Estado
                  </label>
                  <select
                    value={editingGoal.status}
                    onChange={(e) =>
                      setEditingGoal({ ...editingGoal, status: e.target.value })
                    }
                    className="input"
                  >
                    <option value="activo">Activo</option>
                    <option value="completado">Completado</option>
                    <option value="pausado">Pausado</option>
                    <option value="archivado">Archivado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Horizonte temporal
                </label>
                <select
                  value={editingGoal.timeframe}
                  onChange={(e) =>
                    setEditingGoal({
                      ...editingGoal,
                      timeframe: e.target.value as GoalTimeframe,
                    })
                  }
                  className="input"
                >
                  <option value="mes">Mensual (4 objetivos semanales)</option>
                  <option value="año">Anual</option>
                  <option value="largo_plazo">Largo plazo</option>
                </select>
              </div>

              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Descripción
                </label>
                <textarea
                  value={editingGoal.description || ""}
                  onChange={(e) =>
                    setEditingGoal({ ...editingGoal, description: e.target.value })
                  }
                  rows={2}
                  className="input resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border mt-1">
                <button
                  type="button"
                  onClick={() => setEditingGoal(null)}
                  className="px-3 py-1.5 text-xs text-muted hover:text-ink rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL DE EDICIÓN DE OBJETIVO SEMANAL                      */}
      {/* ========================================================= */}
      {editingObj && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto"
          onClick={() => setEditingObj(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-panel border border-border rounded-xl w-full max-w-md flex flex-col shadow-2xl my-auto animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="font-hud text-xs text-amber-400 font-semibold flex items-center gap-1.5">
                <Edit2 size={13} /> Editar Objetivo Semanal
              </span>
              <button
                onClick={() => setEditingObj(null)}
                className="text-faint hover:text-ink p-1"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveEditObjective} className="p-4 flex flex-col gap-3">
              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Título del objetivo *
                </label>
                <input
                  value={editingObj.title}
                  onChange={(e) =>
                    setEditingObj({ ...editingObj, title: e.target.value })
                  }
                  required
                  className="input sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-2xs font-hud text-muted block mb-1">
                    Área responsable *
                  </label>
                  <select
                    value={editingObj.area_id}
                    onChange={(e) =>
                      setEditingObj({ ...editingObj, area_id: e.target.value })
                    }
                    required
                    className="input"
                  >
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-2xs font-hud text-muted block mb-1">
                    Estado
                  </label>
                  <select
                    value={editingObj.status}
                    onChange={(e) =>
                      setEditingObj({
                        ...editingObj,
                        status: e.target.value as ObjectiveStatus,
                      })
                    }
                    className="input"
                  >
                    <option value="activo">Activo</option>
                    <option value="completado">Completado</option>
                    <option value="pausado">Pausado</option>
                    <option value="archivado">Archivado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Meta mensual padre vinculada
                </label>
                <select
                  value={editingObj.goal_id || ""}
                  onChange={(e) =>
                    setEditingObj({
                      ...editingObj,
                      goal_id: e.target.value || null,
                    })
                  }
                  className="input"
                >
                  <option value="">Sin meta padre (Objetivo suelto)</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title} ({TIMEFRAME_LABELS[g.timeframe]})
                    </option>
                  ))}
                </select>
              </div>

              {/* Ajuste de tareas requeridas */}
              <div className="bg-panelRaised/40 border border-border rounded-lg p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-2xs font-hud text-amber-400 font-semibold">
                    Tareas totales requeridas:
                  </label>
                  <span className="font-hud text-xs text-ink font-bold">
                    {editingObj.target_tasks || 4} tareas
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[2, 3, 4, 5, 8, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() =>
                        setEditingObj({ ...editingObj, target_tasks: num })
                      }
                      className={`px-2.5 py-0.5 rounded text-xs font-hud transition-colors ${
                        (editingObj.target_tasks || 4) === num
                          ? "bg-amber-500 text-onSignal font-semibold"
                          : "bg-panelRaised border border-border text-muted hover:text-ink"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editingObj.target_tasks || 4}
                    onChange={(e) =>
                      setEditingObj({
                        ...editingObj,
                        target_tasks: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="input w-16 font-hud text-center ml-auto"
                  />
                </div>
              </div>

              <div>
                <label className="text-2xs font-hud text-muted block mb-1">
                  Descripción
                </label>
                <textarea
                  value={editingObj.description || ""}
                  onChange={(e) =>
                    setEditingObj({ ...editingObj, description: e.target.value })
                  }
                  rows={2}
                  className="input resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border mt-1">
                <button
                  type="button"
                  onClick={() => setEditingObj(null)}
                  className="px-3 py-1.5 text-xs text-muted hover:text-ink rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="font-hud text-xs px-4 py-1.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/40 font-semibold hover:bg-amber-500/30 transition-colors"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// TARJETA DE META MENSUAL (AUTOMATIZADA EN 4 OBJETIVOS SEMANALES)
// =========================================================================
function GoalCard({
  goal,
  area,
  linkedObjectives,
  completedCount,
  targetWeeks,
  progressPct,
  isGoalDone,
  onEdit,
  onUpdate,
  onDelete,
}: {
  goal: Goal;
  area?: any;
  linkedObjectives: Objective[];
  completedCount: number;
  targetWeeks: number;
  progressPct: number;
  isGoalDone: boolean;
  onEdit: () => void;
  onUpdate: (data: Partial<Goal>) => void;
  onDelete: () => void;
}) {
  const handleStatusChange = (newStatus: any) => {
    onUpdate({ status: newStatus });
  };

  return (
    <div className="bg-panel border border-border rounded-xl p-3.5 sm:p-4 hover:border-borderLight transition-all flex flex-col justify-between space-y-3 group shadow-sm">
      <div>
        {/* Top Badges & Acciones */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {area && (
              <span className="inline-flex items-center gap-1 text-2xs font-medium px-2 py-0.5 rounded bg-panelRaised border border-border text-ink truncate max-w-[140px]">
                <DynamicIcon icon={area.icon} color={area.color} size={13} className="shrink-0" />
                <span className="truncate">{area.name}</span>
              </span>
            )}
            <span className="text-2xs font-hud px-2 py-0.5 rounded border border-border/60 bg-panelRaised/40 text-muted">
              {TIMEFRAME_LABELS[goal.timeframe]}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={goal.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className={`text-2xs font-hud px-2 py-0.5 rounded border outline-none bg-panelRaised transition-colors cursor-pointer ${
                goal.status === "activo"
                  ? "text-signal border-signal/40"
                  : goal.status === "completado"
                  ? "text-done border-done/40"
                  : "text-muted border-border"
              }`}
            >
              <option value="activo">Activo</option>
              <option value="completado">Completado</option>
              <option value="pausado">Pausado</option>
              <option value="archivado">Archivado</option>
            </select>

            <button
              onClick={onEdit}
              className="p-1 text-muted hover:text-signal hover:bg-signal/10 rounded transition-colors"
              title="Editar meta"
            >
              <Edit2 size={12} />
            </button>
            <button
              onClick={onDelete}
              className="p-1 text-muted hover:text-danger hover:bg-danger/10 rounded transition-colors"
              title="Eliminar meta"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {/* Título & Descripción */}
        <h3 className="text-xs sm:text-sm font-semibold text-ink leading-snug">
          {goal.title}
        </h3>
        {goal.description && (
          <p className="text-2xs text-muted mt-1 line-clamp-2">
            {goal.description}
          </p>
        )}
      </div>

      {/* Progreso Automático: 4 Objetivos semanales */}
      <div className="space-y-2 pt-2 border-t border-border/50">
        <div className="flex items-center justify-between text-2xs">
          <span className="text-muted font-hud text-2xs font-medium flex items-center gap-1">
            <Target size={11} className="text-signal" />
            Progreso Mensual
          </span>
          <span className="font-hud font-bold text-ink">
            {completedCount} / {targetWeeks}{" "}
            <span className="text-faint font-normal">objetivos ({progressPct}%)</span>
          </span>
        </div>

        {/* Indicador visual segmentado en 4 bloques de semanas */}
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((weekNum) => {
            const isWeekAchieved = completedCount >= weekNum;
            return (
              <div
                key={weekNum}
                className={`h-2 rounded-full transition-all duration-300 ${
                  isWeekAchieved
                    ? "bg-done shadow-sm"
                    : "bg-panelRaised border border-border/60"
                }`}
                title={`Semana ${weekNum}: ${isWeekAchieved ? "Objetivo Cumplido" : "Pendiente"}`}
              />
            );
          })}
        </div>

        {/* Insignia si la meta está 100% cumplida */}
        {isGoalDone && (
          <div className="bg-done/10 border border-done/30 rounded-md px-2.5 py-1 text-2xs font-hud text-done font-semibold flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Trophy size={12} /> ¡Meta Mensual Cumplida!
            </span>
            <span>4/4 ✓</span>
          </div>
        )}

        {/* Desglose de objetivos semanales enlazados */}
        <div className="pt-1">
          {linkedObjectives.length === 0 ? (
            <p className="text-2xs text-faint italic">
              Aún no hay objetivos semanales vinculados a esta meta.
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              <span className="text-2xs font-hud text-faint">
                Objetivos vinculados ({linkedObjectives.length}):
              </span>
              <div className="flex flex-col gap-1 max-h-24 overflow-y-auto pr-0.5 scrollbar-thin">
                {linkedObjectives.map((obj, idx) => (
                  <div
                    key={obj.id}
                    className="flex items-center justify-between text-2xs bg-panelRaised/60 px-2 py-0.5 rounded border border-border/40"
                  >
                    <span className="truncate text-ink max-w-[200px]">
                      S{idx + 1}: {obj.title}
                    </span>
                    <span
                      className={`font-hud font-semibold text-2xs px-1 py-0.1 rounded ${
                        obj.status === "completado"
                          ? "text-done bg-done/10"
                          : "text-amber-400 bg-amber-500/10"
                      }`}
                    >
                      {obj.status === "completado" ? "✓ Cumplido" : "En curso"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer de Tarjeta */}
      <div className="flex items-center justify-between pt-1 border-t border-border/30 text-2xs text-faint">
        <span>Creado: {new Date(goal.created_at).toLocaleDateString("es-ES")}</span>
        <span className="font-hud">{goal.timeframe === "mes" ? "Ciclo 4 semanas" : "Objetivo"}</span>
      </div>
    </div>
  );
}

// =========================================================================
// TARJETA DE OBJETIVO SEMANAL (VINCULADO A TAREAS Y META PADRE)
// =========================================================================
function ObjectiveCard({
  objective,
  area,
  parentGoal,
  linkedTasks,
  doneTasksCount,
  requiredTasksCount,
  progressPct,
  isCompleted,
  onEdit,
  onUpdate,
  onDelete,
}: {
  objective: Objective;
  area?: any;
  parentGoal?: Goal | null;
  linkedTasks: Task[];
  doneTasksCount: number;
  requiredTasksCount: number;
  progressPct: number;
  isCompleted: boolean;
  onEdit: () => void;
  onUpdate: (data: Partial<Objective>) => void;
  onDelete: () => void;
}) {
  const handleStatusChange = (newStatus: ObjectiveStatus) => {
    onUpdate({ status: newStatus });
  };

  return (
    <div className="bg-panel border border-border rounded-xl p-3.5 sm:p-4 hover:border-amber-500/30 transition-all flex flex-col justify-between space-y-3 group shadow-sm">
      <div>
        {/* Top Header & Acciones */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {area ? (
              <span className="inline-flex items-center gap-1 text-2xs font-medium px-2 py-0.5 rounded bg-panelRaised border border-border text-ink truncate max-w-[140px]">
                <DynamicIcon icon={area.icon} color={area.color} size={13} className="shrink-0" />
                <span className="truncate">{area.name}</span>
              </span>
            ) : (
              <span className="text-2xs text-faint font-hud">Sin área</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <select
              value={objective.status}
              onChange={(e) =>
                handleStatusChange(e.target.value as ObjectiveStatus)
              }
              className={`text-2xs font-hud px-2 py-0.5 rounded border outline-none bg-panelRaised transition-colors cursor-pointer ${
                objective.status === "activo"
                  ? "text-amber-400 border-amber-500/40"
                  : objective.status === "completado"
                  ? "text-done border-done/40"
                  : "text-muted border-border"
              }`}
            >
              <option value="activo">Activo</option>
              <option value="completado">Completado</option>
              <option value="pausado">Pausado</option>
              <option value="archivado">Archivado</option>
            </select>

            <button
              onClick={onEdit}
              className="p-1 text-muted hover:text-amber-400 hover:bg-amber-500/10 rounded transition-colors"
              title="Editar objetivo semanal"
            >
              <Edit2 size={12} />
            </button>
            <button
              onClick={onDelete}
              className="p-1 text-muted hover:text-danger hover:bg-danger/10 rounded transition-colors"
              title="Eliminar objetivo semanal"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {/* Vínculo a la Meta Mensual Padre */}
        {parentGoal && (
          <div className="mb-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-2xs font-hud bg-signal/10 border border-signal/25 text-signal max-w-full truncate">
            <span>Meta:</span>
            <span className="font-semibold truncate">
              {parentGoal.title}
            </span>
          </div>
        )}

        {/* Título y Descripción */}
        <h3 className="text-xs sm:text-sm font-semibold text-ink leading-snug">
          {objective.title}
        </h3>
        {objective.description && (
          <p className="text-2xs text-muted mt-1 line-clamp-2">
            {objective.description}
          </p>
        )}
      </div>

      {/* Progreso del Objetivo basado en TAREAS */}
      <div className="space-y-2 pt-2 border-t border-border/50">
        <div className="flex items-center justify-between text-2xs">
          <span className="text-muted font-hud text-2xs font-medium flex items-center gap-1">
            <ListTodo size={11} className="text-amber-400" />
            Progreso de Tareas
          </span>
          <span className="font-hud font-bold text-ink">
            {doneTasksCount} / {requiredTasksCount}{" "}
            <span className="text-faint font-normal">completadas ({progressPct}%)</span>
          </span>
        </div>

        {/* Barra de progreso de tareas */}
        <div className="h-1.5 w-full bg-panelRaised rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              isCompleted ? "bg-done" : "bg-amber-400"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Badge de estado hacia la meta */}
        <div className="flex items-center justify-between text-2xs pt-0.5 font-hud">
          {isCompleted ? (
            <span className="flex items-center gap-1 text-done font-medium bg-done/10 px-2 py-0.5 rounded border border-done/30">
              <Check size={11} className="stroke-[3]" /> Cumplido (+1/4 a la meta)
            </span>
          ) : (
            <span className="text-amber-400 font-medium bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
              Faltan {Math.max(0, requiredTasksCount - doneTasksCount)} tareas para cumplir
            </span>
          )}
          <span className="text-faint">
            {linkedTasks.length} enlazadas
          </span>
        </div>

        {/* Mini preview de tareas vinculadas */}
        {linkedTasks.length > 0 && (
          <div className="pt-1 flex flex-col gap-1 max-h-20 overflow-y-auto pr-0.5 scrollbar-thin">
            {linkedTasks.slice(0, 3).map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-1.5 text-2xs text-faint truncate bg-panelRaised/40 px-1.5 py-0.5 rounded"
              >
                <span className={t.status === "completado" ? "text-done" : "text-faint"}>
                  {t.status === "completado" ? "✓" : "○"}
                </span>
                <span
                  className={`truncate ${
                    t.status === "completado" ? "line-through text-muted" : "text-ink"
                  }`}
                >
                  {t.title}
                </span>
              </div>
            ))}
            {linkedTasks.length > 3 && (
              <span className="text-2xs text-faint font-hud text-right">
                +{linkedTasks.length - 3} tareas más
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-border/30 text-2xs text-faint">
        <span>Creado: {new Date(objective.created_at).toLocaleDateString("es-ES")}</span>
        <span className="font-hud">{requiredTasksCount} tareas req.</span>
      </div>
    </div>
  );
}
