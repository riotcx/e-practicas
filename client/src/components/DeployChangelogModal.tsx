import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Sparkles,
  X,
  CheckCircle2,
  Clock,
  Shield,
  Radio,
  Smartphone,
  Palette,
  ExternalLink,
  ChevronRight,
  Zap,
  Layers,
  Award,
  Calendar,
  Bot,
  Search,
  BookOpen,
  Smile,
  FlaskConical,
} from "lucide-react";

export const CURRENT_DEPLOY_VERSION = "2026.09.22-telemetry-finances-v5";
const LOCAL_STORAGE_KEY = "workos_last_seen_deploy_version";

interface Props {
  isOpen?: boolean;
  onClose?: () => void;
  forceShow?: boolean;
}

export function DeployChangelogModal({ isOpen: externalIsOpen, onClose: externalOnClose, forceShow = false }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (forceShow) {
      setIsOpen(true);
      return;
    }
    if (externalIsOpen !== undefined) {
      setIsOpen(externalIsOpen);
      return;
    }

    // Comprobar automáticamente si el usuario ya vio esta versión del deploy
    try {
      const lastSeen = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (lastSeen !== CURRENT_DEPLOY_VERSION) {
        setIsOpen(true);
      }
    } catch {
      // Si localStorage no está disponible
    }
  }, [externalIsOpen, forceShow]);

  const handleClose = () => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, CURRENT_DEPLOY_VERSION);
    } catch {}
    setIsOpen(false);
    if (externalOnClose) externalOnClose();
  };

  if (!isOpen) return null;

  const features = [
    {
      category: "Work OS · Telemetría, ejecución y gobernanza",
      icon: <Sparkles className="text-amber-400" size={18} />,
      title: "Telemetría Histórica, Perfil Táctico & Consolidación de Finanzas",
      description:
        "Evolución ejecutiva con medición temporal detallada, optimización del espacio de trabajo diario y reestructuración del eje financiero y administrativo.",
      highlights: [
        "Telemetría & Perfil HUD: Tarjeta 'Tiempo Hoy' interactiva en Home, desglose histórico multinivel (Año, Mes, 4-5 Semanas y detalle diario de horas/tareas), logo/avatar personalizado en tiempo real y semáforo de ritmo de 20h (rojo, azul, verde) sincronizado al Sprint activo.",
        "Foco Diario en Hoy: Secciones de tareas completadas colapsables por defecto para ambos socios con memoria en navegador, maximizando el espacio de ejecución.",
        "Consolidación de Finanzas: Eliminación de redundancias con 'Ingresos'; Áreas enfocadas exclusivamente en las 4 dimensiones estratégicas (Marca Personal, Vision Nex, El Titán y Personal/SER), y Finanzas consolidado como eje de Administración en Sidebar, Ecosistema (con acceso directo) y Review (con auditoría y preguntas financieras dedicadas).",
      ],
    },
    {
      category: "Titán · Laboratorio de I+D y auditorías",
      icon: <FlaskConical className="text-amber-400" size={18} />,
      title: "Nuevo Módulo: Laboratorio de Pruebas, Auditorías & Logros",
      description:
        "Espacio de trabajo en vivo para pruebas de usuario, listas de verificación del Titán e historial de impacto obtenido.",
      highlights: [
        "Cuaderno de Trabajo en Vivo: redacción directa en pantalla con autoguardado instantáneo.",
        "Checklist de Criterios Titán: seguimiento interactivo de pruebas de usuario, técnicas y UX con progreso en %.",
        "Registro de Auditorías e Informes: documentación de contexto, diagnóstico y cambios implementados.",
        "Métrica central de impacto: campo obligatorio '¿Qué se logró con esos cambios gracias a esas auditorías?'.",
        "Soporte para esquemas técnicos y diagramas de flujo de datos integrados.",
      ],
    },
    {
      category: "GAMIFICACIÓN & PROGRESIÓN HEROICA",
      icon: <Award className="text-amber-400" size={18} />,
      title: "Rangos de Maestría a Pantalla Completa & Árbol de Habilidades",
      description:
        "Experiencia panorámica sin recortes para explorar el nivel, títulos y dominios de veto de cada socio.",
      highlights: [
        "Modal Panorámico Completo: adiós a las tarjetas comprimidas en perfiles; visión espacial total de la jerarquía.",
        "Toggle individual entre Brandon (Arquitecto del Titán) y Nicolás (Comandante de Cierre).",
        "Árbol de 4 Rangos de Prestigio: C (Operador Táctico), B (Comandante de Área), A (Estratega de Guerra) y S (Titán del Holding).",
        "EXP Engine HUD: cálculo transparente de experiencia generada por aprendizajes, tesis, aplicaciones, tareas P1 y horas de enfoque.",
        "Matriz de Veto y Soberanía: delimitación clara de dominios indiscutibles para cada socio.",
      ],
    },
    {
      category: "Titán · Motor de atención",
      icon: <Radio className="text-amber-400" size={18} />,
      title: "Rediseño Drástico de Adquisición de Usuarios & Alcance",
      description:
        "Transformación completa del sensor frontal de tráfico con estética cyber-HUD táctica.",
      highlights: [
        "Sensor 80/20 en vivo: alerta de dispersión si hay >2 canales en P1 y confirmación de foco óptimo.",
        "Manual Operativo y Regla de Oro integrados: 'Nunca abras un canal sin dominar tu principal P1'.",
        "3 Vistas tácticas: Tarjetas Tácticas, Tabla de Auditoría Semanal y Radar de Impacto 80/20.",
        "Auditoría Semanal de Lunes en 1 Clic: carga de métricas en bloque sin abrir modales individuales.",
        "Presets de plataformas con 1 clic: Twitter/X, LinkedIn, YouTube, TikTok, Newsletter, SEO y más.",
      ],
    },
    {
      category: "INTELIGENCIA ARTIFICIAL & BÚSQUEDA",
      icon: <Bot className="text-amber-400" size={18} />,
      title: "Copilot IA Táctico, Chat Operativo & Búsqueda Universal (⌘K)",
      description:
        "Centro de comando unificado con inteligencia artificial contextual y motor de indexación instantáneo.",
      highlights: [
        "Copilot IA integrado con Gemini con acceso en tiempo real a las 6 áreas, tareas P1, clientes y finanzas.",
        "Chat operativo para diagnosticar cuellos de botella, proyectar flujos de caja y alinear prioridades del holding.",
        "Búsqueda universal ultra-rápida (⌘K o Ctrl+K): indexa tareas, proyectos, metas, manuales y áreas en milisegundos.",
        "Prompts rápidos tácticos prediseñados para auditoría ejecutiva en un solo clic.",
      ],
    },
    {
      category: "PERSONALIZACIÓN TOTAL",
      icon: <Smile className="text-amber-400" size={18} />,
      title: "Emojis e Iconos 100% Personalizables en Todo el Sistema",
      description:
        "Control total sobre la identidad visual de cada área, submódulo y elemento de navegación.",
      highlights: [
        "Selector visual de iconos y emojis para todas las áreas del holding (Titan, Visión Nex, Marca Personal, etc.).",
        "Personalización de iconos de la barra lateral con catálogo categorizado (Productividad, Operaciones, Estrategia).",
        "Persistencia indestructible: configuración guardada localmente y sincronizada para evitar pérdidas.",
      ],
    },
    {
      category: "DOCTRINA OPERATIVA",
      icon: <BookOpen className="text-amber-400" size={18} />,
      title: "Manuales Tácticos y Doctrinales en Todas las Áreas",
      description:
        "Protocolos operativos, citas fundacionales y reglas de combate integradas en cada sección del sistema.",
      highlights: [
        "Botón de ayuda y manual táctico presente en cada módulo (Adquisición, Conexión, Analytics, Contenido, etc.).",
        "Estructura estandarizada: Contexto estratégico, ¿En qué consiste?, Beneficios clave, Protocolo paso a paso y Regla de Oro.",
        "Buscador y visor modal dedicado para consultar cualquier manual operativo instantáneamente desde el Command Center.",
      ],
    },
    {
      category: "GOBIERNO & EQUITY",
      icon: <Shield className="text-amber-400" size={18} />,
      title: "Matriz de Gobierno & Pacto de Socios Digital",
      description:
        "Reglas de juego claras grabadas en el sistema entre Brandon Burgos y Nicolás.",
      highlights: [
        "Reparto accionario 50/50 Visión Nex y división de dominios (Técnico/Titan vs Comercial/Ventas).",
        "Compromiso de 20 horas semanales mínimas por socio adaptado a responsabilidades.",
        "Firma digital gamificada: botón interactivo con retención obligatoria de 7 segundos.",
        "Cláusulas estratégicas de desempate, mediación y política explícita de utilidades/dividendos.",
      ],
    },
    {
      category: "TELEMETRÍA DE PRESENCIA",
      icon: <Clock className="text-amber-400" size={18} />,
      title: "Panorama Temporal & Compromiso en Perfiles",
      description:
        "Visión integral del tiempo dedicado a la app y avance hacia el compromiso acordado.",
      highlights: [
        "Desglose en 4 dimensiones temporales: Hoy (Día), Esta Semana, Este Mes y Este Año.",
        "Barra de progreso en tiempo real de la meta de 20h semanales con cálculo de tiempo restante.",
        "Limpieza de redundancias: único indicador en 'Última conexión: En línea ahora' con pulso activo.",
        "Perfil pulido: remoción de títulos y porcentaje redundante para máxima sobriedad ejecutiva.",
      ],
    },
    {
      category: "UI / UX & MOBILE",
      icon: <Smartphone className="text-amber-400" size={18} />,
      title: "Corrección en Mobile Navbar & Catálogo de Iconos",
      description:
        "Perfeccionamiento de la navegación táctil en smartphones y PWAs.",
      highlights: [
        "Corregido bug que renderizaba la palabra 'Home' como texto en vez del icono SVG de casita.",
        "Soporte estricto para iconos dinámicos sin caídas a emojis de 4 letras.",
      ],
    },
    {
      category: "IDENTIDAD VISUAL",
      icon: <Palette className="text-amber-400" size={18} />,
      title: "Consolidación de la Paleta Oficial de Work OS",
      description:
        "Estandarización de estilo en toda la suite según las directrices de los socios.",
      highlights: [
        "Paleta primaria: Plomo oscuro (#0b0f15, #101620, #121822) y Amarillo/Ámbar (#F5A623, #FACC15).",
        "Acentos HUD con alto contraste, bordes definidos y máxima legibilidad nocturna y diurna.",
      ],
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[999999] flex items-center justify-center p-4 sm:p-6 bg-black/60 animate-fade-in select-none"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-3xl bg-base border-2 border-amber-500/40 rounded-3xl overflow-hidden flex flex-col max-h-[92vh] my-auto animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header con brillo ámbar */}
        <div className="p-6 border-b border-border from-[#141b26] via-[#0d1219] to-[#141b26] flex items-start justify-between shrink-0 relative overflow-hidden">

          <div className="flex items-center gap-4 relative z-10">
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-amber-500/15 border-2 border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0">
              <Zap size={28} />
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-2xs font-hud font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300">
                  Nueva actualización desplegada
                </span>
                <span className="text-2xs font-hud text-faint">
                  Build {CURRENT_DEPLOY_VERSION}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold font-hud tracking-tight text-ink">
                Work OS · Registro de Mejoras del Sistema
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Resumen ejecutivo de todas las nuevas capacidades implementadas en esta versión.
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-2 rounded-xl text-muted hover:text-amber-300 hover:bg-panel border border-transparent hover:border-border transition-colors relative z-10"
            title="Cerrar ventana"
          >
            <X size={20} />
          </button>
        </div>

        {/* Lista de Mejoras con Scroll */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4 scrollbar-thin">
          {features.map((item, idx) => (
            <div
              key={idx}
              className="p-4 sm:p-5 rounded-2xl from-[#101620] to-[#0a0d13] border border-border hover:border-amber-500/40 transition-all flex flex-col gap-3 shadow-md group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-black/50 border border-border group-hover:border-amber-500/30 transition-colors shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <span className="text-2xs font-hud text-amber-400 font-bold block">
                      {item.category}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold font-hud text-ink group-hover:text-amber-300 transition-colors">
                      {item.title}
                    </h3>
                  </div>
                </div>
              </div>

              <p className="text-xs text-muted leading-relaxed">
                {item.description}
              </p>

              {/* Lista de Highlights */}
              <div className="grid grid-cols-1 gap-1.5 pt-1 border-t border-border/60 font-sans">
                {item.highlights.map((hl, hIdx) => (
                  <div key={hIdx} className="flex items-start gap-2 text-xs text-ink/90">
                    <CheckCircle2 size={13} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer HUD */}
        <div className="p-4 sm:p-5 border-t border-border bg-panel flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs font-hud text-faint hidden sm:flex">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Sistema 100% operativo y sincronizado</span>
          </div>

          <button
            onClick={handleClose}
            className="bg-amber-500 w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-hud font-bold text-black hover:brightness-110 border border-amber-400/50 transition-all ml-auto"
          >
            Entendido · continuar a Work OS
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
