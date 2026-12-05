import {
  getDocs,
  where,
  writeBatch,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  type Unsubscribe,
} from "../local/localFirestore";
import { db } from "../firebase";
import type { Objective } from "../types";

const COLLECTION_NAME = "objectives";

export function subscribeObjectives(
  onUpdate: (objectives: Objective[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy("created_at", "desc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const objectives: Objective[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title ?? "",
          description: data.description ?? "",
          area_id: data.area_id ?? "",
          target: data.target ?? "",
          current: data.current ?? "0",
          status: data.status ?? "activo",
          goal_id: data.goal_id ?? null,
          target_tasks: typeof data.target_tasks === "number" ? data.target_tasks : (data.target ? parseInt(data.target, 10) || undefined : undefined),
          created_at: data.created_at ?? "",
        };
      });
      onUpdate(objectives);
    },
    (err) => {
      console.error("[Firestore objectives subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}

export async function createFirestoreObjective(data: Partial<Objective>): Promise<string> {
  const title = (data.title ?? "").trim();
  if (!title) {
    throw new Error("El título del objetivo semanal es requerido");
  }
  const area_id = (data.area_id ?? "").trim();
  if (!area_id) {
    throw new Error("El área del objetivo semanal es requerida");
  }

  const newDoc = {
    title,
    description: data.description ?? "",
    area_id,
    target: data.target ?? "",
    current: data.current || "0",
    status: data.status || "activo",
    goal_id: data.goal_id || null,
    target_tasks: typeof data.target_tasks === "number" ? data.target_tasks : (data.target ? parseInt(data.target, 10) || 4 : 4),
    created_at: data.created_at || new Date().toISOString(),
  };

  const docRef = await addDoc(collection(db, COLLECTION_NAME), newDoc);
  return docRef.id;
}

export async function updateFirestoreObjective(id: string, data: Partial<Objective>): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, id);
  const payload: Record<string, any> = {};

  if (data.title !== undefined) payload.title = data.title.trim();
  if (data.description !== undefined) payload.description = data.description;
  if (data.area_id !== undefined) payload.area_id = data.area_id;
  if (data.target !== undefined) payload.target = data.target;
  if (data.current !== undefined) payload.current = data.current;
  if (data.status !== undefined) payload.status = data.status;
  if (data.goal_id !== undefined) payload.goal_id = data.goal_id || null;
  if (data.target_tasks !== undefined) payload.target_tasks = data.target_tasks;

  await updateDoc(docRef, payload);
}

export async function deleteFirestoreObjective(id: string): Promise<void> {
  // Desvincula los hijos (tasks.objective_id) y elimina en un único lote, igual que proyectos y sprints
  const docRef = doc(db, COLLECTION_NAME, id);
  const children = await getDocs(query(collection(db, "tasks"), where("objective_id", "==", id)));
  const batch = writeBatch(db);
  children.forEach((child) => batch.update(child.ref, { objective_id: null }));
  batch.delete(docRef);
  await batch.commit();
}
