import assert from "node:assert";
import {
  calculateWeeklyMetrics,
  calculateAreaMetrics,
  identifyCriticalTasks,
  validateReviewForClosing,
  isTaskScheduledForWeek,
} from "../reviewMetrics.ts";
import { getAreaQuestions, normalizeAreaKey } from "../reviewQuestions.ts";
import type { Task, Area } from "../../types.ts";

console.log("🧪 Iniciando pruebas unitarias de Review Metrics & Questions...\n");

const mockAreas: Area[] = [
  { id: "area_ser", name: "Personal / SER", icon: "🧘", color: "#3DDC97", sort_order: 1, area_type: "personal" },
  { id: "area_marca", name: "Marca Personal", icon: "🎙️", color: "#F5A623", sort_order: 2, area_type: "brand" },
  { id: "area_vn", name: "Vision Nex", icon: "🚀", color: "#5AC8FA", sort_order: 3, area_type: "company" },
  { id: "area_titan", name: "El Titán", icon: "⚔️", color: "#E5484D", sort_order: 4, area_type: "product" },
];

const weekStart = "2026-09-14";
const weekEnd = "2026-09-20";
const todayStr = "2026-09-17";

// --- Test 1: Semana vacía (cero tareas) ---
console.log("Test 1: Manejo seguro de semana vacía y denominadores cero");
const emptyMetrics = calculateWeeklyMetrics([], weekStart, weekEnd, todayStr);
assert.strictEqual(emptyMetrics.totalCount, 0);
assert.strictEqual(emptyMetrics.executionRate, 0);
assert.strictEqual(emptyMetrics.successRate, 0);
assert.strictEqual(emptyMetrics.unplannedRate, 0);
assert.strictEqual(emptyMetrics.carriedOverRate, 0);
console.log("✓ Denominadores en cero manejados correctamente.");

// --- Test 2: Categorización precisa de tareas ---
console.log("\nTest 2: Categorización de planeadas al inicio vs añadidas vs atrasadas");
const sampleTasks: Task[] = [
  // Tarea 1: Planeada al inicio (creada antes del 14 Sep), completada dentro de la semana
  {
    id: "t1",
    title: "Diseñar wireframes",
    description: "",
    status: "completado",
    priority: "P1",
    area_id: "area_titan",
    project_id: "p1",
    sprint_id: "s1",
    created_at: "2026-09-12T10:00:00Z",
    due_date: "2026-09-15",
    completed_at: "2026-09-15T18:00:00Z",
    assigned_to: "QYgFWGKoLEf66rQcCPoLlau41Dp1",
  },
  // Tarea 2: Planeada al inicio (creada 14 Sep), atrasada y pendiente
  {
    id: "t2",
    title: "Cerrar propuesta cliente",
    description: "",
    status: "hoy",
    priority: "P1",
    area_id: "area_vn",
    project_id: null,
    sprint_id: "s1",
    created_at: "2026-09-14T08:00:00Z",
    due_date: "2026-09-16",
    completed_at: null,
    assigned_to: "7LUVAcoWBrRdDV7jBfvdk7WWuwI3",
  },
  // Tarea 3: Añadida durante la semana (creada 16 Sep), pendiente para el 19 Sep
  {
    id: "t3",
    title: "Ajustar botón mobile",
    description: "",
    status: "en_ejecucion",
    priority: "P2",
    area_id: "area_titan",
    project_id: "p1",
    sprint_id: "s1",
    created_at: "2026-09-16T14:00:00Z",
    due_date: "2026-09-19",
    completed_at: null,
    assigned_to: null, // sin asignar
  },
  // Tarea 4: Sin área asignada, pendiente
  {
    id: "t4",
    title: "Llamar al contador",
    description: "",
    status: "esta_semana",
    priority: "P3",
    area_id: null,
    project_id: null,
    sprint_id: null,
    created_at: "2026-09-13T12:00:00Z",
    due_date: "2026-09-18",
    completed_at: null,
  },
  // Tarea 5: De otra semana (fuera de rango)
  {
    id: "t5",
    title: "Tarea del mes que viene",
    description: "",
    status: "definido",
    priority: "P3",
    area_id: "area_ser",
    project_id: null,
    sprint_id: null,
    created_at: "2026-09-01T12:00:00Z",
    due_date: "2026-10-10",
    completed_at: null,
  },
];

const metrics = calculateWeeklyMetrics(sampleTasks, weekStart, weekEnd, todayStr);
assert.strictEqual(metrics.totalCount, 4, "Debería incluir solo las 4 tareas de la semana");
assert.strictEqual(metrics.completedCount, 1, "Solo 1 completada");
assert.strictEqual(metrics.pendingCount, 3, "3 pendientes");
assert.strictEqual(metrics.plannedCount, 3, "3 planeadas al inicio (t1, t2, t4)");
assert.strictEqual(metrics.addedCount, 1, "1 añadida durante la semana (t3)");
assert.strictEqual(metrics.overdueCount, 1, "t2 está atrasada (due 16 Sep < today 17 Sep)");
assert.strictEqual(metrics.executionRate, 25, "1/4 = 25% ejecución");
assert.strictEqual(metrics.successRate, 33, "1/3 planeadas = 33% éxito");
console.log("✓ Métricas calculadas exactamente según fórmulas.");

// --- Test 3: Métricas por Área ---
console.log("\nTest 3: Desglose por área y preservación de 'Sin área'");
const areaMetrics = calculateAreaMetrics(sampleTasks, mockAreas, weekStart, weekEnd, todayStr);
const titanMetric = areaMetrics.find((m) => m.areaId === "area_titan");
const vnMetric = areaMetrics.find((m) => m.areaId === "area_vn");
const unassignedArea = areaMetrics.find((m) => m.areaId === "sin_area");

assert.ok(titanMetric, "Debe existir métrica de El Titán");
assert.strictEqual(titanMetric.total, 2);
assert.strictEqual(titanMetric.completed, 1);
assert.strictEqual(titanMetric.rate, 50);

assert.ok(vnMetric, "Debe existir métrica de Vision Nex");
assert.strictEqual(vnMetric.total, 1);
assert.strictEqual(vnMetric.overdue, 1);
assert.strictEqual(vnMetric.rate, 0);

assert.ok(unassignedArea, "Debe agrupar tareas sin área explícita");
assert.strictEqual(unassignedArea.total, 1);
console.log("✓ Desglose por área e inclusión de 'Sin área' verificados.");

// --- Test 4: Triage de Tareas Críticas ---
console.log("\nTest 4: Identificación y priorización de tareas críticas");
const critical = identifyCriticalTasks(sampleTasks, weekStart, weekEnd, todayStr);
assert.strictEqual(critical.length, 3, "Hay 3 tareas pendientes que requieren triaje");
// La primera debe ser P1 atrasada (t2)
assert.strictEqual(critical[0].task.id, "t2");
assert.ok(critical[0].reasons.includes("atrasada"));
assert.ok(critical[0].reasons.includes("p1_pendiente"));
// t3 debe estar marcada como sin responsable
const t3Critical = critical.find((c) => c.task.id === "t3");
assert.ok(t3Critical && t3Critical.reasons.includes("sin_responsable"));
console.log("✓ Tareas críticas ordenadas y etiquetadas con motivos claros.");

// --- Test 5: Triggers Dinámicos en Retrospectiva ---
console.log("\nTest 5: Triggers dinámicos basados en datos reales");
const vnQuestions = getAreaQuestions("Vision Nex", vnMetric, metrics, [sampleTasks[1]]);
assert.ok(vnQuestions.dynamicQuestions.length > 0, "Vision Nex debe activar preguntas dinámicas si hay atrasos");

const titanQuestions = getAreaQuestions("El Titán", titanMetric, metrics, [sampleTasks[0], sampleTasks[2]]);
assert.strictEqual(titanQuestions.areaKey, "titan");
console.log("✓ Catálogo de preguntas y disparadores dinámicos funcionando.");

// --- Test 6: Validación de Cierre ---
console.log("\nTest 6: Validación previa al cierre");
// Con campos vacíos -> no puede cerrar
const invalidClosure = validateReviewForClosing({}, critical);
assert.strictEqual(invalidClosure.canClose, false);
assert.ok(invalidClosure.errors.length >= 4);

// Con campos completos
const validClosure = validateReviewForClosing(
  {
    synthesis: {
      biggest_progress: "Lanzamiento de módulo",
      biggest_blocker: "Lentitud en respuestas",
      reusable_learning: "Definir contratos antes de codificar",
    },
    next_week: {
      maintain: "Daily de 10 min",
      eliminate: "Reuniones sin agenda",
      start: "Testing cruzado con Nicolás",
      non_negotiable_priority: "Completar pagos en Stripe",
    },
    task_decisions: {
      t2: { action: "rescheduled" },
      t3: { action: "reassigned" },
      t4: { action: "dismissed" },
    },
  },
  critical
);
assert.strictEqual(validClosure.canClose, true, "Debe permitir cerrar si todo está completo");
assert.strictEqual(validClosure.errors.length, 0);
console.log("✓ Validación de cierre estricta y transparente.");

console.log("\n🎉 TODAS LAS PRUEBAS UNITARIAS PASARON EXITOSAMENTE.");
