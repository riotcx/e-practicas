import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Database,
  FolderKanban,
  Lock,
  Network,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  Webhook,
} from "lucide-react";
import { useWorkOS } from "../store";
import { PageHeader, ProgressBar, Section } from "../components/ui";
import type { View as AppView } from "../App";
import {
  ABIZI_SELLER_CENTER_LIVE,
  FALABELLA_BRANDS,
  FALABELLA_STORES,
} from "../data/falabellaBrainData";
import {
  buildOrgSquadNodes,
  computeSkillBusFactor,
  OPERATIONAL_TRUNKS,
} from "../data/orgSkillTreeData";

interface AdminExecutiveHomeProps {
  onNavigate?: (view: AppView) => void;
  onOpenArea?: (areaId: string) => void;
}

type AlertFilter = "todas" | "criticas" | "comercial" | "equipo";

interface ExecutiveAlert {
  id: string;
  category: "comercial" | "equipo";
  severity: "critical" | "warning" | "opportunity";
  title: string;
  detail: string;
  decision: string;
  actionLabel: string;
  onAction: () => void;
}

function formatCLP(value: number): string {
  return `$${Math.round(value).toLocaleString("es-CL")}`;
}

export function AdminExecutiveHome({ onNavigate, onOpenArea }: AdminExecutiveHomeProps) {
  const { areas, areaMembers, tasks } = useWorkOS();
  const [alertFilter, setAlertFilter] = useState<AlertFilter>("todas");

  const squadNodes = useMemo(
    () => buildOrgSquadNodes(areaMembers, tasks),
    [areaMembers, tasks]
  );

  const skillReports = useMemo(() => computeSkillBusFactor(squadNodes), [squadNodes]);

  const handoffNodes = useMemo(
    () => squadNodes.filter((n) => n.handoffRisk).sort((a, b) => a.hoursRemaining - b.hoursRemaining),
    [squadNodes]
  );

  const criticalSkills = useMemo(
    () => skillReports.filter((r) => r.riskLevel === "critico"),
    [skillReports]
  );

  const reviewAlerts = useMemo(
    () => squadNodes.filter((n) => n.pulseStatus === "revisar"),
    [squadNodes]
  );

  const saturdayNodes = useMemo(
    () => squadNodes.filter((n) => n.saturdayRecoveryActive),
    [squadNodes]
  );

  const avgFirstPassPct = useMemo(() => {
    if (squadNodes.length === 0) return 0;
    const sum = squadNodes.reduce((acc, n) => acc + n.sixQuestions.firstPassApprovedPct, 0);
    return Math.round(sum / squadNodes.length);
  }, [squadNodes]);

  const openTasksTotal = useMemo(
    () => tasks.filter((t) => t.status !== "completado").length,
    [tasks]
  );
  const doneTasksTotal = useMemo(
    () => tasks.filter((t) => t.status === "completado").length,
    [tasks]
  );

  const sc = ABIZI_SELLER_CENTER_LIVE;
  const sellablePct = Math.round(
    (sc.catalogBreakdown.publishedActiveSkus / sc.catalogBreakdown.totalSkus) * 100
  );

  const alerts: ExecutiveAlert[] = useMemo(() => {
    const commercialAlerts: ExecutiveAlert[] = sc.urgentFindings.map((f) => ({
      id: f.id,
      category: "comercial",
      severity: f.severity,
      title: f.title,
      detail: f.detail,
      decision: f.action,
      actionLabel: "Abrir Centro Falabella",
      onAction: () => onOpenArea?.("falabella"),
    }));

    const teamAlerts: ExecutiveAlert[] = [
      ...handoffNodes.map((n) => ({
        id: `handoff_${n.id}`,
        category: "equipo" as const,
        severity: "critical" as const,
        title: `Relevo de liderazgo < 50h: ${n.name} (${n.hoursCompleted}/${n.hoursTarget}h)`,
        detail: `${n.roleTitle}. ${n.sixQuestions.openBlocker || n.pulseReason}`,
        decision: `Confirmar sucesor y cierre de traspaso antes de completar las ${n.hoursRemaining}h restantes.`,
        actionLabel: "Ver en Árbol",
        onAction: () => onNavigate?.("org_tree"),
      })),
      ...(criticalSkills.length > 0
        ? [
            {
              id: "bus_factor_summary",
              category: "equipo" as const,
              severity: "warning" as const,
              title: `${criticalSkills.length} habilidades críticas con Punto Único de Falla (Bus Factor = 1)`,
              detail: criticalSkills
                .map((r) => `${r.skill.label} (${r.holders[0]?.name || "Sin titular"})`)
                .join(" · "),
              decision:
                "Emparejar un segundo practicante en cada habilidad crítica para evitar parálisis al término de práctica.",
              actionLabel: "Revisar Bus Factor",
              onAction: () => onNavigate?.("org_tree"),
            },
          ]
        : []),
      ...reviewAlerts.map((n) => ({
        id: `rev_${n.id}`,
        category: "equipo" as const,
        severity: "warning" as const,
        title: `Revisión vencida (>1 día hábil): ${n.name}`,
        detail: n.pulseReason,
        decision: `Solicitar a ${n.sixQuestions.blockerOwner || n.sixQuestions.reviewerName} validar el entregable en Drive.`,
        actionLabel: "Abrir Ficha en Árbol",
        onAction: () => onNavigate?.("org_tree"),
      })),
    ];

    return [...commercialAlerts, ...teamAlerts];
  }, [sc.urgentFindings, handoffNodes, criticalSkills, reviewAlerts, onOpenArea, onNavigate]);

  const filteredAlerts = useMemo(() => {
    if (alertFilter === "todas") return alerts;
    if (alertFilter === "criticas") return alerts.filter((a) => a.severity === "critical");
    return alerts.filter((a) => a.category === alertFilter);
  }, [alerts, alertFilter]);

  const criticalAlertCount = alerts.filter((a) => a.severity === "critical").length;

  const storeList = [FALABELLA_STORES.abizi, FALABELLA_STORES.crazy, FALABELLA_STORES.ofertas];

  const todayFormatted = new Date().toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="page">
      <PageHeader
        title="Torre de Control · Don Moisés"
        description={`Panel ejecutivo de monitoreo y decisiones (${todayFormatted}). Datos observados en Seller Center ABIZI, Google Drive y cuadrillas al corte 24 nov 2026.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("org_tree")}
                className="btn btn-primary btn-sm"
              >
                <Network size={13} />
                Árbol de Habilidades
              </button>
            )}
            {onOpenArea && (
              <button
                type="button"
                onClick={() => onOpenArea("falabella")}
                className="btn btn-secondary btn-sm"
              >
                <Store size={13} />
                Centro Falabella
              </button>
            )}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("admin_users")}
                className="btn btn-secondary btn-sm"
              >
                <ShieldCheck size={13} />
                Accesos y Usuarios
              </button>
            )}
          </div>
        }
      />

      {/* FILA 1: 4 TARJETAS KPI EJECUTIVAS (SIN MARCAJE DE ENTRADA/SALIDA) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Ventas ABIZI 30 días */}
        <button
          type="button"
          onClick={() => onOpenArea?.("falabella")}
          className="surface flex flex-col justify-between p-4 text-left transition-colors hover:border-borderLight hover:bg-base/40"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-hud uppercase tracking-wider text-faint">
              Ventas Brutas ABIZI (30d)
            </span>
            <span className="rounded-full border border-done/30 bg-done/10 px-2 py-0.5 text-[10px] font-semibold text-done">
              {sc.tierBadge}
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-hud text-2xl font-bold tracking-tight text-ink">
              {formatCLP(sc.grossSales30d)}
            </span>
            <span className="font-hud text-xs text-muted">{sc.orders30d} órdenes</span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2 text-[11px] text-muted">
            <span>
              Conv. <strong className="font-hud text-warning">{sc.conversionRatePct}%</strong> vs líder{" "}
              <strong className="font-hud text-ink">{sc.categoryBenchmarkConversionPct}%</strong>
            </span>
            <span className="font-hud text-faint">Ticket {formatCLP(sc.avgTicketCLP)}</span>
          </div>
        </button>

        {/* KPI 2: Catálogo Vendible vs Bloqueado */}
        <button
          type="button"
          onClick={() => onOpenArea?.("falabella")}
          className="surface flex flex-col justify-between p-4 text-left transition-colors hover:border-borderLight hover:bg-base/40"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-hud uppercase tracking-wider text-faint">
              Catálogo Vendible ABIZI
            </span>
            <span className="rounded-full border border-danger/30 bg-danger/10 px-2 py-0.5 font-hud text-[10px] font-semibold text-danger">
              {sc.catalogBreakdown.nonSellableTotalSkus.toLocaleString("es-CL")} bloqueados
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-hud text-2xl font-bold tracking-tight text-ink">
              {sc.catalogBreakdown.publishedActiveSkus.toLocaleString("es-CL")}
            </span>
            <span className="font-hud text-xs text-muted">
              / {sc.catalogBreakdown.totalSkus.toLocaleString("es-CL")} SKUs ({sellablePct}%)
            </span>
          </div>
          <div className="mt-2 space-y-1.5">
            <ProgressBar value={sellablePct} tone="indigo" label="Porcentaje de catálogo publicado" />
            <p className="text-[11px] text-muted">
              Compliance: <strong className="font-hud text-danger">5.867</strong> · Stock 0:{" "}
              <strong className="font-hud text-warning">5.977</strong> · Fotos:{" "}
              <strong className="font-hud text-ink">152</strong>
            </p>
          </div>
        </button>

        {/* KPI 3: Continuidad del Equipo y Relevos */}
        <button
          type="button"
          onClick={() => onNavigate?.("org_tree")}
          className="surface flex flex-col justify-between p-4 text-left transition-colors hover:border-borderLight hover:bg-base/40"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-hud uppercase tracking-wider text-faint">
              Cuadrillas & Continuidad
            </span>
            <span className="rounded-full border border-warning/35 bg-warning/10 px-2 py-0.5 font-hud text-[10px] font-semibold text-warning">
              {handoffNodes.length} relevos &lt;50h
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-hud text-2xl font-bold tracking-tight text-ink">
              {squadNodes.length}
            </span>
            <span className="text-xs text-muted">personas en {areas.length} áreas</span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2 text-[11px] text-muted">
            <span>
              Bus Factor = 1:{" "}
              <strong className="font-hud text-danger">{criticalSkills.length}</strong>
            </span>
            <span>
              Rec. sábado: <strong className="font-hud text-warning">{saturdayNodes.length}</strong>
            </span>
          </div>
        </button>

        {/* KPI 4: Salud de Entregas & Alertas */}
        <button
          type="button"
          onClick={() => onNavigate?.("catalog")}
          className="surface flex flex-col justify-between p-4 text-left transition-colors hover:border-borderLight hover:bg-base/40"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-hud uppercase tracking-wider text-faint">
              Calidad & Decisiones Hoy
            </span>
            <span className="rounded-full border border-danger/35 bg-danger/10 px-2 py-0.5 font-hud text-[10px] font-semibold text-danger">
              {criticalAlertCount} críticas
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-hud text-2xl font-bold tracking-tight text-done">
              {avgFirstPassPct}%
            </span>
            <span className="text-xs text-muted">aprobación 1ra revisión</span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2 text-[11px] text-muted">
            <span>
              Tablero: <strong className="font-hud text-ink">{doneTasksTotal}</strong> hechas ·{" "}
              <strong className="font-hud text-ink">{openTasksTotal}</strong> abiertas
            </span>
            <span className="font-medium text-indigo">Ver áreas →</span>
          </div>
        </button>
      </div>

      {/* GRID PRINCIPAL (12 COLS): IZQUIERDA ALERTAS + BODEGA MARCAS (7) | DERECHA VENTAS + ÁRBOL + TI API (5) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* COLUMNA IZQUIERDA (7 cols) */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* 1. Bandeja de Alertas Críticas y Decisiones de Hoy */}
          <Section
            title="Decisiones y Alertas Críticas"
            count={filteredAlerts.length}
            icon={<AlertTriangle size={15} className="text-danger" />}
            actions={
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: "todas", label: `Todas (${alerts.length})` },
                    { id: "criticas", label: `Críticas (${criticalAlertCount})` },
                    { id: "comercial", label: "Falabella" },
                    { id: "equipo", label: "Equipo & Relevo" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAlertFilter(opt.id)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      alertFilter === opt.id
                        ? "border-indigo bg-indigo/10 text-indigo"
                        : "border-border bg-panel text-muted hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            }
          >
            <div className="space-y-2.5">
              {filteredAlerts.map((alert) => {
                const isCrit = alert.severity === "critical";
                const isOpp = alert.severity === "opportunity";
                return (
                  <div
                    key={alert.id}
                    className={`surface flex flex-col gap-2.5 p-4 ${
                      isCrit
                        ? "border-danger/35 bg-danger/[0.02]"
                        : isOpp
                        ? "border-indigo/30 bg-indigo/[0.02]"
                        : "border-warning/35 bg-warning/[0.02]"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        {isCrit ? (
                          <AlertCircle size={15} className="mt-0.5 shrink-0 text-danger" />
                        ) : isOpp ? (
                          <Sparkles size={15} className="mt-0.5 shrink-0 text-indigo" />
                        ) : (
                          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-warning" />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                isCrit
                                  ? "border-danger/35 bg-danger/10 text-danger"
                                  : isOpp
                                  ? "border-indigo/35 bg-indigo/10 text-indigo"
                                  : "border-warning/35 bg-warning/10 text-warning"
                              }`}
                            >
                              {isCrit ? "Crítico" : isOpp ? "Oportunidad" : "Atención"}
                            </span>
                            <span className="rounded border border-border bg-base px-1.5 py-0.5 text-[10px] text-muted">
                              {alert.category === "comercial" ? "Seller Center" : "Equipo"}
                            </span>
                          </div>
                          <h3 className="mt-1 text-xs font-semibold text-ink sm:text-[13px]">
                            {alert.title}
                          </h3>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={alert.onAction}
                        className="btn btn-secondary btn-sm shrink-0"
                      >
                        {alert.actionLabel} <ArrowRight size={11} />
                      </button>
                    </div>

                    <p className="text-xs leading-relaxed text-muted">{alert.detail}</p>

                    <div className="rounded-lg border border-border/80 bg-base/60 px-3 py-2 text-xs text-ink">
                      <strong className="font-semibold text-indigo">Decisión sugerida:</strong>{" "}
                      {alert.decision}
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          {/* 2. Radar de Bodega por Marca en Drive (5 Fuentes Maestras Reales) */}
          <Section
            title="Radar de Bodega por Marca (Drive Falabella · 5 Fuentes)"
            icon={<FolderKanban size={15} className="text-info" />}
            actions={
              onOpenArea && (
                <button
                  type="button"
                  onClick={() => onOpenArea("falabella")}
                  className="text-xs font-medium text-indigo hover:underline"
                >
                  Abrir tablero ProductStock & Precios →
                </button>
              )
            }
          >
            <div className="surface overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-base/80 font-hud text-[10px] uppercase tracking-wider text-faint">
                    <tr>
                      <th className="px-4 py-2.5">Marca / Lote Drive</th>
                      <th className="px-3 py-2.5 text-right">Maestro</th>
                      <th className="px-3 py-2.5 text-right">3 Tiendas</th>
                      <th className="px-3 py-2.5 text-right">Pend./Bloq.</th>
                      <th className="px-4 py-2.5">Avance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {FALABELLA_BRANDS.map((brand) => {
                      const denom = brand.id === "iberia_15" ? brand.brandonSkus : brand.totalMasterSkus;
                      const pct = denom > 0 ? Math.min(100, Math.round((brand.publishedAllThreeStores / denom) * 100)) : 0;
                      const lastCut = brand.fiveSources[3]?.lastUpdated || brand.fiveSources[0]?.lastUpdated || "—";

                      return (
                        <tr
                          key={brand.id}
                          onClick={() => onOpenArea?.("falabella")}
                          className="cursor-pointer transition-colors hover:bg-base/60"
                        >
                          <td className="px-4 py-3">
                            <p className="font-semibold text-ink">
                              {brand.brandName}{" "}
                              <span className="font-normal text-muted">· {brand.campaignName}</span>
                            </p>
                            <p className="mt-0.5 font-hud text-[10px] text-faint">
                              Último corte: {lastCut} · {brand.badge}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-right font-hud text-ink">
                            {brand.totalMasterSkus.toLocaleString("es-CL")}
                          </td>
                          <td className="px-3 py-3 text-right font-hud font-semibold text-done">
                            {brand.publishedAllThreeStores.toLocaleString("es-CL")}
                          </td>
                          <td className="px-3 py-3 text-right font-hud font-medium text-warning">
                            {brand.pendingOrBlockedSkus.toLocaleString("es-CL")}
                          </td>
                          <td className="px-4 py-3 w-32">
                            <div className="space-y-1">
                              <div className="flex justify-between font-hud text-[10px] text-muted">
                                <span>{pct}%</span>
                                <span>{brand.totalModels} mod.</span>
                              </div>
                              <ProgressBar
                                value={pct}
                                tone={pct >= 90 ? "done" : pct >= 60 ? "indigo" : "danger"}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-base/40 px-4 py-2.5 text-[11px] text-muted">
                <span>
                  En Iberia 15 los 540 SKUs de Brandon están en ProductStock de las 3 tiendas (falta retirar «Iberia» del título para Compliance).
                </span>
                <span className="font-hud text-faint">3 tiendas: Abizi · Crazy · Ofertas</span>
              </div>
            </div>
          </Section>
        </div>

        {/* COLUMNA DERECHA (5 cols) */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* 3. Embudo Comercial & Top 5 Productos Ganadores (ABIZI) */}
          <div className="surface p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">
                  Monitoreo Comercial · Corte {sc.observedAt}
                </p>
                <h2 className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <TrendingUp size={15} className="text-done" />
                  Embudo ABIZI & Top 5 Ganadores
                </h2>
              </div>
              <span className="rounded-md border border-border bg-base px-2 py-0.5 font-hud text-[10px] text-muted">
                100% envíos a tiempo
              </span>
            </div>

            {/* Comparativa de las 3 tiendas */}
            <div className="grid grid-cols-3 gap-2">
              {storeList.map((st) => (
                <div key={st.id} className="rounded-lg border border-border bg-base/55 p-2.5">
                  <p className="truncate text-[11px] font-semibold text-ink">{st.shortName}</p>
                  <p className="mt-0.5 font-hud text-sm font-bold text-ink">
                    {st.totalCatalogSkus.toLocaleString("es-CL")}
                  </p>
                  <p className="text-[10px] text-muted">
                    Stock 0: <span className="font-hud text-warning">{st.stockZeroSkus}</span>
                  </p>
                </div>
              ))}
            </div>

            {/* Embudo de Conversión */}
            <div className="rounded-xl border border-indigo/25 bg-indigo/[0.04] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink">
                  Tráfico 30d: <strong className="font-hud">{sc.visits30d.toLocaleString("es-CL")}</strong> visitas
                </span>
                <span className="font-hud font-semibold text-warning">
                  {sc.conversionRatePct}% conv.
                </span>
              </div>
              <ProgressBar value={Math.round((sc.conversionRatePct / sc.categoryBenchmarkConversionPct) * 100)} tone="indigo" />
              <p className="text-[11px] text-muted">
                {sc.categoryRankLabel}. Subir conversión de 0,62% a 2% triplicaría la venta mensual sin comprar tráfico nuevo.
              </p>
            </div>

            {/* Top 5 Lady Genny */}
            <div className="space-y-2">
              <p className="text-[11px] font-hud font-semibold uppercase tracking-wider text-faint">
                Top 5 más vendidos (100% Lady Genny)
              </p>
              <ul className="space-y-1.5">
                {sc.topSellingProducts.map((prod) => (
                  <li
                    key={prod.rank}
                    className="flex items-start justify-between gap-2 rounded-lg border border-border bg-base/45 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">
                        <span className="mr-1.5 font-hud text-indigo">#{prod.rank}</span>
                        {prod.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">{prod.growthAction}</p>
                    </div>
                    <span className="shrink-0 rounded border border-border bg-panel px-1.5 py-0.5 font-hud text-[10px] text-muted">
                      {prod.activeSkusCount} SKU
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4. Resumen del Árbol de Habilidades & Relevos */}
          <div className="surface p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">
                  Organigrama Vivo · 4 Troncos
                </p>
                <h2 className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Users size={15} className="text-indigo" />
                  Resumen de Cuadrillas & Bus Factor
                </h2>
              </div>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("org_tree")}
                  className="btn btn-primary btn-sm"
                >
                  Abrir Árbol
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {OPERATIONAL_TRUNKS.map((trunk) => {
                const count = squadNodes.filter((n) => trunk.areaIds.includes(n.areaId)).length;
                const handoffs = squadNodes.filter(
                  (n) => trunk.areaIds.includes(n.areaId) && n.handoffRisk
                ).length;
                return (
                  <button
                    key={trunk.id}
                    type="button"
                    onClick={() => onNavigate?.("org_tree")}
                    className="rounded-lg border border-border bg-base/55 p-2.5 text-left transition-colors hover:border-indigo/40 hover:bg-panel"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: trunk.accentHex }}
                      />
                      <span className="truncate text-xs font-semibold text-ink">{trunk.name}</span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
                      <span className="font-hud">{count} personas</span>
                      {handoffs > 0 ? (
                        <span className="font-hud font-semibold text-danger">
                          {handoffs} relevo
                        </span>
                      ) : (
                        <span className="text-done">Estable</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Relevos <50h y Bus Factor crítico */}
            <div className="space-y-2 border-t border-border/80 pt-3">
              {handoffNodes.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-danger/30 bg-danger/[0.04] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{n.name}</p>
                    <p className="truncate text-[11px] text-muted">{n.roleTitle}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-danger/35 bg-panel px-2 py-0.5 font-hud text-[10px] font-semibold text-danger">
                    {n.hoursCompleted}/{n.hoursTarget}h · faltan {n.hoursRemaining}h
                  </span>
                </div>
              ))}

              {criticalSkills.length > 0 && (
                <div className="rounded-lg border border-warning/30 bg-warning/[0.05] px-3 py-2">
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-warning">
                    <ShieldAlert size={12} /> Habilidades con 1 solo titular:
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink">
                    {criticalSkills.map((c) => c.skill.label).join(" · ")}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 5. Gobernanza de Prácticas (4 Dimensiones) + Privacidad + TI API */}
          <div className="surface p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <PackageCheck size={15} className="text-done" />
                Salud de Prácticas (4 Dimensiones)
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-done/35 bg-done/10 px-2 py-0.5 text-[10px] font-semibold text-done">
                <Lock size={10} /> Bienestar aislado
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-border bg-base/55 p-2.5">
                <p className="text-[10px] font-hud uppercase text-faint">1. Asistencia</p>
                <p className="mt-0.5 font-semibold text-ink">e-prácticas + {saturdayNodes.length} sáb.</p>
              </div>
              <div className="rounded-lg border border-border bg-base/55 p-2.5">
                <p className="text-[10px] font-hud uppercase text-faint">2. Bitácora</p>
                <p className="mt-0.5 font-semibold text-ink">
                  {squadNodes.length - reviewAlerts.length}/{squadNodes.length} al día
                </p>
              </div>
              <div className="rounded-lg border border-border bg-base/55 p-2.5">
                <p className="text-[10px] font-hud uppercase text-faint">3. Evidencia Drive</p>
                <p className="mt-0.5 font-semibold text-done">100% enlazada</p>
              </div>
              <div className="rounded-lg border border-border bg-base/55 p-2.5">
                <p className="text-[10px] font-hud uppercase text-faint">4. Revisión Líder</p>
                <p className="mt-0.5 font-semibold text-done">{avgFirstPassPct}% 1ra pasada</p>
              </div>
            </div>

            {/* Estado TI · Stock Unificado API */}
            <div className="rounded-xl border border-indigo/25 bg-indigo/[0.04] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo">
                  <Webhook size={13} /> TI · API Stock Unificado Falabella
                </span>
                <span className="font-hud text-[10px] font-medium text-warning">
                  0 webhooks activos
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted">
                60+ endpoints oficiales mapeados (<code className="text-[10px] text-ink">ProductImage</code>,{" "}
                <code className="text-[10px] text-ink">GetQcStatus</code>,{" "}
                <code className="text-[10px] text-ink">UpdateStock</code>,{" "}
                <code className="text-[10px] text-ink">CreateWebhook</code>). Pendiente autorizar API Keys de Abizi, Crazy y Ofertas.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                  <CalendarClock size={12} className="text-warning" />
                  Sábados activos: {saturdayNodes.map((s) => s.name.split(" ")[0]).join(", ") || "Ninguno"}
                </span>
                {onOpenArea && (
                  <button
                    type="button"
                    onClick={() => onOpenArea("ti_api")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo hover:underline"
                  >
                    <Database size={11} /> Abrir TI API
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-muted">
              <CheckCircle2 size={13} className="shrink-0 text-done" />
              <span>
                Control basado en entregables verificables; sin vigilancia invasiva ni exposición de casos 1:1 de Bienestar.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
