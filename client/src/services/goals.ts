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
import type { Goal } from "../types";

const COLLECTION_NAME = "goals";

export function subscribeGoals(
  onUpdate: (goals: Goal[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy("created_at", "desc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const goals: Goal[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title ?? "",
          description: data.description ?? "",
          area_id: data.area_id ?? null,
          target: data.target ?? "",
          current: data.current ?? "0",
          status: data.status ?? "activo",
          timeframe: data.timeframe ?? "año",
          created_at: data.created_at ?? "",
        };
      });
      onUpdate(goals);
    },
    (err) => {
      console.error("[Firestore goals subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}

export async function createFirestoreGoal(data: Partial<Goal>): Promise<string> {
  const title = (data.title ?? "").trim();
  if (!title) {
    throw new Error("El título del objetivo es requerido");
  }

  const newDoc = {
    title,
    description: data.description ?? "",
    area_id: data.area_id || null, // Convención: ausencia de área = null explícito
    target: data.target ?? "",
    current: data.current || "0",
    status: data.status || "activo",
    timeframe: data.timeframe || "año",
    created_at: data.created_at || new Date().toISOString(),
  };

  const docRef = await addDoc(collection(db, COLLECTION_NAME), newDoc);
  return docRef.id;
}

export async function updateFirestoreGoal(id: string, data: Partial<Goal>): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, id);
  const updateData: Record<string, any> = {};

  if (data.title !== undefined) updateData.title = data.title.trim();
  if (data.description !== undefined) updateData.description = data.description;
  if (data.area_id !== undefined) updateData.area_id = data.area_id || null;
  if (data.target !== undefined) updateData.target = data.target;
  if (data.current !== undefined) updateData.current = data.current;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.timeframe !== undefined) updateData.timeframe = data.timeframe;

  await updateDoc(docRef, updateData);
}

export async function deleteFirestoreGoal(id: string): Promise<void> {
  // Desvincula los hijos (objectives.goal_id) y elimina en un único lote, igual que proyectos y sprints
  const docRef = doc(db, COLLECTION_NAME, id);
  const children = await getDocs(query(collection(db, "objectives"), where("goal_id", "==", id)));
  const batch = writeBatch(db);
  children.forEach((child) => batch.update(child.ref, { goal_id: null }));
  batch.delete(docRef);
  await batch.commit();
}
