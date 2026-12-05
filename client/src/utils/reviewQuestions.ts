import type { Task } from "../types";
import type { AreaExecutionMetric, WeeklyMetrics } from "./reviewMetrics";

export interface QuestionDefinition {
  id: string;
  prompt: string;
  helpText?: string;
  isEssential?: boolean;
  isDynamic?: boolean;
  dynamicReason?: string;
}

export interface AreaReviewBlock {
  areaKey: string;
  areaTitle: string;
  headline: string;
  essentialQuestions: QuestionDefinition[];
  dynamicQuestions: QuestionDefinition[];
  deepQuestions: QuestionDefinition[];
}

/**
 * Normaliza nombres o IDs de áreas para mapear al bloque conceptual correcto.
 */
export function normalizeAreaKey(areaNameOrId: string): "ser" | "marca" | "vision_nex" | "titan" | "finanzas" | "generic" {
  const clean = areaNameOrId.toLowerCase();
  if (clean.includes("finan") || clean.includes("ingreso") || clean.includes("plata") || clean.includes("dinero") || clean.includes("admin")) {
    return "finanzas";
  }
  if (clean.includes("ser") || clean.includes("personal") || clean.includes("salud") || clean.includes("mente")) {
    return "ser";
  }
  if (clean.includes("marca") || clean.includes("contenido") || clean.includes("brand")) {
    return "marca";
  }
  if (clean.includes("vision") || clean.includes("nex") || clean.includes("empresa") || clean.includes("negocio")) {
    return "vision_nex";
  }
  if (clean.includes("titán") || clean.includes("titan") || clean.includes("app") || clean.includes("producto") || clean.includes("software")) {
    return "titan";
  }
  return "generic";
}

/**
 * Retorna el catálogo completo de preguntas con evaluación reactiva de disparadores dinámicos.
 */
export function getAreaQuestions(
  areaKeyOrName: string,
  areaMetric?: AreaExecutionMetric,
  weeklyMetrics?: WeeklyMetrics,
  areaTasks: Task[] = []
): AreaReviewBlock {
  const key = normalizeAreaKey(areaKeyOrName);

  if (key === "ser") {
    const dynamic: QuestionDefinition[] = [];

    // Trigger: Ejecución baja en SER
    if (areaMetric && areaMetric.total > 0 && areaMetric.rate < 50) {
      dynamic.push({
        id: "ser_dyn_low_rate",
        prompt: `El cumplimiento en Personal / SER fue de solo ${areaMetric.rate}%. ¿Qué factor ambiental, emocional o de sobrecarga desestabilizó tus compromisos personales esta semana?`,
        helpText: "Identifica si fue falta de energía, exceso de trabajo externo o dispersión.",
        isDynamic: true,
        dynamicReason: `Tasa de ejecución en ${areaMetric.rate}% (inferior al 50%)`,
      });
    }

    // Trigger: Tareas atrasadas personales
    if (areaMetric && areaMetric.overdue > 0) {
      dynamic.push({
        id: "ser_dyn_overdue",
        prompt: `Hay ${areaMetric.overdue} tarea(s) personales atrasadas. ¿Estás postergando actividades de autocuidado o administración básica por atender urgencias ajenas?`,
        helpText: "Distinguir entre falta de tiempo real y evasión.",
        isDynamic: true,
        dynamicReason: `${areaMetric.overdue} tarea(s) vencida(s) en esta área`,
      });
    }

    return {
      areaKey: "ser",
      areaTitle: "Personal / SER",
      headline: "¿Cómo me estoy construyendo?",
      essentialQuestions: [
        {
          id: "ser_habitos",
          prompt: "¿Qué hábito cumpliste consistentemente y qué condición ambiental o mental permitió sostenerlo?",
          helpText: "Observa qué facilitó tu disciplina.",
          isEssential: true,
        },
        {
          id: "ser_compromiso_roto",
          prompt: "¿Qué compromiso personal no cumpliste contigo mismo y cuál fue la causa real?",
          helpText: "Sin justificaciones superficiales: fatiga, falta de claridad o postergación.",
          isEssential: true,
        },
        {
          id: "ser_identidad_avance",
          prompt: "¿Qué comportamiento concreto de esta semana te acercó a la persona que estás construyendo?",
          helpText: "Puntualiza una acción o decisión de carácter.",
          isEssential: true,
        },
        {
          id: "ser_identidad_retroceso",
          prompt: "¿Qué comportamiento repetiste y sabes conscientemente que debes dejar atrás?",
          helpText: "Identifica el patrón reactivo.",
          isEssential: true,
        },
      ],
      dynamicQuestions: dynamic,
      deepQuestions: [
        {
          id: "ser_distraccion",
          prompt: "¿Dónde aparecieron distracción, procrastinación o evitación? ¿Qué estaba ocurriendo inmediatamente antes?",
          helpText: "Descubre el disparador psicológico de la evasión.",
        },
        {
          id: "ser_energia_limites",
          prompt: "¿Qué aprendiste sobre tus límites de energía, descanso y capacidad real de trabajo sostenido?",
          helpText: "Ajusta la carga para no llegar agotado al fin de semana.",
        },
        {
          id: "ser_aprendizaje_decision",
          prompt: "¿Qué aprendiste esta semana que cambió una decisión o reveló un error de criterio?",
          helpText: "Identifica qué conclusión o tesis merece ponerse a prueba en la práctica.",
        },
        {
          id: "ser_aprendizaje_aplicado",
          prompt: "¿Qué conocimiento aplicaste en la práctica y qué resultado contradijo lo que esperabas?",
          helpText: "Cierra el ciclo entre consumir teoría y verificar la realidad empírica.",
        },
        {
          id: "ser_filtro_consumo",
          prompt: "¿Qué contenido, canal o tema deberías dejar de consumir porque solo satura sin generar acción?",
          helpText: "Filtra la información que no se procesa ni se convierte en resultados.",
        },
      ],
    };
  }

  if (key === "marca") {
    const dynamic: QuestionDefinition[] = [];
    const completedContent = areaTasks.filter((t) => t.status === "completado");
    const pendingContent = areaTasks.filter((t) => t.status !== "completado");

    // Trigger: Contenido planificado pero no publicado
    if (areaTasks.length > 0 && completedContent.length === 0) {
      dynamic.push({
        id: "marca_dyn_zero_published",
        prompt: `Se tenían ${areaTasks.length} tarea(s) de marca/contenido planificadas y no se concluyó ninguna. ¿La causa fue perfeccionismo, falta de claridad de ideas o falta de tiempo de producción?`,
        helpText: "Diagnostica la barrera real para publicar.",
        isDynamic: true,
        dynamicReason: "0 tareas concluidas de marca en la semana",
      });
    }

    // Trigger: Tareas de contenido arrastradas
    if (pendingContent.length >= 2) {
      dynamic.push({
        id: "marca_dyn_carried_content",
        prompt: `Quedaron ${pendingContent.length} piezas o tareas de contenido pendientes. ¿El formato elegido es demasiado pesado o el proceso de grabación/edición requiere simplificación?`,
        helpText: "Hacer el proceso más liviano para que sea sostenible.",
        isDynamic: true,
        dynamicReason: `${pendingContent.length} contenidos sin finalizar`,
      });
    }

    return {
      areaKey: "marca",
      areaTitle: "Marca Personal",
      headline: "¿Qué estoy construyendo y mostrando al mundo?",
      essentialQuestions: [
        {
          id: "marca_representacion",
          prompt: "¿Qué contenido o comunicación de esta semana representó con mayor fidelidad lo que realmente estás construyendo?",
          helpText: "Contenido que te hace sentir orgulloso de tu estándar.",
          isEssential: true,
        },
        {
          id: "marca_senal_mercado",
          prompt: "¿Qué pieza o mensaje generó una conversación, respuesta o señal relevante en la audiencia? ¿Qué la provocó?",
          helpText: "Identifica qué resonó genuinamente.",
          isEssential: true,
        },
        {
          id: "marca_evitacion",
          prompt: "¿Qué idea o postura evitaste publicar esta semana y cuál fue la razón?",
          helpText: "¿Fue prudencia estratégica o miedo al juicio ajeno?",
          isEssential: true,
        },
        {
          id: "marca_autenticidad",
          prompt: "¿El contenido surgió de experiencia y ejecución real o se fabricó artificialmente para cumplir una cuota?",
          helpText: "Mantén el anclaje en tu verdad operativa.",
          isEssential: true,
        },
      ],
      dynamicQuestions: dynamic,
      deepQuestions: [
        {
          id: "marca_posicionamiento",
          prompt: "¿Qué parte de tu posicionamiento o propuesta de valor todavía no está suficientemente clara para el mercado? ¿Qué acción concreta la aclarará?",
        },
        {
          id: "marca_patron_reusable",
          prompt: "¿Qué elemento de formato, gancho o estructura funcionó y debe convertirse en un patrón recurrente?",
        },
      ],
    };
  }

  if (key === "vision_nex") {
    const dynamic: QuestionDefinition[] = [];
    const commercialKeywords = ["venta", "comercial", "cliente", "lead", "propuesta", "contacto", "reunión", "pitch", "factur"];
    const hasCommercialTask = areaTasks.some((t) =>
      commercialKeywords.some((k) => (t.title + " " + (t.description || "")).toLowerCase().includes(k))
    );

    // Trigger: Cero tareas comerciales detectadas
    if (areaTasks.length > 0 && !hasCommercialTask) {
      dynamic.push({
        id: "vn_dyn_no_commercial",
        prompt: "No se identificaron tareas comerciales explícitas (prospección, propuestas o clientes) en Vision Nex. ¿Estamos construyendo distribución real o refugiándonos en trabajo interno y preparación?",
        helpText: "El negocio vive de conversaciones y ventas, no solo de pulir procesos internos.",
        isDynamic: true,
        dynamicReason: "Sin tareas comerciales explícitas en el período",
      });
    }

    // Trigger: Tareas arrastradas en Vision Nex
    if (areaMetric && areaMetric.pending > 0) {
      dynamic.push({
        id: "vn_dyn_pending_biz",
        prompt: `Quedaron ${areaMetric.pending} tarea(s) empresariales sin cerrar. ¿Estas tareas requieren dividirse, delegarse, redefinirse o eliminarse por baja prioridad real?`,
        helpText: "Evita que las tareas de negocio se vuelvan crónicas.",
        isDynamic: true,
        dynamicReason: `${areaMetric.pending} tarea(s) pendientes en Vision Nex`,
      });
    }

    return {
      areaKey: "vision_nex",
      areaTitle: "Vision Nex",
      headline: "¿Qué movió realmente la aguja del negocio?",
      essentialQuestions: [
        {
          id: "vn_avance_real",
          prompt: "¿Qué acción de esta semana produjo avance empresarial verificable en clientes, producto, ingresos o capacidad?",
          helpText: "Hechos concretos, no intenciones.",
          isEssential: true,
        },
        {
          id: "vn_fuga_tiempo",
          prompt: "¿Qué actividad consumió muchas horas sin cambiar nada relevante para la empresa?",
          helpText: "Detecta la trampa de 'estar ocupado' sin generar valor.",
          isEssential: true,
        },
        {
          id: "vn_bloqueo_clave",
          prompt: "¿Qué tarea crítica se postergó y qué la bloquea realmente (falta de definición, temor, bloqueo técnico)?",
          helpText: "Nombra la causa raíz sin rodeos.",
          isEssential: true,
        },
        {
          id: "vn_proceso_sistematizado",
          prompt: "¿Qué hicimos esta semana que debería documentarse, automatizarse o transformarse en un procedimiento repetible?",
          helpText: "Construir sistemas que no dependan de la memoria.",
          isEssential: true,
        },
      ],
      dynamicQuestions: dynamic,
      deepQuestions: [
        {
          id: "vn_supuestos",
          prompt: "¿Qué supuesto sobre los clientes, el mercado o el servicio fue confirmado o refutado esta semana?",
        },
        {
          id: "vn_distribucion_vs_interno",
          prompt: "¿El balance semanal entre Brandon y Nicolás empujó la distribución hacia afuera o se consumió en sincronización interna?",
        },
      ],
    };
  }

  if (key === "titan") {
    const dynamic: QuestionDefinition[] = [];
    const designKeywords = ["diseño", "ui", "css", "color", "estilo", "visual", "animac"];
    const aestheticTasksCount = areaTasks.filter((t) =>
      designKeywords.some((k) => (t.title + " " + (t.description || "")).toLowerCase().includes(k))
    ).length;

    // Trigger: Predominio de tareas visuales sobre funcionales
    if (areaTasks.length >= 3 && aestheticTasksCount / areaTasks.length >= 0.5) {
      dynamic.push({
        id: "titan_dyn_aesthetic_bias",
        prompt: `Más del 50% de las tareas de El Titán (${aestheticTasksCount}/${areaTasks.length}) fueron cosméticas o visuales. ¿Qué problema fundamental de usabilidad o funcionalidad crítica resolvieron realmente?`,
        helpText: "Asegurar que la estética sirva a la utilidad y no a la postergación de lógica compleja.",
        isDynamic: true,
        dynamicReason: "Predominio de tareas visuales/estéticas en el sprint",
      });
    }

    return {
      areaKey: "titan",
      areaTitle: "El Titán",
      headline: "¿Qué aumenta realmente la utilidad y confiabilidad del producto?",
      essentialQuestions: [
        {
          id: "titan_friccion_bug",
          prompt: "¿Qué bug, fricción o lentitud afectó el uso real del sistema durante la semana?",
          helpText: "Fricciones detectadas en uso cotidiano.",
          isEssential: true,
        },
        {
          id: "titan_usuario_cero",
          prompt: "¿Qué aprendimos del uso directo de Brandon como usuario cero de la aplicación?",
          helpText: "Observaciones de primera mano en el flujo de trabajo.",
          isEssential: true,
        },
        {
          id: "titan_utilidad_vs_adorno",
          prompt: "¿Qué mejora aumentó directamente la velocidad operativa y cuál fue principalmente un detalle secundario?",
          helpText: "Diferenciar valor nuclear de adorno.",
          isEssential: true,
        },
        {
          id: "titan_deuda_tecnica",
          prompt: "¿Qué parche o deuda técnica introducida comienza a amenazar la estabilidad o velocidad de iteración?",
          helpText: "Identificar refactorizaciones inevitables a tiempo.",
          isEssential: true,
        },
      ],
      dynamicQuestions: dynamic,
      deepQuestions: [
        {
          id: "titan_proxima_version",
          prompt: "¿Qué única función o corrección debe priorizarse para que El Titán sea 100% indispensable en el día a día?",
        },
        {
          id: "titan_validada_vs_hipotesis",
          prompt: "¿Hay alguna funcionalidad que se esté construyendo solo 'por si acaso' sin validación demostrada?",
        },
      ],
    };
  }

  if (key === "finanzas") {
    const dynamic: QuestionDefinition[] = [];

    // Trigger: Tareas pendientes en Finanzas
    if (areaMetric && areaMetric.pending > 0) {
      dynamic.push({
        id: "fin_dyn_pending",
        prompt: `Hay ${areaMetric.pending} tarea(s) administrativas o de finanzas sin cerrar. ¿Qué cobro, conciliación o factura no puede postergarse?`,
        helpText: "Evita que los compromisos de tesorería y facturación se acumulen.",
        isDynamic: true,
        dynamicReason: `${areaMetric.pending} tarea(s) pendientes en Finanzas`,
      });
    }

    return {
      areaKey: "finanzas",
      areaTitle: "Finanzas & Administración",
      headline: "¿Cómo está la salud financiera, flujo de caja y administración?",
      essentialQuestions: [
        {
          id: "fin_flujo_caja",
          prompt: "¿Se registraron y cobraron todos los ingresos previstos o existen cobros y anticipos demorados?",
          helpText: "Monitoreo de liquidez y entradas de capital.",
          isEssential: true,
        },
        {
          id: "fin_control_gastos",
          prompt: "¿Hubo gastos imprevistos, compras impulsivas o salidas de dinero no justificadas esta semana?",
          helpText: "Control de quema de capital y disciplina presupuestaria.",
          isEssential: true,
        },
        {
          id: "fin_avance_meta",
          prompt: "¿Qué decisión o cobro de esta semana nos acercó más a la meta de rentabilidad del holding?",
          helpText: "Avance hacia la meta financiera consolidada.",
          isEssential: true,
        },
        {
          id: "fin_conciliacion_orden",
          prompt: "¿Quedaron registradas y conciliadas todas las cuentas bancarias y transferencias?",
          helpText: "Transparencia total y orden administrativo.",
          isEssential: true,
        },
      ],
      dynamicQuestions: dynamic,
      deepQuestions: [
        {
          id: "fin_fuga_costos",
          prompt: "¿Qué costo operativo o suscripción de software actual podríamos podar o negociar sin afectar la operación?",
        },
        {
          id: "fin_proyeccion_mes",
          prompt: "¿El pipeline de cobros y facturación del próximo mes garantiza la liquidez operativa necesaria?",
        },
      ],
    };
  }

  // Bloque genérico para otras áreas presentes en Firestore
  return {
    areaKey: "generic",
    areaTitle: areaMetric?.name || areaKeyOrName,
    headline: `Diagnóstico y balance de ${areaMetric?.name || areaKeyOrName}`,
    essentialQuestions: [
      {
        id: `gen_avance_${areaKeyOrName}`,
        prompt: `¿Cuál fue el principal logro o avance en ${areaMetric?.name || areaKeyOrName} esta semana?`,
        isEssential: true,
      },
      {
        id: `gen_bloqueo_${areaKeyOrName}`,
        prompt: `¿Qué dificultad o cuello de botella impidió un mejor resultado en esta área?`,
        isEssential: true,
      },
      {
        id: `gen_leccion_${areaKeyOrName}`,
        prompt: `¿Qué decisión concreta mejorará la ejecución de esta área en el siguiente ciclo?`,
        isEssential: true,
      },
    ],
    dynamicQuestions: [],
    deepQuestions: [],
  };
}
