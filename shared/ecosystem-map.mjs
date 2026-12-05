// Esquema del mapa privado del ecosistema (documento Firestore `ecosystem_map/current`).
// Lo comparten la PWA, el generador y el cargador. No contiene datos: solo la forma y sus límites.

export const ECOSYSTEM_COLLECTION = 'ecosystem_map';
export const ECOSYSTEM_DOC_ID = 'current';
export const SCHEMA_VERSION = 1;

export const NODE_KINDS = Object.freeze(['area', 'transversal', 'proyecto']);
export const NODE_ROLES = Object.freeze(['nucleo', 'orbita', 'apoyo', 'funcion', 'proyecto']);
export const AREA_MATCH = Object.freeze(['exacto', 'parcial', 'inferido']);
export const EVIDENCE_TYPES = Object.freeze(['propone', 'declaro', 'verificado', 'inferencia']);
export const RELATION_STATES = Object.freeze(['activo', 'sin_actividad', 'latente', 'declarado']);
export const DELIVERY_STATES = Object.freeze(['documentado', 'implementado_local', 'verificado_datos_reales', 'publicado', 'comprobado_celular']);

export const LIMITS = Object.freeze({ nodes: 40, relations: 80, questions: 30, evidence: 12, sources: 12, text: 600, label: 80, id: 48 });
const ID_RE = /^[a-z0-9][a-z0-9-]{1,47}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const AREA_ID_RE = /^[A-Za-z0-9_-]{4,64}$/;
// Patrones que nunca deben aparecer en el documento: rutas absolutas del Mac, correos, teléfonos o URLs de artefactos.
const FORBIDDEN = [/\/Users\//, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, /\+?56\s?9\s?\d{4}\s?\d{4}/, /claude\.ai\/code\/artifact/];

export class EcosystemMapError extends Error {
  constructor(code, detail) { super(code); this.code = code; this.detail = detail; }
}
const fail = (code, detail) => { throw new EcosystemMapError(code, detail); };

function str(value, field, max = LIMITS.text, { optional = false } = {}) {
  if (value === undefined || value === null || value === '') { if (optional) return ''; fail('INVALID_FIELD', { field, reason: 'required' }); }
  if (typeof value !== 'string') fail('INVALID_FIELD', { field, reason: 'string' });
  const clean = value.trim();
  if (clean.length > max) fail('INVALID_FIELD', { field, reason: 'too_long', max });
  for (const re of FORBIDDEN) if (re.test(clean)) fail('PRIVATE_DATA', { field });
  return clean;
}
function oneOf(value, allowed, field) { if (!allowed.includes(value)) fail('INVALID_ENUM', { field, allowed }); return value; }
function id(value, field) { if (typeof value !== 'string' || !ID_RE.test(value)) fail('INVALID_ID', { field }); return value; }
function date(value, field) { if (typeof value !== 'string' || !DATE_RE.test(value)) fail('INVALID_DATE', { field }); return value; }
function list(value, field, max) { if (!Array.isArray(value)) fail('INVALID_FIELD', { field, reason: 'list' }); if (value.length > max) fail('TOO_MANY', { field, max }); return value; }

function evidence(e, field) {
  return { text: str(e?.text, `${field}.text`), type: oneOf(e?.type, EVIDENCE_TYPES, `${field}.type`), source: str(e?.source, `${field}.source`, 200) };
}

// Valida y normaliza un mapa completo. Devuelve una copia limpia con el orden de claves estable.
export function validateEcosystemMap(input) {
  if (!input || typeof input !== 'object') fail('INVALID_DOCUMENT');
  if (input.schema_version !== SCHEMA_VERSION) fail('SCHEMA_VERSION', { expected: SCHEMA_VERSION });
  const nodes = list(input.nodes, 'nodes', LIMITS.nodes).map((n, i) => {
    const f = `nodes[${i}]`;
    const kind = oneOf(n?.kind, NODE_KINDS, `${f}.kind`);
    const areaId = n?.workos_area_id ?? null;
    if (areaId !== null && (typeof areaId !== 'string' || !AREA_ID_RE.test(areaId))) fail('INVALID_FIELD', { field: `${f}.workos_area_id` });
    if (kind === 'area' && !areaId) fail('AREA_WITHOUT_ID', { field: f });
    const match = areaId ? oneOf(n?.area_match, AREA_MATCH, `${f}.area_match`) : null;
    return {
      id: id(n?.id, `${f}.id`), kind, role: oneOf(n?.role, NODE_ROLES, `${f}.role`), label: str(n?.label, `${f}.label`, LIMITS.label),
      workos_area_id: areaId, area_match: match, purpose: str(n?.purpose, `${f}.purpose`), state: str(n?.state, `${f}.state`),
      evidence: list(n?.evidence ?? [], `${f}.evidence`, LIMITS.evidence).map((e, j) => evidence(e, `${f}.evidence[${j}]`)),
      sources: list(n?.sources ?? [], `${f}.sources`, LIMITS.sources).map((s, j) => str(s, `${f}.sources[${j}]`, 200)),
      question_ids: list(n?.question_ids ?? [], `${f}.question_ids`, LIMITS.questions).map((q, j) => id(q, `${f}.question_ids[${j}]`)),
      obsidian_note: str(n?.obsidian_note, `${f}.obsidian_note`, 200),
      updated: date(n?.updated, `${f}.updated`),
    };
  });
  const ids = new Set();
  for (const n of nodes) { if (ids.has(n.id)) fail('DUPLICATE_ID', { id: n.id }); ids.add(n.id); }
  const areaIds = nodes.filter((n) => n.workos_area_id).map((n) => n.workos_area_id);
  if (new Set(areaIds).size !== areaIds.length) fail('DUPLICATE_AREA');
  const questions = list(input.questions, 'questions', LIMITS.questions).map((q, i) => ({ id: id(q?.id, `questions[${i}].id`), text: str(q?.text, `questions[${i}].text`) }));
  const qids = new Set(questions.map((q) => q.id));
  if (qids.size !== questions.length) fail('DUPLICATE_ID', { field: 'questions' });
  for (const n of nodes) for (const q of n.question_ids) if (!qids.has(q)) fail('UNKNOWN_QUESTION', { node: n.id, question: q });
  const relations = list(input.relations, 'relations', LIMITS.relations).map((r, i) => {
    const f = `relations[${i}]`;
    const rel = { id: id(r?.id, `${f}.id`), from: id(r?.from, `${f}.from`), to: id(r?.to, `${f}.to`), label: str(r?.label, `${f}.label`, 120),
      state: oneOf(r?.state, RELATION_STATES, `${f}.state`), source: str(r?.source, `${f}.source`, 200) };
    if (!ids.has(rel.from) || !ids.has(rel.to)) fail('UNKNOWN_NODE', { relation: rel.id });
    return rel;
  });
  if (new Set(relations.map((r) => r.id)).size !== relations.length) fail('DUPLICATE_ID', { field: 'relations' });
  const delivery = list(input.delivery ?? [], 'delivery', DELIVERY_STATES.length).map((d, i) => ({
    state: oneOf(d?.state, DELIVERY_STATES, `delivery[${i}].state`), done: d?.done === true, note: str(d?.note, `delivery[${i}].note`, 300, { optional: true }),
  }));
  const c = input.coverage || {};
  const coverage = {
    files_total: num(c.files_total), content_files: num(c.content_files), excluded: num(c.excluded), complete: num(c.complete),
    equivalence: num(c.equivalence), structural: num(c.structural), templates: num(c.templates), visual: num(c.visual),
    note: str(c.note, 'coverage.note'),
  };
  return {
    schema_version: SCHEMA_VERSION, map_version: num(input.map_version, 1), title: str(input.title, 'title', LIMITS.label),
    source_label: str(input.source_label, 'source_label', 200), documentary_cutoff: date(input.documentary_cutoff, 'documentary_cutoff'),
    read_date: date(input.read_date, 'read_date'), coverage, delivery, nodes, relations, questions,
  };
}
function num(v, min = 0) { if (!Number.isInteger(v) || v < min || v > 100000) fail('INVALID_NUMBER'); return v; }

// Serialización canónica para calcular un hash estable (independiente del orden de claves de origen).
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}

// Métricas operativas reales por área (datos vivos de Work OS, separados de la síntesis documental).
// Considera todas las metas y objetivos del área, no solo el último del arreglo.
export function computeAreaMetrics({ areas = [], tasks = [], goals = [], objectives = [] }, today) {
  const out = {};
  for (const area of areas) {
    const areaTasks = tasks.filter((t) => t.area_id === area.id);
    const open = areaTasks.filter((t) => t.status !== 'completado');
    out[area.id] = {
      area_id: area.id,
      tasks_total: areaTasks.length,
      tasks_open: open.length,
      tasks_done: areaTasks.length - open.length,
      tasks_overdue: open.filter((t) => typeof t.due_date === 'string' && t.due_date !== '' && t.due_date < today).length,
      tasks_today: open.filter((t) => t.status === 'hoy' || t.status === 'en_ejecucion').length,
      goals_active: goals.filter((g) => g.area_id === area.id && g.status === 'activo')
        .map((g) => ({ id: g.id, title: g.title, current: g.current ?? '', target: g.target ?? '' })),
      goals_other: goals.filter((g) => g.area_id === area.id && g.status !== 'activo').length,
      objectives_active: objectives.filter((o) => o.area_id === area.id && o.status === 'activo').length,
    };
  }
  return out;
}
