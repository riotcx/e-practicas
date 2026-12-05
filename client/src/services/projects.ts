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
import type { Project } from "../types";

const COLLECTION_NAME = "projects";

export function subscribeProjects(
  onUpdate: (projects: Project[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy("created_at", "desc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const projects: Project[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: data.name ?? "",
          description: data.description ?? "",
          image_url: data.image_url ?? "",
          url: data.url ?? "",
          github_url: data.github_url ?? "",
          area_id: data.area_id ?? null,
          category: data.category ?? "",
          problem: data.problem ?? "",
          solution: data.solution ?? "",
          result: data.result ?? "",
          role: data.role ?? "",
          project_type: data.project_type ?? "",
          status: data.status ?? "activo",
          featured: Boolean(data.featured),
          completed_at: data.completed_at ?? null,
          notes: data.notes ?? "",
          created_at: data.created_at ?? "",
        };
      });
      onUpdate(projects);
    },
    (err) => {
      console.error("[Firestore projects subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}

export async function createFirestoreProject(data: Partial<Project>): Promise<string> {
  const name = (data.name ?? "").trim();
  if (!name) {
    throw new Error("El nombre del proyecto es requerido");
  }

  // Si no viene id, generamos uno nuevo con doc(collection(...))
  const docRef = data.id
    ? doc(db, COLLECTION_NAME, data.id)
    : doc(collection(db, COLLECTION_NAME));

  const newDoc = {
    name,
    description: data.description ?? "",
    image_url: data.image_url ?? "",
    url: data.url ?? "",
    github_url: data.github_url ?? "",
    area_id: data.area_id || null, // Convención: ausencia de área = null explícito
    category: data.category ?? "",
    problem: data.problem ?? "",
    solution: data.solution ?? "",
    result: data.result ?? "",
    role: data.role ?? "",
    project_type: data.project_type ?? "",
    status: data.status || "activo",
    featured: Boolean(data.featured),
    completed_at: data.completed_at || null,
    notes: data.notes ?? "",
    created_at: data.created_at || new Date().toISOString(),
  };

  await setDoc(docRef, newDoc);
  return docRef.id;
}

export async function updateFirestoreProject(id: string, data: Partial<Project>): Promise<void> {
  const docRef = doc(db, COLLECTION_NAME, id);
  const updateData: Record<string, any> = {};

  if (data.name !== undefined) updateData.name = data.name.trim();
  if (data.description !== undefined) updateData.description = data.description;
  if (data.image_url !== undefined) updateData.image_url = data.image_url;
  if (data.url !== undefined) updateData.url = data.url;
  if (data.github_url !== undefined) updateData.github_url = data.github_url;
  if (data.area_id !== undefined) updateData.area_id = data.area_id || null;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.problem !== undefined) updateData.problem = data.problem;
  if (data.solution !== undefined) updateData.solution = data.solution;
  if (data.result !== undefined) updateData.result = data.result;
  if (data.role !== undefined) updateData.role = data.role;
  if (data.project_type !== undefined) updateData.project_type = data.project_type;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.featured !== undefined) updateData.featured = Boolean(data.featured);
  if (data.completed_at !== undefined) updateData.completed_at = data.completed_at || null;
  if (data.notes !== undefined) updateData.notes = data.notes;

  await updateDoc(docRef, updateData);
}

export async function deleteFirestoreProject(id: string): Promise<void> {
  const projectRef = doc(db, COLLECTION_NAME, id);
  const tasksQuery = query(collection(db, "tasks"), where("project_id", "==", id));
  const tasksSnapshot = await getDocs(tasksQuery);

  const batch = writeBatch(db);
  // 1. Desvincular todas las tareas que referencian este proyecto (ON DELETE SET NULL)
  tasksSnapshot.docs.forEach((taskDoc) => {
    batch.update(taskDoc.ref, { project_id: null });
  });
  // 2. Eliminar el documento del proyecto
  batch.delete(projectRef);

  await batch.commit();
}
