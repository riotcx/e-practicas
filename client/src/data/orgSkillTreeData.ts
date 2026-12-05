import type { AreaMember, Task } from "../types";

export type OperationalTrunkId =
  | "marketplaces"
  | "catalog_brand"
  | "tech_api"
  | "people_ops";

export type SquadHierarchyRole = "leader" | "manager" | "intern" | "hr";

export type OperationalPulseStatus = "al_dia" | "atencion" | "revisar";

export interface OperationalTrunkSpec {
  id: OperationalTrunkId;
  name: string;
  subtitle: string;
  accentHex: string;
  areaIds: string[];
}

export interface VerifiedSkillSpec {
  id: string;
  label: string;
  domain: "Falabella" | "TI & API" | "Auditoría & Marketing" | "Gestión & RR.HH.";
  verificationRule: string;
  criticalForContinuity: boolean;
}

export interface FounderSixQuestions {
  /** 1. Horas registradas vs aprobadas y su procedencia */
  hoursRegistered: number;
  hoursApproved: number | null;
  hoursTarget: number;
  hoursSource: string;
  /** 2. Tareas asignadas vs entregadas */
  assignedCount: number;
  deliveredCount: number;
  latestDeliverable: string;
  /** 3. Evidencia comprobable en Drive */
  driveFolderLabel: string;
  driveUrl: string;
  /** 4. Quién revisó y qué encontró */
  reviewerName: string;
  lastReviewDate: string;
  lastReviewFinding: string;
  firstPassApprovedPct: number;
  /** 5. Resultado comprobado en tienda / plataforma y fecha de corte */
  storeObservedSummary: string;
  storeDeclaredSummary: string;
  storeCutDate: string;
  /** 6. Bloqueos abiertos y dueño de resolver */
  openBlocker: string | null;
  blockerOwner: string | null;
}

export interface SquadPersonNode {
  id: string;
  uid: string | null; // null si existe en Drive/cuadrilla real pero sin cuenta demo local
  name: string;
  initials: string;
  areaId: string;
  hierarchyRole: SquadHierarchyRole;
  roleTitle: string;
  specialty: string;
  brandsOrLots: string[];
  university: string;
  hoursCompleted: number;
  hoursTarget: number;
  hoursRemaining: number;
  handoffRisk: boolean; // <= 50h restantes para líder o gestor (o titular único de habilidad)
  saturdayRecoveryActive: boolean;
  saturdayDetail: string | null;
  pulseStatus: OperationalPulseStatus;
  pulseReason: string;
  verifiedSkillIds: string[];
  sixQuestions: FounderSixQuestions;
  isConfidentialWellbeing?: boolean;
}

export interface SkillBusFactorReport {
  skill: VerifiedSkillSpec;
  holders: SquadPersonNode[];
  holdersCount: number;
  isSinglePointOfFailure: boolean;
  hasLeavingOwner: boolean; // algún titular tiene <= 50h restantes
  riskLevel: "critico" | "atencion" | "cubierto";
  riskMessage: string;
}

export const OPERATIONAL_TRUNKS: OperationalTrunkSpec[] = [
  {
    id: "marketplaces",
    name: "Marketplaces & Ventas",
    subtitle: "Operación comercial directa en 5 canales (Falabella es el canal principal de ingresos)",
    accentHex: "#15803D",
    areaIds: ["falabella", "mercadolibre", "cencosud", "walmart", "woocommerce"],
  },
  {
    id: "catalog_brand",
    name: "Catálogo, Inventario & Marca",
    subtitle: "Conciliación declarado vs observado, control de stock y producción de fotos CDN",
    accentHex: "#0369A1",
    areaIds: ["auditoria", "marketing"],
  },
  {
    id: "tech_api",
    name: "Tecnología & Automatización",
    subtitle: "Plataforma e-prácticas, software RR.HH. e integraciones API de stock unificado",
    accentHex: "#4F46E5",
    areaIds: ["ti_gestion", "ti_rrhh", "ti_api"],
  },
  {
    id: "people_ops",
    name: "Dirección & Personas",
    subtitle: "Coordinación de líderes, hoja de ruta, asistencia e-prácticas y bienestar confidencial",
    accentHex: "#B45309",
    areaIds: ["lideres", "product_manager", "rrhh", "bienestar"],
  },
];

export const VERIFIED_SKILLS_CATALOG: VerifiedSkillSpec[] = [
  // Falabella
  {
    id: "planillas_full",
    label: "Planillas Full",
    domain: "Falabella",
    verificationRule: "Aprobación de planillas individuales por categoría conservando validaciones nativas y PackagePieces.",
    criticalForContinuity: true,
  },
  {
    id: "regla_90",
    label: "Regla del 90",
    domain: "Falabella",
    verificationRule: "Cálculo y auditoría de precios promocionales redondeados siempre hacia arriba al siguiente 90.",
    criticalForContinuity: true,
  },
  {
    id: "product_stock",
    label: "ProductStock",
    domain: "Falabella",
    verificationRule: "Cruce exacto de SellerSku/ShopSku y detección de bloques con Stock 0 o vacíos en 3 tiendas.",
    criticalForContinuity: true,
  },
  {
    id: "seller_price_0_5",
    label: "SellerPriceTemplate 0→5",
    domain: "Falabella",
    verificationRule: "Generación verificada de archivos 3_CARGA, 4_CARGA y 5_DISCREPANCIA usando el ShopSku de cada cuenta.",
    criticalForContinuity: true,
  },
  {
    id: "ean_13",
    label: "EAN-13",
    domain: "Falabella",
    verificationRule: "Asignación y registro estable de códigos de barras únicos de 13 dígitos con dígito verificador válido.",
    criticalForContinuity: false,
  },
  {
    id: "carga_3_tiendas",
    label: "Carga 3 Tiendas",
    domain: "Falabella",
    verificationRule: "Operación verificada en Abizi, Crazy Family y Ofertas Imperdibles en bloques controlados y lectura de errores.",
    criticalForContinuity: true,
  },
  {
    id: "python_automatizacion",
    label: "Python / Automatización",
    domain: "Falabella",
    verificationRule: "Ejecución y adaptación de scripts de Trayectoria (lote35.py, verificar_lote.py, actualizar_precios_tienda.py).",
    criticalForContinuity: true,
  },
  {
    id: "stock_diario_lg",
    label: "Stock Diario Lady Genny",
    domain: "Falabella",
    verificationRule: "Sincronización periódica de cortes stock_LG_DD-MM.xlsx sin quiebres ni sobreventa.",
    criticalForContinuity: true,
  },
  // TI & API
  {
    id: "react_ts",
    label: "React / TS",
    domain: "TI & API",
    verificationRule: "Desarrollo y build limpio de módulos en la plataforma interna e-prácticas.",
    criticalForContinuity: true,
  },
  {
    id: "api_seller_center",
    label: "API Seller Center",
    domain: "TI & API",
    verificationRule: "Integración con endpoints oficiales sellercenter-api.falabella.com (ProductImage, UpdateStock, GetQcStatus).",
    criticalForContinuity: true,
  },
  {
    id: "webhooks_stock",
    label: "Webhooks Stock",
    domain: "TI & API",
    verificationRule: "Descuento automático de stock compartido entre Falabella, Mercado Libre, Cencosud y WooCommerce.",
    criticalForContinuity: true,
  },
  {
    id: "base_datos",
    label: "Base de Datos",
    domain: "TI & API",
    verificationRule: "Modelado de entidades estables, historial de revisiones, trazabilidad e idempotencia.",
    criticalForContinuity: true,
  },
  // Auditoría & Marketing
  {
    id: "fotos_cdn",
    label: "Fotos 1080×1080 CDN",
    domain: "Auditoría & Marketing",
    verificationRule: "Producción y carga de fotos 1080×1080 RGB en ofertasimperdibles.cl e indexación en *_URL_FOTOS.",
    criticalForContinuity: true,
  },
  {
    id: "conciliacion_declarado_obs",
    label: "Declarado vs Observado",
    domain: "Auditoría & Marketing",
    verificationRule: "Contraste documentado entre hojas de Responsables y exportaciones reales con fecha de corte.",
    criticalForContinuity: true,
  },
  // Gestión & RR.HH.
  {
    id: "control_asistencia",
    label: "Asistencia e-prácticas",
    domain: "Gestión & RR.HH.",
    verificationRule: "Conciliación de horas registradas, recuperaciones de sábado y avance hacia meta individual.",
    criticalForContinuity: true,
  },
  {
    id: "handoff_liderazgo",
    label: "Traspaso & Handoff",
    domain: "Gestión & RR.HH.",
    verificationRule: "Documentación de guías operativas y transferencia ordenada antes del cierre de práctica.",
    criticalForContinuity: true,
  },
];

const DRIVE_FALABELLA_ROOT = "https://drive.google.com/drive/folders/12iHZDMU34tnDlFSVWQQYf10JEeoA0we_";
const DRIVE_RIPHOLIA = "https://drive.google.com/drive/u/2/folders/14zNEp0IK_ZTlLDQENaa_51JUHIuxACi4";
const SHEET_IBERIA = "https://docs.google.com/spreadsheets/d/1PnMRxizLAPdk5Kils9xgtTfIRHwMTUyCAeh65z_0qa4/edit";

/**
 * Datos enriquecidos reales para cada integrante conocido (cruzados con useWorkOS() en tiempo de ejecución).
 */
interface MemberEnrichment {
  hierarchyRole: SquadHierarchyRole;
  roleTitle: string;
  brandsOrLots: string[];
  pulseStatus: OperationalPulseStatus;
  pulseReason: string;
  verifiedSkillIds: string[];
  sixQuestions: Omit<FounderSixQuestions, "hoursRegistered" | "hoursTarget" | "assignedCount" | "deliveredCount"> & {
    fallbackAssigned?: number;
    fallbackDelivered?: number;
  };
}

const MEMBER_ENRICHMENTS: Record<string, MemberEnrichment> = {
  usr_leader_falabella: {
    hierarchyRole: "manager",
    roleTitle: "Gestor · Falabella",
    brandsOrLots: ["Alpargatas Iberia 15", "Ripholia 35", "Ripholia 15"],
    pulseStatus: "al_dia",
    pulseReason: "540/584 SKUs Iberia creados en las 3 tiendas y auditoría completa de errores hoy 24-11.",
    verifiedSkillIds: [
      "planillas_full",
      "regla_90",
      "product_stock",
      "seller_price_0_5",
      "ean_13",
      "carga_3_tiendas",
      "python_automatizacion",
      "conciliacion_declarado_obs",
      "handoff_liderazgo",
    ],
    sixQuestions: {
      hoursApproved: 154,
      hoursSource: "e-prácticas (conciliado por RR.HH.)",
      latestDeliverable: "2 masivos Iberia (69 + 471 SKU), guía operativa y auditoría FeedErrorReport 24-11",
      driveFolderLabel: "Falabella / IBERIA & RIPHOLIA / Brandon Burgos",
      driveUrl: SHEET_IBERIA,
      reviewerName: "Cesar Ortiz (Líder Falabella)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Aprobado localmente 0 errores; pendiente resolver Compliance 'Marca Errada' en título y 44 fotos.",
      firstPassApprovedPct: 96,
      storeObservedSummary: "540/584 SKU Iberia en ProductStock de Abizi, Crazy y Ofertas (corte 15:49); 4.579 Ripholia 15 OK.",
      storeDeclaredSummary: "540 listos para marcar 'Subida' en Hoja 1 (44 packs en 'En Espera' por falta de foto).",
      storeCutDate: "2026-11-24 15:49",
      openBlocker: "540 SKUs del 17/11 despublicados por Compliance ('Marca Errada') + 44 SKUs sin foto principal.",
      blockerOwner: "Brandon Burgos / Marketing (Fotos)",
    },
  },
  usr_intern_matias: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · Falabella",
    brandsOrLots: ["Ripholia 35 · Delantales", "Polerones"],
    pulseStatus: "atencion",
    pulseReason: "Recuperación de sábado confirmada (4h · 09:00–13:00) tras certamen universitario.",
    verifiedSkillIds: ["planillas_full", "ean_13", "carga_3_tiendas"],
    sixQuestions: {
      hoursApproved: 176,
      hoursSource: "e-prácticas (4h por recuperar el sábado)",
      latestDeliverable: "Planillas individuales Delantales & Polerones Precio 35",
      driveFolderLabel: "Falabella / RIPHOLIA / Plantillas duplicadas 35 Listas",
      driveUrl: DRIVE_RIPHOLIA,
      reviewerName: "Brandon Burgos (Gestor)",
      lastReviewDate: "2026-11-23",
      lastReviewFinding: "Formato de plantilla correcto; falta completar carga de polerones 599 en Abizi y Crazy.",
      firstPassApprovedPct: 88,
      storeObservedSummary: "Lote 1 y 2 presentes en Ofertas; 124 SKUs pendientes de replicar en Abizi y Crazy.",
      storeDeclaredSummary: "Declarado 'Plantilla Creada' en Responsables 35.",
      storeCutDate: "2026-11-24 12:15",
      openBlocker: "19 modelos de turbantes bloqueados por falta de plantilla oficial categoría 3049.",
      blockerOwner: "Líder Falabella (Cesar Ortiz)",
    },
  },
  usr_intern_valentina: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · Falabella",
    brandsOrLots: ["Precios 15/35 · Regla del 90", "Crazy & Ofertas"],
    pulseStatus: "atencion",
    pulseReason: "Recupera 3h el sábado (programado) para cierre de actualización de precios.",
    verifiedSkillIds: ["regla_90", "seller_price_0_5", "conciliacion_declarado_obs"],
    sixQuestions: {
      hoursApproved: 204,
      hoursSource: "e-prácticas (3h programadas sábado)",
      latestDeliverable: "Revisión SellerPriceTemplate Crazy (26 mal redondeados y 152 sin oferta)",
      driveFolderLabel: "Falabella / RIPHOLIA / Actualizaciones Masivas",
      driveUrl: DRIVE_RIPHOLIA,
      reviewerName: "Brandon Burgos (Gestor)",
      lastReviewDate: "2026-11-23",
      lastReviewFinding: "Cruce correcto por ShopSku propio; escaló discrepancia Tulipán ($42.490 vs $42.590) a Dirección.",
      firstPassApprovedPct: 92,
      storeObservedSummary: "3.837 SKUs OK en Crazy; 151–152 con discrepancia de precio normal (Archivo 5).",
      storeDeclaredSummary: "En auditoría de vigencia 23:59:59.",
      storeCutDate: "2026-11-24 12:15",
      openBlocker: "Aprobación de Don Moisés para subir Archivo 5 (precio normal distinto a maestro).",
      blockerOwner: "Don Moisés (Dirección)",
    },
  },
  usr_intern_lucas: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · Falabella",
    brandsOrLots: ["Validación SKU & EAN", "Rechazos Seller Center"],
    pulseStatus: "revisar",
    pulseReason: "Tiene 1 entrega de corrección de rechazos pendiente de revisión por líder > 24h.",
    verifiedSkillIds: ["planillas_full", "ean_13", "product_stock"],
    sixQuestions: {
      hoursApproved: 140,
      hoursSource: "e-prácticas",
      latestDeliverable: "Corrección de 4 modelos rechazados (200-12, 799-7, ROMA-10, ROMA-23)",
      driveFolderLabel: "Falabella / RIPHOLIA / Plantillas listas",
      driveUrl: DRIVE_RIPHOLIA,
      reviewerName: "Cesar Ortiz (Pendiente)",
      lastReviewDate: "2026-11-21",
      lastReviewFinding: "Entregable subido a Drive el 22-11, esperando validación de tallas XXL/XXS y fotos.",
      firstPassApprovedPct: 82,
      storeObservedSummary: "4 modelos aún ausentes en catálogo activo hasta aprobar reintento.",
      storeDeclaredSummary: "Marcado 'Plantilla Creada' en revisión.",
      storeCutDate: "2026-11-24 12:15",
      openBlocker: "Revisión de líder pendiente hace más de 1 día hábil.",
      blockerOwner: "Cesar Ortiz (Líder Falabella)",
    },
  },
  usr_leader_ml: {
    hierarchyRole: "leader",
    roleTitle: "Líder · Mercado Libre",
    brandsOrLots: ["Catálogo Full", "Stock Crítico & Reclamos"],
    pulseStatus: "al_dia",
    pulseReason: "Operación Full sin reclamos vencidos; a 70h del cierre (preparar handoff pronto).",
    verifiedSkillIds: ["conciliacion_declarado_obs", "handoff_liderazgo"],
    sixQuestions: {
      hoursApproved: 286,
      hoursSource: "e-prácticas",
      latestDeliverable: "Control semanal de publicaciones Full y SLA de reclamos",
      driveFolderLabel: "Operaciones / Mercado Libre Full",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Don Moisés (Dirección)",
      lastReviewDate: "2026-11-22",
      lastReviewFinding: "SLA de respuestas al día; priorizar conexión con stock unificado de TI API.",
      firstPassApprovedPct: 95,
      storeObservedSummary: "Catálogo Full sincronizado manualmente; sin quiebres en top 20.",
      storeDeclaredSummary: "Al día en tablero semanal.",
      storeCutDate: "2026-11-24 10:00",
      openBlocker: "Sin descuento automático cuando un mismo SKU se vende en Falabella.",
      blockerOwner: "TI · Integraciones API",
    },
  },
  usr_intern_antonia: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · Mercado Libre",
    brandsOrLots: ["Publicaciones Full", "Preguntas & Reclamos"],
    pulseStatus: "atencion",
    pulseReason: "Recuperación de sábado confirmada (4h · 09:30–13:30).",
    verifiedSkillIds: ["conciliacion_declarado_obs"],
    sixQuestions: {
      hoursApproved: 164,
      hoursSource: "e-prácticas (4h sábado confirmadas)",
      latestDeliverable: "Depuración de publicaciones pausadas por stock 0",
      driveFolderLabel: "Operaciones / Mercado Libre / Antonia Vega",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Nicolás Mejías (Líder ML)",
      lastReviewDate: "2026-11-23",
      lastReviewFinding: "Buen ritmo de respuesta a preguntas; completar bitácora del viernes.",
      firstPassApprovedPct: 90,
      storeObservedSummary: "Publicaciones críticas reactivadas con stock actualizado.",
      storeDeclaredSummary: "En curso.",
      storeCutDate: "2026-11-24 10:00",
      openBlocker: null,
      blockerOwner: null,
    },
  },
  usr_leader_dev: {
    hierarchyRole: "leader",
    roleTitle: "Líder Técnico · TI Software",
    brandsOrLots: ["e-prácticas / Work OS", "Normalización Multi-Área"],
    pulseStatus: "atencion",
    pulseReason: "Alerta de relevo: lleva 340/360h (quedan solo 20h para cerrar su práctica).",
    verifiedSkillIds: ["react_ts", "base_datos", "handoff_liderazgo"],
    sixQuestions: {
      hoursApproved: 340,
      hoursSource: "e-prácticas (cierre próximo: 20h restantes)",
      latestDeliverable: "Arquitectura de roles, permisos por área y manual técnico de traspaso",
      driveFolderLabel: "TI / Software Gestión / Handoff Arquitectura",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Don Moisés (Dirección)",
      lastReviewDate: "2026-11-23",
      lastReviewFinding: "Plataforma operativa en modo claro; urgente completar traspaso de liderazgo antes de 360h.",
      firstPassApprovedPct: 98,
      storeObservedSummary: "Build limpio en producción; 14 áreas configuradas con control de acceso.",
      storeDeclaredSummary: "Handoff en 80% de avance.",
      storeCutDate: "2026-11-24 17:00",
      openBlocker: "Definir nuevo líder sucesor de TI antes de completar las 20 horas restantes.",
      blockerOwner: "Don Moisés / RR.HH.",
    },
  },
  usr_intern_diego: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · TI Gestión",
    brandsOrLots: ["Frontend React / TS", "Tableros Falabella & Admin"],
    pulseStatus: "al_dia",
    pulseReason: "Implementación de paneles administrativos y modo claro verificados sin errores.",
    verifiedSkillIds: ["react_ts", "base_datos"],
    sixQuestions: {
      hoursApproved: 218,
      hoursSource: "e-prácticas",
      latestDeliverable: "Panel de control de accesos por área y tableros interactivos",
      driveFolderLabel: "TI / Software Gestión / Frontend",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Sofía Paredes (Líder TI)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Código TypeScript limpio; candidato principal a asumir relevo técnico de TI Gestión.",
      firstPassApprovedPct: 94,
      storeObservedSummary: "Compilación Vite y tsc sin errores.",
      storeDeclaredSummary: "En ejecución.",
      storeCutDate: "2026-11-24 18:50",
      openBlocker: null,
      blockerOwner: null,
    },
  },
  usr_intern_javiera: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · TI API",
    brandsOrLots: ["API Seller Center", "Stock Unificado Multi-Tienda"],
    pulseStatus: "al_dia",
    pulseReason: "Única especialista en Webhooks y API Seller Center (Punto Único de Falla técnico).",
    verifiedSkillIds: ["api_seller_center", "webhooks_stock", "base_datos"],
    sixQuestions: {
      hoursApproved: 195,
      hoursSource: "e-prácticas",
      latestDeliverable: "Especificación de endpoints ProductImage, UpdateStock y CreateWebhook (Falabella API)",
      driveFolderLabel: "TI / Integraciones API / Especificaciones",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Sofía Paredes (Líder TI)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Mapeados 60+ endpoints oficiales de sellercenter-api.falabella.com; faltan credenciales de pruebas.",
      firstPassApprovedPct: 96,
      storeObservedSummary: "0 webhooks activos hoy en Abizi; arquitectura lista para activar en fase piloto.",
      storeDeclaredSummary: "Esperando autorización de API Keys por tienda.",
      storeCutDate: "2026-11-24 18:40",
      openBlocker: "Requiere autorización de API Keys (+abizi, +crazy, +ofertas) y emparejar un suplente (Bus Factor = 1).",
      blockerOwner: "Don Moisés (Dirección)",
    },
  },
  usr_hr_camila: {
    hierarchyRole: "hr",
    roleTitle: "RR.HH. / Sub-administración",
    brandsOrLots: ["Nómina Global", "Asistencia e-prácticas & Sábados"],
    pulseStatus: "al_dia",
    pulseReason: "Control de nómina y sábados al día (60h restantes para cierre de práctica).",
    verifiedSkillIds: ["control_asistencia", "handoff_liderazgo"],
    sixQuestions: {
      hoursApproved: 300,
      hoursSource: "e-prácticas (60h restantes)",
      latestDeliverable: "Consolidado semanal de horas, recuperaciones de sábado y nómina piloto",
      driveFolderLabel: "RR.HH. / Nóminas y Asistencia e-prácticas",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Don Moisés (Dirección)",
      lastReviewDate: "2026-11-23",
      lastReviewFinding: "Nómina actualizada; verificar exportación oficial de marcaciones desde e-prácticas.",
      firstPassApprovedPct: 97,
      storeObservedSummary: "3 practicantes con recuperación de sábado confirmada esta semana.",
      storeDeclaredSummary: "Al día.",
      storeCutDate: "2026-11-24 12:00",
      openBlocker: "Exportación automática o API de e-prácticas aún no confirmada por proveedor.",
      blockerOwner: "RR.HH. / TI Software RRHH",
    },
  },
  usr_intern_fernanda: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · Marketing",
    brandsOrLots: ["Fotos Iberia Tripack", "IMAGENES LISTAS Albalux"],
    pulseStatus: "atencion",
    pulseReason: "Pendientes 4 fotos principales de packs Iberia (desbloquean 44 SKUs en 3 tiendas).",
    verifiedSkillIds: ["fotos_cdn"],
    sixQuestions: {
      hoursApproved: 175,
      hoursSource: "e-prácticas",
      latestDeliverable: "72 fotos 1080×1080 RGB Iberia Tripack publicadas en ofertasimperdibles.cl",
      driveFolderLabel: "Falabella / IBERIA / IMAGENES IBERIA TRIPACK",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Brandon Burgos (Gestor Falabella)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Las 72 URLs activas devuelven HTTP 200 OK JPEG 1080×1080; faltan 4 packs (10-NEG-15-ROJ, 20-MEZ, 25-1, 30-CRU).",
      firstPassApprovedPct: 93,
      storeObservedSummary: "72/76 modelos de Brandon con foto válida; 4 modelos bloqueados por ausencia de foto.",
      storeDeclaredSummary: "En producción gráfica.",
      storeCutDate: "2026-11-24 15:35",
      openBlocker: "Entregar las 4 fotos compuestas de packs Iberia y revisar rate-limit CDN (hcdn) con TI.",
      blockerOwner: "Marketing & Diseño Gráfico",
    },
  },
  usr_intern_ignacio: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · Auditoría",
    brandsOrLots: ["Conciliación 3 Tiendas", "Auditoría Precios & Stock"],
    pulseStatus: "al_dia",
    pulseReason: "Cruce diario ProductStock vs Responsables al día.",
    verifiedSkillIds: ["conciliacion_declarado_obs", "product_stock", "seller_price_0_5"],
    sixQuestions: {
      hoursApproved: 205,
      hoursSource: "e-prácticas",
      latestDeliverable: "Cuadro comparativo 3 tiendas (Abizi 16.727 · Crazy 16.755 · Ofertas 16.722 SKUs)",
      driveFolderLabel: "Auditoría / Conciliación Declarado vs Observado",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Don Moisés (Dirección)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Detectó divergencia crítica entre 'En catálogo (ProductStock)' y 'No vendible por Compliance'.",
      firstPassApprovedPct: 95,
      storeObservedSummary: "Auditados 540 SKUs de Iberia + 4.579 Ripholia 15.",
      storeDeclaredSummary: "Informe entregado.",
      storeCutDate: "2026-11-24 18:40",
      openBlocker: null,
      blockerOwner: null,
    },
  },
  usr_intern_tomas: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · Cencosud",
    brandsOrLots: ["Catálogo Paris / Cencosud"],
    pulseStatus: "al_dia",
    pulseReason: "Homologación de atributos y fichas técnicas en curso.",
    verifiedSkillIds: ["planillas_full"],
    sixQuestions: {
      hoursApproved: 136,
      hoursSource: "e-prácticas",
      latestDeliverable: "Mapeo de categorías y atributos obligatorios Paris",
      driveFolderLabel: "Operaciones / Cencosud",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Coordinación Marketplaces",
      lastReviewDate: "2026-11-22",
      lastReviewFinding: "Sin rechazos de ficha en último lote.",
      firstPassApprovedPct: 89,
      storeObservedSummary: "Lote semanal cargado sin quiebres.",
      storeDeclaredSummary: "Al día.",
      storeCutDate: "2026-11-23 18:00",
      openBlocker: null,
      blockerOwner: null,
    },
  },
  usr_intern_paula: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · Walmart",
    brandsOrLots: ["Walmart Marketplace", "Precios & EAN"],
    pulseStatus: "atencion",
    pulseReason: "Recuperación de sábado programada (2h · 10:00–12:00) para ajuste de campaña fin de mes.",
    verifiedSkillIds: ["ean_13", "regla_90"],
    sixQuestions: {
      hoursApproved: 118,
      hoursSource: "e-prácticas (2h sábado programadas)",
      latestDeliverable: "Validación EAN-13 y precios campaña noviembre Walmart",
      driveFolderLabel: "Operaciones / Walmart",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Coordinación Marketplaces",
      lastReviewDate: "2026-11-22",
      lastReviewFinding: "Códigos EAN validados; falta cierre de precios fin de mes.",
      firstPassApprovedPct: 91,
      storeObservedSummary: "Feed en validación.",
      storeDeclaredSummary: "En curso.",
      storeCutDate: "2026-11-23 18:00",
      openBlocker: null,
      blockerOwner: null,
    },
  },
  usr_intern_benjamin: {
    hierarchyRole: "intern",
    roleTitle: "Practicante · WooCommerce",
    brandsOrLots: ["ripholiamed.cl", "Variantes & Stock Web"],
    pulseStatus: "al_dia",
    pulseReason: "Tienda propia ripholiamed.cl con variaciones actualizadas.",
    verifiedSkillIds: ["fotos_cdn", "conciliacion_declarado_obs"],
    sixQuestions: {
      hoursApproved: 190,
      hoursSource: "e-prácticas",
      latestDeliverable: "Actualización de fichas web y guía de tallas en ripholiamed.cl",
      driveFolderLabel: "Operaciones / WooCommerce",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Coordinación E-commerce",
      lastReviewDate: "2026-11-23",
      lastReviewFinding: "Checkout y tallas operativas sin incidencias.",
      firstPassApprovedPct: 94,
      storeObservedSummary: "Catálogo web sincronizado con precios vigentes.",
      storeDeclaredSummary: "Al día.",
      storeCutDate: "2026-11-24 11:00",
      openBlocker: null,
      blockerOwner: null,
    },
  },
};

/**
 * Integrantes reales verificados en el Google Drive de Falabella y áreas sin miembro seed,
 * para que Don Moisés vea la cuadrilla real completa (incluyendo líderes y colaboradores de Drive).
 */
const SUPPLEMENTAL_DRIVE_SQUAD_NODES: SquadPersonNode[] = [
  {
    id: "drv_cesar_ortiz",
    uid: null,
    name: "Cesar Ortiz",
    initials: "CO",
    areaId: "falabella",
    hierarchyRole: "leader",
    roleTitle: "Líder · Falabella",
    specialty: "Gobierno de Drive Falabella · Lady Genny · Albalux · Iberia",
    brandsOrLots: ["Lady Genny + Stock", "Albalux", "Iberia 15", "Ripholia 35"],
    university: "Práctica Avanzada · Liderazgo",
    hoursCompleted: 324,
    hoursTarget: 360,
    hoursRemaining: 36,
    handoffRisk: true,
    saturdayRecoveryActive: false,
    saturdayDetail: null,
    pulseStatus: "atencion",
    pulseReason: "Alerta de relevo: 324/360h (quedan 36h) y administra hojas maestras de 4 marcas en Drive.",
    verifiedSkillIds: [
      "planillas_full",
      "regla_90",
      "product_stock",
      "carga_3_tiendas",
      "stock_diario_lg",
      "handoff_liderazgo",
    ],
    sixQuestions: {
      hoursRegistered: 324,
      hoursApproved: 320,
      hoursTarget: 360,
      hoursSource: "e-prácticas (relevo urgente: 36h restantes)",
      assignedCount: 14,
      deliveredCount: 13,
      latestDeliverable: "Actualización Responsables_FB_Iberia15_PACK/TRIPACK y stock_LG_16-11.xlsx",
      driveFolderLabel: "Falabella / Raíz (4 marcas + STOCK LADY GENNY)",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Don Moisés (Dirección)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Dueño de los archivos maestros en Drive; urgente documentar traspaso con Brandon Burgos.",
      firstPassApprovedPct: 97,
      storeObservedSummary: "Supervisa las 3 cuentas (Abizi, Crazy, Ofertas) en 4 marcas activas.",
      storeDeclaredSummary: "Maestro Iberia actualizado hoy 17:21.",
      storeCutDate: "2026-11-24 17:21",
      openBlocker: "Transferir propiedad de planillas maestras y flujo STOCK LADY GENNY antes de llegar a 360h.",
      blockerOwner: "Don Moisés / Brandon Burgos",
    },
  },
  {
    id: "drv_diego_arias",
    uid: null,
    name: "Diego Arias",
    initials: "DA",
    areaId: "falabella",
    hierarchyRole: "manager",
    roleTitle: "Gestor Stock · Falabella",
    specialty: "Actualización masiva de stock (5 lotes) & Stock Diario Lady Genny",
    brandsOrLots: ["STOCK LADY GENNY", "Iberia 15/35", "Abizi Stock"],
    university: "Práctica Falabella",
    hoursCompleted: 248,
    hoursTarget: 360,
    hoursRemaining: 112,
    handoffRisk: false,
    saturdayRecoveryActive: false,
    saturdayDetail: null,
    pulseStatus: "al_dia",
    pulseReason: "Ejecutó hoy 5/5 cargas exitosas de stock en ABIZI (4.579 SKUs) + 30 SKUs Lady Genny.",
    verifiedSkillIds: ["product_stock", "carga_3_tiendas", "stock_diario_lg", "planillas_full"],
    sixQuestions: {
      hoursRegistered: 248,
      hoursApproved: 248,
      hoursTarget: 360,
      hoursSource: "e-prácticas",
      assignedCount: 8,
      deliveredCount: 8,
      latestDeliverable: "actualizacionstock_ABIZI_24-11-2026_parte1de5..5de5.csv (4.579 SKUs Exitosos)",
      driveFolderLabel: "Falabella / STOCK LADY GENNY & IBERIA / Diego Arias",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Cesar Ortiz (Líder)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Dividir el archivo de 16.727 filas en 5 partes de ~900 SKUs eliminó el 100% de errores.",
      firstPassApprovedPct: 91,
      storeObservedSummary: "4.579 + 30 SKUs actualizados exitosamente en ABIZI hoy 16:43.",
      storeDeclaredSummary: "Subida confirmada en historial Seller Center.",
      storeCutDate: "2026-11-24 16:43",
      openBlocker: null,
      blockerOwner: null,
    },
  },
  {
    id: "drv_esteban_alamos",
    uid: null,
    name: "Esteban Alamos",
    initials: "EA",
    areaId: "falabella",
    hierarchyRole: "intern",
    roleTitle: "Practicante · Falabella",
    specialty: "Tripacks Iberia 15 (259 SKUs) · Títulos sin Marca Errada (93 pts)",
    brandsOrLots: ["Iberia 15 (259 SKUs)", "Ripholia 35"],
    university: "Práctica Falabella",
    hoursCompleted: 196,
    hoursTarget: 360,
    hoursRemaining: 164,
    handoffRisk: false,
    saturdayRecoveryActive: false,
    saturdayDetail: null,
    pulseStatus: "al_dia",
    pulseReason: "Subió hoy 17:53 FB-10-NEG-40-AZURAY-80-1.xlsx en ABIZI: 93 pts y Publicado ON.",
    verifiedSkillIds: ["planillas_full", "carga_3_tiendas", "ean_13"],
    sixQuestions: {
      hoursRegistered: 196,
      hoursApproved: 192,
      hoursTarget: 360,
      hoursSource: "e-prácticas",
      assignedCount: 10,
      deliveredCount: 9,
      latestDeliverable: "FB-10-NEG-40-AZURAY-80-1.xlsx (7 tallas · Calidad 93 pts · Vendible ✓)",
      driveFolderLabel: "Falabella / IBERIA / PLANTILLAS LISTAS / Esteban Alamos",
      driveUrl: SHEET_IBERIA,
      reviewerName: "Cesar Ortiz (Líder)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Su formato de nombre sin 'Iberia' pasó Compliance automáticamente con 93 puntos.",
      firstPassApprovedPct: 95,
      storeObservedSummary: "ShopSkus 160522488–160522494 publicados y activos en ABIZI hoy 17:53.",
      storeDeclaredSummary: "Subida confirmada.",
      storeCutDate: "2026-11-24 17:53",
      openBlocker: null,
      blockerOwner: null,
    },
  },
  {
    id: "drv_jans_astudillo",
    uid: null,
    name: "Jans Astudillo",
    initials: "JA",
    areaId: "falabella",
    hierarchyRole: "intern",
    roleTitle: "Practicante · Falabella",
    specialty: "Iberia Pack/Tripack (252 SKUs) & Individuales 35",
    brandsOrLots: ["Iberia 15 (252 SKUs)", "Iberia 35"],
    university: "Práctica Falabella",
    hoursCompleted: 215,
    hoursTarget: 360,
    hoursRemaining: 145,
    handoffRisk: false,
    saturdayRecoveryActive: false,
    saturdayDetail: null,
    pulseStatus: "al_dia",
    pulseReason: "16 cargas individuales de actualización exitosas hoy 14:12–14:24 en ABIZI.",
    verifiedSkillIds: ["planillas_full", "carga_3_tiendas"],
    sixQuestions: {
      hoursRegistered: 215,
      hoursApproved: 215,
      hoursTarget: 360,
      hoursSource: "e-prácticas",
      assignedCount: 16,
      deliveredCount: 16,
      latestDeliverable: "16 planillas FB-10-NEG-*.xlsx actualizadas hoy en ABIZI (100% Exitosas)",
      driveFolderLabel: "Falabella / IBERIA / PLANTILLAS LISTAS / Jans Astudillo",
      driveUrl: SHEET_IBERIA,
      reviewerName: "Cesar Ortiz (Líder)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "16 de 16 actualizaciones exitosas en Seller Center sin errores.",
      firstPassApprovedPct: 96,
      storeObservedSummary: "16 lotes actualizados en ABIZI hoy 14:24.",
      storeDeclaredSummary: "Al día en Responsables.",
      storeCutDate: "2026-11-24 14:24",
      openBlocker: null,
      blockerOwner: null,
    },
  },
  {
    id: "drv_felipe_ruiz",
    uid: null,
    name: "Felipe Ruiz",
    initials: "FR",
    areaId: "falabella",
    hierarchyRole: "intern",
    roleTitle: "Practicante · Falabella",
    specialty: "Iberia 15 (201 SKUs) & Producción Imágenes Tripack",
    brandsOrLots: ["Iberia 15 (201 SKUs)", "IMAGENES IBERIA TRIPACK"],
    university: "Práctica Falabella",
    hoursCompleted: 170,
    hoursTarget: 360,
    hoursRemaining: 190,
    handoffRisk: false,
    saturdayRecoveryActive: false,
    saturdayDetail: null,
    pulseStatus: "al_dia",
    pulseReason: "Lotes Iberia y fotos compuestas cargadas en Drive (1 rechazo menor 5/7 en corrección).",
    verifiedSkillIds: ["planillas_full", "fotos_cdn"],
    sixQuestions: {
      hoursRegistered: 170,
      hoursApproved: 168,
      hoursTarget: 360,
      hoursSource: "e-prácticas",
      assignedCount: 9,
      deliveredCount: 8,
      latestDeliverable: "Imágenes compuestas Tripack + lotes FB-10-NEG-*",
      driveFolderLabel: "Falabella / IBERIA / Felipe Ruiz & IMAGENES TRIPACK",
      driveUrl: SHEET_IBERIA,
      reviewerName: "Cesar Ortiz (Líder)",
      lastReviewDate: "2026-11-23",
      lastReviewFinding: "Reintentar archivo FB-10-NEG-65-CAF-80-2.xlsx (5/7 errores).",
      firstPassApprovedPct: 87,
      storeObservedSummary: "201 SKUs asignados en seguimiento.",
      storeDeclaredSummary: "En actualización.",
      storeCutDate: "2026-11-23 18:00",
      openBlocker: "Reintento pendiente de FB-10-NEG-65-CAF-80-2.xlsx.",
      blockerOwner: "Felipe Ruiz",
    },
  },
  {
    id: "drv_bienestar_coord",
    uid: null,
    name: "Equipo Bienestar",
    initials: "BL",
    areaId: "bienestar",
    hierarchyRole: "hr",
    roleTitle: "Coordinación · Bienestar Laboral",
    specialty: "Acompañamiento diario, clima y prevención de sobrecarga",
    brandsOrLots: ["Check-in Diario", "Acompañamiento 1:1"],
    university: "Área Personas · Privacidad Protegida",
    hoursCompleted: 260,
    hoursTarget: 360,
    hoursRemaining: 100,
    handoffRisk: false,
    saturdayRecoveryActive: false,
    saturdayDetail: null,
    pulseStatus: "al_dia",
    pulseReason: "Sesiones diarias activas · Notas personales estrictamente separadas de KPIs.",
    verifiedSkillIds: ["control_asistencia"],
    isConfidentialWellbeing: true,
    sixQuestions: {
      hoursRegistered: 260,
      hoursApproved: 260,
      hoursTarget: 360,
      hoursSource: "e-prácticas",
      assignedCount: 5,
      deliveredCount: 5,
      latestDeliverable: "Reporte agregado de clima (sin exponer casos personales)",
      driveFolderLabel: "Bienestar / Registro Privado (Acceso Restringido)",
      driveUrl: DRIVE_FALABELLA_ROOT,
      reviewerName: "Don Moisés (Dirección)",
      lastReviewDate: "2026-11-24",
      lastReviewFinding: "Protocolo de confidencialidad verificado: notas 1:1 aisladas del panel de productividad.",
      firstPassApprovedPct: 100,
      storeObservedSummary: "Cobertura transversal en las 14 áreas.",
      storeDeclaredSummary: "Check-in diario activo.",
      storeCutDate: "2026-11-24 10:00",
      openBlocker: null,
      blockerOwner: null,
    },
  },
];

function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase() || "PR"
  );
}

/**
 * Construye la cuadrilla completa fusionando los miembros vivos del store (`areaMembers` + `tasks`)
 * con la metadata real verificada de Drive / Seller Center.
 */
export function buildOrgSquadNodes(
  areaMembers: AreaMember[],
  tasks: Task[]
): SquadPersonNode[] {
  const fromStore: SquadPersonNode[] = areaMembers.map((m) => {
    const enrich = MEMBER_ENRICHMENTS[m.uid];
    const memberTasks = tasks.filter((t) => t.assigned_to === m.uid);
    const doneTasks = memberTasks.filter((t) => t.status === "completado").length;
    const remaining = Math.max(0, (m.hours_target || 360) - (m.hours_completed || 0));
    const hierarchyRole: SquadHierarchyRole =
      enrich?.hierarchyRole ||
      (m.role === "leader" ? "leader" : m.role === "hr" ? "hr" : "intern");
    const handoffRisk =
      (hierarchyRole === "leader" || hierarchyRole === "manager" || hierarchyRole === "hr") &&
      remaining <= 50;

    const sat = m.saturday_recovery;
    const satActive = Boolean(sat?.active);
    const satDetail = satActive
      ? `Sábado ${sat.start_time}–${sat.end_time} (${sat.hours}h · ${sat.status})`
      : null;

    const pulseStatus: OperationalPulseStatus =
      enrich?.pulseStatus ||
      (satActive || m.pending_recovery_hours > 0 ? "atencion" : "al_dia");

    const pulseReason =
      enrich?.pulseReason ||
      (satActive
        ? `Recupera horas el sábado (${satDetail}).`
        : "Jornada y entregas al día.");

    return {
      id: m.id,
      uid: m.uid,
      name: m.name,
      initials: initialsOf(m.name),
      areaId: m.area_id,
      hierarchyRole,
      roleTitle:
        enrich?.roleTitle ||
        (hierarchyRole === "leader"
          ? "Líder de Área"
          : hierarchyRole === "hr"
          ? "RR.HH."
          : "Practicante"),
      specialty: m.specialty,
      brandsOrLots: enrich?.brandsOrLots || [m.specialty],
      university: m.university || "Práctica Profesional",
      hoursCompleted: m.hours_completed || 0,
      hoursTarget: m.hours_target || 360,
      hoursRemaining: remaining,
      handoffRisk,
      saturdayRecoveryActive: satActive,
      saturdayDetail: satDetail,
      pulseStatus,
      pulseReason,
      verifiedSkillIds: enrich?.verifiedSkillIds || ["planillas_full"],
      sixQuestions: {
        hoursRegistered: m.hours_completed || 0,
        hoursApproved: enrich?.sixQuestions.hoursApproved ?? m.hours_completed ?? 0,
        hoursTarget: m.hours_target || 360,
        hoursSource: enrich?.sixQuestions.hoursSource || "e-prácticas",
        assignedCount: Math.max(memberTasks.length, enrich?.sixQuestions.fallbackAssigned ?? 0),
        deliveredCount: Math.max(doneTasks, enrich?.sixQuestions.fallbackDelivered ?? 0),
        latestDeliverable:
          enrich?.sixQuestions.latestDeliverable ||
          memberTasks[0]?.title ||
          "Seguimiento operativo del área",
        driveFolderLabel: enrich?.sixQuestions.driveFolderLabel || `Drive / ${m.area_id}`,
        driveUrl: enrich?.sixQuestions.driveUrl || DRIVE_FALABELLA_ROOT,
        reviewerName: enrich?.sixQuestions.reviewerName || "Líder de Área",
        lastReviewDate: enrich?.sixQuestions.lastReviewDate || "2026-11-24",
        lastReviewFinding:
          enrich?.sixQuestions.lastReviewFinding || "Sin observaciones críticas pendientes.",
        firstPassApprovedPct: enrich?.sixQuestions.firstPassApprovedPct ?? 92,
        storeObservedSummary:
          enrich?.sixQuestions.storeObservedSummary || "Operación dentro de parámetros esperados.",
        storeDeclaredSummary: enrich?.sixQuestions.storeDeclaredSummary || "Declarado al día.",
        storeCutDate: enrich?.sixQuestions.storeCutDate || "2026-11-24",
        openBlocker: enrich?.sixQuestions.openBlocker ?? null,
        blockerOwner: enrich?.sixQuestions.blockerOwner ?? null,
      },
    };
  });

  // Agregar integrantes reales de Drive que no estén duplicados por nombre en el store
  const existingNames = new Set(fromStore.map((p) => p.name.toLowerCase()));
  const extras = SUPPLEMENTAL_DRIVE_SQUAD_NODES.filter(
    (n) => !existingNames.has(n.name.toLowerCase())
  );

  return [...fromStore, ...extras];
}

/**
 * Motor de Bus Factor (Punto Único de Falla): evalúa cada habilidad verificada
 * para detectar si depende de 1 sola persona o si su titular principal tiene <= 50h restantes.
 */
export function computeSkillBusFactor(nodes: SquadPersonNode[]): SkillBusFactorReport[] {
  return VERIFIED_SKILLS_CATALOG.map((skill) => {
    const holders = nodes.filter((n) => n.verifiedSkillIds.includes(skill.id));
    const holdersCount = holders.length;
    const hasLeavingOwner = holders.some((h) => h.hoursRemaining <= 50);
    const isSinglePointOfFailure = holdersCount <= 1;

    let riskLevel: "critico" | "atencion" | "cubierto" = "cubierto";
    let riskMessage = `${holdersCount} integrantes dominan esta habilidad verificada.`;

    if (holdersCount === 0) {
      riskLevel = "critico";
      riskMessage = "Ningún integrante tiene esta habilidad verificada todavía.";
    } else if (holdersCount === 1) {
      riskLevel = "critico";
      riskMessage = `Punto Único de Falla: solo ${holders[0].name} domina «${skill.label}» (${holders[0].hoursRemaining}h restantes). Emparejar suplente.`;
    } else if (hasLeavingOwner) {
      const leaving = holders.filter((h) => h.hoursRemaining <= 50).map((h) => `${h.name} (${h.hoursRemaining}h)`).join(", ");
      riskLevel = "atencion";
      riskMessage = `Relevo próximo en «${skill.label}»: ${leaving}. Asegurar transferencia a sus pares.`;
    }

    return {
      skill,
      holders,
      holdersCount,
      isSinglePointOfFailure,
      hasLeavingOwner,
      riskLevel,
      riskMessage,
    };
  });
}
