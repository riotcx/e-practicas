import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  onSnapshot,
  query,
  orderBy,
  type Unsubscribe,
} from "../local/localFirestore";
import { db } from "../firebase";
import type {
  ReviewEntry,
  ReviewSnapshot,
  ReviewStatus,
  ReviewTaskDecision,
  WeeklyExperiment,
} from "../types";

const COLLECTION_NAME = "review_entries";

export interface SaveReviewInput {
  week_start: string;
  week_end: string;
  status?: ReviewStatus;
  sprint_id?: string | null;
  what_worked?: string;
  what_didnt?: string;
  what_learned?: string;
  what_change?: string;
  score?: number;
  area_reviews?: Record<
    string,
    {
      answers: Record<string, string>;
      main_win?: string;
      main_blocker?: string;
    }
  >;
  synthesis?: {
    biggest_progress?: string;
    biggest_blocker?: string;
    time_leak?: string;
    key_decision?: string;
    confirmed_assumption?: string;
    refuted_assumption?: string;
    reusable_learning?: string;
    evidence_task_ids?: string[];
  };
  next_week?: {
    maintain?: string;
    eliminate?: string;
    start?: string;
    non_negotiable_priority?: string;
    experiment?: WeeklyExperiment;
    created_task_ids?: string[];
  };
  task_decisions?: Record<string, ReviewTaskDecision>;
  snapshot?: ReviewSnapshot;
  closed_at?: string | null;
  user_id?: string;
}

function mapDocToReviewEntry(id: string, d: Record<string, any>): ReviewEntry {
  return {
    id,
    week_start: d.week_start ?? id,
    week_end: d.week_end ?? "",
    status: d.status ?? (d.closed_at ? "closed" : "draft"),
    sprint_id: d.sprint_id ?? null,
    what_worked: d.what_worked ?? "",
    what_didnt: d.what_didnt ?? "",
    what_learned: d.what_learned ?? "",
    what_change: d.what_change ?? "",
    score: typeof d.score === "number" ? d.score : undefined,
    area_reviews: d.area_reviews ?? undefined,
    synthesis: d.synthesis ?? undefined,
    next_week: d.next_week ?? undefined,
    task_decisions: d.task_decisions ?? undefined,
    snapshot: d.snapshot ?? undefined,
    created_at: d.created_at ?? undefined,
    updated_at: d.updated_at ?? undefined,
    closed_at: d.closed_at ?? null,
    user_id: d.user_id ?? undefined,
  };
}

/**
 * Suscribe en tiempo real a una entrada de review por su semana (week_start).
 */
export function subscribeReview(
  weekStart: string,
  onUpdate: (entry: ReviewEntry | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const docRef = doc(db, COLLECTION_NAME, weekStart);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onUpdate(null);
        return;
      }
      const entry = mapDocToReviewEntry(snapshot.id, snapshot.data());
      onUpdate(entry);
    },
    (err) => {
      console.error("[Firestore review subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}

/**
 * Suscribe en tiempo real al historial completo de reviews ordenadas cronológicamente.
 */
export function subscribeAllReviews(
  onUpdate: (reviews: ReviewEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTION_NAME), orderBy("week_start", "desc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => mapDocToReviewEntry(d.id, d.data()));
      onUpdate(list);
    },
    (err) => {
      console.error("[Firestore all reviews subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}

/**
 * Obtiene puntualmente una entrada de review por su semana (week_start).
 */
export async function getReview(weekStart: string): Promise<ReviewEntry | null> {
  const docRef = doc(db, COLLECTION_NAME, weekStart);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return mapDocToReviewEntry(snap.id, snap.data());
}

/**
 * Obtiene el historial completo de reviews en una sola consulta.
 */
export async function getAllReviews(): Promise<ReviewEntry[]> {
  const q = query(collection(db, COLLECTION_NAME), orderBy("week_start", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapDocToReviewEntry(d.id, d.data()));
}

/**
 * Guarda o actualiza la entrada de review en Firestore con fusión profunda.
 */
export async function saveReview(input: SaveReviewInput): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, input.week_start);
  const now = new Date().toISOString();

  const payload: Record<string, any> = {
    week_start: input.week_start,
    week_end: input.week_end,
    updated_at: now,
  };

  if (input.status !== undefined) payload.status = input.status;
  if (input.sprint_id !== undefined) payload.sprint_id = input.sprint_id;
  if (input.what_worked !== undefined) payload.what_worked = input.what_worked.trim();
  if (input.what_didnt !== undefined) payload.what_didnt = input.what_didnt.trim();
  if (input.what_learned !== undefined) payload.what_learned = input.what_learned.trim();
  if (input.what_change !== undefined) payload.what_change = input.what_change.trim();
  if (input.score !== undefined) payload.score = input.score;
  if (input.area_reviews !== undefined) payload.area_reviews = input.area_reviews;
  if (input.synthesis !== undefined) payload.synthesis = input.synthesis;
  if (input.next_week !== undefined) payload.next_week = input.next_week;
  if (input.task_decisions !== undefined) payload.task_decisions = input.task_decisions;
  if (input.closed_at !== undefined) payload.closed_at = input.closed_at;
  if (input.user_id !== undefined) payload.user_id = input.user_id;

  if (input.snapshot) {
    payload.snapshot = {
      total: input.snapshot.total,
      done: input.snapshot.done,
      pending: input.snapshot.pending,
      carried_over_count: input.snapshot.carried_over_count,
      focus_seconds: input.snapshot.focus_seconds,
      completion_rate: input.snapshot.completion_rate,
      planned_count: input.snapshot.planned_count,
      added_during_week_count: input.snapshot.added_during_week_count,
      overdue_count: input.snapshot.overdue_count,
      success_rate: input.snapshot.success_rate,
      score: input.snapshot.score,
      area_metrics: input.snapshot.area_metrics,
      saved_at: input.snapshot.saved_at || now,
    };
  }

  // Preservar created_at si el documento no existía
  const existing = await getDoc(docRef);
  if (!existing.exists()) {
    payload.created_at = now;
  }

  await setDoc(docRef, payload, { merge: true });
}

/**
 * Cierra formalmente la retrospectiva semanal congelando su snapshot definitivo.
 */
export async function closeFirestoreReview(
  weekStart: string,
  snapshot: ReviewSnapshot
): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, weekStart);
  const now = new Date().toISOString();

  await setDoc(
    docRef,
    {
      status: "closed",
      closed_at: now,
      updated_at: now,
      snapshot: {
        ...snapshot,
        saved_at: now,
      },
    },
    { merge: true }
  );
}

/**
 * Reabre una retrospectiva cerrada para permitir ajustes excepcionales.
 */
export async function reopenFirestoreReview(weekStart: string): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, weekStart);
  const now = new Date().toISOString();

  await setDoc(
    docRef,
    {
      status: "draft",
      closed_at: null,
      updated_at: now,
    },
    { merge: true }
  );
}
