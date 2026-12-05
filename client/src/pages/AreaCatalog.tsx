import { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, Lock, ArrowRight, Users, ListTodo } from "lucide-react";
import { useWorkOS } from "../store";
import { auth } from "../firebase";
import {
  canAccessAllAreas,
  canViewArea,
  getUserByUid,
  PERMISSIONS_EVENT,
  ROLE_META,
} from "../auth";
import { DynamicIcon } from "../components/DynamicIcon";
import { PageHeader } from "../components/ui";

interface AreaCatalogProps {
  onOpenArea: (areaId: string) => void;
}

const AREA_DESCRIPTIONS: Record<string, string> = {
  bienestar: "Seguimiento confidencial de clima, carga laboral, pausas y acompañamiento al practicante.",
  rrhh: "Marcaje e-prácticas, meta de horas, historial consolidado y planificación de recuperaciones.",
  product_manager: "Roadmap funcional, priorización de flujos y coordinación transversal entre áreas.",
  auditoria: "Cruce de inventarios, validación de SKUs, detección de quiebres de stock y merma.",
  marketing: "Piezas gráficas, campañas comerciales, banners de marketplace y línea visual de marca.",
  lideres: "Coordinación de líderes y gestores, balance de carga, bloqueos y metas semanales.",
  cencosud: "Operación de catálogo, carga de productos, precios y campañas en cuentas Cencosud.",
  mercadolibre: "Publicaciones Full, control de stock, preguntas, reclamos y seguimiento comercial.",
  falabella: "Gestión de Abizi, Crazy Family y Ofertas Imperdibles: planillas, Precio 15/35, fotos y SKUs.",
  walmart: "Operación de catálogo Walmart Marketplace, sincronización de precios y niveles de stock.",
  woocommerce: "Tienda propia WordPress/WooCommerce: variaciones, pasarela de pago y pedidos.",
  ti_gestion: "Desarrollo del software de gestión operativa, tableros de tareas y arquitectura interna.",
  ti_rrhh: "Módulos de asistencia, marcaje, turnos de recuperación y reportería para RR.HH.",
  ti_api: "Integraciones vía API, webhooks de stock/pedidos y automatización entre marketplaces.",
};

export function AreaCatalog({ onOpenArea }: AreaCatalogProps) {
  const { areas, areaMembers, tasks } = useWorkOS();
  const [, setPermTick] = useState(0);
  useEffect(() => {
    const onPermChange = () => setPermTick((n) => n + 1);
    window.addEventListener(PERMISSIONS_EVENT, onPermChange);
    return () => window.removeEventListener(PERMISSIONS_EVENT, onPermChange);
  }, []);

  const currentUser = getUserByUid(auth.currentUser?.uid);
  const isGlobalRole = canAccessAllAreas(currentUser);

  return (
    <div className="page">
      <PageHeader
        title="Catálogo de Áreas y Programas"
        description={
          isGlobalRole
            ? "Vista global del ecosistema de áreas, equipos y recuperaciones programadas."
            : "Conoce todas las áreas de la organización. Solo puedes ingresar a tu área asignada."
        }
        actions={
          currentUser && (
            <span className={`rounded border px-2.5 py-1 text-xs font-hud ${ROLE_META[currentUser.role].colorClass}`}>
              {currentUser.name} · {currentUser.roleLabel}
            </span>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {areas.map((area) => {
          const allowed = canViewArea(currentUser, area.id);
          const isMine = currentUser?.areaIds.includes(area.id) && !isGlobalRole;
          const members = areaMembers.filter((m) => m.area_id === area.id);
          const saturdayCount = members.filter((m) => m.saturday_recovery?.active).length;
          const pendingTasksCount = tasks.filter(
            (t) => t.area_id === area.id && t.status !== "completado"
          ).length;

          return (
            <div
              key={area.id}
              className={`surface flex flex-col justify-between gap-4 p-5 transition-colors ${
                allowed
                  ? isMine
                    ? "border-indigo/40 bg-indigo/5"
                    : "hover:border-borderLight"
                  : "opacity-80"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-border"
                      style={{ backgroundColor: `${area.color}18` }}
                    >
                      <DynamicIcon icon={area.icon} color={area.color} size={20} />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-ink">{area.name}</h2>
                      <p className="text-2xs font-hud uppercase tracking-wider text-faint">
                        {area.area_type}
                      </p>
                    </div>
                  </div>

                  {allowed ? (
                    isMine ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo/40 bg-indigo/15 px-2.5 py-0.5 text-2xs font-hud text-indigo">
                        <CheckCircle2 size={11} />
                        Tu área
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-border bg-panelRaised px-2.5 py-0.5 text-2xs font-hud text-muted">
                        Acceso total
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-danger/35 bg-danger/10 px-2.5 py-0.5 text-2xs font-hud text-danger">
                      <Lock size={11} />
                      Bloqueado
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted">
                  {AREA_DESCRIPTIONS[area.id] || "Área operativa dentro del programa de prácticas."}
                </p>
              </div>

              <div className="flex flex-col gap-3 border-t border-border pt-3">
                {allowed ? (
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1">
                      <Users size={13} className="text-faint" />
                      {members.length} integrantes
                    </span>
                    <span className="flex items-center gap-1">
                      <ListTodo size={13} className="text-faint" />
                      {pendingTasksCount} tareas
                    </span>
                    {saturdayCount > 0 && (
                      <span className="flex items-center gap-1 text-amber-300 font-medium">
                        <CalendarClock size={13} />
                        {saturdayCount} sáb.
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-faint">
                    Visible en el catálogo institucional · Operación restringida a integrantes del área.
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => onOpenArea(area.id)}
                  className={`btn w-full ${allowed ? "btn-primary" : "btn-secondary"}`}
                >
                  {allowed ? (
                    <>
                      Abrir espacio de {area.name}
                      <ArrowRight size={14} />
                    </>
                  ) : (
                    <>
                      <Lock size={13} />
                      Ver estado de acceso
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
