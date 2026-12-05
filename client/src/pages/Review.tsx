import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useWorkOS } from "../store";
import { auth } from "../firebase";
import {
  getWeekDays,
  toLocalDateStr,
  formatWeekLabel,
} from "../constants";
import type { ReviewEntry, ReviewSnapshot, ReviewTaskDecision } from "../types";
import {
  subscribeReview,
  subscribeAllReviews,
  saveReview,
  closeFirestoreReview,
  reopenFirestoreReview,
} from "../services/reviews";
import {
  calculateWeeklyMetrics,
  calculateAreaMetrics,
  identifyCriticalTasks,
} from "../utils/reviewMetrics";
import { ReviewHeader, type ReviewTab } from "./review/ReviewHeader";
import { ReviewTacticalBalance } from "./review/ReviewTacticalBalance";
import { ReviewAreaExecution } from "./review/ReviewAreaExecution";
import { ReviewCriticalTasks } from "./review/ReviewCriticalTasks";
import { ReviewDeepRetro } from "./review/ReviewDeepRetro";
import { ReviewSynthesisDecisions } from "./review/ReviewSynthesisDecisions";
import { ReviewClosing } from "./review/ReviewClosing";
import { ReviewHistory } from "./review/ReviewHistory";

export function Review() {
  const { tasks, areas, sprints, sprint, updateTask, moveTask, addTask } = useWorkOS();

  // Navegación de semanas (0 = actual, -1 = anterior, etc.)
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<ReviewTab>("balance");

  // Días y rangos de la semana
  const weekDays = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const weekStart = useMemo(() => toLocalDateStr(weekDays[0]), [weekDays]);
  const weekEnd = useMemo(() => toLocalDateStr(weekDays[6]), [weekDays]);
  const weekLabel = useMemo(() => formatWeekLabel(weekDays), [weekDays]);
  const todayStr = useMemo(() => toLocalDateStr(new Date()), []);

  // Datos persistidos de la review activa
  const [currentReview, setCurrentReview] = useState<ReviewEntry | null>(null);
  const [allReviews, setAllReviews] = useState<ReviewEntry[]>([]);
  const [loadingReview, setLoadingReview] = useState<boolean>(true);

  // Estados locales editables para auto-guardado suave
  const [score, setScore] = useState<number>(5);
  const [areaReviews, setAreaReviews] = useState<
    Record<
      string,
      {
        answers: Record<string, string>;
        main_win?: string;
        main_blocker?: string;
      }
    >
  >({});
  const [synthesis, setSynthesis] = useState<{
    biggest_progress?: string;
    biggest_blocker?: string;
    time_leak?: string;
    key_decision?: string;
    confirmed_assumption?: string;
    refuted_assumption?: string;
    reusable_learning?: string;
    evidence_task_ids?: string[];
  }>({});
  const [nextWeek, setNextWeek] = useState<{
    maintain?: string;
    eliminate?: string;
    start?: string;
    non_negotiable_priority?: string;
    experiment?: any;
    created_task_ids?: string[];
  }>({});
  const [taskDecisions, setTaskDecisions] = useState<Record<string, ReviewTaskDecision>>({});

  // Auto-guardado
  const [saving, setSaving] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const debounceTimerRef = useRef<any>(null);
  const isInitialLoadRef = useRef<boolean>(true);

  // Sprint coincidente con la semana
  const matchingSprint = useMemo(() => {
    return (
      sprints.find(
        (s) =>
          (s.start_date <= weekEnd && s.end_date >= weekStart) ||
          (weekOffset === 0 && s.status === "activo")
      ) || sprint
    );
  }, [sprints, sprint, weekStart, weekEnd, weekOffset]);

  // 1. Suscripción a la review de la semana seleccionada
  useEffect(() => {
    setLoadingReview(true);
    isInitialLoadRef.current = true;

    const unsubscribe = subscribeReview(
      weekStart,
      (entry) => {
        setCurrentReview(entry);
        if (entry) {
          setScore(typeof entry.score === "number" ? entry.score : 5);
          setAreaReviews(entry.area_reviews || {});
          setSynthesis(
            entry.synthesis || {
              biggest_progress: entry.what_worked || "",
              time_leak: entry.what_didnt || "",
              reusable_learning: entry.what_learned || "",
            }
          );
          setNextWeek(
            entry.next_week || {
              start: entry.what_change || "",
            }
          );
          setTaskDecisions(entry.task_decisions || {});
        } else {
          setScore(5);
          setAreaReviews({});
          setSynthesis({});
          setNextWeek({});
          setTaskDecisions({});
        }
        setLoadingReview(false);
        setTimeout(() => {
          isInitialLoadRef.current = false;
        }, 300);
      },
      (err) => {
        console.error("Error subscribiendo review:", err);
        setLoadingReview(false);
        isInitialLoadRef.current = false;
      }
    );

    return () => unsubscribe();
  }, [weekStart]);

  // 2. Suscripción al historial completo de reviews para la pestaña de Historial
  useEffect(() => {
    const unsubscribe = subscribeAllReviews(
      (list) => {
        setAllReviews(list);
      },
      (err) => {
        console.error("Error subscribiendo all reviews:", err);
      }
    );

    return () => unsubscribe();
  }, []);

  // 3. Cálculos Puros de Métricas Semanales
  const weeklyMetrics = useMemo(() => {
    return calculateWeeklyMetrics(tasks, weekStart, weekEnd, todayStr);
  }, [tasks, weekStart, weekEnd, todayStr]);

  const areaMetrics = useMemo(() => {
    return calculateAreaMetrics(tasks, areas, weekStart, weekEnd, todayStr);
  }, [tasks, areas, weekStart, weekEnd, todayStr]);

  const criticalTasks = useMemo(() => {
    return identifyCriticalTasks(tasks, weekStart, weekEnd, todayStr);
  }, [tasks, weekStart, weekEnd, todayStr]);

  // 4. Lógica de Guardado (Manual o Debounced)
  const triggerSave = useCallback(
    async (overrideStatus?: "draft" | "completed" | "closed") => {
      // Si la review ya está formalmente cerrada y no estamos reabriendo/cerrando, no sobreescribir automáticamente
      if (currentReview?.status === "closed" && !overrideStatus) {
        return;
      }

      setSaving(true);
      setSaveError(null);

      // Mapear resumen por área para el snapshot
      const areaSnapshotMap: Record<string, any> = {};
      areaMetrics.forEach((am) => {
        areaSnapshotMap[am.areaId] = {
          total: am.total,
          done: am.completed,
          pending: am.pending,
          rate: am.rate,
        };
      });

      const snapshot: ReviewSnapshot = {
        total: weeklyMetrics.totalCount,
        done: weeklyMetrics.completedCount,
        pending: weeklyMetrics.pendingCount,
        carried_over_count: weeklyMetrics.carriedOverCount,
        planned_count: weeklyMetrics.plannedCount,
        added_during_week_count: weeklyMetrics.addedCount,
        overdue_count: weeklyMetrics.overdueCount,
        completion_rate: weeklyMetrics.executionRate,
        success_rate: weeklyMetrics.successRate,
        score,
        area_metrics: areaSnapshotMap,
        saved_at: new Date().toISOString(),
      };

      try {
        await saveReview({
          week_start: weekStart,
          week_end: weekEnd,
          status: overrideStatus || currentReview?.status || "draft",
          sprint_id: matchingSprint?.id || null,
          what_worked: synthesis.biggest_progress || "",
          what_didnt: synthesis.time_leak || "",
          what_learned: synthesis.reusable_learning || "",
          what_change: nextWeek.start || "",
          score,
          area_reviews: areaReviews,
          synthesis,
          next_week: nextWeek,
          task_decisions: taskDecisions,
          snapshot,
          user_id: auth.currentUser?.uid,
        });

        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
      } catch (err: any) {
        console.error("Error guardando review:", err);
        setSaveError(err?.message || "Error al persistir review en Firestore");
      } finally {
        setSaving(false);
      }
    },
    [
      weekStart,
      weekEnd,
      currentReview,
      matchingSprint,
      synthesis,
      nextWeek,
      score,
      areaReviews,
      taskDecisions,
      weeklyMetrics,
      areaMetrics,
    ]
  );

  // Auto-guardado con debounce de 1000ms al cambiar cualquier campo
  const scheduleAutoSave = useCallback(() => {
    if (isInitialLoadRef.current) return;
    if (currentReview?.status === "closed") return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      triggerSave();
    }, 1000);
  }, [triggerSave, currentReview]);

  // Handlers para modificar estado y agendar auto-guardado
  const handleChangeAreaReview = (
    areaId: string,
    field: "main_win" | "main_blocker",
    value: string
  ) => {
    setAreaReviews((prev) => {
      const current = prev[areaId] || { answers: {} };
      return {
        ...prev,
        [areaId]: {
          ...current,
          [field]: value,
        },
      };
    });
    scheduleAutoSave();
  };

  const handleChangeAreaAnswer = (
    areaId: string,
    questionId: string,
    answer: string
  ) => {
    setAreaReviews((prev) => {
      const current = prev[areaId] || { answers: {} };
      return {
        ...prev,
        [areaId]: {
          ...current,
          answers: {
            ...current.answers,
            [questionId]: answer,
          },
        },
      };
    });
    scheduleAutoSave();
  };

  const handleChangeSynthesis = (field: string, value: any) => {
    setSynthesis((prev) => ({
      ...prev,
      [field]: value,
    }));
    scheduleAutoSave();
  };

  const handleChangeNextWeek = (field: string, value: any) => {
    setNextWeek((prev) => ({
      ...prev,
      [field]: value,
    }));
    scheduleAutoSave();
  };

  const handleChangeScore = (newScore: number) => {
    setScore(newScore);
    scheduleAutoSave();
  };

  // Triaje de tareas críticas
  const handleRecordTaskDecision = async (taskId: string, decision: ReviewTaskDecision) => {
    const updated = {
      ...taskDecisions,
      [taskId]: decision,
    };
    setTaskDecisions(updated);
    // Guardar inmediatamente
    try {
      await saveReview({
        week_start: weekStart,
        week_end: weekEnd,
        task_decisions: updated,
      });
    } catch (e) {
      console.error("Error guardando decisión de tarea:", e);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    await moveTask(taskId, "completado");
  };

  const handleUpdateTaskItem = async (taskId: string, updates: Partial<any>) => {
    await updateTask(taskId, updates);
  };

  // Convertir una decisión (Mantener, Eliminar, Empezar, Prioridad) en tarea de Firestore
  const handleConvertDecisionToTask = async (
    decisionText: string,
    priority: "P1" | "P2" = "P2"
  ) => {
    const nextWeekDays = getWeekDays(weekOffset + 1);
    const nextMonday = toLocalDateStr(nextWeekDays[0]);

    await addTask({
      title: decisionText,
      due_date: nextMonday,
      priority,
      status: "esta_semana",
    });

    scheduleAutoSave();
  };

  // Cierre y congelado definitivo del review
  const handleCloseReview = async () => {
    const areaSnapshotMap: Record<string, any> = {};
    areaMetrics.forEach((am) => {
      areaSnapshotMap[am.areaId] = {
        total: am.total,
        done: am.completed,
        pending: am.pending,
        rate: am.rate,
      };
    });

    const finalSnapshot: ReviewSnapshot = {
      total: weeklyMetrics.totalCount,
      done: weeklyMetrics.completedCount,
      pending: weeklyMetrics.pendingCount,
      carried_over_count: weeklyMetrics.carriedOverCount,
      planned_count: weeklyMetrics.plannedCount,
      added_during_week_count: weeklyMetrics.addedCount,
      overdue_count: weeklyMetrics.overdueCount,
      completion_rate: weeklyMetrics.executionRate,
      success_rate: weeklyMetrics.successRate,
      score,
      area_metrics: areaSnapshotMap,
      saved_at: new Date().toISOString(),
    };

    // Guardar los datos finales y luego congelar
    await triggerSave("closed");
    await closeFirestoreReview(weekStart, finalSnapshot);
  };

  // Reabrir review cerrada
  const handleReopenReview = async () => {
    await reopenFirestoreReview(weekStart);
  };

  // Seleccionar semana desde el historial
  const handleSelectHistoryWeek = (targetWeekStart: string) => {
    const targetDate = new Date(targetWeekStart + "T00:00:00");
    const today = new Date();
    const diffDays = Math.round(
      (targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    const calculatedOffset = Math.round(diffDays / 7);
    setWeekOffset(calculatedOffset);
    setActiveTab("balance");
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* 1. Header & Navegación */}
      <ReviewHeader
        weekLabel={weekLabel}
        weekOffset={weekOffset}
        onPrevWeek={() => setWeekOffset((o) => o - 1)}
        onNextWeek={() => setWeekOffset((o) => o + 1)}
        onCurrentWeek={() => setWeekOffset(0)}
        reviewStatus={currentReview?.status || "draft"}
        matchingSprint={matchingSprint}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        criticalTasksCount={criticalTasks.length}
        saving={saving}
        savedSuccess={savedSuccess}
        saveError={saveError}
      />

      {/* Contenido según la pestaña activa */}
      {activeTab === "balance" && (
        <ReviewTacticalBalance metrics={weeklyMetrics} areas={areas} />
      )}

      {activeTab === "areas" && (
        <ReviewAreaExecution
          areaMetrics={areaMetrics}
          areaReviews={areaReviews}
          onChangeAreaReview={handleChangeAreaReview}
        />
      )}

      {activeTab === "critical" && (
        <ReviewCriticalTasks
          criticalItems={criticalTasks}
          areas={areas}
          taskDecisions={taskDecisions}
          onRecordDecision={handleRecordTaskDecision}
          onCompleteTask={handleCompleteTask}
          onUpdateTask={handleUpdateTaskItem}
        />
      )}

      {activeTab === "retro" && (
        <ReviewDeepRetro
          areas={areas}
          areaMetrics={areaMetrics}
          weeklyMetrics={weeklyMetrics}
          tasks={tasks}
          areaReviews={areaReviews}
          onChangeAnswer={handleChangeAreaAnswer}
        />
      )}

      {activeTab === "decisions" && (
        <ReviewSynthesisDecisions
          tasks={weeklyMetrics.allScheduledTasks}
          areas={areas}
          synthesis={synthesis}
          nextWeek={nextWeek}
          onChangeSynthesis={handleChangeSynthesis}
          onChangeNextWeek={handleChangeNextWeek}
          onConvertDecisionToTask={handleConvertDecisionToTask}
        />
      )}

      {activeTab === "closing" && (
        <ReviewClosing
          reviewData={{
            status: currentReview?.status || "draft",
            synthesis,
            next_week: nextWeek,
            task_decisions: taskDecisions,
            score,
          }}
          weeklyMetrics={weeklyMetrics}
          areaMetrics={areaMetrics}
          criticalTasks={criticalTasks}
          score={score}
          onChangeScore={handleChangeScore}
          onSaveDraft={() => triggerSave("draft")}
          onCloseReview={handleCloseReview}
          onReopenReview={handleReopenReview}
          saving={saving}
          closedAt={currentReview?.closed_at}
        />
      )}

      {activeTab === "history" && (
        <ReviewHistory
          allReviews={allReviews}
          onSelectReviewWeek={handleSelectHistoryWeek}
        />
      )}
    </div>
  );
}
