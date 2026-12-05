import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  type Unsubscribe,
} from "../local/localFirestore";
import { db } from "../firebase";
import type { AreaMember, DayKey, DaySchedule, SaturdayRecovery, UserRole } from "../types";

const COLLECTION_NAME = "area_members";

export function subscribeAreaMembers(
  onUpdate: (members: AreaMember[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTION_NAME));
  return onSnapshot(
    q,
    (snapshot) => {
      const members: AreaMember[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: data.uid ?? d.id,
          name: data.name ?? "Sin nombre",
          email: data.email ?? "",
          role: (data.role as UserRole) ?? "intern",
          area_id: data.area_id ?? "",
          specialty: data.specialty ?? "",
          university: data.university ?? "",
          weekly_schedule: data.weekly_schedule ?? {},
          hours_completed: Number(data.hours_completed ?? 0),
          hours_target: Number(data.hours_target ?? 360),
          pending_recovery_hours: Number(data.pending_recovery_hours ?? 0),
          saturday_recovery: data.saturday_recovery ?? {
            active: false,
            date: "",
            start_time: "09:00",
            end_time: "13:00",
            hours: 0,
            reason: "",
            status: "programado",
          },
          status: data.status ?? "activo",
          notes: data.notes ?? "",
          updated_at: data.updated_at ?? "",
        };
      });
      members.sort((a, b) => {
        if (a.role === "leader" && b.role !== "leader") return -1;
        if (a.role !== "leader" && b.role === "leader") return 1;
        return a.name.localeCompare(b.name);
      });
      onUpdate(members);
    },
    (err) => {
      console.error("[LocalFirestore area_members subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}

export async function updateAreaMember(
  id: string,
  updates: Partial<AreaMember>
): Promise<void> {
  const ref = doc(db, COLLECTION_NAME, id);
  await updateDoc(ref, {
    ...updates,
    updated_at: new Date().toISOString(),
  });
}

export async function updateMemberSaturdayRecovery(
  id: string,
  recovery: SaturdayRecovery,
  pendingHours?: number
): Promise<void> {
  const ref = doc(db, COLLECTION_NAME, id);
  const payload: Record<string, any> = {
    saturday_recovery: recovery,
    updated_at: new Date().toISOString(),
  };
  if (pendingHours !== undefined) {
    payload.pending_recovery_hours = pendingHours;
  }
  await updateDoc(ref, payload);
}

export async function updateMemberSchedule(
  id: string,
  weeklySchedule: Record<DayKey, DaySchedule>
): Promise<void> {
  const ref = doc(db, COLLECTION_NAME, id);
  await updateDoc(ref, {
    weekly_schedule: weeklySchedule,
    updated_at: new Date().toISOString(),
  });
}

export async function createAreaMember(data: Omit<AreaMember, "id"> & { id?: string }): Promise<string> {
  const ref = data.id
    ? doc(db, COLLECTION_NAME, data.id)
    : doc(collection(db, COLLECTION_NAME));
  await setDoc(ref, {
    ...data,
    uid: data.uid || ref.id,
    updated_at: new Date().toISOString(),
  });
  return ref.id;
}

export async function deleteAreaMember(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_NAME, id));
}
