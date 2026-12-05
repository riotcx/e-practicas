export type TaskStatus = "captura" | "definido" | "priorizado" | "esta_semana" | "hoy" | "en_ejecucion" | "revision" | "completado";
export type Priority = "P1" | "P2" | "P3";
export type UserRole = "admin" | "hr" | "leader" | "intern";
export type AssignedTo = string | null;

export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

export interface DaySchedule {
  active: boolean;
  start: string;
  end: string;
  mode: "Remoto" | "Presencial" | "Híbrido";
}

export interface SaturdayRecovery {
  active: boolean;
  date: string;
  start_time: string;
  end_time: string;
  hours: number;
  reason: string;
  status: "programado" | "confirmado" | "completado";
}

export interface AreaMember {
  id: string;
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  area_id: string;
  specialty: string;
  university?: string;
  weekly_schedule: Record<DayKey, DaySchedule>;
  hours_completed: number;
  hours_target: number;
  pending_recovery_hours: number;
  saturday_recovery: SaturdayRecovery;
  status: "activo" | "pausa" | "egresado";
  notes?: string;
  updated_at?: string;
}
export type ProjectStatus = "activo" | "pausado" | "archivado";
export type GoalTimeframe = "mes" | "año" | "largo_plazo";
export type ObjectiveStatus = "activo" | "completado" | "pausado" | "archivado";
export type ContentStatus = "idea" | "borrador" | "listo" | "publicado" | "analizado";
export type OppStatus = "nueva" | "contactada" | "respondio" | "conversación" | "reunion" | "propuesta" | "negociación" | "ganada" | "perdida" | "nutricion";

export interface Area {
  id: string;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  area_type: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  image_url: string;
  url: string;
  github_url: string;
  area_id: string | null;
  category: string;
  problem: string;
  solution: string;
  result: string;
  role: string;
  project_type: string;
  status: string;
  featured: boolean | number;
  completed_at: string | null;
  notes: string;
  created_at: string;
}

export interface Sprint {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: string;
  tasks?: Task[];
  completed_count?: number;
  total_count?: number;
  completion_rate?: number;
  closed_at?: string | null;
}

export interface Task {
  id: string; title: string; description: string; status: TaskStatus; priority: Priority;
  area_id: string | null; project_id: string | null; sprint_id: string | null;
  objective_id?: string | null;
  start_date?: string | null;
  due_date: string | null; created_at: string; completed_at: string | null;
  assigned_to?: AssignedTo;
}

export interface Goal {
  id: string; title: string; description: string; area_id: string | null;
  target: string; current: string; status: string; timeframe: GoalTimeframe; created_at: string;
}

export interface Objective {
  id: string;
  title: string;
  description?: string;
  area_id: string;
  target: string;
  current: string;
  status: ObjectiveStatus;
  goal_id: string | null;
  target_tasks?: number;
  created_at: string;
}

export interface Platform {
  id: string; name: string; icon: string; url: string; handle: string; description: string;
  purpose: string; type: string; status: string; audience_count: number; followers: number;
  reach: number; post_frequency: string; notes: string; last_activity: string | null;
  priority: string; area_id: string | null; created_at: string; updated_at: string;
}

export interface Community {
  id: string; name: string; platform: string; url: string; description: string; purpose: string;
  member_count: number; active_users: number; activity_frequency: string; created_date: string | null;
  status: string; goal: string; notes: string; area_id: string | null; created_at: string; updated_at: string;
}

export interface ContentIdea {
  id: string; title: string; idea: string; format: string; objective: string; status: ContentStatus;
  due_date: string | null; priority: string; cta: string; content: string; result: string;
  metrics: string; notes: string; area_id: string | null; platforms: string[]; created_at: string; updated_at: string;
}

export interface IdentityIdea {
  id: string; title: string; idea: string; category: string; objective: string;
  community_id: string | null; status: string; area_id: string | null; created_at: string; updated_at: string;
}

export interface FunnelStage { id: string; name: string; description: string; sort_order: number; area_id: string | null; created_at: string; latest_value?: number; }
export interface FunnelEntry { id: string; funnel_stage_id: string; value: number; area_id: string | null; recorded_at: string; created_at: string; }
export interface Metric { id: string; name: string; value: number; unit: string; category: string; source: string; platform_id: string | null; area_id: string | null; recorded_at: string; created_at: string; }

export interface Profile {
  id: string; area_id: string; name: string; title: string; avatar: string;
  short_bio: string; long_bio: string; location: string; languages: string;
  availability: string; professional_type: string; specialty: string;
  years_experience: string; professional_goal: string; current_status: string;
  tagline: string; email: string; website: string; created_at: string; updated_at: string;
}

export interface Skill {
  id: string; name: string; category: string; level: string; description: string;
  experience: string; featured: number; status: string; area_id: string | null;
  notes: string; projects: string[]; technologies: string[]; created_at: string; updated_at: string;
}

export interface Technology {
  id: string; name: string; category: string; area_id: string | null;
  skills: string[]; projects: string[]; created_at: string;
}

export interface Service {
  id: string; name: string; description: string; category: string; price_min: number;
  price_max: number; currency: string; time_estimate: string; status: string;
  featured: number; area_id: string | null; notes: string; skills: string[];
  created_at: string; updated_at: string;
}

export interface OpportunityActivity {
  id: string;
  type: "llamada" | "correo" | "mensaje" | "reunion" | "seguimiento" | "propuesta" | "nota" | "cambio_etapa";
  description: string;
  created_at: string;
  author_id?: string;
}

export interface Opportunity {
  id: string;
  name: string;
  company: string;
  type: string;
  source: string;
  service_id: string | null;
  value: number;
  currency: string;
  status: OppStatus;
  area_id: string | null;
  next_action: string;
  notes: string;
  created_at: string;
  updated_at: string;
  // Campos extendidos Vision Nex
  contact_name?: string;
  email?: string;
  phone?: string;
  channel?: string;
  product_id?: string | null;
  offer_id?: string | null;
  probability?: number; // 0-100%
  owner_id?: string;
  last_activity_at?: string;
  next_action_at?: string;
  next_action_desc?: string;
  expected_close_date?: string;
  lost_reason?: string;
  activities?: OpportunityActivity[];
}

export interface Achievement {
  id: string; name: string; description: string; icon: string;
  project_id: string | null; area_id: string | null; created_at: string;
}

export interface ProofItem {
  id: string; name: string; description: string; type: string; url: string;
  project_id: string | null; skill_id: string | null; area_id: string | null; created_at: string;
}

export interface CareerEntry {
  id: string; type: string; title: string; organization: string; location: string;
  start_date: string | null; end_date: string | null; description: string;
  area_id: string | null; created_at: string;
}

export type OfferStatus = "draft" | "review" | "ready_to_test" | "validating" | "active" | "paused" | "retired";

export interface Offer {
  id: string;
  name: string;
  description: string;
  service_id: string | null;
  price_min: number;
  price_max: number;
  currency: string;
  delivery_time: string;
  status: string;
  featured: number | boolean;
  area_id: string | null;
  items: { id: string; name: string; sort_order: number }[];
  created_at: string;
  updated_at: string;
  // Campos extendidos Vision Nex
  product_id?: string | null;
  tagline?: string;
  expected_outcome?: string;
  deliverables?: string[];
  exclusions?: string[];
  payment_terms?: string;
  advance_percentage?: number;
  warranty?: string;
  version?: number;
  offer_status?: OfferStatus;
}

export type ClientHealthStatus = "excelente" | "buena" | "atencion" | "critica";

export interface Client {
  id: string;
  name: string;
  company: string;
  contact_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  linkedin: string;
  instagram: string;
  location: string;
  source: string;
  notes: string;
  status: string; // "onboarding" | "activo" | "en_riesgo" | "pausado" | "renovacion" | "finalizado" | "perdido"
  area_id: string | null;
  created_at: string;
  updated_at: string;
  // Campos extendidos Vision Nex
  offer_id?: string | null;
  product_id?: string | null;
  start_date?: string | null;
  total_billed?: number;
  monthly_recurring_revenue?: number;
  health_status?: ClientHealthStatus;
  health_reason?: string;
  next_renewal_date?: string | null;
  next_review_date?: string | null;
  assigned_to?: "Brandon" | "Nicolás" | "Ambos" | null;
}

export type DeliveryDetailedStatus =
  | "onboarding"
  | "info_pendiente"
  | "listo_para_producir"
  | "en_produccion"
  | "qa_interno"
  | "revision_cliente"
  | "correcciones"
  | "entregado"
  | "mantenimiento";

export interface Delivery {
  id: string;
  name: string;
  client_id: string | null;
  offer_id: string | null;
  project_id: string | null;
  status: string; // "pendiente" | "en_produccion" | "revision" | "entregado"
  due_date: string | null;
  price: number;
  currency: string;
  area_id: string | null;
  created_at: string;
  updated_at: string;
  // Campos extendidos Vision Nex
  product_id?: string | null;
  scope?: string;
  deliverables?: string[];
  progress_percentage?: number;
  task_ids?: string[];
  owner_id?: string;
  start_date?: string | null;
  completed_at?: string | null;
  sla_days?: number;
  is_delayed?: boolean;
  blocked_by?: "none" | "internal" | "client";
  blocked_reason?: string;
  detailed_status?: DeliveryDetailedStatus;
}

export interface Testimonial {
  id: string; client_id: string | null; text: string; rating: number; service: string;
  project_id: string | null; url: string; publish_permission: number; featured: number;
  area_id: string | null; created_at: string;
}

export interface Document {
  id: string; title: string; category: string; url: string; description: string;
  product_id: string | null; service_id: string | null; offer_id: string | null;
  status: string; tags: string; notes: string; area_id: string | null; created_at: string;
}

export interface Transaction {
  id: string; amount: number; type: string; date: string; category: string;
  source: string; description: string; method: string; status: string;
  reference: string; area_id: string | null; created_at: string;
}

export interface CaseStudy {
  id: string; title: string; project_id: string | null; problem: string; context: string;
  solution: string; process_text: string; technologies: string; result: string;
  metrics: string; learning: string; images: string; links: string;
  featured: number; area_id: string | null; created_at: string; updated_at: string;
}

export interface Routine {
  id: string; name: string; time: string; days: string; duration_minutes: number;
  steps: string; active: number; area_id: string | null; created_at: string; updated_at: string;
}

export interface Habit {
  id: string; name: string; frequency: string; target_value: number; unit: string;
  streak: number; active: number; category: string; area_id: string | null;
  today_log?: { id: string; status: string; date: string } | null;
  logs?: { id: string; status: string; date: string }[];
  created_at: string; updated_at: string;
}

export interface PersonalAdminItem {
  id: string; title: string; type: string; due_date: string | null; status: string;
  cost: number; notes: string; area_id: string | null; created_at: string; updated_at: string;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  captura: "Captura", definido: "Definido", priorizado: "Priorizado",
  esta_semana: "Esta semana", hoy: "Hoy",
  en_ejecucion: "En ejecución", revision: "Revisión", completado: "Completado",
};

export const STATUS_ORDER: TaskStatus[] = ["captura", "definido", "priorizado", "esta_semana", "hoy", "en_ejecucion", "revision", "completado"];

// Estados activos de la interfaz (excluye esta_semana y hoy)
export const ACTIVE_STATUS_ORDER: TaskStatus[] = ["captura", "definido", "priorizado", "en_ejecucion", "revision", "completado"];

export const CONTENT_STATUS_LABELS: Record<ContentStatus, string> = {
  idea: "Idea", borrador: "Borrador", listo: "Listo", publicado: "Publicado", analizado: "Analizado",
};

export const CONTENT_STATUS_ORDER: ContentStatus[] = ["idea", "borrador", "listo", "publicado", "analizado"];

export const OPP_STATUS_LABELS: Record<OppStatus, string> = {
  nueva: "Prospecto Identificado",
  contactada: "Contactado",
  respondio: "Respondió",
  conversación: "En Conversación",
  reunion: "Reunión Agendada",
  propuesta: "Propuesta Enviada",
  negociación: "En Negociación",
  ganada: "Cliente Ganado",
  perdida: "Oportunidad Perdida",
  nutricion: "En Nutrición",
};

export const OPP_STATUS_ORDER: OppStatus[] = [
  "nueva",
  "contactada",
  "respondio",
  "conversación",
  "reunion",
  "propuesta",
  "negociación",
  "ganada",
  "perdida",
  "nutricion",
];

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  activo: "Activo", pausado: "Pausado", archivado: "Archivado",
};

export const PRIORITY_COLOR: Record<Priority, string> = {
  P1: "text-danger border-danger/40 bg-danger/10",
  P2: "text-signal border-signal/40 bg-signal/10",
  P3: "text-muted border-border bg-panelRaised",
};

export type ReviewStatus = "draft" | "completed" | "closed";

export interface ReviewSnapshot {
  total: number;
  done: number;
  pending: number;
  carried_over_count: number;
  focus_seconds?: number;
  completion_rate: number;
  saved_at?: string;
  planned_count?: number;
  added_during_week_count?: number;
  overdue_count?: number;
  success_rate?: number;
  score?: number;
  area_metrics?: Record<string, { total: number; done: number; pending: number; rate: number }>;
}

export interface WeeklyExperiment {
  hypothesis: string;
  action: string;
  metric: string;
  success_condition: string;
  review_date: string;
}

export interface ReviewTaskDecision {
  action: "completed" | "rescheduled" | "reassigned" | "priority_changed" | "blocked" | "backlog" | "dismissed";
  reason?: string;
  preventive_action?: string;
  new_due_date?: string;
  new_assigned_to?: string;
  new_priority?: Priority;
  root_cause?: string;
  timestamp?: string;
}

export interface ReviewEntry {
  id: string;
  week_start: string;
  week_end: string;
  status?: ReviewStatus;
  sprint_id?: string | null;
  // Campos clásicos preservados para retrocompatibilidad total
  what_worked: string;
  what_didnt: string;
  what_learned: string;
  what_change: string;
  // Campos avanzados de diagnóstico y retrospectiva profunda
  score?: number; // 1 - 10
  area_reviews?: Record<
    string,
    {
      answers: Record<string, string>;
      main_win?: string;
      main_blocker?: string;
    }
  >;
  synthesis?: {
    biggest_progress?: string;
    biggest_blocker?: string;
    time_leak?: string;
    key_decision?: string;
    confirmed_assumption?: string;
    refuted_assumption?: string;
    reusable_learning?: string;
    evidence_task_ids?: string[];
  };
  next_week?: {
    maintain?: string;
    eliminate?: string;
    start?: string;
    non_negotiable_priority?: string;
    experiment?: WeeklyExperiment;
    created_task_ids?: string[];
  };
  task_decisions?: Record<string, ReviewTaskDecision>;
  snapshot?: ReviewSnapshot;
  created_at?: string;
  updated_at?: string;
  closed_at?: string | null;
  user_id?: string;
}

// --- Sistema de Aprendizajes (Meta Mensual, Retos, Tesis, Aplicación y Banco de Apuntes) ---

export type LearningMilestoneStatus =
  | "bloqueado"
  | "disponible"
  | "en_progreso"
  | "completado"
  | "revisado";

export interface LearningMilestone {
  id: string;
  title: string;
  completed: boolean;
  notes_url?: string;
  summary?: string;
  order: number;
  description?: string;
  objective?: string;
  status?: LearningMilestoneStatus;
  owner_uid?: string;
  resources?: { title: string; url: string }[];
  completion_criteria?: string;
  expected_learning?: string;
  task_ids?: string[];
  dependency_id?: string;
  target_date?: string;
  final_reflection?: string;
}

export interface PartnerLearningTrack {
  uid: string;
  partner_name: string; // "Brandon" o "Nicolás"
  topic: string;
  master_doc_url?: string;
  milestones: LearningMilestone[];
  thesis_title: string;
  thesis_completed: boolean;
  thesis_doc_url?: string;
}

export interface MonthlyLearningPodcast {
  title: string;
  completed: boolean;
  recording_url?: string;
  scheduled_date?: string;
  notes?: string;
}

export type MonthlyPlanStatus =
  | "planificado"
  | "activo"
  | "en_revision"
  | "cerrado"
  | "completado"
  | "archivado";

export interface MonthlyLearningSynthesis {
  summary?: string;
  top_learnings?: string[];
  main_theses?: string[];
  applications_done?: string[];
  key_results?: string[];
  discarded_ideas?: string[];
  open_questions?: string[];
  knowledge_transferred_to?: { context: string; note: string }[];
  recommended_next_topic?: string;
  closed_at?: string;
}

export interface MonthlyLearningPlan {
  id: string;
  month_key: string; // ej. "2026-09"
  month_name: string; // ej. "Septiembre 2026"
  central_quote: string; // ej. "Septiembre: IA & Prompting + Marketing & Growth"
  central_question?: string; // Pregunta central rectora del mes
  description?: string;
  objective?: string;
  start_date?: string;
  end_date?: string;
  status: MonthlyPlanStatus;
  brandon_track: PartnerLearningTrack;
  nicolas_track: PartnerLearningTrack;
  podcast: MonthlyLearningPodcast;
  synthesis?: MonthlyLearningSynthesis;
  created_at: string;
  updated_at: string;
}

export type LearningPlatform = "youtube" | "podcast" | "articulo" | "libro" | "otro";

export type QuickNoteInboxStatus =
  | "capturado"
  | "por_revisar"
  | "convertido_en_aprendizaje"
  | "relacionado_con_reto"
  | "convertido_en_tesis"
  | "convertido_en_aplicacion"
  | "archivado"
  | "descartado";

export interface RandomLearningItem {
  id: string;
  title: string;
  platform: LearningPlatform;
  source_url?: string;
  category: string;
  learner_uid: string;
  notes_doc_url?: string;
  key_takeaways: string[];
  duration_minutes?: number;
  inbox_status?: QuickNoteInboxStatus;
  discard_reason?: string;
  converted_learning_id?: string;
  shared_with_partner?: boolean;
  created_at: string;
}

export type LearningContext =
  | "personal"
  | "vision_nex"
  | "titan"
  | "personal_brand"
  | "work_os"
  | "other";

export const LEARNING_CONTEXT_LABELS: Record<LearningContext, string> = {
  personal: "Personal / SER",
  vision_nex: "Vision Nex",
  titan: "El Titán",
  personal_brand: "Marca Personal",
  work_os: "Work OS",
  other: "Otro Contexto",
};

export type LearningCycleStage =
  | "capturado"
  | "comprendido"
  | "con_tesis"
  | "con_aplicacion"
  | "aplicado"
  | "medido"
  | "incorporado";

export const LEARNING_CYCLE_LABELS: Record<LearningCycleStage, string> = {
  capturado: "1. Capturado",
  comprendido: "2. Comprendido (Palabras Propias)",
  con_tesis: "3. Con Tesis Formulada",
  con_aplicacion: "4. En Aplicación / Experimento",
  aplicado: "5. Acción Aplicada",
  medido: "6. Resultado Medido",
  incorporado: "7. Incorporado al Sistema",
};

export interface StructuredLearning {
  id: string;
  title: string;
  learner_uid: string;
  month_key: string;
  topic?: string;
  milestone_id?: string;
  source?: string;
  source_type: "youtube" | "podcast" | "articulo" | "libro" | "experiencia" | "conversacion" | "otro";
  source_url?: string;
  date: string;
  summary?: string;
  own_words: string; // Aprendizaje formulado en palabras propias (condición epistemológica)
  why_it_matters?: string; // Por qué importa
  relevance: "alta" | "media" | "baja";
  tags?: string[];
  target_contexts: LearningContext[];
  thesis_ids?: string[];
  task_ids?: string[];
  cycle_stage: LearningCycleStage;
  created_at: string;
  updated_at: string;
}

export type ThesisConfidenceLevel = "bajo" | "medio" | "alto";

export type ThesisStatus =
  | "borrador"
  | "en_desarrollo"
  | "lista_para_probar"
  | "en_validacion"
  | "respaldada"
  | "parcialmente_respaldada"
  | "refutada"
  | "archivada";

export const THESIS_STATUS_LABELS: Record<ThesisStatus, string> = {
  borrador: "Borrador",
  en_desarrollo: "En Desarrollo",
  lista_para_probar: "Lista para Probar",
  en_validacion: "En Validación",
  respaldada: "Respaldada con Evidencia",
  parcialmente_respaldada: "Parcialmente Respaldada",
  refutada: "Refutada",
  archivada: "Archivada",
};

export interface LearningThesis {
  id: string;
  statement: string; // Afirmación argumentada y falsable
  reasoning: string; // Razonamiento lógico
  learning_ids: string[]; // Aprendizajes que la sustentan
  initial_evidence?: string;
  counterarguments?: string;
  confidence_level: ThesisConfidenceLevel;
  target_contexts: LearningContext[];
  validation_method?: string; // Cómo se probará en la práctica
  status: ThesisStatus;
  owner_uid: string;
  month_key: string;
  created_at: string;
  updated_at: string;
}

export type ApplicationStatus =
  | "draft"
  | "planned"
  | "running"
  | "completed"
  | "cancelled"
  | "inconclusive";

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  draft: "Borrador",
  planned: "Planificada",
  running: "En Ejecución",
  completed: "Completada",
  cancelled: "Cancelada",
  inconclusive: "Inconclusa",
};

export type ApplicationDecision = "adopt" | "iterate" | "discard" | "test_again";

export const APPLICATION_DECISION_LABELS: Record<ApplicationDecision, string> = {
  adopt: "Adoptar como Estándar",
  iterate: "Iterar Ajustando Variables",
  discard: "Descartar",
  test_again: "Volver a Probar con Mayor Muestra",
};

export interface LearningApplication {
  id: string;
  learning_id?: string;
  thesis_id?: string;
  title: string;
  context: LearningContext;
  hypothesis?: string; // Qué creemos que pasará
  action: string; // Acción concreta observable
  expected_result: string; // Qué resultado esperábamos
  primary_metric?: string; // Métrica de medición
  baseline?: number; // Línea base
  target?: number; // Objetivo numérico
  owner_id: string; // BRANDON_UID | NICOLAS_UID
  start_date?: string;
  review_date?: string;
  status: ApplicationStatus;
  task_ids?: string[]; // IDs de tareas técnicas en Work OS
  actual_result?: string; // Qué ocurrió realmente
  evidence?: string[]; // Enlaces o notas de evidencia
  new_learning?: string; // Qué cambió en la comprensión tras aplicar
  decision?: ApplicationDecision;
  created_at: string;
  updated_at: string;
}

// --- Content OS: Sistema Operacional de Contenido por Hitos (Marca Personal) ---

export interface ContentHito {
  id: string;
  name: string;
  owner_uid: string; // BRANDON_UID | NICOLAS_UID | "ambos"
  icon: string;
  color?: string;
  meaning: string; // Propósito profundo / filtro editorial
  order: number;
  created_at: string;
  updated_at: string;
}

export interface ContentReferente {
  id: string;
  hito_id: string;
  owner_uid: string;
  name: string;
  platform: string;
  link: string;
  photo_url?: string;
  notes?: string;
  what_we_like?: string;
  editing_style?: string;
  narrative?: string;
  aesthetics?: string;
  format?: string;
  reason?: string;
  created_at: string;
}

export type ContentNarrativeType =
  | "contenido_completo"
  | "proceso_progreso"
  | "ensenanza"
  | "conectar";

export const CONTENT_NARRATIVE_LABELS: Record<ContentNarrativeType, string> = {
  contenido_completo: "Contenido Completo",
  proceso_progreso: "Proceso / Progreso",
  ensenanza: "Enseñanza",
  conectar: "Conectar",
};

export type ContentOperationalStatus =
  | "idea"
  | "seleccionado"
  | "guion"
  | "grabando"
  | "grabado"
  | "editando"
  | "listo"
  | "programado"
  | "publicado"
  | "analizado";

export const CONTENT_OPERATIONAL_LABELS: Record<ContentOperationalStatus, string> = {
  idea: "Idea",
  seleccionado: "Seleccionado",
  guion: "Guion",
  grabando: "Grabando",
  grabado: "Grabado",
  editando: "Editando",
  listo: "Listo",
  programado: "Programado",
  publicado: "Publicado",
  analizado: "Analizado",
};

export const CONTENT_OPERATIONAL_ORDER: ContentOperationalStatus[] = [
  "idea",
  "seleccionado",
  "guion",
  "grabando",
  "grabado",
  "editando",
  "listo",
  "programado",
  "publicado",
  "analizado",
];

export interface ContentMetrics {
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  followers?: number;
  retention_pct?: number;
}

export interface ContentComment {
  id: string;
  author_uid: string;
  author_name: string;
  text: string;
  created_at: string;
}

export interface ContentHookSuggestion {
  id: string;
  author_uid: string;
  author_name: string;
  text: string;
  created_at: string;
}

export interface ContentItem {
  id: string;
  hito_id: string | null; // null si está en la bandeja general (Inbox)
  owner_uid: string; // BRANDON_UID | NICOLAS_UID
  title: string;
  description?: string;
  narrative_type: ContentNarrativeType;
  operational_status: ContentOperationalStatus;
  platform: string; // Instagram Reels, TikTok, YouTube Shorts, YouTube Largo, etc.
  priority: Priority;
  file_type?: string; // "video_vertical", "video_horizontal", "foto", "clip", "b_roll", "audio", "nota"
  raw_material_links?: string[]; // Links a Drive / OneDrive / carpetas de archivos
  script_text?: string;
  hook?: string;
  cta?: string;
  notes?: string;
  scheduled_date?: string; // Fecha prevista
  published_date?: string; // Fecha real
  published_url?: string;
  metrics?: ContentMetrics;
  why_worked?: string;
  why_failed?: string;
  learning_takeaway?: string;
  comments?: ContentComment[];
  suggested_hooks?: ContentHookSuggestion[];
  needs_review?: boolean;
  created_at: string;
  updated_at: string;
}

export type CompetitorType = "direct" | "indirect" | "tool" | "internal_solution" | "do_nothing";
export type ThreatLevel = "bajo" | "medio" | "alto";

export interface MarketFinding {
  id: string;
  observation: string;
  evidence: string;
  interpretation: string;
  potential_impact: string;
  related_hypothesis_id?: string;
  created_at: string;
}

export interface MarketCompetitor {
  id: string;
  area_id: string;
  name: string;
  category: string; // "Visión Nex", "App Titán", etc.
  website_url?: string;
  social_url?: string;
  value_proposition: string;
  pricing_model: string; // "Suscripción", "Ticket Alto", "Freemium", "A Medida", etc.
  estimated_pricing?: string; // ej: "$1,500 - $5,000 USD" o "$9.99/mes"
  threat_level: ThreatLevel;
  strengths: string[];
  weaknesses: string[];
  our_advantage: string;
  actionable_opportunities: string[];
  created_at: string;
  updated_at: string;
  // Campos de Inteligencia Viva
  competitor_type?: CompetitorType;
  confidence_level?: "baja" | "media" | "alta";
  sources?: string;
  owner_id?: string;
  next_review_at?: string;
  findings?: MarketFinding[];
}

// ============================================================================
// WORK OS — DOMINIO FINANZAS & ADMINISTRACIÓN
// ============================================================================

export type Currency = "CLP" | "USD" | "EUR";

export type AccountType = "bank" | "wallet" | "cash" | "reserve" | "credit_card";

export interface FinanceAccount {
  id: string;
  name: string;
  institution: string;
  account_type: AccountType;
  currency: Currency;
  account_number_masked?: string;
  current_balance: number;
  initial_balance: number;
  is_active: boolean;
  is_default?: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type TransactionType = "income" | "expense" | "transfer" | "adjustment";
export type ReconciliationStatus = "reconciled" | "pending";

export interface FinanceTransaction {
  id: string;
  account_id: string;
  transaction_type: TransactionType;
  amount: number;
  currency: Currency;
  date: string;
  description: string;
  category: string;
  reference_id?: string;
  destination_account_id?: string;
  reconciliation_status: ReconciliationStatus;
  reconciled_at?: string | null;
  created_by: string;
  created_at: string;
}

export type BillingStatus = "borrador" | "emitida" | "pendiente" | "parcial" | "cobrado" | "vencido" | "cancelado";

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string;
  account_id: string;
  reference?: string;
  notes?: string;
  recorded_by: string;
}

export interface FinanceIncome {
  id: string;
  title: string;
  client_name: string;
  client_rut_tax_id?: string;
  project_id?: string | null;
  category: string;
  amount_total: number;
  amount_collected: number;
  amount_pending: number;
  currency: Currency;
  invoice_number?: string;
  issue_date: string;
  due_date: string;
  billing_status: BillingStatus;
  account_id: string;
  payment_method?: string;
  payments?: PaymentRecord[];
  notes?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type ExpenseClassification = "fijo" | "variable";
export type ExpenseType = "operativo" | "inversion" | "extraordinario";
export type ExpenseStatus = "borrador" | "pendiente" | "aprobado" | "pagado" | "cancelado";

export interface FinanceExpense {
  id: string;
  title: string;
  supplier_id?: string | null;
  supplier_name: string;
  category: string;
  cost_center?: string;
  classification: ExpenseClassification;
  expense_type: ExpenseType;
  amount_total: number;
  amount_paid: number;
  amount_pending: number;
  currency: Currency;
  invoice_number?: string;
  due_date: string;
  payment_date?: string | null;
  status: ExpenseStatus;
  account_id: string;
  payments?: PaymentRecord[];
  approved_by?: string | null;
  notes?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface FinanceBudget {
  id: string;
  period: string; // e.g. "2026-09"
  category: string;
  amount_budgeted: number;
  currency: Currency;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface FinanceSupplier {
  id: string;
  name: string;
  rut_tax_id?: string;
  contact_email?: string;
  contact_phone?: string;
  category: string;
  payment_terms_days?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type BillingFrequency = "mensual" | "anual" | "trimestral";

export interface FinanceSubscription {
  id: string;
  name: string;
  supplier_id?: string | null;
  amount: number;
  currency: Currency;
  frequency: BillingFrequency;
  renewal_date: string;
  payment_account_id?: string;
  category: string;
  status: "activa" | "pausada" | "cancelada";
  owner_uid?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type AssetCategory = "hardware" | "software_license" | "muebles" | "otro";
export type AssetStatus = "operativo" | "en_reparacion" | "baja" | "vendido";

export interface FinanceAsset {
  id: string;
  name: string;
  category: AssetCategory;
  serial_number?: string;
  purchase_date: string;
  purchase_price: number;
  currency: Currency;
  assigned_to?: string;
  status: AssetStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type ContractType = "cliente" | "proveedor" | "sociedad" | "laboral" | "nda" | "otro";
export type ContractStatus = "vigente" | "por_renovar" | "terminado";

export interface FinanceContract {
  id: string;
  title: string;
  party_name: string;
  contract_type: ContractType;
  start_date: string;
  end_date?: string | null;
  amount_value?: number;
  currency?: Currency;
  drive_link?: string;
  status: ContractStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CompanyPartner {
  name: string;
  rut: string;
  share_pct: number;
  role: string;
  email: string;
}

export interface FinanceCompanyProfile {
  id: string;
  legal_name: string;
  trade_name: string;
  rut: string;
  address: string;
  economic_activity: string;
  partners: CompanyPartner[];
  tax_regime?: string;
  created_at: string;
  updated_at: string;
}

export interface FinanceCloseChecklist {
  all_invoices_registered: boolean;
  all_expenses_captured: boolean;
  bank_accounts_reconciled: boolean;
  taxes_accrued: boolean;
  partner_withdrawals_verified: boolean;
}

export interface FinanceMonthlyClose {
  id: string;
  period: string; // e.g. "2026-09"
  status: "open" | "closed";
  total_income_clp: number;
  total_expenses_clp: number;
  net_profit_clp: number;
  ending_cash_clp: number;
  closed_by?: string;
  closed_at?: string | null;
  reopened_by?: string;
  reopened_at?: string | null;
  reopen_reason?: string;
  checklist: FinanceCloseChecklist;
  snapshot?: any;
  created_at: string;
  updated_at: string;
}

export type DecisionCategory = "inversion" | "contratacion" | "precio" | "ahorro" | "estrategica";
export type DecisionStatus = "propuesta" | "aprobada" | "descartada" | "ejecutada";

export interface FinanceDecision {
  id: string;
  title: string;
  date: string;
  category: DecisionCategory;
  impact_expected: string;
  estimated_amount?: number;
  currency?: Currency;
  author_uid: string;
  author_name: string;
  status: DecisionStatus;
  actual_result?: string;
  created_at: string;
  updated_at: string;
}

export interface FinanceAuditLog {
  id: string;
  action: string;
  entity: string;
  entity_id: string;
  performed_by: string;
  details: string;
  timestamp: string;
}

// ============================================================================
// WORK OS — DOMINIO VISION NEX (OPERACIONES, PRODUCTO & CRM B2B)
// ============================================================================

export type ProductLifecycle =
  | "idea"
  | "discovery"
  | "building"
  | "mvp"
  | "validation"
  | "selling"
  | "optimization"
  | "scalable"
  | "paused"
  | "retired";

export const PRODUCT_LIFECYCLE_LABELS: Record<ProductLifecycle, string> = {
  idea: "Idea / Concepto",
  discovery: "Discovery de Mercado",
  building: "En Construcción",
  mvp: "MVP Listo",
  validation: "En Validación Comercial",
  selling: "Vendiendo / Primeros Clientes",
  optimization: "Optimización de Operaciones",
  scalable: "Escalable & Repetible",
  paused: "Pausado",
  retired: "Retirado",
};

export const PRODUCT_LIFECYCLE_ORDER: ProductLifecycle[] = [
  "idea",
  "discovery",
  "building",
  "mvp",
  "validation",
  "selling",
  "optimization",
  "scalable",
  "paused",
  "retired",
];

export interface CompanyProduct {
  id: string;
  area_id: string;
  name: string;
  description: string;
  lifecycle_stage: ProductLifecycle;
  target_segment: string;
  problem_solved: string;
  expected_outcome: string;
  delivery_model?: string; // "Software SaaS" | "Desarrollo a Medida" | "Consultoría / High-Ticket" | "Híbrido"
  reference_price: number;
  estimated_cost: number;
  currency: "CLP" | "USD";
  owner_id?: string;
  project_id?: string | null;
  risks?: string[];
  dependencies?: string[];
  next_step?: string;
  created_at: string;
  updated_at: string;
}

export type HypothesisCategory =
  | "market"
  | "customer"
  | "problem"
  | "product"
  | "offer"
  | "pricing"
  | "channel"
  | "sales"
  | "delivery"
  | "retention";

export const HYPOTHESIS_CATEGORY_LABELS: Record<HypothesisCategory, string> = {
  market: "Mercado & Tendencia",
  customer: "Segmento / Perfil Cliente",
  problem: "Gravedad del Problema",
  product: "Solución de Producto",
  offer: "Empaquetamiento de Oferta",
  pricing: "Disposición a Pagar / Precio",
  channel: "Canal de Adquisición",
  sales: "Conversión Comercial",
  delivery: "Entrega Operativa / SLA",
  retention: "Retención / Expansión",
};

export type HypothesisStatus =
  | "draft"
  | "testing"
  | "validated"
  | "partially_validated"
  | "rejected"
  | "inconclusive";

export const HYPOTHESIS_STATUS_LABELS: Record<HypothesisStatus, string> = {
  draft: "Borrador",
  testing: "En Validación / Experimento",
  validated: "Validada por Evidencia",
  partially_validated: "Parcialmente Validada",
  rejected: "Refutada / Descartada",
  inconclusive: "Inconclusa / Requiere Más Muestra",
};

export type EvidenceType =
  | "conversation"
  | "survey"
  | "observation"
  | "payment"
  | "real_usage"
  | "stated_intent"
  | "benchmark"
  | "internal_data";

export const EVIDENCE_TYPE_WEIGHTS: Record<EvidenceType, { weight: number; label: string }> = {
  payment: { weight: 1.0, label: "Pago Real / Contrato Firmado" },
  real_usage: { weight: 0.9, label: "Uso Real en Producción" },
  conversation: { weight: 0.6, label: "Conversación Cualitativa 1 a 1" },
  survey: { weight: 0.5, label: "Encuesta Estructurada" },
  stated_intent: { weight: 0.4, label: "Intención Declarada (sin pago)" },
  observation: { weight: 0.4, label: "Observación de Comportamiento" },
  benchmark: { weight: 0.3, label: "Benchmark de Competidores" },
  internal_data: { weight: 0.3, label: "Dato Histórico Interno" },
};

export interface HypothesisEvidence {
  id: string;
  type: EvidenceType;
  source: string;
  date: string;
  sample_size?: number;
  observed_data: string;
  file_or_url?: string;
  confidence: "baja" | "media" | "alta";
}

export interface BusinessHypothesis {
  id: string;
  area_id: string;
  title: string;
  category: HypothesisCategory;
  statement: string;
  validation_method: string;
  target_sample?: number;
  success_criteria: string;
  owner_id?: string;
  status: HypothesisStatus;
  evidence_items?: HypothesisEvidence[];
  result?: string;
  learning?: string;
  decision?: "maintain" | "modify" | "discard" | "test_again";
  next_action?: string;
  created_at: string;
  review_date?: string;
  closed_at?: string;
}

export interface CompanyIdentityProfile {
  id: string;
  area_id: string;
  name: string;
  purpose: string;
  main_problem: string;
  priority_customer: string;
  value_proposition: string;
  differentiators: string[];
  tone_and_personality: string[];
  what_we_are_not: string[];
  allowed_promises: string[];
  prohibited_promises: string[];
  proof_of_work: string[];
  core_objections: Array<{
    id: string;
    objection: string;
    counter_argument: string;
    evidence: string;
  }>;
  status: "sin_configurar" | "borrador" | "en_revision" | "validandose" | "vigente" | "reemplazada";
  created_at: string;
  updated_at: string;
}

export type CompanyMaturityLevel =
  | "no_iniciado"
  | "en_definicion"
  | "en_construccion"
  | "en_validacion"
  | "operativo"
  | "bloqueado"
  | "optimizando";

export const MATURITY_LEVEL_CONFIG: Record<
  CompanyMaturityLevel,
  { label: string; color: string; badgeClass: string }
> = {
  no_iniciado: { label: "No Iniciado", color: "#8E8E93", badgeClass: "bg-muted/10 text-muted border-border" },
  en_definicion: { label: "En Definición", color: "#F5A623", badgeClass: "bg-signal/10 text-signal border-signal/30" },
  en_construccion: { label: "En Construcción", color: "#5AC8FA", badgeClass: "bg-sky-500/10 text-sky-400 border-sky-500/30" },
  en_validacion: { label: "En Validación", color: "#B58AF5", badgeClass: "bg-purple-500/10 text-purple-400 border-purple-500/30" },
  operativo: { label: "Operativo", color: "#3DDC97", badgeClass: "bg-done/10 text-done border-done/30" },
  bloqueado: { label: "Bloqueado", color: "#E5484D", badgeClass: "bg-danger/10 text-danger border-danger/30" },
  optimizando: { label: "Optimizando", color: "#30D158", badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
};

export interface MaturityDimension {
  dimension: "mercado" | "identidad" | "producto" | "oferta" | "outbound" | "clientes" | "entregas" | "medicion";
  label: string;
  level: CompanyMaturityLevel;
  reason: string;
  evidence: string;
  next_step_required: string;
}

export interface BottleneckDiagnosis {
  area: "mercado" | "identidad" | "producto" | "oferta" | "outbound" | "seguimiento" | "propuestas" | "cierre" | "entrega" | "retencion";
  title: string;
  description: string;
  evidence: string;
  condition_triggered: string;
  impact: string;
  item_to_review: string;
  recommended_action: string;
}

export interface NextBestActionRecommendation {
  priority: "alta" | "critica" | "media";
  headline: string;
  reasoning: string;
  action_type: "create_task" | "define_offer" | "follow_up" | "validate_hypo" | "review_delivery";
  suggested_task_title: string;
  suggested_assignee?: "Brandon" | "Nicolás" | "Ambos";
  suggested_due_days?: number;
}

export interface PipelineMetrics {
  raw_total: number;
  weighted_total: number;
  active_count: number;
  won_count: number;
  lost_count: number;
  stalled_count: number;
  needs_follow_up_count: number;
  currency: string;
  stage_breakdown: Record<string, { count: number; total_value: number; weighted_value: number }>;
}
