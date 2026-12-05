// Socios de Work OS. Los UID son los de client/src/types.ts (BRANDON_UID, NICOLAS_UID);
// test/shared-consistency.test.mjs comprueba que coinciden con types.ts, firebase-public.json y firestore.rules.
export const PARTNERS = Object.freeze([
  Object.freeze({ key: "brandon", name: "Brandon", uid: "QYgFWGKoLEf66rQcCPoLlau41Dp1" }),
  Object.freeze({ key: "nicolas", name: "Nicolás", uid: "7LUVAcoWBrRdDV7jBfvdk7WWuwI3" }),
]);
export const TEAM_ASSIGNEE = "ambos";
export const DEFAULT_ASSIGNEE_KEY = "brandon";

/** Resuelve "brandon", "nicolas", "ambos", un UID existente o null. Lanza INVALID_ASSIGNEE si no corresponde a nadie. */
export function resolveAssignee(value) {
  if (value === null) return null;
  if (value === TEAM_ASSIGNEE) return TEAM_ASSIGNEE;
  const clean = String(value ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const byKey = PARTNERS.find((p) => p.key === clean || p.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === clean);
  if (byKey) return byKey.uid;
  const byUid = PARTNERS.find((p) => p.uid === value);
  if (byUid) return byUid.uid;
  throw new Error("INVALID_ASSIGNEE");
}

export function partnerName(uid) {
  if (uid === TEAM_ASSIGNEE) return "Ambos";
  return PARTNERS.find((p) => p.uid === uid)?.name ?? null;
}
