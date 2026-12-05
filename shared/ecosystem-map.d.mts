// Tipos de shared/ecosystem-map.mjs para los consumidores TypeScript (client/src).
export declare const ECOSYSTEM_COLLECTION: 'ecosystem_map';
export declare const ECOSYSTEM_DOC_ID: 'current';
export declare const SCHEMA_VERSION: 1;
export type NodeKind = 'area' | 'transversal' | 'proyecto';
export type NodeRole = 'nucleo' | 'orbita' | 'apoyo' | 'funcion' | 'proyecto';
export type AreaMatch = 'exacto' | 'parcial' | 'inferido';
export type EvidenceType = 'propone' | 'declaro' | 'verificado' | 'inferencia';
export type RelationState = 'activo' | 'sin_actividad' | 'latente' | 'declarado';
export type DeliveryState = 'documentado' | 'implementado_local' | 'verificado_datos_reales' | 'publicado' | 'comprobado_celular';
export declare const NODE_KINDS: readonly NodeKind[];
export declare const DELIVERY_STATES: readonly DeliveryState[];
export interface MapEvidence { text: string; type: EvidenceType; source: string }
export interface MapNode {
  id: string; kind: NodeKind; role: NodeRole; label: string; workos_area_id: string | null; area_match: AreaMatch | null;
  purpose: string; state: string; evidence: MapEvidence[]; sources: string[]; question_ids: string[]; obsidian_note: string; updated: string;
}
export interface MapRelation { id: string; from: string; to: string; label: string; state: RelationState; source: string }
export interface MapQuestion { id: string; text: string }
export interface EcosystemMap {
  schema_version: 1; map_version: number; title: string; source_label: string; documentary_cutoff: string; read_date: string;
  coverage: { files_total: number; content_files: number; excluded: number; complete: number; equivalence: number; structural: number; templates: number; visual: number; note: string };
  delivery: { state: DeliveryState; done: boolean; note: string }[];
  nodes: MapNode[]; relations: MapRelation[]; questions: MapQuestion[];
}
export declare class EcosystemMapError extends Error { code: string; detail?: unknown }
export declare function validateEcosystemMap(input: unknown): EcosystemMap;
export declare function canonicalJson(value: unknown): string;
export interface AreaMetrics {
  area_id: string; tasks_total: number; tasks_open: number; tasks_done: number; tasks_overdue: number; tasks_today: number;
  goals_active: { id: string; title: string; current: string; target: string }[]; goals_other: number; objectives_active: number;
}
export declare function computeAreaMetrics(
  data: { areas?: { id: string }[]; tasks?: { area_id: string | null; status: string; due_date?: string | null }[];
    goals?: { id: string; area_id: string | null; status: string; title: string; current?: string; target?: string }[];
    objectives?: { area_id: string; status: string }[] },
  today: string,
): Record<string, AreaMetrics>;
