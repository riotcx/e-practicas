import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Crown,
  ExternalLink,
  FileSpreadsheet,
  HeartHandshake,
  Layers,
  Palette,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
  Webhook,
} from "lucide-react";
import { useWorkOS } from "../../store";
import type { Area } from "../../types";
import { ProgressBar } from "../../components/ui";
import { FalabellaBrainHub } from "./FalabellaBrainHub";

interface AreaWorkspaceTabProps {
  area: Area;
  onGoToTasks: () => void;
}

interface AreaBlueprint {
  tagline: string;
  objective: string;
  pipeline: string[];
  checklist: string[];
  metrics: Array<{ label: string; value: string; note: string }>;
  resources?: Array<{ label: string; detail: string }>;
}

const BLUEPRINTS: Record<string, AreaBlueprint> = {
  falabella: {
    tagline: "Bodega Multi-Marca (Ripholia 15/35 & Alpargatas Iberia) en 3 cuentas de Falabella Seller Center (Abizi · Crazy Family · Ofertas)",
    objective:
      "Conectar Drive y sus 5 fuentes principales por marca con los paneles de ProductStock y Actualización de Precios (SellerPriceTemplate) para validar SKU, Regla del 90, stock real y avance por responsable.",
    pipeline: [
      "1. Drive & 5 Fuentes por Marca (Responsables / Precios / Fotos)",
      "2. Planillas Individuales y Masivos (Categoría & EAN-13)",
      "3. Carga Masiva en 3 Tiendas (Abizi / Crazy / Ofertas)",
      "4. Validación ProductStock (ShopSku · Stock 50 vs 0 · Alertas)",
      "5. Auditoría SellerPriceTemplate (Flujo 0→5 & Regla del 90)",
    ],
    checklist: [
      "Confirmar en pantalla en cuál de las 3 tiendas estás conectado (Abizi, Crazy Family u Ofertas) antes de subir.",
      "Cruzar el último ProductStock de cada tienda para no volver a subir en 'Crear productos' SKUs que ya existen en catálogo.",
      "Declarar PackagePieces = 1 bulto físico cuando los pares de un pack/tripack viajan juntos en el despacho.",
      "Aplicar Regla del 90 en ofertas: redondear siempre hacia arriba al siguiente número terminado en 90.",
      "Para actualizar precios usar siempre el SellerPriceTemplate descargado de esa misma tienda (con su propio ShopSku).",
    ],
    metrics: [
      { label: "Iberia Pack/Tripack 15", value: "540 / 584 SKUs", note: "En catálogo en Abizi, Crazy y Ofertas (+44 sin foto)" },
      { label: "Ripholia Precio 15", value: "4.579 SKUs", note: "Publicados y conciliados en las 3 tiendas (10%)" },
      { label: "Ripholia Precio 35", value: "755 SKUs Brandon", note: "Lotes 1–3 verificados · 119 Tulipán en revisión" },
      { label: "Tiendas conectadas", value: "3 cuentas", note: "Abizi · Crazy Family · Ofertas Imperdibles" },
    ],
    resources: [
      { label: "24_11_Responsables_FB_Iberia15_PACK_TRIPACK.xlsx", detail: "Hoja maestra Iberia (11.897 filas · 584 Brandon)" },
      { label: "ProductStock_2026-11-24_{121233,154918,154954}.csv", detail: "Cortes vigentes de catálogo y stock de las 3 tiendas" },
      { label: "0_TEMPLATE → 3/4/5_CARGA_<TIENDA>.xlsx", detail: "Flujo SellerPriceTemplate de actualización de precios" },
      { label: "Responsables_FB_Ripholia_35.xlsx & Precios_35", detail: "Maestros vigentes campaña Ripholia Precio 35" },
    ],
  },
  mercadolibre: {
    tagline: "Operación Marketplace Mercado Libre Full & Reclamos",
    objective: "Mantener catálogo Full activo, evitar quiebres de stock y responder reclamos/preguntas dentro de SLA.",
    pipeline: [
      "1. Revisión de Stock Crítico",
      "2. Actualización de Publicaciones Full",
      "3. Control de Variantes y Precios",
      "4. Gestión de Preguntas y Reclamos",
      "5. Cierre y Evidencia Semanal",
    ],
    checklist: [
      "Revisar publicaciones pausadas por falta de stock al inicio de la jornada.",
      "Validar coherencia de precios promocionales frente a la lista maestra.",
      "Responder preguntas de compradores y cerrar casos abiertos.",
      "Subir reporte semanal de publicaciones actualizadas.",
    ],
    metrics: [
      { label: "Canal", value: "Mercado Libre", note: "Publicaciones Full & Flex" },
      { label: "Foco crítico", value: "Stock & SLA", note: "Cero quiebres en productos top" },
    ],
  },
  cencosud: {
    tagline: "Operación Marketplace Cencosud (Paris)",
    objective: "Normalizar fichas técnicas, homologar atributos y mantener precios/stock alineados al catálogo central.",
    pipeline: [
      "1. Descarga de Plantilla Cencosud",
      "2. Mapeo de SKU y Atributos",
      "3. Carga Masiva de Catálogo",
      "4. Revisión de Rechazos",
      "5. Verificación en Tienda",
    ],
    checklist: [
      "Validar categorías y atributos obligatorios de Cencosud antes de exportar.",
      "Comprobar rechazo de imágenes o descripciones después de cada carga.",
      "Registrar respaldo de planillas enviadas.",
    ],
    metrics: [
      { label: "Canal", value: "Cencosud / Paris", note: "Catálogo homologado" },
      { label: "Control", value: "Por lote", note: "Estado declarado vs publicado" },
    ],
  },
  walmart: {
    tagline: "Operación Marketplace Walmart",
    objective: "Publicar y mantener el surtido autorizado en Walmart Marketplace con precios y stock consistentes.",
    pipeline: [
      "1. Selección de Surtido",
      "2. Normalización de Plantilla Walmart",
      "3. Carga y Validación de Feed",
      "4. Ajuste de Precios y Ofertas",
      "5. Auditoría de Publicados",
    ],
    checklist: [
      "Revisar códigos de barras EAN/UPC válidos en cada variante.",
      "Verificar vigencias de oferta antes de activar campaña.",
      "Dejar constancia de carga exitosa en el historial de tareas.",
    ],
    metrics: [
      { label: "Canal", value: "Walmart", note: "Feeds de catálogo y precios" },
      { label: "Prioridad", value: "EAN & Precios", note: "Validación previa a envío" },
    ],
  },
  woocommerce: {
    tagline: "Tienda Propia WooCommerce (ripholiamed.cl)",
    objective: "Mantener el sitio web propio actualizado con variantes, fotos, stock real y precios sincronizados.",
    pipeline: [
      "1. Catálogo Base & Variantes",
      "2. Imágenes & Fichas Web",
      "3. Sincronización de Stock",
      "4. Revisión de Carrito y Checkout",
      "5. Publicación",
    ],
    checklist: [
      "Validar que todas las tallas tengan stock y precio coherente.",
      "Confirmar carga rápida de imágenes y atributos visibles.",
      "Comprobar que pedidos web descuenten stock del inventario central.",
    ],
    metrics: [
      { label: "Canal", value: "ripholiamed.cl", note: "Tienda web propia WooCommerce" },
      { label: "Sincronización", value: "Variantes", note: "Stock y precios unificados" },
    ],
  },
  ti_gestion: {
    tagline: "Desarrollo de Software Interno de Gestión (e-prácticas / Work OS)",
    objective: "Construir y mantener el sistema central de trazabilidad, roles, horarios de equipo y reemplazo de Google Sheets.",
    pipeline: [
      "1. Levantamiento con Áreas",
      "2. Modelo de Datos & Roles",
      "3. Implementación React + TypeScript",
      "4. Pruebas con Líderes",
      "5. Despliegue",
    ],
    checklist: [
      "Verificar aislamiento de vistas por rol (Admin, RR.HH., Líder, Practicante).",
      "Validar flujo de horarios y recuperación de sábados sin fricción.",
      "Mantener build limpio en TypeScript sin regresiones.",
    ],
    metrics: [
      { label: "Stack", value: "React + TS", note: "Interfaz unificada e-prácticas" },
      { label: "Roles soportados", value: "4 niveles", note: "Control de acceso por Admin" },
    ],
  },
  ti_rrhh: {
    tagline: "Software de RR.HH., Marcaje y Trazabilidad de Prácticas",
    objective: "Unificar el marcaje de jornada (Entrada/Colación/Salida) con horas acumuladas, permisos y cumplimiento verificable.",
    pipeline: [
      "1. Marcaje de Jornada (4 Hitos)",
      "2. Control de Horas vs Meta (360h)",
      "3. Recuperaciones de Sábado",
      "4. Reportes de Cumplimiento",
      "5. Cierre de Práctica",
    ],
    checklist: [
      "Priorizar trazabilidad por cumplimiento real de tareas en lugar de tracking invasivo de mouse.",
      "Mantener historial de jornadas con respaldo de observaciones y tareas completadas.",
      "Facilitar reportes semanales exportables para coordinación.",
    ],
    metrics: [
      { label: "Enfoque RR.HH.", value: "Trazabilidad", note: "Marcaje + Tareas cumplidas" },
      { label: "Meta estándar", value: "360 hrs", note: "Configurable por practicante" },
    ],
  },
  ti_api: {
    tagline: "Integraciones API & Stock Unificado Multi-tienda",
    objective: "Eliminar la redundancia de cargas manuales conectando Falabella, Mercado Libre, Cencosud, Walmart, WooCommerce y Drive.",
    pipeline: [
      "1. Especificación de Webhooks/APIs",
      "2. Adaptadores por Marketplace",
      "3. Descuento Automático de Stock",
      "4. Logs y Reintentos",
      "5. Monitoreo",
    ],
    checklist: [
      "Descontar stock compartido automáticamente al registrar venta en cualquier tienda.",
      "Manejar credenciales en entorno seguro nunca expuestas en frontend.",
      "Registrar ShopSku / SellerSku propio por cuenta.",
    ],
    metrics: [
      { label: "Canales", value: "5 canales", note: "Falabella, ML, Cencosud, Walmart, Woo" },
      { label: "Objetivo clave", value: "Stock único", note: "Cero sobreventa por desfase" },
    ],
  },
  rrhh: {
    tagline: "Supervisión de Asistencia, Horas Acumuladas y Cumplimiento Global",
    objective: "Acompañar el avance de horas de todos los practicantes, validar recuperaciones de sábados y generar informes semanales.",
    pipeline: [
      "1. Nómina Activa de Practicantes",
      "2. Revisión de Marcajes e-prácticas",
      "3. Seguimiento de Recuperación Sábados",
      "4. Trazabilidad de Entregas",
      "5. Evaluación y Cierre",
    ],
    checklist: [
      "Validar cumplimiento por tareas asignadas y evidencia en Drive, no solo clics de reloj.",
      "Confirmar quiénes recuperan horas el sábado antes del viernes a las 17:00.",
      "Revisar casos con horas pendientes acumuladas.",
    ],
    metrics: [
      { label: "Enfoque", value: "Cumplimiento", note: "Asistencia + Tareas ejecutadas" },
      { label: "Visibilidad", value: "Multi-área", note: "Según áreas habilitadas por Admin" },
    ],
  },
  bienestar: {
    tagline: "Bienestar Laboral, Clima y Acompañamiento Diario",
    objective: "Sostener reuniones diarias saludables, detectar sobrecarga o bloqueos personales y resguardar la confidencialidad.",
    pipeline: [
      "1. Check-in Diario",
      "2. Detección de Sobrecarga",
      "3. Acompañamiento 1:1",
      "4. Coordinación de Permisos",
      "5. Seguimiento",
    ],
    checklist: [
      "Mantener notas sensibles de bienestar estrictamente separadas de los tableros públicos de productividad.",
      "Coordinar con RR.HH. y Líderes ajustes de horario o recuperaciones razonables.",
    ],
    metrics: [
      { label: "Privacidad", value: "Protegida", note: "Notas personales aisladas de KPIs" },
      { label: "Ritmo", value: "Check-in diario", note: "Acompañamiento de equipo" },
    ],
  },
  auditoria: {
    tagline: "Auditoría e Inventarios · Conciliación Declarado vs Observado",
    objective: "Contrastar lo declarado en planillas de responsables contra lo realmente publicado en tiendas (SKU, precios y ofertas).",
    pipeline: [
      "1. Captura de Estado Declarado",
      "2. Descarga de SellerPriceTemplate / Tienda",
      "3. Cruce Automatizado de SKUs",
      "4. Reporte de Discrepancias",
      "5. Corrección Verificada",
    ],
    checklist: [
      "Mostrar siempre dos columnas: Estado Declarado y Resultado Observado con fecha de corte.",
      "No contar un mismo modelo tres veces al subirlo en 3 tiendas ni duplicar por reintentos.",
      "Auditar precios normales y ofertas mal redondeadas antes de campañas.",
    ],
    metrics: [
      { label: "Regla clave", value: "2 estados", note: "Declarado vs Observado" },
      { label: "Cobertura", value: "SKU & Tienda", note: "Control de autoría y versiones" },
    ],
  },
  marketing: {
    tagline: "Marketing & Diseño Gráfico · Activos Visuales y Catálogo",
    objective: "Producir fotografías de producto, fichas visuales, material de marca y mantener actualizado el repositorio de URLs de fotos.",
    pipeline: [
      "1. Solicitud de Modelos Nuevos",
      "2. Producción / Edición Gráfica",
      "3. Carga en Repositorio y URL Fotos",
      "4. Validación con Marketplace",
      "5. Publicación",
    ],
    checklist: [
      "Entregar mínimo 3 URLs válidas por modelo en el formato requerido por Seller Center.",
      "Respetar dimensiones y fondo exigidos por cada marketplace.",
    ],
    metrics: [
      { label: "Entregable clave", value: "RIP URL FOTOS", note: "Activos listos para carga masiva" },
      { label: "Calidad", value: "Multi-canal", note: "Adaptado a cada marketplace" },
    ],
  },
  lideres: {
    tagline: "Líderes & Gestores · Continuidad Operativa y Coordinación",
    objective: "Estandarizar los traspasos de liderazgo al finalizar prácticas para evitar pérdida de conocimiento y cuellos de botella.",
    pipeline: [
      "1. Asignación de Horarios y Sábados",
      "2. Gestión de Tareas del Área",
      "3. Revisión de Entregables",
      "4. Resolución de Bloqueos",
      "5. Manual de Traspaso (Handoff)",
    ],
    checklist: [
      "Documentar reglas críticas de cada área antes de terminar el período de práctica.",
      "Validar cada viernes las recuperaciones de sábado de los integrantes del equipo.",
      "Revisar bloqueos abiertos entre áreas dependientes.",
    ],
    metrics: [
      { label: "Objetivo crítico", value: "Cero pérdida", note: "Continuidad entre generaciones" },
      { label: "Ritmo", value: "Semanal", note: "Revisión de metas y entregables" },
    ],
  },
  product_manager: {
    tagline: "Product Manager · Hoja de Ruta y Priorización del Ecosistema",
    objective: "Alinear requerimientos entre áreas comerciales, operativas y de TI para resolver primero los mayores cuellos de botella.",
    pipeline: [
      "1. Levantamiento de Dolores",
      "2. Priorización de Impacto",
      "3. Especificación de Flujos",
      "4. Coordinación con TI y Líderes",
      "5. Medición de Adopción",
    ],
    checklist: [
      "Validar que cada nuevo requerimiento resuelva un dolor operativo real medible.",
      "Evitar duplicación de planillas manteniendo una fuente única por dominio.",
    ],
    metrics: [
      { label: "Enfoque", value: "Producto & Flujo", note: "Conexión entre negocio y TI" },
      { label: "Prioridad", value: "Trazabilidad", note: "Adopción por áreas" },
    ],
  },
};

export function AreaWorkspaceTab({ area, onGoToTasks }: AreaWorkspaceTabProps) {
  const { areaMembers, tasks } = useWorkOS();
  const blueprint = BLUEPRINTS[area.id] || {
    tagline: `Espacio operativo de ${area.name}`,
    objective: "Planificación, ejecución y seguimiento de entregables del área.",
    pipeline: ["1. Captura", "2. Ejecución", "3. Revisión", "4. Cierre"],
    checklist: ["Mantener tareas asignadas actualizadas con evidencia."],
    metrics: [],
  };

  const storageKey = `epracticas_area_checklist_${area.id}`;
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const toggleCheck = (idx: number) => {
    const next = { ...checkedMap, [idx]: !checkedMap[idx] };
    setCheckedMap(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const allSaturdayMembers = areaMembers.filter((m) => m.saturday_recovery?.active);
  const allTotalHours = areaMembers.reduce((sum, m) => sum + (m.hours_completed || 0), 0);
  const completedTasks = tasks.filter((t) => t.status === "completado").length;

  if (area.id === "falabella") {
    return <FalabellaBrainHub onGoToTasks={onGoToTasks} />;
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Cabecera de Dominio */}
      <div className="surface p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-hud uppercase tracking-wider text-indigo">
              Espacio especializado · {area.name}
            </p>
            <h2 className="mt-1 text-base font-semibold text-ink">{blueprint.tagline}</h2>
            <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-muted">
              {blueprint.objective}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToTasks}
            className="btn btn-secondary btn-sm shrink-0"
          >
            Ir a Tareas de {area.name} <ArrowRight size={13} />
          </button>
        </div>

        {/* Flujo de trabajo del área */}
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-5">
          {blueprint.pipeline.map((step, i) => (
            <div
              key={i}
              className="rounded-lg border border-border bg-base/50 px-3 py-2.5 text-xs font-medium text-ink"
            >
              <span className="block text-[10px] font-hud uppercase tracking-wider text-faint">
                Paso {i + 1}
              </span>
              <span className="mt-0.5 block leading-snug">{step.replace(/^\d+\.\s*/, "")}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Vista especial: Cerebro Logístico Falabella (Drive + ProductStock + SellerPriceTemplate + Responsables) */}
      {area.id === "falabella" && (
        <FalabellaBrainHub onGoToTasks={onGoToTasks} />
      )}

      {/* Vista especial: RR.HH. Consolidado global */}
      {(area.id === "rrhh" || area.id === "ti_rrhh") && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="surface p-4">
            <p className="text-[11px] font-hud uppercase tracking-wider text-faint">Horas globales acumuladas</p>
            <p className="mt-1 font-hud text-xl font-semibold text-ink">{allTotalHours} hrs</p>
            <p className="mt-0.5 text-xs text-muted">Sumatoria de {areaMembers.length} integrantes</p>
          </div>
          <div className="surface p-4">
            <p className="text-[11px] font-hud uppercase tracking-wider text-warning">Recuperan este sábado</p>
            <p className="mt-1 font-hud text-xl font-semibold text-warning">{allSaturdayMembers.length}</p>
            <p className="mt-0.5 text-xs text-muted">Consolidado de todas las áreas</p>
          </div>
          <div className="surface p-4">
            <p className="text-[11px] font-hud uppercase tracking-wider text-done">Cumplimiento verificado</p>
            <p className="mt-1 font-hud text-xl font-semibold text-done">{completedTasks} tareas</p>
            <p className="mt-0.5 text-xs text-muted">Con trazabilidad en el sistema</p>
          </div>
        </div>
      )}

      {/* Vista especial: Bienestar privacidad */}
      {area.id === "bienestar" && (
        <div className="surface border-indigo/30 bg-indigo/5 p-4 flex items-start gap-3">
          <HeartHandshake size={18} className="mt-0.5 shrink-0 text-indigo" />
          <div>
            <p className="text-sm font-semibold text-ink">Protocolo de confidencialidad de Bienestar</p>
            <p className="mt-1 text-xs text-muted leading-relaxed">
              Las notas individuales de acompañamiento y sesiones 1:1 permanecen privadas fuera de los tableros generales de productividad.
            </p>
          </div>
        </div>
      )}

      {/* Métricas + Checklist Operativo + Fuentes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="surface flex flex-col gap-3 p-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ClipboardCheck size={15} className="text-indigo" />
              Reglas de Oro y Checklist Operativo
            </h3>
            <span className="font-hud text-xs text-muted">
              {Object.values(checkedMap).filter(Boolean).length}/{blueprint.checklist.length}
            </span>
          </div>
          <ProgressBar
            value={
              blueprint.checklist.length > 0
                ? Math.round(
                    (Object.values(checkedMap).filter(Boolean).length / blueprint.checklist.length) * 100
                  )
                : 0
            }
            tone="indigo"
          />
          <ul className="mt-1 space-y-2">
            {blueprint.checklist.map((item, idx) => {
              const checked = Boolean(checkedMap[idx]);
              return (
                <li key={idx}>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-base/50 p-2.5 text-xs transition-colors hover:border-borderLight">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCheck(idx)}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    />
                    <span className={checked ? "line-through text-faint" : "text-ink leading-relaxed"}>
                      {item}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-5">
          {blueprint.metrics.length > 0 && (
            <div className="surface p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                <Layers size={15} className="text-signal" />
                Indicadores del Área
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {blueprint.metrics.map((m) => (
                  <div key={m.label} className="rounded-lg border border-border bg-base/50 p-2.5">
                    <p className="text-[10px] font-hud uppercase tracking-wider text-faint">{m.label}</p>
                    <p className="mt-0.5 font-hud text-sm font-semibold text-ink">{m.value}</p>
                    <p className="mt-0.5 text-[11px] text-muted leading-tight">{m.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {blueprint.resources && blueprint.resources.length > 0 && (
            <div className="surface p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                <FileSpreadsheet size={15} className="text-done" />
                Fuentes y Archivos de Referencia
              </h3>
              <ul className="space-y-2">
                {blueprint.resources.map((r) => (
                  <li key={r.label} className="rounded-lg border border-border bg-base/50 px-3 py-2 text-xs">
                    <p className="font-hud font-medium text-ink">{r.label}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{r.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
