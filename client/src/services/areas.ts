import {
  collection,
  doc,
  setDoc,
  onSnapshot,
  query,
  orderBy,
  type Unsubscribe,
} from "../local/localFirestore";
import { db } from "../firebase";
import type { Area } from "../types";
import { mergeAreasWithCustomConfig } from "./customAreaIcons";

const COLLECTION_NAME = "areas";

export async function updateFirestoreArea(
  id: string,
  data: Partial<Omit<Area, "id">>
): Promise<void> {
  const ref = doc(db, COLLECTION_NAME, id);
  await setDoc(ref, data, { merge: true });
}


export function subscribeAreas(
  onUpdate: (areas: Area[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    orderBy("sort_order", "asc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const areas: Area[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: data.name ?? "",
          icon: data.icon ?? "",
          color: data.color ?? "",
          sort_order: Number(data.sort_order ?? 0),
          area_type: data.area_type ?? "product",
        };
      });
      onUpdate(mergeAreasWithCustomConfig(areas));
    },
    (err) => {
      console.error("[Firestore areas subscribe error]:", err);
      if (onError) onError(err);
    }
  );
}
