import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  getDocs,
  writeBatch,
  type Unsubscribe,
} from "../local/localFirestore";
import { db } from "../firebase";
import type { Sprint } from "../types";

const COLLECTION_NAME = "sprints";

export function subscribeSprints(
  onUpdate: (sprints: Sprint[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy("start_date", "desc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const sprints: Sprint[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: data.name ?? "",
          start_date: data.start_date ?? "",
          end_date: data.end_date ?? "",
          status: data.status ?? "activo",
          completed_count: data.completed_count,
          total_count: data.total_count,
          completion_rate: data.completion_rate,
          closed_at: data.closed_at ?? null,
        };
      });
      onUpdate(sprints);
    },
    (err) => {
      console.error("[Firestore sprints subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}

export async function createFirestoreSprint(data: Partial<Sprint>): Promise<Sprint> {
  const name = (data.name ?? "").trim();
  if (!name) {
    throw new Error("El nombre del sprint es requerido");
  }

  const docRef = data.id
    ? doc(db, COLLECTION_NAME, data.id)
    : doc(collection(db, COLLECTION_NAME));

  const newDoc = {
    name,
    start_date: data.start_date || new Date().toISOString().slice(0, 10),
    end_date: data.end_date || "",
    status: data.status || "activo",
  };

  await setDoc(docRef, newDoc);
  return { id: docRef.id, ...newDoc };
}

export interface CloseSprintStats {
  completed_count: number;
  total_count: number;
  completion_rate: number;
  closed_at: string;
}

export async function updateFirestoreSprint(id: string, data: Partial<Sprint>): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, id);
  const updateData: Record<string, any> = {};

  if (data.name !== undefined) updateData.name = data.name.trim();
  if (data.start_date !== undefined) updateData.start_date = data.start_date;
  if (data.end_date !== undefined) updateData.end_date = data.end_date;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.completed_count !== undefined) updateData.completed_count = data.completed_count;
  if (data.total_count !== undefined) updateData.total_count = data.total_count;
  if (data.completion_rate !== undefined) updateData.completion_rate = data.completion_rate;
  if (data.closed_at !== undefined) updateData.closed_at = data.closed_at;

  await updateDoc(docRef, updateData);
}

export async function closeFirestoreSprint(id: string, stats?: CloseSprintStats): Promise<void> {
  const updateData: Partial<Sprint> = { status: "cerrado" };
  if (stats) {
    updateData.completed_count = stats.completed_count;
    updateData.total_count = stats.total_count;
    updateData.completion_rate = stats.completion_rate;
    updateData.closed_at = stats.closed_at;
  } else {
    updateData.closed_at = new Date().toISOString();
  }
  await updateFirestoreSprint(id, updateData);
}

export async function deleteFirestoreSprint(id: string): Promise<void> {
  const sprintRef = doc(db, COLLECTION_NAME, id);
  const tasksQuery = query(collection(db, "tasks"), where("sprint_id", "==", id));
  const tasksSnapshot = await getDocs(tasksQuery);

  const batch = writeBatch(db);
  // 1. Desvincular todas las tareas que referencian este sprint (ON DELETE SET NULL)
  tasksSnapshot.docs.forEach((taskDoc) => {
    batch.update(taskDoc.ref, { sprint_id: null });
  });
  // 2. Eliminar el documento del sprint
  batch.delete(sprintRef);

  await batch.commit();
}
