import type { UserRole } from "./types";

export interface PracticeUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  areaIds: string[];
  primaryAreaId: string | null;
  badgeLabel: string;
  badgeColor: string;
  badgeBg: string;
  badgeBorder: string;
}

export const ALL_AREA_IDS = [
  "bienestar",
  "rrhh",
  "product_manager",
  "auditoria",
  "marketing",
  "lideres",
  "cencosud",
  "mercadolibre",
  "falabella",
  "walmart",
  "woocommerce",
  "ti_gestion",
  "ti_rrhh",
  "ti_api",
] as const;

export const USERS: Record<string, PracticeUser> = {
  usr_admin_moises: {
    uid: "usr_admin_moises",
    email: "moises.admin@practica.local",
    name: "Don Moisés",
    role: "admin",
    roleLabel: "Administrador",
    areaIds: [...ALL_AREA_IDS],
    primaryAreaId: null,
    badgeLabel: "DM",
    badgeColor: "text-amber-300",
    badgeBg: "bg-amber-500/15",
    badgeBorder: "border-amber-500/30",
  },
  usr_hr_camila: {
    uid: "usr_hr_camila",
    email: "camila.rrhh@practica.local",
    name: "Camila Rojas",
    role: "hr",
    roleLabel: "RR.HH.",
    areaIds: ["rrhh", "bienestar", "falabella", "mercadolibre", "cencosud", "walmart"],
    primaryAreaId: "rrhh",
    badgeLabel: "CR",
    badgeColor: "text-pink-300",
    badgeBg: "bg-pink-500/15",
    badgeBorder: "border-pink-500/30",
  },
  usr_leader_falabella: {
    uid: "usr_leader_falabella",
    email: "brandon.lider@practica.local",
    name: "Brandon Burgos",
    role: "leader",
    roleLabel: "Gestor · Falabella",
    areaIds: ["falabella", "lideres"],
    primaryAreaId: "falabella",
    badgeLabel: "BB",
    badgeColor: "text-blue-400",
    badgeBg: "bg-blue-500/15",
    badgeBorder: "border-blue-500/30",
  },
  usr_leader_ml: {
    uid: "usr_leader_ml",
    email: "nicolas.lider@practica.local",
    name: "Nicolás Mejías",
    role: "leader",
    roleLabel: "Líder · Mercado Libre",
    areaIds: ["mercadolibre", "lideres"],
    primaryAreaId: "mercadolibre",
    badgeLabel: "NM",
    badgeColor: "text-emerald-400",
    badgeBg: "bg-emerald-500/15",
    badgeBorder: "border-emerald-500/30",
  },
  usr_leader_dev: {
    uid: "usr_leader_dev",
    email: "sofia.lider@practica.local",
    name: "Sofía Paredes",
    role: "leader",
    roleLabel: "Líder · TI Software",
    areaIds: ["ti_gestion", "ti_rrhh", "ti_api", "lideres"],
    primaryAreaId: "ti_gestion",
    badgeLabel: "SP",
    badgeColor: "text-violet-300",
    badgeBg: "bg-violet-500/15",
    badgeBorder: "border-violet-500/30",
  },
  usr_intern_matias: {
    uid: "usr_intern_matias",
    email: "matias.silva@practica.local",
    name: "Matías Silva",
    role: "intern",
    roleLabel: "Practicante · Falabella",
    areaIds: ["falabella"],
    primaryAreaId: "falabella",
    badgeLabel: "MS",
    badgeColor: "text-cyan-300",
    badgeBg: "bg-cyan-500/15",
    badgeBorder: "border-cyan-500/30",
  },
  usr_intern_valentina: {
    uid: "usr_intern_valentina",
    email: "valentina.soto@practica.local",
    name: "Valentina Soto",
    role: "intern",
    roleLabel: "Practicante · Falabella",
    areaIds: ["falabella"],
    primaryAreaId: "falabella",
    badgeLabel: "VS",
    badgeColor: "text-teal-300",
    badgeBg: "bg-teal-500/15",
    badgeBorder: "border-teal-500/30",
  },
  usr_intern_lucas: {
    uid: "usr_intern_lucas",
    email: "lucas.herrera@practica.local",
    name: "Lucas Herrera",
    role: "intern",
    roleLabel: "Practicante · Falabella",
    areaIds: ["falabella"],
    primaryAreaId: "falabella",
    badgeLabel: "LH",
    badgeColor: "text-sky-300",
    badgeBg: "bg-sky-500/15",
    badgeBorder: "border-sky-500/30",
  },
  usr_intern_antonia: {
    uid: "usr_intern_antonia",
    email: "antonia.vega@practica.local",
    name: "Antonia Vega",
    role: "intern",
    roleLabel: "Practicante · Mercado Libre",
    areaIds: ["mercadolibre"],
    primaryAreaId: "mercadolibre",
    badgeLabel: "AV",
    badgeColor: "text-yellow-300",
    badgeBg: "bg-yellow-500/15",
    badgeBorder: "border-yellow-500/30",
  },
  usr_intern_diego: {
    uid: "usr_intern_diego",
    email: "diego.morales@practica.local",
    name: "Diego Morales",
    role: "intern",
    roleLabel: "Practicante · TI Gestión",
    areaIds: ["ti_gestion"],
    primaryAreaId: "ti_gestion",
    badgeLabel: "DM",
    badgeColor: "text-indigo-300",
    badgeBg: "bg-indigo-500/15",
    badgeBorder: "border-indigo-500/30",
  },
  usr_intern_javiera: {
    uid: "usr_intern_javiera",
    email: "javiera.castro@practica.local",
    name: "Javiera Castro",
    role: "intern",
    roleLabel: "Practicante · TI API",
    areaIds: ["ti_api"],
    primaryAreaId: "ti_api",
    badgeLabel: "JC",
    badgeColor: "text-orange-300",
    badgeBg: "bg-orange-500/15",
    badgeBorder: "border-orange-500/30",
  },
  usr_intern_tomas: {
    uid: "usr_intern_tomas",
    email: "tomas.fuentes@practica.local",
    name: "Tomás Fuentes",
    role: "intern",
    roleLabel: "Practicante · Cencosud",
    areaIds: ["cencosud"],
    primaryAreaId: "cencosud",
    badgeLabel: "TF",
    badgeColor: "text-blue-300",
    badgeBg: "bg-blue-500/15",
    badgeBorder: "border-blue-500/30",
  },
  usr_intern_paula: {
    uid: "usr_intern_paula",
    email: "paula.nunez@practica.local",
    name: "Paula Núñez",
    role: "intern",
    roleLabel: "Practicante · Walmart",
    areaIds: ["walmart"],
    primaryAreaId: "walmart",
    badgeLabel: "PN",
    badgeColor: "text-sky-300",
    badgeBg: "bg-sky-500/15",
    badgeBorder: "border-sky-500/30",
  },
  usr_intern_benjamin: {
    uid: "usr_intern_benjamin",
    email: "benjamin.diaz@practica.local",
    name: "Benjamín Díaz",
    role: "intern",
    roleLabel: "Practicante · WooCommerce",
    areaIds: ["woocommerce"],
    primaryAreaId: "woocommerce",
    badgeLabel: "BD",
    badgeColor: "text-purple-300",
    badgeBg: "bg-purple-500/15",
    badgeBorder: "border-purple-500/30",
  },
  usr_intern_fernanda: {
    uid: "usr_intern_fernanda",
    email: "fernanda.reyes@practica.local",
    name: "Fernanda Reyes",
    role: "intern",
    roleLabel: "Practicante · Marketing",
    areaIds: ["marketing"],
    primaryAreaId: "marketing",
    badgeLabel: "FR",
    badgeColor: "text-pink-300",
    badgeBg: "bg-pink-500/15",
    badgeBorder: "border-pink-500/30",
  },
  usr_intern_ignacio: {
    uid: "usr_intern_ignacio",
    email: "ignacio.araya@practica.local",
    name: "Ignacio Araya",
    role: "intern",
    roleLabel: "Practicante · Auditoría",
    areaIds: ["auditoria"],
    primaryAreaId: "auditoria",
    badgeLabel: "IA",
    badgeColor: "text-emerald-300",
    badgeBg: "bg-emerald-500/15",
    badgeBorder: "border-emerald-500/30",
  },
};

export const PRACTICE_QUICK_USERS: PracticeUser[] = [
  USERS.usr_admin_moises,
  USERS.usr_hr_camila,
  USERS.usr_leader_falabella,
  USERS.usr_leader_ml,
  USERS.usr_leader_dev,
  USERS.usr_intern_matias,
  USERS.usr_intern_antonia,
];

export const ALLOWLIST = Object.values(USERS).map((u) => u.email);

export const ROLE_META: Record<UserRole, { label: string; colorClass: string }> = {
  admin: { label: "Administrador", colorClass: "bg-warning/15 text-warning border-warning/30" },
  hr: { label: "RR.HH. / Sub-admin", colorClass: "bg-pink-500/15 text-pink-300 border-pink-500/30" },
  leader: { label: "Líder / Gestor", colorClass: "bg-indigo/15 text-indigo border-indigo/30" },
  intern: { label: "Practicante", colorClass: "bg-done/15 text-done border-done/30" },
};

const PERMISSIONS_KEY = "epracticas_user_permissions_v1";
const CUSTOM_USERS_KEY = "epracticas_custom_users_v1";
const PERMISSIONS_EVENT = "epracticas-permissions-changed";

export interface UserPermissionOverride {
  role?: UserRole;
  areaIds?: string[];
  primaryAreaId?: string | null;
}

export function readCustomPracticeUsers(): PracticeUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function createCustomPracticeUser(input: {
  name: string;
  email: string;
  role: UserRole;
  primaryAreaId: string | null;
  areaIds: string[];
}): PracticeUser {
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const uid = `usr_custom_${Date.now().toString(36)}`;
  const initials =
    cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase() || "US";
  const effectiveAreas =
    input.role === "admin"
      ? [...ALL_AREA_IDS]
      : input.areaIds.length > 0
      ? input.areaIds
      : input.primaryAreaId
      ? [input.primaryAreaId]
      : ["falabella"];

  const newUser: PracticeUser = {
    uid,
    email: cleanEmail,
    name: cleanName,
    role: input.role,
    roleLabel: ROLE_META[input.role].label,
    areaIds: effectiveAreas,
    primaryAreaId: input.role === "admin" ? null : input.primaryAreaId || effectiveAreas[0] || null,
    badgeLabel: initials,
    badgeColor: "text-indigo-300",
    badgeBg: "bg-indigo-500/15",
    badgeBorder: "border-indigo-500/30",
  };

  if (typeof window !== "undefined") {
    try {
      const existing = readCustomPracticeUsers().filter(
        (u) => u.email.toLowerCase() !== cleanEmail
      );
      localStorage.setItem(CUSTOM_USERS_KEY, JSON.stringify([...existing, newUser]));
      window.dispatchEvent(new CustomEvent(PERMISSIONS_EVENT));
    } catch {}
  }

  return newUser;
}

export function readPermissionOverrides(): Record<string, UserPermissionOverride> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PERMISSIONS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function writePermissionOverrides(map: Record<string, UserPermissionOverride>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PERMISSIONS_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(PERMISSIONS_EVENT));
  } catch {}
}

export function updateUserPermissionOverride(uid: string, patch: UserPermissionOverride): void {
  const current = readPermissionOverrides();
  current[uid] = { ...(current[uid] || {}), ...patch };
  writePermissionOverrides(current);
}

export function resetAllPermissionOverrides(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PERMISSIONS_KEY);
    localStorage.removeItem(CUSTOM_USERS_KEY);
    window.dispatchEvent(new CustomEvent(PERMISSIONS_EVENT));
  } catch {}
}

export function getAllEffectiveUsers(): PracticeUser[] {
  const overrides = readPermissionOverrides();
  const baseList = [...Object.values(USERS), ...readCustomPracticeUsers()];
  return baseList.map((u) => {
    const ov = overrides[u.uid];
    if (!ov) return u;
    const role = ov.role ?? u.role;
    const areaIds = ov.areaIds ?? u.areaIds;
    const primaryAreaId =
      ov.primaryAreaId !== undefined
        ? ov.primaryAreaId
        : areaIds.includes(u.primaryAreaId || "")
        ? u.primaryAreaId
        : areaIds[0] || null;
    return {
      ...u,
      role,
      roleLabel: role === "admin" ? "Administrador" : ROLE_META[role].label,
      areaIds,
      primaryAreaId,
    };
  });
}

export function isEmailAllowed(email?: string | null): boolean {
  if (!email) return false;
  const clean = email.toLowerCase().trim();
  return getAllEffectiveUsers().some((u) => u.email.toLowerCase() === clean);
}

export function getUserByEmail(email?: string | null): PracticeUser | null {
  if (!email) return null;
  const clean = email.toLowerCase().trim();
  return getAllEffectiveUsers().find((u) => u.email === clean) || null;
}

export function getUserByUid(uid?: string | null): PracticeUser | null {
  if (!uid) return null;
  return getAllEffectiveUsers().find((u) => u.uid === uid) || null;
}

export function canAccessAllAreas(user?: PracticeUser | null): boolean {
  if (!user) return false;
  return user.role === "admin";
}

export function canViewArea(user: PracticeUser | null | undefined, areaId: string): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return user.areaIds.includes(areaId);
}

export function canManageArea(user: PracticeUser | null | undefined, areaId: string): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role === "leader") return user.areaIds.includes(areaId);
  return false;
}

export function canManageUsersAndPermissions(user?: PracticeUser | null): boolean {
  return Boolean(user && user.role === "admin");
}

export { PERMISSIONS_EVENT };
