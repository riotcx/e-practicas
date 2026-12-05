export interface ManualSection {
  id: string;
  title: string;
  areaName: string;
  areaType: "product" | "company" | "personal_brand" | "financial" | "portfolio" | "personal";
  icon: string;
  color: string;
  badge: string;
  quote: string;
  context: string;
  whatItIs: string[];
  benefits: string[];
  protocol: { step: string; action: string }[];
  goldenRule: string;
}

export const AREA_MANUALS: Record<string, ManualSection> = {
  // ==========================================
  // 1. TITAN — PRODUCT GROWTH CENTER
  // ==========================================
  "titan-acquisition": {
    id: "titan-acquisition",
    title: "Adquisición de Usuarios & Alcance",
    areaName: "Titan",
    areaType: "product",
    icon: "📡",
    color: "#F5A623",
    badge: "MOTOR DE ATENCIÓN",
    quote: "El mejor producto del mundo es invisible si no tienes canales activos bombeando atención calificada todos los días.",
    context: "La sección de Adquisición es el sensor frontal de Titan. Mapea exactamente dónde existe tu audiencia objetivo y qué plataformas generan tráfico real hacia el ecosistema, evitando que operes a ciegas o disperses esfuerzos en canales que no convierten.",
    whatItIs: [
      "Inventario centralizado de canales y plataformas activas (Twitter/X, LinkedIn, TikTok, SEO, Comunidades).",
      "Métricas de alcance (reach) y seguidores consolidados por canal.",
      "Definición explícita del propósito (purpose) y prioridad (P1, P2, P3) de cada plataforma.",
      "Registro de handles, URLs y enlaces directos para auditoría rápida.",
    ],
    benefits: [
      "Claridad absoluta de qué canal aporta usuarios reales y cuál solo consume tiempo.",
      "Enfoque en la regla 80/20: duplicar esfuerzo en los 2 canales que generan el 80% de las visitas.",
      "Prevención del 'burnout de contenido' al fijar el rol de cada plataforma antes de publicar.",
    ],
    protocol: [
      { step: "Paso 1: Auditoría Semanal", action: "Revisar cada lunes el alcance y seguidores de los canales activos." },
      { step: "Paso 2: Asignación de Prioridad", action: "Mantener máximo 2 canales en P1 (foco principal) y el resto en P2/P3 como soporte." },
      { step: "Paso 3: Vínculo con Contenido", action: "Asegurar que cada pieza creada en el módulo de Contenido apunte a un canal de Adquisición activo." },
    ],
    goldenRule: "Nunca abras una nueva plataforma sin antes dominar y hacer rentable la distribución en tu canal principal P1.",
  },

  "titan-connection": {
    id: "titan-connection",
    title: "Conexión & Comunidades",
    areaName: "Titan",
    areaType: "product",
    icon: "🤝",
    color: "#3DDC97",
    badge: "RETENCIÓN & FEEDBACK",
    quote: "La adquisición te da una visita; la conexión te da un creyente que no se va aunque la competencia sea gratis.",
    context: "Conexión es el espacio donde transformas usuarios anónimos en miembros de una tribu. Aquí se gestionan los grupos, canales de Discord/WhatsApp/Telegram y foros donde Titan conversa directamente con sus primeros adeptos para extraer retroalimentación pura.",
    whatItIs: [
      "Directorio de comunidades propias y de terceros donde interactúa tu nicho.",
      "Monitoreo del tamaño, engagement y nivel de actividad de cada comunidad.",
      "Registro de moderadores, dinámicas de fidelización y enlaces de acceso.",
    ],
    benefits: [
      "Feedback loop ultrarrápido: descubres bugs, fricciones y deseos de producto en minutos.",
      "Defensa ante el churn: los usuarios que pertenecen a una comunidad tienen hasta 4x mayor retención.",
      "Semillero de referidos orgánicos y testimonios espontáneos para marketing.",
    ],
    protocol: [
      { step: "Paso 1: Monitoreo Diario", action: "Dedicar 15 minutos diarios a responder dudas y leer comentarios en la comunidad activa." },
      { step: "Paso 2: Registro de Insights", action: "Convertir dolores recurrentes expresados por miembros en tarjetas de mejora o ideas de contenido." },
      { step: "Paso 3: Rango de Valor", action: "Reconocer y premiar públicamente a los miembros más activos y aportadores." },
    ],
    goldenRule: "No utilices la comunidad como megáfono de ventas; úsala como laboratorio de escucha y entrega de valor genuino.",
  },

  "titan-analytics": {
    id: "titan-analytics",
    title: "Analytics & Telemetría de Producto",
    areaName: "Titan",
    areaType: "product",
    icon: "📊",
    color: "#B58AF5",
    badge: "INTELIGENCIA DE DATOS",
    quote: "Lo que no se mide no se controla; lo que no se controla no se puede escalar.",
    context: "Analytics es el tablero de instrumentos de Titan. Despeja el humo emocional y las opiniones subjetivas reemplazándolas por números duros: tasas de activación, retención de cohortes, volumen de uso y métricas clave de crecimiento.",
    whatItIs: [
      "Registro de métricas clave organizadas por categoría (adquisición, activación, retención, ingresos).",
      "Seguimiento temporal con fuente de datos (manual, API, logs de base de datos).",
      "Definición de North Star Metric (la única métrica que indica si el producto triunfa).",
    ],
    benefits: [
      "Decisiones de desarrollo basadas en hechos, no en suposiciones de pasillo.",
      "Detección inmediata de caídas en el embudo antes de que se conviertan en crisis.",
      "Alineación total entre fundadores con respecto al progreso real del producto.",
    ],
    protocol: [
      { step: "Paso 1: Medición de Cohortes", action: "Registrar las métricas clave al cierre de cada sprint semanal." },
      { step: "Paso 2: Análisis de Desviación", action: "Comparar el valor actual contra la meta proyectada y diagnosticar cuellos de botella." },
      { step: "Paso 3: Decisión de Sprint", action: "Priorizar en el Kanban solo tareas que impacten directamente la métrica retrasada." },
    ],
    goldenRule: "Si una métrica no te obliga a tomar una decisión o cambiar una acción, es vanidad y debe ser eliminada.",
  },

  "titan-content": {
    id: "titan-content",
    title: "Contenido & Copywriting Táctico",
    areaName: "Titan",
    areaType: "product",
    icon: "✍️",
    color: "#F5A623",
    badge: "COMBUSTIBLE COMERCIAL",
    quote: "El contenido no es arte para aplausos; es ingeniería psicológica para despertar conciencia y generar demanda.",
    context: "Esta sección administra el pipeline de ideas, guiones, ganchos (hooks) y publicaciones que alimentan los canales de adquisición. Cada idea se formula con un objetivo concreto: educar, derribar objeciones o demostrar superioridad técnica.",
    whatItIs: [
      "Bandeja de captura rápida de ideas de contenido (Backlog de Hooks).",
      "Estado de producción por pieza (idea → borrador → grabado/diseñado → publicado).",
      "Asociación directa a la plataforma destino y al objetivo de negocio.",
    ],
    benefits: [
      "Fin definitivo del 'bloqueo del escritor': siempre hay un banco de 20+ ideas listas para ejecutar.",
      "Coherencia doctrinal en todos los mensajes transmitidos al mercado.",
      "Medición de efectividad: saber qué formato atrae prospectos de mayor ticket.",
    ],
    protocol: [
      { step: "Paso 1: Captura Instantánea", action: "Anotar cualquier idea, conversación o dolor de cliente en el backlog apenas surja." },
      { step: "Paso 2: Estructuración", action: "Definir Gancho (Hook), Retención (Story/Value) y Llamado a la Acción (CTA)." },
      { step: "Paso 3: Publicación en Lote", action: "Producir y programar el contenido en bloques de trabajo enfocado semanal." },
    ],
    goldenRule: "Cada pieza de contenido debe tener un único objetivo y un CTA ineludible: 'prueba Titan' o 'únete al radar'.",
  },

  "titan-identity": {
    id: "titan-identity",
    title: "Identidad & Narrativa de Marca",
    areaName: "Titan",
    areaType: "product",
    icon: "🧬",
    color: "#E5484D",
    badge: "DOCTRINA & POSICIONAMIENTO",
    quote: "La gente no compra software; compra una identidad mejorada de sí misma y un enemigo contra el cual luchar.",
    context: "Identidad define el ADN cultural y filosófico de Titan. Aquí se codifican los manifiestos, el enemigo común (la mediocridad, la dispersión, la procrastinación), los valores irrompibles y el tono de voz que distingue al Titán del resto de usuarios pasivos.",
    whatItIs: [
      "Repositorio de conceptos fundacionales, manifiestos y pilares doctrinales.",
      "Definición del vocabulario propio y códigos de pertenencia de la tribu.",
      "Directrices de tono de voz, estética visual y postura moral en el mercado.",
    ],
    benefits: [
      "Inmunidad ante la competencia por precio: Titan se percibe como una filosofía de vida, no un utilitario.",
      "Atracción gravitacional de usuarios con alto alineamiento y tolerancia cero a la mediocridad.",
      "Consistencia total en el diseño, la interfaz, los textos y las interacciones.",
    ],
    protocol: [
      { step: "Paso 1: Consulta Previa", action: "Antes de lanzar una feature o campaña, verificar si refuerza o diluye la identidad de Titán." },
      { step: "Paso 2: Filtrado Doctrinal", action: "Eliminar cualquier mensaje genérico o condescendiente; mantener el tono desafiante y sobrio." },
      { step: "Paso 3: Evolución Consciente", action: "Actualizar los manifiestos solo cuando una fase de madurez del producto lo justifique." },
    ],
    goldenRule: "Nunca suavices el mensaje de Titán para gustarle a todos; si no polariza a los mediocres, no entusiasmará a los comprometidos.",
  },

  "titan-funnel": {
    id: "titan-funnel",
    title: "Funnel & Conversión de Usuarios",
    areaName: "Titan",
    areaType: "product",
    icon: "🔻",
    color: "#F5C542",
    badge: "INGENIERÍA DE CONVERSIÓN",
    quote: "Un buen funnel es un resbalín engrasado: una vez que el usuario pone un pie, la inercia lo lleva naturalmente a la meta.",
    context: "El Funnel mapea el recorrido exacto por el que transita un usuario: desde que ve un post (Impresión) hasta que abre la app (Activación), ejecuta su primer sprint (Retención) y se convierte en usuario Pro o promotor activo.",
    whatItIs: [
      "Etapas secuenciales del embudo de conversión configurables.",
      "Registro numérico de usuarios pasando por cada hito.",
      "Cálculo visual de caídas porcentuales (drop-off) entre etapas consecutivas.",
    ],
    benefits: [
      "Identificación milimétrica del cuello de botella: sabes exactamente dónde se pierden los usuarios.",
      "Optimización quirúrgica del onboarding para acelerar el 'Momento Ajá' (primer valor recibido).",
      "Multiplicación del valor por visita sin necesidad de gastar más en publicidad.",
    ],
    protocol: [
      { step: "Paso 1: Registro Semanal", action: "Ingresar el volumen de usuarios que completaron cada etapa en la semana." },
      { step: "Paso 2: Localización del Cuello", action: "Ubicar la transición con menor tasa porcentual de paso." },
      { step: "Paso 3: Intervención Rápida", action: "Crear una tarea inmediata para eliminar la fricción técnica o cognitiva en ese paso." },
    ],
    goldenRule: "Cualquier paso innecesario en el embudo es un impuesto al crecimiento; si un paso no aporta valor crítico, bórralo.",
  },

  "titan-hub": {
    id: "titan-hub",
    title: "Titan — Centro de Crecimiento de Producto",
    areaName: "Titan",
    areaType: "product",
    icon: "🚀",
    color: "#5AC8FA",
    badge: "MOTOR DE ESCALABILIDAD",
    quote: "Un producto no triunfa por casualidad; triunfa porque su sistema de distribución, retención y análisis funciona al unísono.",
    context: "Titan Hub es el puente de mando para el producto insignia. Conecta las seis arterias vitales (Adquisición, Conexión, Analytics, Contenido, Identidad y Funnel) con los objetivos estratégicos y el sistema de tareas de ejecución diaria.",
    whatItIs: [
      "Visión 360° del producto con acceso directo a los 6 módulos tácticos.",
      "Indicadores consolidados de canales activos, comunidades y métricas clave.",
      "Hub de tareas específicas del producto conectadas al Kanban global.",
      "Metas y objetivos de producto con seguimiento de avance en tiempo real.",
    ],
    benefits: [
      "Perspectiva unificada sin cambiar de plataforma entre análisis, contenido y tareas.",
      "Alineación diaria del equipo de producto hacia hitos concretos y cuantificables.",
      "Velocidad de ejecución superior al tener toda la información técnica en un solo panel.",
    ],
    protocol: [
      { step: "Paso 1: Check-in Diario", action: "Revisar las tareas activas de Titan en el Hub antes de iniciar la jornada." },
      { step: "Paso 2: Revisión Modular", action: "Navegar al módulo prioritario del día (Adquisición, Contenido o Funnel) y ejecutar." },
      { step: "Paso 3: Cierre & Métricas", action: "Actualizar las métricas clave al final del sprint semanal." },
    ],
    goldenRule: "Nunca construyas funcionalidades a ciegas; cada línea de código debe servir a una métrica de Adquisición o Retención clara.",
  },

  // ==========================================
  // 2. VISION NEX — COMPANY OS
  // ==========================================
  "visionnex-market": {
    id: "visionnex-market",
    title: "Análisis de Mercado & Nichos",
    areaName: "Vision Nex",
    areaType: "company",
    icon: "🔍",
    color: "#5AC8FA",
    badge: "INTELIGENCIA DE MERCADO",
    quote: "No inventes la demanda; encuentra negocios que ya están sangrando dinero y ofréceles el torniquete perfecto.",
    context: "Este módulo analiza la estructura competitiva de La Serena y Chile, mapeando los 5 nichos prioritarios (Maestros, Talleres, Salud, Belleza, Retail local) para detectar debilidades en su presencia digital y atacarlas comercialmente.",
    whatItIs: [
      "Monitoreo de competidores directos e indirectos con sus precios y debilidades.",
      "Segmentación de nichos por nivel de dolor, volumen de tickets y facilidad de cierre.",
      "Banco de señales comerciales que indican que un negocio necesita intervención urgente.",
    ],
    benefits: [
      "Prospección con puntería láser en vez de llamadas en frío al azar.",
      "Diferenciación inmediata frente a agencias tradicionales lentas y costosas.",
      "Ventaja territorial y de contexto local para cerrar tratos en horas.",
    ],
    protocol: [
      { step: "Paso 1: Mapeo de Zona", action: "Identificar 10 negocios del nicho objetivo en Google Maps / Instagram." },
      { step: "Paso 2: Diagnóstico Rápido", action: "Revisar su velocidad móvil, si tienen WhatsApp directo y si tienen SEO local." },
      { step: "Paso 3: Calificación de Entrada", action: "Cargar los prospectos con peor infraestructura digital al Radar de Outbound." },
    ],
    goldenRule: "Vende a quien ya tiene clientes y facturación pero pierde dinero por desorden digital; nunca a quien no tiene dinero para pagar.",
  },

  "visionnex-hypotheses": {
    id: "visionnex-hypotheses",
    title: "Matriz de Hipótesis de Negocio",
    areaName: "Vision Nex",
    areaType: "company",
    icon: "🧪",
    color: "#3DDC97",
    badge: "VALIDACIÓN CIENTÍFICA",
    quote: "Una opinión sin validar es una fantasía cara; una hipótesis con prueba de mercado es el inicio de una fortuna.",
    context: "Permite gestionar el desarrollo de Vision Nex como un laboratorio de negocios: cada nueva oferta, servicio o canal se plantea como una hipótesis medible con criterio de éxito claro y fecha límite antes de comprometer capital o tiempo.",
    whatItIs: [
      "Formulación estructurada: 'Creemos que [X cliente] pagará [Y precio] si le ofrecemos [Z solución]'.",
      "Estado del experimento: Borrador → En Testeo → Validada → Invalidada.",
      "Registro de evidencia real obtenida del mercado.",
    ],
    benefits: [
      "Eliminación de discusiones interminables entre socios: los datos del cliente deciden el camino.",
      "Ahorro de meses de desarrollo en servicios que nadie está dispuesto a comprar.",
      "Construcción de un historial documentado de aprendizajes acumulativos.",
    ],
    protocol: [
      { step: "Paso 1: Formulación", action: "Redactar la hipótesis definiendo el número exacto de ventas o señales requeridas." },
      { step: "Paso 2: Blitzkrieg Test", action: "Correr la prueba en menos de 7 días usando outreach directo y Kit de Bienvenida." },
      { step: "Paso 3: Veredicto", action: "Si se valida, se escala al catálogo; si se invalida, se archiva sin apego emocional." },
    ],
    goldenRule: "Si una hipótesis requiere más de 2 semanas para ser testeada, es demasiado grande; córtala a la mitad.",
  },

  "visionnex-identity": {
    id: "visionnex-identity",
    title: "Doctrina & Pacto de Fundación",
    areaName: "Vision Nex",
    areaType: "company",
    icon: "🏢",
    color: "#E5484D",
    badge: "CONSTITUCIÓN ESTRATÉGICA",
    quote: "Un holding se construye sobre pactos inquebrantables, no sobre acuerdos verbales de ocasión.",
    context: "Guarda la esencia fundacional de Vision Nex: los 4 pilares del Pacto, la Doctrina de Combate (Blitzkrieg, Metodología del Resbalín, Zero-OPEX), los roles innegociables de los socios y los SLA de respuesta inmediata.",
    whatItIs: [
      "El 'Por Qué' y el propósito de la Clínica de Rendimiento Empresarial.",
      "Reglas operativas fundamentales (50% de anticipo, Kit de bienvenida, entrega en 3h).",
      "Estructura de participación societaria y compromisos éticos de los fundadores.",
    ],
    benefits: [
      "Claridad absoluta ante cualquier dilema ético, comercial o de asignación de roles.",
      "Blindaje societario que garantiza que ningún socio opere por debajo del estándar.",
      "Proyección de autoridad implacable ante clientes corporativos e inversionistas.",
    ],
    protocol: [
      { step: "Paso 1: Alineación Semanal", action: "Releer los pilares del pacto en cada reunión de directorio de sprint." },
      { step: "Paso 2: Filtro de Decisión", action: "Rechazar cualquier negocio o cliente que viole la Regla de Oro del 50% de anticipo." },
      { step: "Paso 3: Cumplimiento de Roles", action: "Auditar que cada socio domine su frente operativo sin invadir ineficientemente el ajeno." },
    ],
    goldenRule: "Sin 50% de anticipo en cuenta bancaria no se toca una sola tecla de código.",
  },

  "visionnex-products": {
    id: "visionnex-products",
    title: "Catálogo de Soluciones & Productos",
    areaName: "Vision Nex",
    areaType: "company",
    icon: "📦",
    color: "#F5A623",
    badge: "INGENIERÍA DE OFERTA",
    quote: "No vendas tiempo por horas; vende sistemas completos de conversión empaquetados como cajas de alta tecnología.",
    context: "Administra los 23 servicios activos de Vision Nex en sus unidades: Web Fast-Track (cash-cow), Mantenimiento (MRR), Ecommerce, Ciberseguridad y las aplicaciones del holding (Titán, CyberNexus).",
    whatItIs: [
      "Fichas técnicas con cliente ideal, stack de herramientas y precio de lista referencial.",
      "Señal inequívoca de cuándo el prospecto necesita este producto específico.",
      "Entregables estandarizados para que cualquier ejecutor pueda replicar el resultado.",
    ],
    benefits: [
      "Cotizaciones inmediatas en menos de 5 minutos durante la llamada comercial.",
      "Cero improvisación técnica: los stacks ya están probados, optimizados y listos.",
      "Capacidad de crear paquetes combinados (sitio + mantenimiento + agenda online) aumentando el ticket.",
    ],
    protocol: [
      { step: "Paso 1: Diagnóstico en Llamada", action: "Identificar el dolor principal del cliente y emparejarlo con una solución del catálogo." },
      { step: "Paso 2: Selección de Banda de Precio", action: "Aplicar la banda de precio según el volumen del negocio sin bajar del piso base." },
      { step: "Paso 3: Entrega del Kit", action: "Enviar el Kit de Bienvenida correspondiente apenas se concrete el anticipo." },
    ],
    goldenRule: "Nunca personalices un stack técnico por capricho del cliente; nuestra velocidad y SLA dependen de la estandarización.",
  },

  "visionnex-offers": {
    id: "visionnex-offers",
    title: "Ofertas Irresistibles & Pricing",
    areaName: "Vision Nex",
    areaType: "company",
    icon: "💼",
    color: "#B58AF5",
    badge: "MÁQUINA DE CONVERSIÓN",
    quote: "Haz una oferta tan buena que el cliente se sienta estúpido diciendo que no.",
    context: "Aquí se estructuran las ofertas comerciales combinando promesa de velocidad (SLA 3 horas), garantías de rendimiento, bonus de alto valor percibido y términos de pago que eliminan el riesgo para el cliente local.",
    whatItIs: [
      "Estructura de precios (piso mínimo, ticket promedio y upsells).",
      "Garantías de entrega rápida ('Listo en 3 horas tras recibir tu Kit o te devolvemos el dinero').",
      "Bonus y entregables adicionales (SEO técnico, integración con WhatsApp, hosting primer mes).",
    ],
    benefits: [
      "Cierre de ventas sin fricción ni objeciones interminables de precio.",
      "Mayor margen de utilidad al vender la velocidad como un producto premium.",
      "Percepción de seguridad total para el cliente que desconfía de informáticos informales.",
    ],
    protocol: [
      { step: "Paso 1: Formulación del Pitch", action: "Presentar el valor total antes de revelar el precio final de la oferta." },
      { step: "Paso 2: Inyección de Urgencia", action: "Limitar la disponibilidad del SLA de 3h a 2 cupos por semana." },
      { step: "Paso 3: Clausura Inmediata", action: "Proveer enlace de pago o datos bancarios en caliente." },
    ],
    goldenRule: "Nunca hagas descuentos; si el cliente pide rebaja, retira un entregable del paquete, jamás bajes el precio gratis.",
  },

  "visionnex-outbound": {
    id: "visionnex-outbound",
    title: "Radar de Clientes & Outbound",
    areaName: "Vision Nex",
    areaType: "company",
    icon: "🎯",
    color: "#E5484D",
    badge: "CAZA COMERCIAL ACTIVA",
    quote: "Esperar sentados a que lleguen clientes es la muerte; el cazador sale al bosque todos los días con arco y flecha.",
    context: "El Radar de Clientes es el sistema de prospección activa y outbound de Vision Nex. Permite rastrear prospectos en frío (Pista B), ejecutar guiones por nicho probados y enviar mensajes directos con tasa de apertura del 90%+.",
    whatItIs: [
      "Base de datos de prospectos investigados con teléfono, WhatsApp e Instagram.",
      "Guiones de apertura específicos para maestros, talleres, médicos, belleza y comercio.",
      "Contador de contactos semanales para cumplir la meta innegociable de 15 contactos/semana.",
    ],
    benefits: [
      "Independencia absoluta de la suerte o el boca a boca para generar ingresos.",
      "Pipeline de ventas siempre lleno garantizando flujo de caja semanal constante.",
      "Retroalimentación directa del mercado sobre qué objeciones predominan hoy.",
    ],
    protocol: [
      { step: "Paso 1: Minería de Contactos", action: "Buscar 5 prospectos calificados cada mañana a primera hora." },
      { step: "Paso 2: Envío de Hook Personalizado", action: "Mandar el guion del nicho señalando el error visible en su presencia digital." },
      { step: "Paso 3: Traslado a Conversación", action: "Mover el prospecto que responde a la columna 'Conversación' del CRM." },
    ],
    goldenRule: "Si no has contactado a tus 15 prospectos de la semana, no tienes derecho a quejarte de la facturación.",
  },

  "visionnex-clients": {
    id: "visionnex-clients",
    title: "CRM & Pipeline de Negociación",
    areaName: "Vision Nex",
    areaType: "company",
    icon: "👥",
    color: "#F5C542",
    badge: "GESTIÓN DE RELACIONES",
    quote: "El 80% de las ventas se cierran entre el 5° y el 12° seguimiento; el aficionado se rinde en el primero.",
    context: "El CRM de Vision Nex centraliza todo el ciclo de vida del prospecto desde el primer contacto hasta el cliente ganado recurrente, asegurando que ningún lead se enfríe ni quede en el olvido.",
    whatItIs: [
      "Pipeline de etapas: Nuevo → Contactado → Respondió → Conversación → Propuesta → Ganada / Perdida.",
      "Registro de notas, acuerdos, fechas de reunión y teléfono de contacto directo.",
      "Asignación de responsable del seguimiento entre los socios.",
    ],
    benefits: [
      "Cero fugas de dinero por olvidar responder un mensaje o no hacer el seguimiento a tiempo.",
      "Visibilidad en tiempo real del valor económico total estancado en negociación.",
      "Historial completo de conversaciones para retomar contactos meses después con contexto.",
    ],
    protocol: [
      { step: "Paso 1: Actualización Diaria", action: "Mover la tarjeta del cliente inmediatamente después de cada mensaje o llamada." },
      { step: "Paso 2: Seguimiento a las 24h", action: "Hacer seguimiento con una pregunta de avance si el cliente no responde una propuesta." },
      { step: "Paso 3: Marcado de Estado", action: "Pasar a 'Ganada' únicamente cuando el comprobante de anticipo esté confirmado." },
    ],
    goldenRule: "Todo prospecto en 'Propuesta' debe tener una fecha límite de decisión fijada de antemano.",
  },

  "visionnex-deliveries": {
    id: "visionnex-deliveries",
    title: "Entregas, SLA 3h & Calidad",
    areaName: "Vision Nex",
    areaType: "company",
    icon: "📋",
    color: "#3DDC97",
    badge: "OPERACIONES & VELOCIDAD",
    quote: "La velocidad brutal no solo asombra al cliente; pulveriza los costos de inventario de trabajo y genera referidos instantáneos.",
    context: "El módulo de Entregas gestiona la ejecución técnica contra el reloj: control del SLA de 3 horas desde la recepción del Kit de Bienvenida hasta el deploy final en producción y entrega de credenciales.",
    whatItIs: [
      "Tablero de proyectos en curso con cuenta regresiva de entrega.",
      "Checklist de calidad pre-lanzamiento (móvil, velocidad, formularios, SEO, dominio).",
      "Registro de fecha de entrega real vs fecha pactada para calcular el cumplimiento de SLA.",
    ],
    benefits: [
      "Generación de 'choque y pavor comercial': el cliente no puede creer la velocidad y te recomienda a todos sus contactos.",
      "Ciclo de caja inmediato: cobro del 50% restante el mismo día del inicio del trabajo.",
      "Cero proyectos eternos estancados durante semanas robando energía mental.",
    ],
    protocol: [
      { step: "Paso 1: Validación del Kit", action: "Revisar que fotos, textos y accesos estén 100% completos antes de iniciar el reloj." },
      { step: "Paso 2: Enfoque Deep Work", action: "Ejecutar la plantilla y código en bloque ininterrumpido de 120 a 180 minutos." },
      { step: "Paso 3: Demostración & Cobro", action: "Enviar demo en vivo, solicitar el saldo del 50% y transferir el dominio." },
    ],
    goldenRule: "Si el cliente no ha enviado su Kit de Bienvenida completo, el SLA no comienza y no se escribe una sola línea de código.",
  },

  // ==========================================
  // 3. MARCA PERSONAL
  // ==========================================
  "personalbrand-profile": {
    id: "personalbrand-profile",
    title: "Perfil Profesional & Autoridad",
    areaName: "Marca Personal",
    areaType: "personal_brand",
    icon: "👤",
    color: "#3DDC97",
    badge: "POSICIONAMIENTO DE ÉLITE",
    quote: "En la era de la inteligencia artificial, tu reputación y tu perspectiva única son los únicos monopolios que no se pueden clonar.",
    context: "Configura el perfil maestro de Brandon Burgos: biografía corta y extendida, tagline de posicionamiento, disponibilidad comercial, tarifas base y propuesta de valor técnica ante el mercado global.",
    whatItIs: [
      "Ficha de identidad profesional consolidada para prensa, redes y clientes de alto calibre.",
      "Definición de áreas de maestría técnica (Software Architecture, AI Agents, Fullstack).",
      "Control de disponibilidad y condiciones de contratación.",
    ],
    benefits: [
      "Consistencia absoluta de marca en cualquier plataforma donde se busque tu nombre.",
      "Filtro automático de propuestas basura que no cumplen tu estándar de tarifas.",
      "Proyección de un estándar de calibre internacional desde La Serena al mundo.",
    ],
    protocol: [
      { step: "Paso 1: Actualización Trimestral", action: "Revisar y elevar el tagline y tarifas conforme se acumulen victorias comprobadas." },
      { step: "Paso 2: Sincronización", action: "Asegurar que la bio de LinkedIn, GitHub y el portfolio personal coincidan exactamente con esta ficha." },
    ],
    goldenRule: "Nunca te presentes como 'estudiante' o 'junior'; preséntate como el arquitecto de sistemas de alto rendimiento que ya eres.",
  },

  "personalbrand-contentos": {
    id: "personalbrand-contentos",
    title: "Content OS (Editorial System)",
    areaName: "Marca Personal",
    areaType: "personal_brand",
    icon: "🎬",
    color: "#F5A623",
    badge: "SISTEMA DE MEDIOS",
    quote: "Quien domina la distribución domina el mercado; publica con volumen, rigor y criterio técnico irrebatible.",
    context: "Content OS es la fábrica editorial de la marca personal. Administra el calendario de publicación, las matrices de contenido técnico, los guiones de video y los hilos de Twitter/X para convertir ingenieros y fundadores en audiencia fiel.",
    whatItIs: [
      "Matriz de contenido cruzada por pilares temáticos y niveles de conciencia del lector.",
      "Pipeline kanban de producción (Idea → Guion → Grabación → Edición → Publicado).",
      "Banco de ganchos virales técnicos y análisis de publicaciones de alto rendimiento.",
    ],
    benefits: [
      "Producción de contenido sistemática sin depender del estado de ánimo.",
      "Crecimiento acelerado de seguidores de alto valor (fundadores, directores técnicos).",
      "Atracción pasiva continua de ofertas de trabajo remoto y tratos comerciales en el inbox.",
    ],
    protocol: [
      { step: "Paso 1: Lunes de Guiones", action: "Escribir 3 guiones estructurados en un bloque de 90 minutos." },
      { step: "Paso 2: Grabación en Lote", action: "Grabar todo el material visual en una sola sesión de alta energía." },
      { step: "Paso 3: Programación", action: "Dejar programada la semana para enfocarse en programar y construir sin distracciones." },
    ],
    goldenRule: "No crees contenido sobre lo que estudiaste ayer; crea contenido sobre los problemas reales que resolviste en código hoy.",
  },

  "personalbrand-skills": {
    id: "personalbrand-skills",
    title: "Skills & Arsenal Tecnológico",
    areaName: "Marca Personal",
    areaType: "personal_brand",
    icon: "⚡",
    color: "#5AC8FA",
    badge: "COMPETENCIA TÉCNICA",
    quote: "La habilidad técnica sin visibilidad es estéril; la visibilidad sin habilidad es una estafa. Domina ambas.",
    context: "Inventario de tecnologías, arquitecturas y habilidades estratégicas dominadas por Brandon Burgos. Clasifica el nivel de maestría para justificar tarifas altas y orientar el aprendizaje continuo.",
    whatItIs: [
      "Catálogo de habilidades clasificadas por categoría (Frontend, Backend, AI, Cloud, Estrategia).",
      "Nivel de dominio declarado y comprobado con proyectos reales.",
      "Identificación de habilidades de alto apalancamiento que generan mayores ingresos.",
    ],
    benefits: [
      "Posicionamiento instantáneo como especialista en lugar de generalista.",
      "Detección de brechas técnicas que impiden acceder a clientes de mayor presupuesto.",
      "Base de datos reutilizable para generar propuestas comerciales en minutos.",
    ],
    protocol: [
      { step: "Paso 1: Auditoría Mensual", action: "Revisar tecnologías dominadas y actualizar niveles tras completar proyectos." },
      { step: "Paso 2: Enfoque 80/20", action: "Priorizar el perfeccionamiento de las 3 habilidades más demandadas por el mercado." },
      { step: "Paso 3: Evidencia Directa", action: "Vincular cada habilidad clave con al menos un repositorio o demo pública." },
    ],
    goldenRule: "Nunca agregues una tecnología a tu arsenal si no eres capaz de desplegar un sistema completo con ella en producción.",
  },

  "personalbrand-services": {
    id: "personalbrand-services",
    title: "Servicios & Soluciones de Alto Valor",
    areaName: "Marca Personal",
    areaType: "personal_brand",
    icon: "💼",
    color: "#3DDC97",
    badge: "MONETIZACIÓN DIRECTA",
    quote: "No vendas horas de trabajo; vende transformaciones de negocio con un retorno medible sobre la inversión.",
    context: "Definición del catálogo de servicios profesionales ofrecidos a empresas y clientes de alto perfil: auditorías de arquitectura, desarrollo de MVPs ultrarrápidos y consultoría en automatizaciones con IA.",
    whatItIs: [
      "Fichas de servicios estructuradas con entregables claros y cronograma estimado.",
      "Estructura de precios basada en valor (Pricing by Value).",
      "Definición precisa del cliente ideal para cada tipo de solución.",
    ],
    benefits: [
      "Eliminación de la ambigüedad en reuniones de ventas con prospectos.",
      "Incremento sistemático del ticket promedio al empaquetar servicios como productos cerrados.",
      "Escalabilidad operativa gracias a procesos de entrega estandarizados.",
    ],
    protocol: [
      { step: "Paso 1: Empaquetado", action: "Definir claramente qué incluye y qué NO incluye cada servicio." },
      { step: "Paso 2: Calificación", action: "Filtrar a prospectos que no cuenten con el presupuesto mínimo viable." },
      { step: "Paso 3: Entrega Impecable", action: "Superar las expectativas en los primeros 7 días del proyecto para asegurar testimonios." },
    ],
    goldenRule: "Si el cliente no percibe al menos 5x de retorno sobre lo que te paga, tu oferta no está bien estructurada.",
  },

  "personalbrand-opportunities": {
    id: "personalbrand-opportunities",
    title: "Pipeline de Oportunidades & Alianzas",
    areaName: "Marca Personal",
    areaType: "personal_brand",
    icon: "🎯",
    color: "#F5C542",
    badge: "PIPELINE COMERCIAL",
    quote: "El flujo de oportunidades es el pulso de tu carrera: cuando el pipeline está lleno, negocias desde una posición de poder absoluto.",
    context: "Seguimiento riguroso de prospectos, clientes potenciales, ofertas laborales internacionales y alianzas estratégicas que ingresan a través de los canales de la marca personal.",
    whatItIs: [
      "Embudo de oportunidades (Contacto Inicial → Propuesta Enviada → Negociación → Cerrado).",
      "Estimación de valor económico y probabilidad de cierre.",
      "Historial de interacciones y próximos pasos comprometidos.",
    ],
    benefits: [
      "Cero oportunidades perdidas por falta de seguimiento a tiempo.",
      "Previsión certera de ingresos futuros para planificar inversiones y descansos.",
      "Poder de negociación elevado al no depender de un único cliente o empleador.",
    ],
    protocol: [
      { step: "Paso 1: Registro Inmediato", action: "Registrar cualquier conversación de negocios en menos de 1 hora." },
      { step: "Paso 2: Seguimiento Semanal", action: "Enviar recordatorios de valor a prospectos estancados cada martes." },
      { step: "Paso 3: Post-Mortem", action: "Analizar causas de pérdida de oportunidades para refinar la propuesta." },
    ],
    goldenRule: "El 80% de las ventas se cierran en el seguimiento, no en la primera reunión; el que persiste con elegancia, gana.",
  },

  "personalbrand-presence": {
    id: "personalbrand-presence",
    title: "Presencia Digital & Redes Activas",
    areaName: "Marca Personal",
    areaType: "personal_brand",
    icon: "🌐",
    color: "#B58AF5",
    badge: "HUELLA DIGITAL",
    quote: "Tu presencia digital es tu currículum vivo, trabajando por ti 24 horas al día, 7 días a la semana en todo el planeta.",
    context: "Mapeo y optimización de perfiles en redes profesionales (LinkedIn, GitHub, Twitter/X, YouTube) para asegurar coherencia visual, mensajes alineados y máxima conversión de visitas a oportunidades.",
    whatItIs: [
      "Inventario de perfiles y enlaces públicos con métricas de seguidores y vistas.",
      "Estado de optimización de banners, fotos de perfil y enlaces destacados.",
      "Directorio centralizado de accesos directos y configuración de bio.",
    ],
    benefits: [
      "Coherencia de marca impecable en todas las plataformas de la web.",
      "Generación pasiva de autoridad en la comunidad tecnológica hispanohablante.",
      "Facilidad para redirigir tráfico hacia el portafolio y proyectos de Visión Nex.",
    ],
    protocol: [
      { step: "Paso 1: Auditoría Visual", action: "Verificar cada mes que fotos y enlaces estén vigentes y funcionales." },
      { step: "Paso 2: Interacción Estratégica", action: "Comentar diariamente en 3 publicaciones de referentes de la industria." },
      { step: "Paso 3: CTA Activo", action: "Asegurar que cada perfil tenga un enlace directo al portafolio o calendario de reuniones." },
    ],
    goldenRule: "Tu perfil no es para hablar de lo que te gusta; es para convencer al cliente ideal de que eres la única solución lógica a su problema.",
  },

  // ==========================================
  // 4. FINANZAS & ADMINISTRACIÓN
  // ==========================================
  "finance-overview": {
    id: "finance-overview",
    title: "Comando Financiero & Tesorería",
    areaName: "Finanzas",
    areaType: "financial",
    icon: "💰",
    color: "#F5C542",
    badge: "CONTROL DE CAJA & RUNWAY",
    quote: "La caja manda: las utilidades son una opinión contable, pero el flujo de caja en cuenta es un hecho de supervivencia.",
    context: "El Centro de Finanzas consolida todos los flujos monetarios de Vision Nex y proyectos personales: control de saldos bancarios, entradas por anticipos, gastos de software y avance hacia la meta de $1.000.000 CLP.",
    whatItIs: [
      "Resumen ejecutivo de ingresos acumulados, egresos del mes y balance neto.",
      "Seguimiento de cuentas de tesorería (BancoEstado, Cuenta Rut, PayPal, Efectivo).",
      "Control estricto de la Regla 80/20 (80% reinversión/reserva, 20% retiro).",
    ],
    benefits: [
      "Tranquilidad psicológica total al saber exactamente cuántos días de operación restan.",
      "Detección instantánea de microgastos y suscripciones innecesarias que drenan capital.",
      "Precisión quirúrgica para el reparto equitativo entre socios con auditoría transparente.",
    ],
    protocol: [
      { step: "Paso 1: Registro Diario", action: "Anotar cada peso que entra o sale antes de ir a dormir." },
      { step: "Paso 2: Cierre Semanal", action: "Contrastar el balance de la app con el saldo real en la cartola bancaria los domingos." },
      { step: "Paso 3: Asignación de Fondos", action: "Separar de inmediato el porcentaje de reserva antes de cualquier gasto personal." },
    ],
    goldenRule: "Págate a ti mismo y a la reserva del Holding primero; jamás gastes sobre dinero que aún no está depositado en cuenta.",
  },

  "finance-treasury": {
    id: "finance-treasury",
    title: "Tesorería, Cuentas & Saldos",
    areaName: "Finanzas",
    areaType: "financial",
    icon: "🏦",
    color: "#3DDC97",
    badge: "DISPONIBILIDAD INMEDIATA",
    quote: "El dinero en cuenta es oxígeno puro: sin él, la empresa más prometedora muere asfixiada en cuestión de semanas.",
    context: "Administración detallada de las cuentas bancarias de la sociedad y cuentas personales de los socios. Monitoreo de transferencias entre cuentas y conciliación en tiempo real.",
    whatItIs: [
      "Inventario de cuentas bancarias (BancoEstado, Cuentas Corrientes, PayPal, Billeteras).",
      "Saldo disponible en tiempo real y registro de transferencias internas.",
      "Historial de movimientos con respaldo y notas explicativas.",
    ],
    benefits: [
      "Visibilidad completa de la liquidez real disponible para operar.",
      "Eliminación de confusiones entre fondos de la empresa y dinero personal de los socios.",
      "Rapidez para ejecutar pagos estratégicos sin bloqueos bancarios imprevistos.",
    ],
    protocol: [
      { step: "Paso 1: Conciliación", action: "Verificar que el saldo reportado coincida exactamente con la banca en línea." },
      { step: "Paso 2: Transferencias", action: "Registrar cualquier movimiento entre cuentas con motivo y comprobante." },
      { step: "Paso 3: Fondo de Reserva", action: "Mantener siempre al menos 3 meses de costos fijos en la cuenta de reserva intocable." },
    ],
    goldenRule: "Nunca mezcles fondos operativos con fondos de reserva; el dinero de la empresa es sagrado.",
  },

  "finance-income": {
    id: "finance-income",
    title: "Ingresos & Fuentes de Facturación",
    areaName: "Finanzas",
    areaType: "financial",
    icon: "📈",
    color: "#3DDC97",
    badge: "ENTRADAS DE CAPITAL",
    quote: "Facturar es el único indicador de que el mercado realmente valora lo que construyes con tus manos.",
    context: "Registro y clasificación de todas las entradas de capital generadas por ventas de servicios, anticipos de contratos, licencias de software y consultorías técnicas.",
    whatItIs: [
      "Libro de ingresos categorizado por cliente, proyecto y modalidad de pago.",
      "Seguimiento de fechas de pago comprometidas vs. fechas reales de recepción.",
      "Métricas de ingresos recurrentes (MRR) y ventas únicas.",
    ],
    benefits: [
      "Claridad total sobre qué productos o servicios generan el verdadero margen de la empresa.",
      "Control de cobranza proactivo para evitar retrasos de clientes.",
      "Motivación y claridad al ver el progreso hacia las metas mensuales de facturación.",
    ],
    protocol: [
      { step: "Paso 1: Registro en Caliente", action: "Ingresar el abono en el sistema en el momento exacto en que cae la transferencia." },
      { step: "Paso 2: Asignación a Socio", action: "Registrar a quién corresponde la gestión comercial para la liquidación transparente." },
      { step: "Paso 3: Agradecimiento", action: "Enviar confirmación formal de recepción al cliente con próximos pasos." },
    ],
    goldenRule: "Un ingreso no existe hasta que el dinero esté acreditado y disponible en la cuenta bancaria.",
  },

  "finance-expenses": {
    id: "finance-expenses",
    title: "Egresos & Costos Operativos",
    areaName: "Finanzas",
    areaType: "financial",
    icon: "🧾",
    color: "#E5484D",
    badge: "CONTROL DE QUEMA",
    quote: "Cada peso no gastado es un peso que va directo al margen neto y a la libertad de maniobra del Holding.",
    context: "Control estricto de todos los gastos de la empresa: servidores (Vercel, Supabase, Firebase), licencias de software, herramientas de IA y pagos a proveedores.",
    whatItIs: [
      "Clasificación de egresos en costos fijos vs. variables y gastos indispensables vs. prescindibles.",
      "Auditoría recurrente de suscripciones de software para evitar fugas invisibles.",
      "Comprobantes y justificación de cada salida de capital.",
    ],
    benefits: [
      "Prevención del 'burnout financiero' reduciendo la quema mensual al mínimo indispensable.",
      "Aumento inmediato del margen de utilidad sin necesidad de vender más.",
      "Orden impecable para futuras declaraciones tributarias y contabilidad formal.",
    ],
    protocol: [
      { step: "Paso 1: Justificación Previa", action: "Preguntarse si el gasto genera ingresos o ahorra tiempo indispensable antes de pagar." },
      { step: "Paso 2: Registro Inmediato", action: "Subir el gasto con categoría y comprobante el mismo día que se ejecuta." },
      { step: "Paso 3: Poda Mensual", action: "Cancelar inmediatamente cualquier suscripción que no se haya usado en los últimos 30 días." },
    ],
    goldenRule: "Trata cada peso de la empresa como si fuera tu propio dinero en el momento más difícil de tu vida.",
  },

  "finance-receivables": {
    id: "finance-receivables",
    title: "Cuentas por Cobrar & Pagar",
    areaName: "Finanzas",
    areaType: "financial",
    icon: "⚖️",
    color: "#F5A623",
    badge: "LIQUIDEZ PENDIENTE",
    quote: "El trabajo terminado pero no cobrado no es una victoria; es un préstamo gratuito que le estás haciendo a un tercero.",
    context: "Panel de control para vigilar facturas emitidas pendientes de pago, hitos de contratos por cobrar y obligaciones financieras pendientes con terceros.",
    whatItIs: [
      "Monitoreo de deudores con días de retraso y alertas de cobro.",
      "Calendario de compromisos de pago para evitar multas o cortes de servicio.",
      "Cálculo de capital flotante pendiente de liquidación.",
    ],
    benefits: [
      "Reducción drástica del período medio de cobro (DSO).",
      "Evita tensiones de liquidez anticipando cuándo entrará y saldrá el dinero.",
      "Profesionalismo ante clientes mediante recordatorios de pago automáticos y elegantes.",
    ],
    protocol: [
      { step: "Paso 1: Recordatorio Preventivo", action: "Notificar al cliente 3 días antes del vencimiento del hito de pago." },
      { step: "Paso 2: Alerta de Mora", action: "Pausar entregas inmediatamente si un cliente supera los 5 días de retraso sin aviso." },
      { step: "Paso 3: Cierre de Ciclo", action: "Marcar como pagado y emitir recibo en cuanto se reciba la transferencia." },
    ],
    goldenRule: "Nunca entregues el código fuente final ni el acceso de producción sin haber recibido el 100% del pago acordado.",
  },

  "finance-budgets": {
    id: "finance-budgets",
    title: "Presupuestos & Alocación de Capital",
    areaName: "Finanzas",
    areaType: "financial",
    icon: "📊",
    color: "#5AC8FA",
    badge: "PLANIFICACIÓN ESTRATÉGICA",
    quote: "Un presupuesto no te dice qué no puedes comprar; te dice qué es lo que realmente importa comprar para ganar.",
    context: "Asignación estratégica de los recursos financieros del mes entre las diferentes áreas del Holding: desarrollo, infraestructura, marketing y retiros de socios.",
    whatItIs: [
      "Límites de gasto mensuales por categoría.",
      "Comparativa en tiempo real entre lo presupuestado y lo realmente ejecutado.",
      "Reglas de reparto de excedentes e inversión en I+D.",
    ],
    benefits: [
      "Cero sorpresas al final del mes con cuentas en rojo.",
      "Disciplina fiscal compartida entre los socios fundadores.",
      "Crecimiento estructurado y sostenible sin endeudamiento riesgoso.",
    ],
    protocol: [
      { step: "Paso 1: Planificación", action: "Fijar el presupuesto del mes siguiente antes del día 28 de cada mes." },
      { step: "Paso 2: Seguimiento Semanal", action: "Revisar el porcentaje consumido de cada categoría en la reunión semanal." },
      { step: "Paso 3: Ajuste Rápido", action: "Reasignar partidas si un canal de crecimiento demuestra retorno superior." },
    ],
    goldenRule: "Si una categoría supera su presupuesto antes del día 20, se congela de inmediato hasta el siguiente ciclo.",
  },

  // ==========================================
  // 5. PORTFOLIO
  // ==========================================
  "portfolio-projects": {
    id: "portfolio-projects",
    title: "Casos de Estudio & Evidencia Técnica",
    areaName: "Portfolio",
    areaType: "portfolio",
    icon: "💻",
    color: "#5AC8FA",
    badge: "DEMOSTRACIÓN DE PODER",
    quote: "No me digas lo bueno que eres programando; muéstrame el sistema en producción y cómo resolvió el problema.",
    context: "Esta sección cura los proyectos de mayor envergadura técnica (Work OS, Vision Nex, SaaS de nicho) estructurados bajo el estándar de ingeniería: Problema real, Solución arquitectónica, Tecnologías y Métricas de resultado.",
    whatItIs: [
      "Fichas profundas de proyectos con enlaces a repositorios de GitHub y demos en vivo.",
      "Desglose de tecnologías dominadas en combate y decisiones de arquitectura.",
      "Certificación de autoría y contribución técnica exacta de Brandon Burgos.",
    ],
    benefits: [
      "Cierre automático de entrevistas de trabajo técnico sin necesidad de pruebas en vivo tediosas.",
      "Aumento drástico del valor percibido ante clientes internacionales cotizando en dólares.",
      "Archivo permanente del crecimiento intelectual y tecnológico del profesional.",
    ],
    protocol: [
      { step: "Paso 1: Documentación en Caliente", action: "Redactar el caso de estudio inmediatamente después de entregar un proyecto exitoso." },
      { step: "Paso 2: Captura de Métricas", action: "Incluir números reales (ej. 'redujo el tiempo de carga en 80%', 'SLA de 3h')." },
      { step: "Paso 3: Verificación de Enlaces", action: "Asegurar que todas las demos y repositorios sigan online y operativos." },
    ],
    goldenRule: "Si un proyecto no tiene un resultado medible o una demo accesible en un clic, no califica para el portafolio principal.",
  },

  "portfolio-skills": {
    id: "portfolio-skills",
    title: "Habilidades Técnicas & Maestría",
    areaName: "Portfolio",
    areaType: "portfolio",
    icon: "⚡",
    color: "#3DDC97",
    badge: "MAESTRÍA DEMOSTRABLE",
    quote: "El verdadero experto no es el que conoce mil lenguajes, sino el que resuelve problemas complejos con la herramienta óptima.",
    context: "Exhibición pública y validada de las competencias técnicas de ingeniería de software, arquitectura de sistemas y diseño de interfaces de usuario.",
    whatItIs: [
      "Mapeo de habilidades técnicas agrupadas por dominio (Frontend, Backend, Bases de Datos, DevOps).",
      "Nivel de maestría y años de aplicación en producción.",
      "Ejemplos directos de código y sistemas construidos con cada stack.",
    ],
    benefits: [
      "Credibilidad técnica inmediata ante evaluadores y clientes exigentes.",
      "Claridad sobre el valor diferencial frente a otros programadores del mercado.",
      "Alineación con las tendencias tecnológicas más demandadas y mejor pagadas a nivel global.",
    ],
    protocol: [
      { step: "Paso 1: Calibración", action: "Actualizar habilidades trimestralmente eliminando tecnologías obsoletas." },
      { step: "Paso 2: Respaldo", action: "Vincular cada skill principal con un repositorio de código limpio y bien documentado." },
      { step: "Paso 3: Certificación", action: "Respaldar con casos de estudio donde la habilidad fue determinante para el éxito." },
    ],
    goldenRule: "Nunca declares maestría en una tecnología que no hayas utilizado para resolver un problema crítico bajo presión.",
  },

  "portfolio-evidence": {
    id: "portfolio-evidence",
    title: "Evidencia Tangible & Logros",
    areaName: "Portfolio",
    areaType: "portfolio",
    icon: "🏆",
    color: "#F5C542",
    badge: "SOCIAL PROOF & VICTORIAS",
    quote: "La evidencia tangible destruye el escepticismo: una prueba irrefutable vale más que diez horas de discurso de ventas.",
    context: "Depósito de pruebas irrefutables de competencia: testimonios de clientes, capturas de métricas de rendimiento, certificados de excelencia y hitos alcanzados en producción.",
    whatItIs: [
      "Colección de capturas de pantalla, reseñas y métricas antes/después de cada implementación.",
      "Registro de premios, certificaciones y reconocimientos obtenidos.",
      "Enlaces a menciones en medios, comunidades o publicaciones técnicas destacadas.",
    ],
    benefits: [
      "Aumento drástico de la tasa de conversión en propuestas comerciales.",
      "Destrucción instantánea de cualquier duda sobre la capacidad técnica de entrega.",
      "Generación de un efecto halo que justifica tarifas premium sin regateos.",
    ],
    protocol: [
      { step: "Paso 1: Solicitud Activa", action: "Pedir un testimonio formal inmediatamente después de que el cliente exprese satisfacción." },
      { step: "Paso 2: Captura de Métricas", action: "Guardar capturas de gráficos de rendimiento y analítica antes de cerrar el proyecto." },
      { step: "Paso 3: Publicación", action: "Incorporar el logro al portfolio y a las publicaciones de la marca personal." },
    ],
    goldenRule: "Toda afirmación en tu portafolio debe estar respaldada por al menos un elemento de evidencia verificable.",
  },

  // ==========================================
  // 6. PERSONAL
  // ==========================================
  "personal-learnings": {
    id: "personal-learnings",
    title: "Aprendizajes & Estudio Dual con Socio",
    areaName: "Personal",
    areaType: "personal",
    icon: "🧠",
    color: "#B58AF5",
    badge: "OPTIMIZACIÓN HUMANA",
    quote: "Dos mentes de primer nivel alineadas en un mismo objetivo superan a cualquier corporación de cien burócratas.",
    context: "Espacio de estudio intensivo, lectura compartida, desarrollo de tesis y marcos conceptuales entre Brandon y Nicolás. Permite consolidar notas de libros, clases de alto rendimiento (como Nirvana / Revolution Academy) y principios de combate.",
    whatItIs: [
      "Bandeja de síntesis teórica, modelos mentales y notas de estudio dual.",
      "Vinculación de principios filosóficos con la operativa diaria de Work OS.",
      "Rastreador de crecimiento cognitivo y calibración entre socios fundadores.",
    ],
    benefits: [
      "Evolución acelerada del pensamiento crítico y toma de decisiones sin sesgos emocionales.",
      "Sincronía total de criterios y visión de mundo entre los líderes del Holding.",
      "Transformación del conocimiento teórico abstracto en herramientas de software aplicadas.",
    ],
    protocol: [
      { step: "Paso 1: Lectura Activa", action: "Extraer únicamente 1 idea accionable de cada sesión de lectura o clase." },
      { step: "Paso 2: Discusión y Síntesis", action: "Debatir el concepto con el socio y redactar la síntesis compartida en la app." },
      { step: "Paso 3: Traducción Táctica", action: "Crear una tarea o regla en Work OS que implemente ese aprendizaje en el mundo real." },
    ],
    goldenRule: "Un aprendizaje que no modifica tu comportamiento ni tu sistema de trabajo en las siguientes 48 horas no es aprendizaje: es entretenimiento.",
  },

  "personal-tasks": {
    id: "personal-tasks",
    title: "Operaciones & Hábitos de Alto Rendimiento",
    areaName: "Personal",
    areaType: "personal",
    icon: "⚡",
    color: "#5AC8FA",
    badge: "EJECUCIÓN INDIVIDUAL",
    quote: "Somos lo que hacemos repetidamente: la excelencia no es un acto aislado, sino un hábito grabado a fuego.",
    context: "Centro de control de las tareas individuales, rutinas de salud física, claridad mental y hábitos diarios que sostienen la energía necesaria para operar el holding al máximo nivel.",
    whatItIs: [
      "Gestor de tareas personales y rutinas de soporte cognitivo.",
      "Seguimiento de hábitos diarios (entrenamiento, sueño, lectura profunda).",
      "Espacio de reflexión para calibrar el enfoque antes de iniciar la semana.",
    ],
    benefits: [
      "Claridad mental para no saturar los módulos de la empresa con tareas triviales del día a día.",
      "Mantenimiento de la energía física y psicológica indispensable para semanas de alta demanda.",
      "Consistencia implacable en la ejecución de metas personales a largo plazo.",
    ],
    protocol: [
      { step: "Paso 1: Rutina Matutina", action: "Revisar las tareas personales antes de abrir canales de comunicación." },
      { step: "Paso 2: Bloques de Foco", action: "Trabajar en bloques de 90 minutos sin teléfono ni interrupciones." },
      { step: "Paso 3: Cierre Nocturno", action: "Evaluar el día, celebrar victorias y fijar las prioridades del día siguiente." },
    ],
    goldenRule: "Si no dominas tu propia agenda y tus hábitos personales, serás esclavo de las urgencias de los demás.",
  },
};

// Búsqueda inteligente por ID o por coincidencia
export const areaManuals: ManualSection[] = Object.values(AREA_MANUALS);

export function getSectionManual(manualId: string): ManualSection | undefined {
  if (AREA_MANUALS[manualId]) return AREA_MANUALS[manualId];

  // Búsquedas flexibles por palabras clave
  const lower = manualId.toLowerCase();
  for (const [key, manual] of Object.entries(AREA_MANUALS)) {
    if (key.toLowerCase().includes(lower) || lower.includes(key.toLowerCase())) {
      return manual;
    }
  }
  return undefined;
}
