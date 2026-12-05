import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  runTransaction,
  type Unsubscribe,
} from "../local/localFirestore";
import { mergeTaskDates, nextCompletedAt } from "../../../shared/planning-rules.mjs";
import { db } from "../firebase";
import type { Priority, Task, TaskStatus } from "../types";

const COLLECTION_NAME = "tasks";

export const VALID_STATUSES: TaskStatus[] = [
  "captura",
  "definido",
  "priorizado",
  "esta_semana",
  "hoy",
  "en_ejecucion",
  "revision",
  "completado",
];

export const VALID_PRIORITIES: Priority[] = ["P1", "P2", "P3"];

const PRIORITY_ORDER: Record<Priority, number> = {
  P1: 0,
  P2: 1,
  P3: 2,
};

/**
 * Ordena tareas en memoria respetando:
 * 1. Prioridad: P1 (0) -> P2 (1) -> P3 (2)
 * 2. Fecha de creación descendente (más recientes primero)
 */
export function sortTasksInMemory(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const pA = PRIORITY_ORDER[a.priority] ?? 1;
    const pB = PRIORITY_ORDER[b.priority] ?? 1;
    if (pA !== pB) return pA - pB;
    return (b.created_at || "").localeCompare(a.created_at || "");
  });
}

/**
 * Suscripción reactiva a la colección `tasks` en Firestore.
 * Aplica el ordenamiento de prioridad y fecha en memoria antes de notificar.
 */
export function subscribeTasks(
  onUpdate: (tasks: Task[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTION_NAME));

  return onSnapshot(
    q,
    (snapshot) => {
      const rawTasks: Task[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title ?? "",
          description: data.description ?? "",
          status: (data.status as TaskStatus) ?? "captura",
          priority: (data.priority as Priority) ?? "P2",
          area_id: data.area_id ?? null,
          project_id: data.project_id ?? null,
          sprint_id: data.sprint_id ?? null,
          start_date: data.start_date ?? null,
          due_date: data.due_date ?? null,
          created_at: data.created_at ?? "",
          completed_at: data.completed_at ?? null,
          assigned_to: data.assigned_to ?? null,
          objective_id: data.objective_id ?? null,
        };
      });

      const sorted = sortTasksInMemory(rawTasks);
      onUpdate(sorted);
    },
    (err) => {
      console.error("[Firestore tasks subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}

/**
 * Crea una nueva tarea en Firestore.
 * Preserva el ID si viene especificado, o autogenera uno nuevo.
 * Lógica de negocio de completed_at:
 * - Si status == 'completado' -> completed_at = ISO string
 * - Si status != 'completado' -> completed_at = null
 */
export async function createFirestoreTask(data: Partial<Task>): Promise<Task> {
  const title = (data.title ?? "").trim();
  if (!title) {
    throw new Error("El título de la tarea es requerido");
  }

  const startDate = data.start_date ? data.start_date.slice(0, 10) : null;
  const dueDate = data.due_date ? data.due_date.slice(0, 10) : null;

  if (startDate && dueDate && startDate > dueDate) {
    throw new Error("La fecha de inicio no puede ser posterior a la fecha de vencimiento");
  }

  // Un valor ausente toma el default; un valor inválido se rechaza en vez de sustituirse en silencio
  if (data.status !== undefined && !VALID_STATUSES.includes(data.status)) {
    throw new Error(`Estado de tarea inválido: ${String(data.status)}`);
  }
  if (data.priority !== undefined && !VALID_PRIORITIES.includes(data.priority)) {
    throw new Error(`Prioridad inválida: ${String(data.priority)}`);
  }
  const finalStatus: TaskStatus = data.status ?? "captura";
  const finalPriority: Priority = data.priority ?? "P2";

  const completed_at =
    finalStatus === "completado"
      ? data.completed_at || new Date().toISOString()
      : null;

  const docRef = data.id
    ? doc(db, COLLECTION_NAME, data.id)
    : doc(collection(db, COLLECTION_NAME));

  const newTask: Task = {
    id: docRef.id,
    title,
    description: data.description ?? "",
    status: finalStatus,
    priority: finalPriority,
    area_id: data.area_id || null,
    project_id: data.project_id || null,
    sprint_id: data.sprint_id || null,
    start_date: startDate,
    due_date: dueDate,
    created_at: data.created_at || new Date().toISOString(),
    completed_at,
    assigned_to: data.assigned_to || null,
    objective_id: data.objective_id || null,
  };

  const firestoreDoc: Record<string, any> = {
    title: newTask.title,
    description: newTask.description,
    status: newTask.status,
    priority: newTask.priority,
    area_id: newTask.area_id,
    project_id: newTask.project_id,
    sprint_id: newTask.sprint_id,
    start_date: newTask.start_date,
    due_date: newTask.due_date,
    created_at: newTask.created_at,
    completed_at: newTask.completed_at,
    assigned_to: newTask.assigned_to,
    objective_id: newTask.objective_id,
  };

  if (data.id) {
    // Con ID explícito la creación no puede sobrescribir una tarea existente
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(docRef);
      if (existing.exists()) throw new Error("Ya existe una tarea con ese ID; no se sobrescribió");
      tx.set(docRef, firestoreDoc);
    });
  } else {
    await setDoc(docRef, firestoreDoc);
  }
  return newTask;
}

/**
 * Actualiza una tarea en Firestore con lógica unificada de completed_at:
 * - Si se cambia status a 'completado' -> completed_at = new Date().toISOString()
 * - Si se cambia status a cualquier otro valor -> completed_at = null
 * - Si no se modifica el status -> completed_at no se altera
 */
export async function updateFirestoreTask(id: string, updates: Partial<Task>): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, id);
  const payload: Record<string, any> = {};

  if (updates.title !== undefined) payload.title = updates.title.trim();
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.priority !== undefined) payload.priority = updates.priority;
  if (updates.area_id !== undefined) payload.area_id = updates.area_id || null;
  if (updates.project_id !== undefined) payload.project_id = updates.project_id || null;
  if (updates.sprint_id !== undefined) payload.sprint_id = updates.sprint_id || null;
  if (updates.start_date !== undefined) payload.start_date = updates.start_date || null;
  if (updates.due_date !== undefined) payload.due_date = updates.due_date || null;
  if (updates.assigned_to !== undefined) payload.assigned_to = updates.assigned_to || null;
  if (updates.objective_id !== undefined) payload.objective_id = updates.objective_id || null;

  if (updates.status !== undefined && !VALID_STATUSES.includes(updates.status)) {
    throw new Error(`Estado de tarea inválido: ${String(updates.status)}`);
  }
  if (updates.priority !== undefined && !VALID_PRIORITIES.includes(updates.priority)) {
    throw new Error(`Prioridad inválida: ${String(updates.priority)}`);
  }

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    if (!snap.exists()) throw new Error("La tarea ya no existe");
    const current = snap.data();
    // Rango final = documento actual + patch (una fecha no mencionada se conserva)
    if (payload.start_date !== undefined || payload.due_date !== undefined) {
      const merged = mergeTaskDates(current, payload);
      if (!merged.check.ok) throw new Error(merged.check.message);
    }
    // completed_at estable: se conserva si ya estaba completada y se limpia al reabrir
    if (updates.status !== undefined) {
      payload.status = updates.status;
      payload.completed_at = nextCompletedAt(current.status, current.completed_at, updates.status, updates.completed_at || new Date().toISOString());
    } else if (updates.completed_at !== undefined) {
      payload.completed_at = updates.completed_at;
    }
    tx.update(docRef, payload);
  });
}

/**
 * Mueve una tarea de estado (drag & drop o botón de acción).
 * Centraliza la lógica de completed_at en un único punto.
 */
export async function moveFirestoreTask(id: string, newStatus: TaskStatus): Promise<void> {
  if (!VALID_STATUSES.includes(newStatus)) throw new Error(`Estado de tarea inválido: ${String(newStatus)}`);
  const docRef = doc(db, COLLECTION_NAME, id);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    if (!snap.exists()) throw new Error("La tarea ya no existe");
    const current = snap.data();
    tx.update(docRef, {
      status: newStatus,
      completed_at: nextCompletedAt(current.status, current.completed_at, newStatus, new Date().toISOString()),
    });
  });
}

/**
 * Elimina una tarea de Firestore por su ID.
 */
export async function deleteFirestoreTask(id: string): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
}
