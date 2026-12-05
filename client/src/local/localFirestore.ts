import { localDateInTimeZone } from "../../../shared/planning-rules.mjs";

export type Unsubscribe = () => void;

export interface LocalFirestore {
  readonly __localDb: true;
}

export const db: LocalFirestore = { __localDb: true };

export interface CollectionReference {
  readonly __type: "collection";
  readonly path: string;
}

export interface DocumentReference {
  readonly __type: "doc";
  readonly path: string;
  readonly id: string;
}

export type WhereFilterOp =
  | "=="
  | "!="
  | "<"
  | "<="
  | ">"
  | ">="
  | "in"
  | "not-in"
  | "array-contains";

export type OrderByDirection = "asc" | "desc";

export interface QueryConstraint {
  readonly __constraint: "where" | "orderBy";
  readonly field: string;
  readonly op?: WhereFilterOp;
  readonly value?: any;
  readonly direction?: OrderByDirection;
}

export interface QueryReference {
  readonly __type: "query";
  readonly path: string;
  readonly constraints: QueryConstraint[];
}

export interface DocumentSnapshot<T = Record<string, any>> {
  readonly id: string;
  readonly ref: DocumentReference;
  exists(): boolean;
  data(): T;
}

export interface QuerySnapshot<T = Record<string, any>> {
  readonly empty: boolean;
  readonly size: number;
  readonly docs: DocumentSnapshot<T>[];
  forEach(callback: (doc: DocumentSnapshot<T>) => void): void;
}

interface ArrayUnionSentinel {
  readonly __sentinel: "arrayUnion";
  readonly elements: any[];
}

const STORAGE_KEY = "workos_practice_db_v3";

type CollectionMap = Record<string, Record<string, Record<string, any>>>;

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function cloneData<T>(value: T): T {
  if (value === undefined) return undefined as T;
  return JSON.parse(JSON.stringify(value));
}

function isArrayUnionSentinel(value: any): value is ArrayUnionSentinel {
  return Boolean(value && typeof value === "object" && value.__sentinel === "arrayUnion");
}

function currentWeekBounds(): { start: string; end: string } {
  const todayStr = localDateInTimeZone();
  const [y, m, d] = todayStr.split("-").map(Number);
  const ref = new Date(Date.UTC(y, m - 1, d));
  const day = ref.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(ref);
  monday.setUTCDate(ref.getUTCDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const fmt = (dt: Date) => dt.toISOString().slice(0, 10);
  return { start: fmt(monday), end: fmt(sunday) };
}

function nextSaturdayStr(): string {
  const todayStr = localDateInTimeZone();
  const [y, m, d] = todayStr.split("-").map(Number);
  const ref = new Date(Date.UTC(y, m - 1, d));
  const day = ref.getUTCDay();
  const diff = day === 6 ? 0 : (6 - day + 7) % 7;
  ref.setUTCDate(ref.getUTCDate() + diff);
  return ref.toISOString().slice(0, 10);
}

function makeWeekSchedule(
  days: Array<"mon" | "tue" | "wed" | "thu" | "fri">,
  start: string,
  end: string,
  mode: "Remoto" | "Presencial" | "Híbrido" = "Remoto"
) {
  const all = ["mon", "tue", "wed", "thu", "fri", "sat"] as const;
  const out: Record<string, any> = {};
  for (const k of all) {
    if (k !== "sat" && days.includes(k)) {
      out[k] = { active: true, start, end, mode };
    } else {
      out[k] = { active: false, start: "", end: "", mode };
    }
  }
  return out;
}

function createInitialSeed(): CollectionMap {
  const { start, end } = currentWeekBounds();
  const nextSat = nextSaturdayStr();
  const nowIso = new Date().toISOString();

  return {
    areas: {
      bienestar: { name: "Bienestar Laboral", icon: "HeartHandshake", color: "#EC4899", sort_order: 0, area_type: "people" },
      rrhh: { name: "Recursos Humanos", icon: "UserCheck", color: "#F43F5E", sort_order: 1, area_type: "hr" },
      product_manager: { name: "Product Manager", icon: "Compass", color: "#A855F7", sort_order: 2, area_type: "product" },
      auditoria: { name: "Auditoría e Inventarios", icon: "ClipboardCheck", color: "#10B981", sort_order: 3, area_type: "audit" },
      marketing: { name: "Marketing & Diseño Gráfico", icon: "Palette", color: "#F97316", sort_order: 4, area_type: "marketing" },
      lideres: { name: "Líderes & Gestores", icon: "Crown", color: "#F59E0B", sort_order: 5, area_type: "leadership" },
      cencosud: { name: "Cencosud", icon: "Store", color: "#3B82F6", sort_order: 6, area_type: "marketplace" },
      mercadolibre: { name: "Mercado Libre", icon: "Package", color: "#EAB308", sort_order: 7, area_type: "marketplace" },
      falabella: { name: "Falabella", icon: "ShoppingBag", color: "#22C55E", sort_order: 8, area_type: "marketplace" },
      walmart: { name: "Walmart", icon: "ShoppingCart", color: "#0EA5E9", sort_order: 9, area_type: "marketplace" },
      woocommerce: { name: "WooCommerce", icon: "Globe", color: "#8B5CF6", sort_order: 10, area_type: "ecommerce" },
      ti_gestion: { name: "TI · Software Gestión", icon: "Laptop", color: "#6366F1", sort_order: 11, area_type: "engineering" },
      ti_rrhh: { name: "TI · Software RRHH", icon: "Clock", color: "#14B8A6", sort_order: 12, area_type: "engineering" },
      ti_api: { name: "TI · Integraciones API", icon: "Webhook", color: "#06B6D4", sort_order: 13, area_type: "engineering" },
    },
    area_members: {
      usr_hr_camila: {
        uid: "usr_hr_camila",
        name: "Camila Rojas",
        email: "camila.rrhh@practica.local",
        role: "hr",
        area_id: "rrhh",
        specialty: "Control de Asistencia e-prácticas & Nómina",
        university: "Psicología Laboral",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "09:00", "18:00", "Híbrido"),
        hours_completed: 300,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_leader_falabella: {
        uid: "usr_leader_falabella",
        name: "Brandon Burgos",
        email: "brandon.lider@practica.local",
        role: "leader",
        area_id: "falabella",
        specialty: "Gestor · Ripholia Seller Center (Abizi / Crazy / Ofertas)",
        university: "Ing. Informática",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "10:00", "19:00", "Remoto"),
        hours_completed: 162,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_matias: {
        uid: "usr_intern_matias",
        name: "Matías Silva",
        email: "matias.silva@practica.local",
        role: "intern",
        area_id: "falabella",
        specialty: "Planillas Precio 35 · Delantales & Polerones",
        university: "Duoc UC",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu"], "09:00", "17:00", "Remoto"),
        hours_completed: 184,
        hours_target: 360,
        pending_recovery_hours: 4,
        saturday_recovery: {
          active: true,
          date: nextSat,
          start_time: "09:00",
          end_time: "13:00",
          hours: 4,
          reason: "Recuperación de jornada del miércoles por certamen universitario",
          status: "confirmado",
        },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_valentina: {
        uid: "usr_intern_valentina",
        name: "Valentina Soto",
        email: "valentina.soto@practica.local",
        role: "intern",
        area_id: "falabella",
        specialty: "Regla del 90, Precios & Ofertas Abizi / Crazy",
        university: "INACAP",
        weekly_schedule: makeWeekSchedule(["mon", "wed", "fri"], "09:00", "18:00", "Remoto"),
        hours_completed: 210,
        hours_target: 360,
        pending_recovery_hours: 3,
        saturday_recovery: {
          active: true,
          date: nextSat,
          start_time: "10:00",
          end_time: "13:00",
          hours: 3,
          reason: "Carga masiva de actualización de precios para Abizi y Ofertas",
          status: "programado",
        },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_lucas: {
        uid: "usr_intern_lucas",
        name: "Lucas Herrera",
        email: "lucas.herrera@practica.local",
        role: "intern",
        area_id: "falabella",
        specialty: "Validación SKU Padre/Hijo & Códigos de Barra",
        university: "USACH",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "14:00", "18:30", "Remoto"),
        hours_completed: 145,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_leader_ml: {
        uid: "usr_leader_ml",
        name: "Nicolás Mejías",
        email: "nicolas.lider@practica.local",
        role: "leader",
        area_id: "mercadolibre",
        specialty: "Líder de Área · Mercado Libre Full",
        university: "Ing. Comercial",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "09:00", "18:00", "Remoto"),
        hours_completed: 290,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_antonia: {
        uid: "usr_intern_antonia",
        name: "Antonia Vega",
        email: "antonia.vega@practica.local",
        role: "intern",
        area_id: "mercadolibre",
        specialty: "Publicaciones Full & Reclamos",
        university: "UDP",
        weekly_schedule: makeWeekSchedule(["tue", "wed", "thu", "fri"], "09:00", "17:00", "Remoto"),
        hours_completed: 168,
        hours_target: 360,
        pending_recovery_hours: 4,
        saturday_recovery: {
          active: true,
          date: nextSat,
          start_time: "09:30",
          end_time: "13:30",
          hours: 4,
          reason: "Recuperación semanal acordada con líder de Mercado Libre",
          status: "confirmado",
        },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_tomas: {
        uid: "usr_intern_tomas",
        name: "Tomás Fuentes",
        email: "tomas.fuentes@practica.local",
        role: "intern",
        area_id: "cencosud",
        specialty: "Catálogo Paris / Cencosud & Stock",
        university: "U. Mayor",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "09:00", "17:00", "Remoto"),
        hours_completed: 140,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_paula: {
        uid: "usr_intern_paula",
        name: "Paula Núñez",
        email: "paula.nunez@practica.local",
        role: "intern",
        area_id: "walmart",
        specialty: "Planillas Walmart Marketplace & Precios",
        university: "UDLA",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu"], "09:00", "18:00", "Remoto"),
        hours_completed: 120,
        hours_target: 360,
        pending_recovery_hours: 2,
        saturday_recovery: { active: true, date: nextSat, start_time: "10:00", end_time: "12:00", hours: 2, reason: "Ajuste de precios campaña fin de mes", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_benjamin: {
        uid: "usr_intern_benjamin",
        name: "Benjamín Díaz",
        email: "benjamin.diaz@practica.local",
        role: "intern",
        area_id: "woocommerce",
        specialty: "Catálogo Web ripholiamed.cl & Variantes",
        university: "Duoc UC",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "10:00", "18:00", "Remoto"),
        hours_completed: 190,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_leader_dev: {
        uid: "usr_leader_dev",
        name: "Sofía Paredes",
        email: "sofia.lider@practica.local",
        role: "leader",
        area_id: "ti_gestion",
        specialty: "Líder Técnico · Normalización & Plataforma",
        university: "Ing. Civil Informática",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "09:00", "18:00", "Híbrido"),
        hours_completed: 340,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_diego: {
        uid: "usr_intern_diego",
        name: "Diego Morales",
        email: "diego.morales@practica.local",
        role: "intern",
        area_id: "ti_gestion",
        specialty: "Frontend React / TypeScript & Tableros",
        university: "UTFSM",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "thu", "fri"], "10:00", "18:00", "Remoto"),
        hours_completed: 220,
        hours_target: 360,
        pending_recovery_hours: 2,
        saturday_recovery: { active: false, date: nextSat, start_time: "10:00", end_time: "12:00", hours: 2, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_javiera: {
        uid: "usr_intern_javiera",
        name: "Javiera Castro",
        email: "javiera.castro@practica.local",
        role: "intern",
        area_id: "ti_api",
        specialty: "Stock Unificado & Webhooks Seller Center",
        university: "U. de Chile",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "09:00", "17:00", "Remoto"),
        hours_completed: 195,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_fernanda: {
        uid: "usr_intern_fernanda",
        name: "Fernanda Reyes",
        email: "fernanda.reyes@practica.local",
        role: "intern",
        area_id: "marketing",
        specialty: "Fotos de Productos & URL Drive (Ripholia)",
        university: "Diseño Gráfico",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "09:30", "17:30", "Remoto"),
        hours_completed: 175,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
      usr_intern_ignacio: {
        uid: "usr_intern_ignacio",
        name: "Ignacio Araya",
        email: "ignacio.araya@practica.local",
        role: "intern",
        area_id: "auditoria",
        specialty: "Conciliación SellerPriceTemplate vs Responsables",
        university: "Auditoría",
        weekly_schedule: makeWeekSchedule(["mon", "tue", "wed", "thu", "fri"], "09:00", "18:00", "Remoto"),
        hours_completed: 205,
        hours_target: 360,
        pending_recovery_hours: 0,
        saturday_recovery: { active: false, date: nextSat, start_time: "09:00", end_time: "13:00", hours: 0, reason: "", status: "programado" },
        status: "activo",
        updated_at: nowIso,
      },
    },
    sprints: {
      practice_sprint_1: {
        name: `Sprint Práctica (${start} — ${end})`,
        start_date: start,
        end_date: end,
        status: "activo",
      },
    },
    tasks: {
      tsk_fal_1: {
        title: "Preparar masivo Precio 35 (Delantales & Polerones) para Abizi, Crazy y Ofertas",
        description: "Validar contra Responsables_FB_Ripholia_35.xlsx y hechos_por_otro.json antes de subir.",
        status: "en_ejecucion",
        priority: "P1",
        area_id: "falabella",
        project_id: null,
        sprint_id: "practice_sprint_1",
        start_date: start,
        due_date: end,
        created_at: nowIso,
        completed_at: null,
        assigned_to: "usr_intern_matias",
        objective_id: null,
      },
      tsk_fal_2: {
        title: "Auditar Regla del 90 y discrepancias de precio en SellerPriceTemplate Crazy",
        description: "Verificar 26 SKU con oferta mal redondeada y 152 sin oferta en Crazy Family.",
        status: "hoy",
        priority: "P1",
        area_id: "falabella",
        project_id: null,
        sprint_id: "practice_sprint_1",
        start_date: start,
        due_date: nextSat,
        created_at: nowIso,
        completed_at: null,
        assigned_to: "usr_intern_valentina",
        objective_id: null,
      },
      tsk_fal_3: {
        title: "Resolver 4 modelos rechazados en Seller Center (200-12, 799-7, ROMA-10, ROMA-23)",
        description: "Validar prefijo RIP-, tallas faltantes XXL/XXS y URLs de fotos.",
        status: "esta_semana",
        priority: "P2",
        area_id: "falabella",
        project_id: null,
        sprint_id: "practice_sprint_1",
        start_date: start,
        due_date: end,
        created_at: nowIso,
        completed_at: null,
        assigned_to: "usr_intern_lucas",
        objective_id: null,
      },
      tsk_fal_4: {
        title: "Subir respaldo de CARGA2 y evidencias semanales a Drive Falabella",
        description: "Dejar archivo validado con ShopSku propio por tienda.",
        status: "completado",
        priority: "P2",
        area_id: "falabella",
        project_id: null,
        sprint_id: "practice_sprint_1",
        start_date: start,
        due_date: end,
        created_at: nowIso,
        completed_at: nowIso,
        assigned_to: "usr_leader_falabella",
        objective_id: null,
      },
      tsk_ml_1: {
        title: "Sincronizar catálogo activo y stock crítico en Mercado Libre Full",
        description: "Verificar publicaciones pausadas por quiebre de stock.",
        status: "hoy",
        priority: "P1",
        area_id: "mercadolibre",
        project_id: null,
        sprint_id: "practice_sprint_1",
        start_date: start,
        due_date: end,
        created_at: nowIso,
        completed_at: null,
        assigned_to: "usr_intern_antonia",
        objective_id: null,
      },
      tsk_aud_1: {
        title: "Cruzar Responsables 15 vs catálogo publicado en Crazy Family (19 SKU base)",
        description: "Separar estado declarado en planilla vs resultado observado en tienda.",
        status: "hoy",
        priority: "P1",
        area_id: "auditoria",
        project_id: null,
        sprint_id: "practice_sprint_1",
        start_date: start,
        due_date: end,
        created_at: nowIso,
        completed_at: null,
        assigned_to: "usr_intern_ignacio",
        objective_id: null,
      },
      tsk_ti_1: {
        title: "Unificar esquema de stock multi-tienda (Falabella / ML / Cencosud / WooCommerce)",
        description: "Descuento automático de stock compartido cuando ocurre una venta en cualquier canal.",
        status: "esta_semana",
        priority: "P1",
        area_id: "ti_api",
        project_id: null,
        sprint_id: "practice_sprint_1",
        start_date: start,
        due_date: end,
        created_at: nowIso,
        completed_at: null,
        assigned_to: "usr_intern_javiera",
        objective_id: null,
      },
      tsk_ti_2: {
        title: "Integrar panel de control de permisos por área para Administración",
        description: "Permitir a Don Moisés definir qué áreas ve cada usuario en la barra lateral.",
        status: "en_ejecucion",
        priority: "P1",
        area_id: "ti_gestion",
        project_id: null,
        sprint_id: "practice_sprint_1",
        start_date: start,
        due_date: end,
        created_at: nowIso,
        completed_at: null,
        assigned_to: "usr_intern_diego",
        objective_id: null,
      },
    },
    goals: {
      goal_falabella: {
        title: "Mantener catálogo Ripholia sincronizado en Abizi, Crazy Family y Ofertas",
        description: "4.580+ SKUs conciliados sin discrepancias de precio ni ShopSku.",
        area_id: "falabella",
        target: "4580 SKUs",
        current: "4405 SKUs",
        status: "activo",
        timeframe: "mes",
        created_at: nowIso,
      },
    },
  };
}

function loadStore(): CollectionMap {
  if (typeof window === "undefined") return createInitialSeed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return parsed as CollectionMap;
    }
  } catch {
    // Fallback al seed si localStorage está corrupto o bloqueado
  }
  return createInitialSeed();
}

let memoryStore: CollectionMap = loadStore();

function saveStore(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryStore));
  } catch (err) {
    console.warn("[LocalFirestore] Error saving to localStorage:", err);
  }
}

type Listener = () => void;
const collectionListeners = new Map<string, Set<Listener>>();

function addListener(path: string, listener: Listener): Unsubscribe {
  let set = collectionListeners.get(path);
  if (!set) {
    set = new Set();
    collectionListeners.set(path, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) {
      collectionListeners.delete(path);
    }
  };
}

function notifyCollections(paths: Iterable<string>): void {
  const unique = new Set(paths);
  queueMicrotask(() => {
    for (const path of unique) {
      const listeners = collectionListeners.get(path);
      if (!listeners) continue;
      for (const listener of [...listeners]) {
        try {
          listener();
        } catch (err) {
          console.error(`[LocalFirestore] Subscriber error on '${path}':`, err);
        }
      }
    }
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      memoryStore = loadStore();
      notifyCollections(collectionListeners.keys());
    }
  });
}

function getFieldValue(obj: Record<string, any>, fieldPath: string): any {
  const parts = fieldPath.split(".");
  let curr: any = obj;
  for (const part of parts) {
    if (curr === null || curr === undefined || typeof curr !== "object") return undefined;
    curr = curr[part];
  }
  return curr;
}

function setFieldValue(obj: Record<string, any>, fieldPath: string, val: any): void {
  const parts = fieldPath.split(".");
  let curr = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!curr[key] || typeof curr[key] !== "object" || Array.isArray(curr[key])) {
      curr[key] = {};
    }
    curr = curr[key];
  }
  curr[parts[parts.length - 1]] = val;
}

function resolveSentinels(existingVal: any, incomingVal: any): any {
  if (isArrayUnionSentinel(incomingVal)) {
    const base = Array.isArray(existingVal) ? cloneData(existingVal) : [];
    for (const item of incomingVal.elements) {
      const clonedItem = cloneData(item);
      const serialized = JSON.stringify(clonedItem);
      if (!base.some((el: any) => JSON.stringify(el) === serialized)) {
        base.push(clonedItem);
      }
    }
    return base;
  }
  return cloneData(incomingVal);
}

function applySetToStore(
  store: CollectionMap,
  ref: DocumentReference,
  data: Record<string, any>,
  options?: { merge?: boolean }
): void {
  if (!store[ref.path]) store[ref.path] = {};
  const existing = store[ref.path][ref.id];

  if (options?.merge && existing) {
    const next = cloneData(existing);
    for (const [k, v] of Object.entries(data)) {
      if (v === undefined) continue;
      next[k] = resolveSentinels(next[k], v);
    }
    store[ref.path][ref.id] = next;
  } else {
    const next: Record<string, any> = {};
    for (const [k, v] of Object.entries(data)) {
      if (v === undefined) continue;
      next[k] = resolveSentinels(undefined, v);
    }
    store[ref.path][ref.id] = next;
  }
}

function applyUpdateToStore(
  store: CollectionMap,
  ref: DocumentReference,
  data: Record<string, any>
): void {
  const coll = store[ref.path];
  if (!coll || !coll[ref.id]) {
    throw new Error(`No existe el documento '${ref.path}/${ref.id}' para actualizar.`);
  }
  const next = cloneData(coll[ref.id]);
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    const prevVal = getFieldValue(next, k);
    setFieldValue(next, k, resolveSentinels(prevVal, v));
  }
  coll[ref.id] = next;
}

function applyDeleteToStore(store: CollectionMap, ref: DocumentReference): void {
  if (store[ref.path]) {
    delete store[ref.path][ref.id];
  }
}

function makeDocSnapshot(ref: DocumentReference, raw?: Record<string, any>): DocumentSnapshot {
  const existsFlag = raw !== undefined;
  const frozen = raw !== undefined ? cloneData(raw) : undefined;
  return {
    id: ref.id,
    ref,
    exists: () => existsFlag,
    data: () => (frozen !== undefined ? cloneData(frozen) : undefined) as Record<string, any>,
  };
}

function compareValues(a: any, b: any): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return -1;
  if (b === undefined || b === null) return 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return String(a).localeCompare(String(b));
}

function matchesWhere(docData: Record<string, any>, c: QueryConstraint): boolean {
  const val = getFieldValue(docData, c.field);
  switch (c.op) {
    case "==":
      return val === c.value;
    case "!=":
      return val !== c.value;
    case "<":
      return val !== undefined && val !== null && val < c.value;
    case "<=":
      return val !== undefined && val !== null && val <= c.value;
    case ">":
      return val !== undefined && val !== null && val > c.value;
    case ">=":
      return val !== undefined && val !== null && val >= c.value;
    case "in":
      return Array.isArray(c.value) && c.value.includes(val);
    case "not-in":
      return Array.isArray(c.value) && !c.value.includes(val);
    case "array-contains":
      return Array.isArray(val) && val.includes(c.value);
    default:
      return true;
  }
}

function evaluateQuery(target: CollectionReference | QueryReference): QuerySnapshot {
  const coll = memoryStore[target.path] || {};
  let entries = Object.entries(coll).map(([id, data]) => ({
    id,
    data,
    ref: { __type: "doc" as const, path: target.path, id },
  }));

  if (target.__type === "query") {
    const wheres = target.constraints.filter((c) => c.__constraint === "where");
    const orders = target.constraints.filter((c) => c.__constraint === "orderBy");

    if (wheres.length > 0) {
      entries = entries.filter((entry) => wheres.every((w) => matchesWhere(entry.data, w)));
    }
    if (orders.length > 0) {
      entries.sort((a, b) => {
        for (const o of orders) {
          const cmp = compareValues(getFieldValue(a.data, o.field), getFieldValue(b.data, o.field));
          if (cmp !== 0) return o.direction === "desc" ? -cmp : cmp;
        }
        return 0;
      });
    }
  }

  const docs = entries.map((e) => makeDocSnapshot(e.ref, e.data));
  return {
    empty: docs.length === 0,
    size: docs.length,
    docs,
    forEach(cb) {
      docs.forEach(cb);
    },
  };
}

export function collection(_db: LocalFirestore, path: string): CollectionReference {
  return { __type: "collection", path };
}

export function doc(
  dbOrCollection: LocalFirestore | CollectionReference,
  pathOrId?: string,
  id?: string
): DocumentReference {
  if ("__type" in dbOrCollection && dbOrCollection.__type === "collection") {
    return {
      __type: "doc",
      path: dbOrCollection.path,
      id: pathOrId || generateId(),
    };
  }
  const cleanPath = (pathOrId || "").replace(/^\/+|\/+$/g, "");
  if (!id && cleanPath.includes("/")) {
    const parts = cleanPath.split("/");
    const docId = parts.pop()!;
    return { __type: "doc", path: parts.join("/"), id: docId };
  }
  return {
    __type: "doc",
    path: cleanPath,
    id: id || generateId(),
  };
}

export function where(field: string, op: WhereFilterOp, value: any): QueryConstraint {
  return { __constraint: "where", field, op, value };
}

export function orderBy(field: string, direction: OrderByDirection = "asc"): QueryConstraint {
  return { __constraint: "orderBy", field, direction };
}

export function query(
  target: CollectionReference | QueryReference,
  ...constraints: QueryConstraint[]
): QueryReference {
  const existing = target.__type === "query" ? target.constraints : [];
  return {
    __type: "query",
    path: target.path,
    constraints: [...existing, ...constraints],
  };
}

export function arrayUnion(...elements: any[]): any {
  return { __sentinel: "arrayUnion", elements };
}

export async function getDoc(ref: DocumentReference): Promise<DocumentSnapshot> {
  const raw = memoryStore[ref.path]?.[ref.id];
  return makeDocSnapshot(ref, raw);
}

export async function getDocs(
  target: CollectionReference | QueryReference
): Promise<QuerySnapshot> {
  return evaluateQuery(target);
}

export async function setDoc(
  ref: DocumentReference,
  data: Record<string, any>,
  options?: { merge?: boolean }
): Promise<void> {
  applySetToStore(memoryStore, ref, data, options);
  saveStore();
  notifyCollections([ref.path]);
}

export async function addDoc(
  collRef: CollectionReference,
  data: Record<string, any>
): Promise<DocumentReference> {
  const ref = doc(collRef);
  applySetToStore(memoryStore, ref, data);
  saveStore();
  notifyCollections([ref.path]);
  return ref;
}

export async function updateDoc(
  ref: DocumentReference,
  data: Record<string, any>
): Promise<void> {
  applyUpdateToStore(memoryStore, ref, data);
  saveStore();
  notifyCollections([ref.path]);
}

export async function deleteDoc(ref: DocumentReference): Promise<void> {
  applyDeleteToStore(memoryStore, ref);
  saveStore();
  notifyCollections([ref.path]);
}

export function onSnapshot(
  ref: DocumentReference,
  onNext: (snapshot: DocumentSnapshot) => void,
  onError?: (err: any) => void
): Unsubscribe;
export function onSnapshot(
  target: CollectionReference | QueryReference,
  onNext: (snapshot: QuerySnapshot) => void,
  onError?: (err: any) => void
): Unsubscribe;
export function onSnapshot(
  target: DocumentReference | CollectionReference | QueryReference,
  onNext: (snapshot: any) => void,
  onError?: (err: any) => void
): Unsubscribe {
  let active = true;
  const emit = () => {
    if (!active) return;
    try {
      if (target.__type === "doc") {
        onNext(makeDocSnapshot(target, memoryStore[target.path]?.[target.id]));
      } else {
        onNext(evaluateQuery(target));
      }
    } catch (err) {
      if (onError) onError(err);
    }
  };

  const unsub = addListener(target.path, emit);
  queueMicrotask(emit);

  return () => {
    active = false;
    unsub();
  };
}

export interface WriteBatch {
  set(ref: DocumentReference, data: Record<string, any>, options?: { merge?: boolean }): WriteBatch;
  update(ref: DocumentReference, data: Record<string, any>): WriteBatch;
  delete(ref: DocumentReference): WriteBatch;
  commit(): Promise<void>;
}

export function writeBatch(_db: LocalFirestore): WriteBatch {
  const ops: Array<() => string> = [];
  const batch: WriteBatch = {
    set(ref, data, options) {
      ops.push(() => {
        applySetToStore(memoryStore, ref, data, options);
        return ref.path;
      });
      return batch;
    },
    update(ref, data) {
      ops.push(() => {
        applyUpdateToStore(memoryStore, ref, data);
        return ref.path;
      });
      return batch;
    },
    delete(ref) {
      ops.push(() => {
        applyDeleteToStore(memoryStore, ref);
        return ref.path;
      });
      return batch;
    },
    async commit() {
      const touched = new Set<string>();
      for (const op of ops) {
        touched.add(op());
      }
      saveStore();
      notifyCollections(touched);
    },
  };
  return batch;
}

export interface LocalTransaction {
  get(ref: DocumentReference): Promise<DocumentSnapshot>;
  set(ref: DocumentReference, data: Record<string, any>, options?: { merge?: boolean }): LocalTransaction;
  update(ref: DocumentReference, data: Record<string, any>): LocalTransaction;
  delete(ref: DocumentReference): LocalTransaction;
}

export async function runTransaction<T>(
  _db: LocalFirestore,
  updateFunction: (tx: LocalTransaction) => Promise<T>
): Promise<T> {
  const staged = cloneData(memoryStore);
  const touched = new Set<string>();

  const tx: LocalTransaction = {
    async get(ref) {
      return makeDocSnapshot(ref, staged[ref.path]?.[ref.id]);
    },
    set(ref, data, options) {
      applySetToStore(staged, ref, data, options);
      touched.add(ref.path);
      return tx;
    },
    update(ref, data) {
      applyUpdateToStore(staged, ref, data);
      touched.add(ref.path);
      return tx;
    },
    delete(ref) {
      applyDeleteToStore(staged, ref);
      touched.add(ref.path);
      return tx;
    },
  };

  const result = await updateFunction(tx);
  memoryStore = staged;
  saveStore();
  notifyCollections(touched);
  return result;
}
