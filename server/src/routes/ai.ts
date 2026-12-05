import { Router } from "express";

export const aiRouter = Router();

interface ChatMessage {
  role: "user" | "model" | "assistant";
  parts?: Array<{ text: string }> | string;
  text?: string;
}

interface ChatRequest {
  message: string;
  history?: ChatMessage[];
  contextSnapshot?: Record<string, any>;
  apiKey?: string;
}

function formatStatus(status?: string): string {
  if (!status) return "Pendiente";
  const map: Record<string, string> = {
    captura: "Buzón / Captura",
    definido: "Definido",
    priorizado: "Priorizado",
    esta_semana: "Esta Semana",
    hoy: "Para Hoy",
    en_ejecucion: "En Ejecución",
    revision: "En Revisión",
    completado: "Completado",
  };
  return map[status] || status;
}

// Generador de respuesta analítica local cuando no hay API key o cuando Gemini falla
function generateLocalContextualResponse(
  message: string,
  contextSnapshot?: Record<string, any>,
  geminiErrorNotice?: string
): string {
  const query = message.toLowerCase();
  const partners = contextSnapshot?.partners
    ? `${contextSnapshot.partners.brandon?.name || "Brandon"} & ${contextSnapshot.partners.nicolas?.name || "Nicolás"}`
    : contextSnapshot?.holding?.partners || "Brandon & Nicolás";
  const p1Tasks = contextSnapshot?.p1Tasks || [];
  const allTasks = contextSnapshot?.allTasksSample || [];
  const metrics = contextSnapshot?.metricsSummary || {};

  const prefixNotice = geminiErrorNotice
    ? `> ⚠️ **Aviso de Conexión:** ${geminiErrorNotice}\n\n`
    : "";

  // 0. Preguntas sobre el Pacto de Socios, Gobierno, Equity, Veto o Dividendos
  if (
    query.includes("pacto") ||
    query.includes("acuerdo") ||
    query.includes("equity") ||
    query.includes("veto") ||
    query.includes("quien decide") ||
    query.includes("horas") ||
    query.includes("dividendo") ||
    query.includes("gobierno")
  ) {
    const pact = contextSnapshot?.foundersPact;
    const brandonHours = pact?.partners?.brandon?.weeklyHoursCommitment || 20;
    const nicolasHours = pact?.partners?.nicolas?.weeklyHoursCommitment || 20;
    const threshold = pact?.dividendPolicy?.reserveThresholdCLP || 1000000;

    return `${prefixNotice}### 🏛️ Matriz de Gobierno & Pacto de Socios (Founders Pact)

**Reparto Accionario & Compromiso (Etapa de Estudios):**
- **Brandon Burgos:** 50% Equity · **${brandonHours}h / semana** mínimas
- **Nicolás Mejías:** 50% Equity · **${nicolasHours}h / semana** mínimas

**División de Dominios de Decisión y Veto:**
- **🛠️ Brandon (Técnico & Producto):** Última palabra en arquitectura de software, stack tecnológico, despliegues de Titan e infraestructura.
- **📈 Nicolás (Comercial & Estrategia):** Última palabra en pricing, embudos de conversión (funnels), cierre de clientes y distribución de contenidos.

**Cláusulas Clave:**
- **💰 Política de Retiros:** Sin $${threshold.toLocaleString()} CLP en reserva intocable, **cero retiros de dividendos**. Al superar el umbral, 70% reinversión en el holding y 30% dividendos trimestrales.
- **⚖️ Desempate:** Enfriamiento de 48 horas ante desacuerdos y prueba de mercado A/B de 14 días con datos de clientes.`;
  }

  // 1. Preguntas específicas por asignado (Brandon o Nicolás)
  const isBrandonQuery = query.includes("brandon") || query.includes("mis tareas") || query.includes("tengo hoy yo");
  const isNicolasQuery = query.includes("nicolas") || query.includes("nicolás");

  if (isBrandonQuery || isNicolasQuery) {
    const targetName = isBrandonQuery ? "Brandon" : "Nicolás";
    const allUserTasks = allTasks.filter((t: any) => {
      const a = (t.assignedTo || "").toLowerCase();
      const titleLower = (t.title || "").toLowerCase();
      if (a.includes(targetName.toLowerCase())) return true;
      if (a.includes("brandon & nicolás") || a.includes("ambos")) return true;
      if (titleLower.includes(targetName.toLowerCase())) return true;
      return false;
    });

    const isTodayQuery = query.includes("hoy");
    const todayTasks = allUserTasks.filter((t: any) => t.status === "hoy" || t.status === "en_ejecucion");
    const pendingTasks = allUserTasks.filter((t: any) => t.status !== "completado");
    const completedTasks = allUserTasks.filter((t: any) => t.status === "completado");

    let taskList = "";
    if (isTodayQuery && todayTasks.length > 0) {
      taskList = todayTasks.map((t: any) => `- **[${t.priority || "P1"}] ${t.title}** (${t.area}) → *${formatStatus(t.status)}*`).join("\n");
    } else if (pendingTasks.length > 0) {
      taskList = pendingTasks.map((t: any) => `- **[${t.priority || "P1"}] ${t.title}** (${t.area}) → *${formatStatus(t.status)}*`).join("\n");
    } else {
      taskList = "_No tienes tareas pendientes registradas en el sistema._";
    }

    return `${prefixNotice}### 👤 Tareas de ${targetName} ${isTodayQuery ? "para Hoy & En Ejecución" : "en el Sistema"}

**Resumen de ${targetName}:**
- **Tareas Totales Asignadas:** ${allUserTasks.length}
- **Tareas Marcadas para Hoy / En Ejecución:** ${todayTasks.length}
- **Tareas Pendientes (Total):** ${pendingTasks.length}
- **Tareas Completadas:** ${completedTasks.length}

${isTodayQuery && todayTasks.length === 0 && pendingTasks.length > 0
  ? `> 💡 *Nota: No tienes tareas en estado **Para Hoy** o **En Ejecución**, pero tienes **${pendingTasks.length} tarea(s) pendiente(s)** en el buzón / backlog:*\n\n`
  : ""
}**Detalle de Tareas:**
${taskList}

**Recomendación:**
${isTodayQuery && todayTasks.length === 0 && pendingTasks.length > 0
  ? `Mueve al menos 1 o 2 tareas del buzón al estado **Para Hoy** o **Esta Semana** para comenzar a ejecutarlas.`
  : `Concéntrate en avanzar las tareas en estado *Para Hoy* o *En Ejecución* antes de extraer nuevas del buzón.`
}`;
  }

  // 2. Preguntas sobre cuellos de botella o prioridades P1
  if (query.includes("cuello de botella") || query.includes("bloqueo") || query.includes("p1") || query.includes("urgente") || query.includes("prioridad")) {
    if (p1Tasks.length > 0) {
      const taskList = p1Tasks
        .slice(0, 10)
        .map((t: any) => `- **[P1] ${t.title}** (${t.area || t.areaName || "General"}) → Estado: *${formatStatus(t.status)}* ${t.assignedTo ? `· Responsable: _${t.assignedTo}_` : ""}`)
        .join("\n");
      return `${prefixNotice}### 🚨 Diagnóstico de Cuellos de Botella & Prioridades P1

Actualmente tienes **${p1Tasks.length} tareas P1 activas** que requieren atención inmediata para no frenar la tracción del holding (${partners}):

${taskList}

**Recomendación Táctica:**
1. Ataca primero las tareas orientadas a **Titan** o **Ingresos** para salvaguardar el flujo de caja y la entrega con clientes.
2. Si alguna tarea lleva más de 48 horas en *${formatStatus("en_ejecucion")}*, divide el entregable en un paso accionable de menos de 2 horas.
3. Recuerda la **Regla de Oro**: Ninguna tarea P1 debe cerrarse el día sin actualización de estado.`;
    } else {
      return `${prefixNotice}### ✅ Despejado: Cero Cuellos de Botella P1 Críticos

No se detectan tareas P1 pendientes en este momento. El sistema está operando con fluidez en todas las 6 dimensiones.

**Próximo movimiento táctico recomendado:**
- Revisa los proyectos en curso en **Titan** y **Visión Nex** para anticipar el siguiente sprint.
- Verifica el pipeline de contenidos para la semana entrante.`;
    }
  }

  // 3. Preguntas sobre tareas totales, completadas o listado de tareas
  if (
    query.includes("cuantas tareas") ||
    query.includes("tareas totales") ||
    query.includes("tareas hemos logrado") ||
    query.includes("tareas completadas") ||
    query.includes("revisa todas las tareas") ||
    query.includes("pagina de tareas") ||
    query.includes("lista de tareas")
  ) {
    const total = metrics.totalTasks || (metrics.completedTasks || 0) + (metrics.pendingTasks || 0) || allTasks.length;
    const completed = metrics.completedTasks || 0;
    const pending = metrics.pendingTasks || 0;
    const p1Count = metrics.p1TasksCount || p1Tasks.length;

    let sampleList = "";
    if (allTasks.length > 0) {
      sampleList = `\n\n**Muestra de Tareas en el Sistema:**\n` +
        allTasks.slice(0, 10).map((t: any) => `- **[${t.priority || "P2"}] ${t.title}** (${t.area}) → *${formatStatus(t.status)}* ${t.assignedTo ? `(${t.assignedTo})` : ""}`).join("\n");
      if (allTasks.length > 10) {
        sampleList += `\n*... y ${allTasks.length - 10} tareas más registradas.*`;
      }
    }

    return `${prefixNotice}### 📋 Auditoría de Tareas en Work OS

**Balance General de Tareas:**
- **Tareas Totales Registradas:** ${total}
- **Tareas Logradas / Completadas:** ${completed}
- **Tareas Pendientes:** ${pending} (de las cuales **${p1Count} son P1 Críticas**)

${sampleList}

**Diagnóstico de Ejecución:**
- Tu tasa de resolución actual es del **${total > 0 ? Math.round((completed / total) * 100) : 0}%**.
- **Foco recomendado:** Enfócate en liquidar las ${p1Count} tareas P1 activas antes de agregar nuevas tareas al backlog.`;
  }

  // 4. Finanzas y flujo de caja
  if (query.includes("finanza") || query.includes("ingreso") || query.includes("dinero") || query.includes("caja") || query.includes("mrr") || query.includes("gasto")) {
    return `${prefixNotice}### 💰 Análisis Financiero & Flujo de Caja

**Snapshot Financiero Actual:**
- **Ingresos Totales Registrados:** $${metrics.totalIncome?.toLocaleString() || "0"}
- **Gastos Totales:** $${metrics.totalExpenses?.toLocaleString() || "0"}
- **Facturas / Cobros Pendientes:** ${metrics.pendingInvoices || 0}
- **Ofertas Comerciales Activas:** ${metrics.offersCount || metrics.activeOffers || 0}

**Directriz Estratégica (${partners}):**
1. **Cobranzas**: Si hay facturas pendientes, envía recordatorio hoy con el protocolo táctico de Finanzas.
2. **Margen**: Asegura que los gastos operativos se mantengan por debajo del 30% del volumen de facturación.
3. **Conversión**: Activa seguimiento en las ofertas abiertas en el funnel de Titan.`;
  }

  // 5. Titan y Adquisición
  if (query.includes("titan") || query.includes("adquisicion") || query.includes("funnel") || query.includes("cliente")) {
    return `${prefixNotice}### ⚡ Titan OS: Estatus de Tracción & Adquisición

**Métricas Clave:**
- **Clientes Activos:** ${metrics.clientsCount || metrics.activeClients || 0}
- **Ofertas en Cartera:** ${metrics.offersCount || metrics.activeOffers || 0}
- **Tareas Pendientes en Titan:** ${metrics.pendingTasks || 0}

**Protocolo Táctico Titan:**
- **Adquisición:** Mantén al menos 15-20 contactos calificados semanales en el funnel.
- **Conexión:** No dejes pasar más de 1 hora para responder leads calientes.
- **Entregas:** Verifica que los hitos de los clientes activos cuenten con fecha de entrega definida.`;
  }

  // 6. Contenido y Marca Personal
  if (query.includes("contenido") || query.includes("marca") || query.includes("post") || query.includes("redes")) {
    return `${prefixNotice}### 📱 Content & Personal Brand OS

**Estatus de Producción:**
- **Ideas en Backlog:** ${metrics.contentIdeasCount || metrics.contentIdeas || 0}
- **Objetivo Central:** Construir autoridad asimétrica y nutrir el funnel orgánico hacia Titan y Visión Nex.

**Recomendaciones Inmediatas:**
1. Publica mínimo 3 piezas de contenido semanal de alto valor (análisis, casos de estudio, lecciones aprendidas).
2. Cada pieza debe cerrar con un llamado a la acción sutil o apertura de conversación.`;
  }

  // Respuesta general contextual
  const pendingCount = metrics.pendingTasks || (allTasks.filter((t: any) => t.status !== "completado").length) || 0;
  const totalCount = metrics.totalTasks || allTasks.length || 0;
  const completedCount = metrics.completedTasks || 0;
  const activeProjectsCount = metrics.activeProjects || 0;
  const activeGoalsCount = metrics.activeGoals || 0;
  const activeClientsCount = metrics.clientsCount || 0;

  return `${prefixNotice}### 🧠 Copilot Work OS - Resumen Estratégico

Hola, estoy sincronizado con todo el ecosistema de **${partners}**.

**Estado Global del Sistema:**
- **Tareas Totales:** ${totalCount} (${completedCount} logradas · ${pendingCount} pendientes)
- **Prioridades P1 Críticas:** ${p1Tasks.length} activas
- **Proyectos Activos:** ${activeProjectsCount}
- **Objetivos en Seguimiento:** ${activeGoalsCount}
- **Clientes Activos:** ${activeClientsCount}

**¿En qué puedo asistirte ahora?**
- Escribe *"¿Cuáles son mis cuellos de botella?"* para ver prioridades críticas.
- Escribe *"cuantas tareas tengo hoy yo brandon"* para tus tareas del día.
- Escribe *"Revisa todas las tareas"* para auditar pendientes y completadas.
- Escribe *"Analizar finanzas"* para revisar balance y facturación.
- Escribe *"Estatus de Titan"* para clientes y pipeline.`;
}

// Función con auto-descubrimiento de modelos en Google AI Studio
async function callGeminiWithAutoDiscovery(
  systemPrompt: string,
  contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>,
  geminiKey: string
): Promise<{ text: string; modelUsed: string }> {
  // 1. Descubrir modelos activos habilitados para esta API Key en Google
  let candidateModels: string[] = [];
  try {
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${geminiKey}`);
    if (listRes.ok) {
      const listData = await listRes.json();
      const models = listData.models || [];
      const discovered = models
        .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
        .map((m: any) => m.name.replace("models/", ""));
      
      // Ordenar: primero los modelos flash, luego los demás
      candidateModels = [
        ...discovered.filter((m: string) => m.includes("flash")),
        ...discovered.filter((m: string) => !m.includes("flash")),
      ];
    }
  } catch (err: any) {
    console.warn("No se pudo listar modelos desde Google:", err.message);
  }

  // Si no se pudieron listar o vino vacío, usar candidatos estándar
  if (candidateModels.length === 0) {
    candidateModels = [
      "gemini-1.5-flash",
      "gemini-1.5-flash-latest",
      "gemini-2.0-flash",
      "gemini-2.5-flash",
      "gemini-pro"
    ];
  }

  let lastError = "";

  for (const model of candidateModels) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemPrompt }],
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return { text, modelUsed: model };
        }
      } else {
        const errTxt = await res.text();
        lastError = `(${res.status}) ${errTxt.slice(0, 150)}`;
      }
    } catch (e: any) {
      lastError = e.message;
    }
  }

  throw new Error(lastError || "No se pudo conectar con ningún modelo de Gemini disponible.");
}

aiRouter.post("/chat", async (req, res) => {
  try {
    const { message, history = [], contextSnapshot, apiKey }: ChatRequest = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "El mensaje es requerido." });
    }

    const geminiKey = (apiKey && apiKey.trim()) || process.env.GEMINI_API_KEY || "";

    // Si no hay Gemini API Key configurada, usar el motor analítico contextual local
    if (!geminiKey) {
      const reply = generateLocalContextualResponse(message, contextSnapshot);
      return res.json({
        reply,
        source: "local-context",
        note: "Respuesta analítica contextual local generada con la información del holding."
      });
    }

    const systemPrompt = `Eres el Copilot IA de Work OS, el cerebro operativo del holding fundado por ${contextSnapshot?.partners?.brandon?.name || "Brandon"} y ${contextSnapshot?.partners?.nicolas?.name || "Nicolás"}.
Tienes acceso en tiempo real a las 6 dimensiones del holding y a la Matriz de Gobierno & Pacto de Socios (Founders Pact):
- Pacto de Socios: 50% Equity Brandon / 50% Equity Nicolás.
- Compromiso Semanal: 20 horas semanales por socio (adaptado a su etapa de estudios y alta densidad de ejecución).
- Dominios de Veto y Decisión:
  * Brandon (Técnico & Producto): Última palabra en Arquitectura, Stack, Despliegue de Titan y Calidad de Código.
  * Nicolás (Comercial & Estrategia): Última palabra en Pricing, Embudos de Conversión, Cierre de Clientes, Ofertas y Contenido.
- Política de Dividendos: Umbral de reserva sagrada de $1.000.000 CLP. 70% reinversión / 30% dividendos cuando se supere el umbral.
- Desempate: 48h de enfriamiento y test empírico A/B de 14 días con datos de clientes.
- Dimensiones del holding: Titan, Marca Personal, Finanzas, Visión Nex, Portfolio y Personal.

Snapshot actual del sistema:
${JSON.stringify(contextSnapshot || {}, null, 2)}

Tu rol es ser un Asesor Ejecutivo y Operativo de Élite:
- Responde con precisión usando los datos reales del snapshot (tareas, proyectos, métricas, socios, pacto de gobierno).
- Si te preguntan por acuerdos de socios, quién decide qué, veto, horas de compromiso o dividendos, cita el Pacto de Socios oficial.
- Si te preguntan por tareas de Brandon o Nicolás o tareas de hoy, revisa los campos 'assignedTo', 'title' y 'status' en las tareas del snapshot.
- Respuestas directas, concisas, estructuradas en Markdown con viñetas y negrita.
- Tono profesional, energético, cyberpunk/ejecutivo.`;

    const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

    let userTurnStarted = false;
    for (const msg of history.slice(-6)) {
      const textContent = typeof msg.parts === "string"
        ? msg.parts
        : Array.isArray(msg.parts)
          ? msg.parts.map((p) => p.text).join(" ")
          : msg.text || "";

      if (!textContent.trim()) continue;

      const normalizedRole = (msg.role === "assistant" || msg.role === "model") ? "model" : "user";

      if (!userTurnStarted && normalizedRole === "model") continue;

      userTurnStarted = true;

      if (contents.length > 0 && contents[contents.length - 1].role === normalizedRole) {
        contents[contents.length - 1].parts.push({ text: textContent });
      } else {
        contents.push({
          role: normalizedRole,
          parts: [{ text: textContent }],
        });
      }
    }

    if (contents.length > 0 && contents[contents.length - 1].role === "user") {
      contents[contents.length - 1].parts.push({ text: message });
    } else {
      contents.push({
        role: "user",
        parts: [{ text: message }],
      });
    }

    try {
      const { text, modelUsed } = await callGeminiWithAutoDiscovery(systemPrompt, contents, geminiKey);
      return res.json({
        reply: text,
        source: "gemini",
        model: modelUsed,
      });
    } catch (geminiError: any) {
      console.warn("Gemini Error, activando fallback local:", geminiError.message);
      const fallbackReply = generateLocalContextualResponse(
        message,
        contextSnapshot,
        `Gemini API Error: ${geminiError.message}`
      );
      return res.json({
        reply: fallbackReply,
        source: "fallback",
        warning: geminiError.message,
      });
    }
  } catch (error: any) {
    console.error("Error in /api/ai/chat:", error);
    const fallbackReply = generateLocalContextualResponse(
      req.body?.message || "",
      req.body?.contextSnapshot,
      `Excepción de servidor: ${error.message}`
    );
    return res.json({
      reply: fallbackReply,
      source: "fallback",
      error: error.message,
    });
  }
});
