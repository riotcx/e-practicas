import { USERS, getUserByEmail, getUserByUid } from "../auth";

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface LocalAuth {
  currentUser: User | null;
}

const STORAGE_KEY = "workos_practice_auth_session_v2";

function createDefaultPracticeUser(): User {
  const def = USERS.usr_leader_falabella;
  return {
    uid: def.uid,
    email: def.email,
    displayName: def.name,
    photoURL: null,
  };
}

function readStoredUser(): User | null {
  if (typeof window === "undefined") return createDefaultPracticeUser();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === "signed_out") return null;
    if (!raw) {
      const def = createDefaultPracticeUser();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
      return def;
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.uid === "string" && (USERS[parsed.uid] || getUserByUid(parsed.uid))) {
      return {
        uid: parsed.uid,
        email: parsed.email ?? null,
        displayName: parsed.displayName ?? null,
        photoURL: parsed.photoURL ?? null,
      };
    }
  } catch {
    // Fallback al usuario de práctica si localStorage falla
  }
  const def = createDefaultPracticeUser();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
  } catch {}
  return def;
}

let cachedUser: User | null = readStoredUser();
const listeners = new Set<(user: User | null) => void>();

function setSessionUser(user: User | null): void {
  cachedUser = user;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, user ? JSON.stringify(user) : "signed_out");
    } catch {
      // Ignorar errores de almacenamiento
    }
  }
  const snapshot = user ? { ...user } : null;
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch (err) {
      console.error("[LocalAuth] Error notifying listener:", err);
    }
  });
}

export const auth: LocalAuth = {
  get currentUser() {
    return cachedUser;
  },
};

export function onAuthStateChanged(
  _auth: LocalAuth,
  callback: (user: User | null) => void
): () => void {
  listeners.add(callback);
  queueMicrotask(() => {
    if (listeners.has(callback)) {
      callback(cachedUser ? { ...cachedUser } : null);
    }
  });
  return () => {
    listeners.delete(callback);
  };
}

export async function signInWithEmailAndPassword(
  _auth: LocalAuth,
  email: string,
  _password: string
): Promise<{ user: User }> {
  const cleanEmail = email.trim().toLowerCase();
  const known = getUserByEmail(cleanEmail);
  if (!known) {
    const err: any = new Error("Usuario no autorizado en modo práctica local.");
    err.code = "auth/invalid-credential";
    throw err;
  }

  const user: User = {
    uid: known.uid,
    email: known.email,
    displayName: known.name,
    photoURL: null,
  };
  setSessionUser(user);
  return { user };
}

export async function signInAsPracticeUser(email: string): Promise<User> {
  const { user } = await signInWithEmailAndPassword(auth, email, "practice");
  return user;
}

export async function switchPracticeRoleByUid(uid: string): Promise<User | null> {
  const found = getUserByUid(uid) || USERS[uid];
  if (!found) return null;
  const user: User = {
    uid: found.uid,
    email: found.email,
    displayName: found.name,
    photoURL: null,
  };
  setSessionUser(user);
  return user;
}

export async function signOut(_auth: LocalAuth): Promise<void> {
  setSessionUser(null);
}

export async function updateProfile(
  user: User,
  updates: { displayName?: string | null; photoURL?: string | null }
): Promise<void> {
  if (!cachedUser || cachedUser.uid !== user.uid) return;
  const next: User = {
    ...cachedUser,
    ...(updates.displayName !== undefined ? { displayName: updates.displayName } : {}),
    ...(updates.photoURL !== undefined ? { photoURL: updates.photoURL } : {}),
  };
  setSessionUser(next);
}

export const EmailAuthProvider = {
  credential(email: string, password: string) {
    return { email, password };
  },
};

export async function reauthenticateWithCredential(
  _user: User,
  _credential: { email: string; password: string }
): Promise<void> {}

export async function updatePassword(_user: User, newPassword: string): Promise<void> {
  if (!newPassword || newPassword.length < 6) {
    const err: any = new Error("La contraseña debe tener al menos 6 caracteres.");
    err.code = "auth/weak-password";
    throw err;
  }
}
