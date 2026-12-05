import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  FolderOpen,
  Lock,
  Network,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useWorkOS } from "../store";
import { auth } from "../firebase";
import { canManageUsersAndPermissions, getUserByUid } from "../auth";
import { switchPracticeRoleByUid } from "../local/localAuth";
import { DynamicIcon } from "../components/DynamicIcon";
import { EmptyState, PageHeader, ProgressBar } from "../components/ui";
import type { View } from "../App";
import {
  buildOrgSquadNodes,
  computeSkillBusFactor,
  OPERATIONAL_TRUNKS,
  VERIFIED_SKILLS_CATALOG,
  type OperationalPulseStatus,
  type OperationalTrunkId,
  type SkillBusFactorReport,
  type SquadPersonNode,
  type VerifiedSkillSpec,
} from "../data/orgSkillTreeData";

interface OrgSkillTreeProps {
  onOpenArea?: (areaId: string) => void;
  onNavigate?: (view: View) => void;
}

const PULSE_META: Record<
  OperationalPulseStatus,
  { label: string; dot: string; badgeCls: string; icon: typeof CheckCircle2 }
> = {
  al_dia: {
    label: "Al día",
    dot: "bg-done",
    badgeCls: "border-done/30 bg-done/10 text-done",
    icon: CheckCircle2,
  },
  atencion: {
    label: "Atención",
    dot: "bg-warning",
    badgeCls: "border-warning/30 bg-warning/10 text-warning",
    icon: Clock,
  },
  revisar: {
    label: "Revisar",
    dot: "bg-danger",
    badgeCls: "border-danger/30 bg-danger/10 text-danger",
    icon: AlertCircle,
  },
};

const SKILL_DOMAINS: Array<"Todas" | VerifiedSkillSpec["domain"]> = [
  "Todas",
  "Falabella",
  "TI & API",
  "Auditoría & Marketing",
  "Gestión & RR.HH.",
];

export function OrgSkillTree({ onOpenArea, onNavigate }: OrgSkillTreeProps) {
  const { areas, areaMembers, tasks } = useWorkOS();
  const currentProfile = getUserByUid(auth.currentUser?.uid || "");
  const isAdmin = canManageUsersAndPermissions(currentProfile);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTrunk, setSelectedTrunk] = useState<"all" | OperationalTrunkId>("all");
  const [selectedPulse, setSelectedPulse] = useState<"all" | OperationalPulseStatus | "handoff">("all");
  const [selectedSkillDomain, setSelectedSkillDomain] = useState<"Todas" | VerifiedSkillSpec["domain"]>("Todas");
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [activePerson, setActivePerson] = useState<SquadPersonNode | null>(null);
  const [openTrunks, setOpenTrunks] = useState<Record<OperationalTrunkId, boolean>>({
    marketplaces: true,
    catalog_brand: true,
    tech_api: true,
    people_ops: true,
  });

  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const modalTitleId = useId();
  const trunksHeadingId = useId();

  const allNodes = useMemo(
    () => buildOrgSquadNodes(areaMembers, tasks),
    [areaMembers, tasks]
  );

  const skillReports = useMemo(() => computeSkillBusFactor(allNodes), [allNodes]);

  const skillById = useMemo(
    () => Object.fromEntries(VERIFIED_SKILLS_CATALOG.map((s) => [s.id, s])),
    []
  );

  const reportBySkillId = useMemo(
    () => Object.fromEntries(skillReports.map((r) => [r.skill.id, r])),
    [skillReports]
  );

  const areaById = useMemo(
    () => Object.fromEntries(areas.map((a) => [a.id, a])),
    [areas]
  );

  const activeSkillReport: SkillBusFactorReport | null = selectedSkillId
    ? reportBySkillId[selectedSkillId] || null
    : null;

  // Abrir / cerrar <dialog> nativo de Ficha 360°
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activePerson) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activePerson]);

  const hrPerson = useMemo(
    () => allNodes.find((n) => n.areaId === "rrhh") || null,
    [allNodes]
  );
  const bienestarPerson = useMemo(
    () => allNodes.find((n) => n.areaId === "bienestar") || null,
    [allNodes]
  );

  const handoffRiskNodes = useMemo(
    () => allNodes.filter((n) => n.handoffRisk).sort((a, b) => a.hoursRemaining - b.hoursRemaining),
    [allNodes]
  );

  const criticalBusSkills = useMemo(
    () => skillReports.filter((r) => r.riskLevel === "critico"),
    [skillReports]
  );

  const pulseSummary = useMemo(() => {
    let alDia = 0;
    let atencion = 0;
    let revisar = 0;
    let saturdays = 0;
    for (const n of allNodes) {
      if (n.pulseStatus === "al_dia") alDia++;
      else if (n.pulseStatus === "atencion") atencion++;
      else revisar++;
      if (n.saturdayRecoveryActive) saturdays++;
    }
    return { alDia, atencion, revisar, saturdays };
  }, [allNodes]);

  const visibleSkillReports = useMemo(() => {
    if (selectedSkillDomain === "Todas") return skillReports;
    return skillReports.filter((r) => r.skill.domain === selectedSkillDomain);
  }, [skillReports, selectedSkillDomain]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const matchesNonSkillFilters = (person: SquadPersonNode) => {
    if (selectedPulse === "handoff" && !person.handoffRisk) return false;
    if (
      selectedPulse !== "all" &&
      selectedPulse !== "handoff" &&
      person.pulseStatus !== selectedPulse
    ) {
      return false;
    }
    if (!normalizedSearch) return true;
    const areaName = areaById[person.areaId]?.name || person.areaId;
    const skillLabels = person.verifiedSkillIds
      .map((sid) => skillById[sid]?.label || "")
      .join(" ");
    const haystack = [
      person.name,
      person.roleTitle,
      person.specialty,
      person.university,
      areaName,
      person.brandsOrLots.join(" "),
      skillLabels,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedSearch);
  };

  const visibleTrunks = useMemo(() => {
    return OPERATIONAL_TRUNKS.filter(
      (trunk) => selectedTrunk === "all" || trunk.id === selectedTrunk
    );
  }, [selectedTrunk]);

  const allVisibleTrunksOpen = visibleTrunks.every((t) => openTrunks[t.id]);

  const handleToggleAllTrunks = () => {
    const nextOpen = !allVisibleTrunksOpen;
    setOpenTrunks((prev) => {
      const updated = { ...prev };
      for (const trunk of visibleTrunks) {
        updated[trunk.id] = nextOpen;
      }
      return updated;
    });
  };

  const handleImpersonate = async (person: SquadPersonNode) => {
    if (!person.uid) return;
    await switchPracticeRoleByUid(person.uid);
    setActivePerson(null);
    if (onNavigate) onNavigate("home");
  };

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const renderPersonCard = (
    person: SquadPersonNode,
    variant: "leader" | "manager" | "intern"
  ) => {
    const pulse = PULSE_META[person.pulseStatus];
    const PulseIcon = pulse.icon;
    const pct = person.hoursTarget > 0 ? Math.min(100, Math.round((person.hoursCompleted / person.hoursTarget) * 100)) : 0;
    const hasSelectedSkill = selectedSkillId ? person.verifiedSkillIds.includes(selectedSkillId) : false;
    const dimmed = Boolean(selectedSkillId) && !hasSelectedSkill;

    const ringClass = hasSelectedSkill
      ? "border-indigo ring-2 ring-indigo/35 bg-indigo/[0.04]"
      : person.handoffRisk
      ? "border-danger/35 bg-danger/[0.02] hover:border-danger/55"
      : variant === "leader"
      ? "border-borderLight bg-base/55 hover:border-indigo/45 hover:bg-panel"
      : "border-border bg-panel hover:border-borderLight hover:bg-base/50";

    return (
      <button
        key={person.id}
        type="button"
        onClick={() => setActivePerson(person)}
        className={`group flex w-full flex-col gap-2.5 rounded-xl border p-3 text-left transition-all duration-150 ${ringClass} ${
          dimmed ? "opacity-35 hover:opacity-80" : "opacity-100"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold ${
                variant === "leader"
                  ? "border-indigo/30 bg-indigo/10 text-indigo"
                  : variant === "manager"
                  ? "border-info/30 bg-info/10 text-info"
                  : "border-border bg-panelRaised text-ink"
              }`}
            >
              {person.initials}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-[13px] font-semibold text-ink group-hover:text-indigo transition-colors">
                  {person.name}
                </span>
                {variant === "leader" && (
                  <span className="inline-flex items-center gap-0.5 rounded border border-indigo/30 bg-indigo/10 px-1.5 py-0.5 text-[10px] font-medium text-indigo">
                    <Crown size={10} /> Líder
                  </span>
                )}
                {variant === "manager" && (
                  <span className="inline-flex items-center gap-0.5 rounded border border-info/30 bg-info/10 px-1.5 py-0.5 text-[10px] font-medium text-info">
                    Gestor
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-muted">{person.specialty}</p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${pulse.badgeCls}`}
            title={person.pulseReason}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${pulse.dot}`} aria-hidden="true" />
            <PulseIcon size={10} aria-hidden="true" />
            <span>{pulse.label}</span>
          </span>
        </div>

        {/* Marcas / lotes a cargo */}
        {person.brandsOrLots.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {person.brandsOrLots.slice(0, variant === "intern" ? 2 : 3).map((b) => (
              <span
                key={b}
                className="rounded-md border border-border bg-base px-1.5 py-0.5 text-[10px] font-medium text-muted"
              >
                {b}
              </span>
            ))}
          </div>
        )}

        {/* Progreso de horas y alertas de relevo / sábado */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
            <span className="font-hud text-muted">
              <strong className="font-semibold text-ink">{person.hoursCompleted}</strong> / {person.hoursTarget}h
            </span>
            <div className="flex items-center gap-1.5">
              {person.handoffRisk && (
                <span className="inline-flex items-center gap-1 rounded-full border border-danger/35 bg-danger/10 px-1.5 py-0.5 font-hud text-[10px] font-semibold text-danger">
                  <AlertTriangle size={10} /> Relevo · {person.hoursRemaining}h
                </span>
              )}
              {person.saturdayRecoveryActive && (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-warning/35 bg-warning/10 px-1.5 py-0.5 font-hud text-[10px] font-medium text-warning">
                  <CalendarClock size={10} /> Sáb
                </span>
              )}
              {!person.handoffRisk && (
                <span className="font-hud text-[10px] text-faint">{pct}%</span>
              )}
            </div>
          </div>
          <ProgressBar
            value={pct}
            tone={person.handoffRisk ? "danger" : person.pulseStatus === "revisar" ? "danger" : "indigo"}
            label={`Avance de horas de ${person.name}`}
          />
        </div>

        {/* Habilidades verificadas */}
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          {person.verifiedSkillIds.slice(0, 3).map((sid) => {
            const spec = skillById[sid];
            if (!spec) return null;
            const isMatched = sid === selectedSkillId;
            const isSingle = reportBySkillId[sid]?.riskLevel === "critico";
            return (
              <span
                key={sid}
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                  isMatched
                    ? "border-indigo bg-indigo text-white"
                    : isSingle
                    ? "border-danger/30 bg-danger/10 text-danger"
                    : "border-border bg-panelRaised/70 text-muted"
                }`}
              >
                {isSingle && <ShieldAlert size={9} aria-hidden="true" />}
                {spec.label}
              </span>
            );
          })}
          {person.verifiedSkillIds.length > 3 && (
            <span className="font-hud text-[10px] text-faint">
              +{person.verifiedSkillIds.length - 3}
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="page">
      <PageHeader
        title="Árbol de Habilidades y Cuadrillas"
        description="Organigrama vivo de 4 niveles por área y habilidad verificada por entregables aprobados, con radar de relevo (<50h) y Punto Único de Falla."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("catalog")}
                className="btn btn-secondary btn-sm"
              >
                <Building2 size={13} />
                Catálogo de Áreas
              </button>
            )}
            {isAdmin && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("admin_users")}
                className="btn btn-secondary btn-sm"
              >
                <ShieldCheck size={13} />
                Accesos y Usuarios
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleAllTrunks}
              aria-expanded={allVisibleTrunksOpen}
              className="btn btn-primary btn-sm"
            >
              {allVisibleTrunksOpen ? "Contraer troncos" : "Expandir troncos"}
            </button>
          </div>
        }
      />

      {/* NIVEL 0 — RAÍZ TOP 1: DON MOISÉS + RAMAS LATERALES (RR.HH. Y BIENESTAR) */}
      <section aria-label="Dirección General y Áreas Transversales" className="space-y-3">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-stretch">
          {/* Rama Izquierda: RR.HH. / Sub-admin */}
          <div className="surface flex flex-col justify-between p-4 lg:col-span-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">
                  Soporte Transversal · Nómina
                </p>
                <h2 className="mt-0.5 text-sm font-semibold text-ink">RR.HH. / Sub-admin</h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo/30 bg-indigo/10 px-2 py-0.5 text-[10px] font-medium text-indigo">
                <UserCheck size={11} /> e-prácticas
              </span>
            </div>

            {hrPerson ? (
              <button
                type="button"
                onClick={() => setActivePerson(hrPerson)}
                className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-border bg-base/60 p-2.5 text-left transition-colors hover:border-indigo/40 hover:bg-panel"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo/25 bg-indigo/10 text-xs font-semibold text-indigo">
                    {hrPerson.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{hrPerson.name}</p>
                    <p className="truncate text-[11px] text-muted">
                      {hrPerson.hoursCompleted}/{hrPerson.hoursTarget}h · {pulseSummary.saturdays} rec. sábado
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-indigo">Ficha →</span>
              </button>
            ) : null}

            <div className="mt-3 flex items-center justify-between border-t border-border/80 pt-2.5 text-[11px] text-muted">
              <span>Concilia asistencia, horas y sábados</span>
              {onOpenArea && (
                <button
                  type="button"
                  onClick={() => onOpenArea("rrhh")}
                  className="font-medium text-indigo hover:underline"
                >
                  Abrir área
                </button>
              )}
            </div>
          </div>

          {/* Raíz Central: Don Moisés · Dirección General */}
          <div className="surface relative flex flex-col justify-between border-indigo/40 bg-gradient-to-b from-indigo/[0.04] to-panel p-4 lg:col-span-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo/30 bg-indigo text-sm font-bold text-white shadow-sm">
                  DM
                </span>
                <div>
                  <span className="inline-flex items-center gap-1 rounded border border-warning/30 bg-warning/10 px-1.5 py-0.5 font-hud text-[10px] font-semibold uppercase tracking-wider text-warning">
                    <Shield size={10} /> Raíz · Top 1
                  </span>
                  <h2 className="mt-0.5 text-base font-semibold text-ink">
                    Don Moisés · Dirección General
                  </h2>
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-border bg-panel px-2.5 py-2 text-center">
                <p className="font-hud text-sm font-semibold text-ink">{allNodes.length}</p>
                <p className="text-[10px] text-muted">Integrantes</p>
              </div>
              <div className="rounded-lg border border-border bg-panel px-2.5 py-2 text-center">
                <p className="font-hud text-sm font-semibold text-done">{pulseSummary.alDia}</p>
                <p className="text-[10px] text-muted">Al día</p>
              </div>
              <div className="rounded-lg border border-border bg-panel px-2.5 py-2 text-center">
                <p className="font-hud text-sm font-semibold text-danger">
                  {handoffRiskNodes.length + criticalBusSkills.length}
                </p>
                <p className="text-[10px] text-muted">Alertas relevo</p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border/80 pt-2.5 text-[11px] text-muted">
              <span>14 áreas · 4 troncos operativos</span>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("home")}
                  className="inline-flex items-center gap-1 font-medium text-indigo hover:underline"
                >
                  Torre ejecutiva <ArrowRight size={11} />
                </button>
              )}
            </div>
          </div>

          {/* Rama Derecha: Bienestar Laboral con Indicador Estricto de Privacidad */}
          <div className="surface flex flex-col justify-between p-4 lg:col-span-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-hud uppercase tracking-wider text-faint">
                  Soporte Transversal · Clima
                </p>
                <h2 className="mt-0.5 text-sm font-semibold text-ink">Bienestar Laboral</h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-done/35 bg-done/10 px-2 py-0.5 text-[10px] font-semibold text-done">
                <Lock size={10} /> Privacidad protegida
              </span>
            </div>

            <div className="mt-3 rounded-lg border border-done/25 bg-done/[0.06] px-3 py-2 text-[11px] leading-relaxed text-ink">
              <strong className="font-semibold text-done">Aislamiento garantizado:</strong> las notas
              personales 1:1 de Bienestar nunca se mezclan con métricas de productividad ni se exponen
              en fichas operativas.
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border/80 pt-2.5 text-[11px] text-muted">
              {bienestarPerson ? (
                <button
                  type="button"
                  onClick={() => setActivePerson(bienestarPerson)}
                  className="font-medium text-ink hover:text-indigo"
                >
                  Ver ficha institucional
                </button>
              ) : (
                <span>Acompañamiento diario</span>
              )}
              {onOpenArea && (
                <button
                  type="button"
                  onClick={() => onOpenArea("bienestar")}
                  className="font-medium text-indigo hover:underline"
                >
                  Abrir área
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Conector visual sutil de Raíz hacia los 4 Troncos */}
        <div className="hidden items-center justify-center lg:flex" aria-hidden="true">
          <div className="flex flex-col items-center">
            <div className="h-3 w-px bg-borderLight" />
            <div className="h-px w-[640px] max-w-full bg-borderLight" />
          </div>
        </div>
      </section>

      {/* CAPA ÁRBOL DE HABILIDADES + BUS FACTOR (PUNTO ÚNICO DE FALLA) */}
      <section aria-label="Filtro de habilidades verificadas y Bus Factor" className="surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-indigo" />
              <h2 className="text-sm font-semibold text-ink">
                Capa Árbol de Habilidades & Bus Factor (Punto Único de Falla)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Habilidades verificadas por entregables aprobados (no autodeclaradas). Haz clic en una
              habilidad para iluminar quién la domina y detectar riesgos de continuidad.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SKILL_DOMAINS.map((domain) => {
              const active = selectedSkillDomain === domain;
              return (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedSkillDomain(domain)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-indigo bg-indigo text-white"
                      : "border-border bg-base text-muted hover:border-borderLight hover:text-ink"
                  }`}
                >
                  {domain}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chips de habilidades con indicador de Bus Factor */}
        <div className="flex flex-wrap gap-2">
          {visibleSkillReports.map((rep) => {
            const active = selectedSkillId === rep.skill.id;
            const isCrit = rep.riskLevel === "critico";
            const isWarn = rep.riskLevel === "atencion";

            return (
              <button
                key={rep.skill.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setSelectedSkillId((prev) => (prev === rep.skill.id ? null : rep.skill.id))
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "border-indigo bg-indigo text-white shadow-sm"
                    : isCrit
                    ? "border-danger/35 bg-danger/[0.06] text-danger hover:border-danger/60"
                    : isWarn
                    ? "border-warning/35 bg-warning/[0.07] text-warning hover:border-warning/60"
                    : "border-border bg-base text-ink hover:border-indigo/40 hover:bg-panelRaised"
                }`}
              >
                {isCrit && <ShieldAlert size={12} aria-hidden="true" />}
                {!isCrit && isWarn && <AlertTriangle size={12} aria-hidden="true" />}
                <span>{rep.skill.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-hud text-[10px] font-semibold ${
                    active
                      ? "bg-white/20 text-white"
                      : isCrit
                      ? "bg-danger/15 text-danger"
                      : isWarn
                      ? "bg-warning/15 text-warning"
                      : "bg-panelRaised text-muted"
                  }`}
                >
                  {rep.holdersCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Banner dinámico del Bus Factor o resumen de alertas críticas */}
        {activeSkillReport ? (
          <div
            className={`rounded-xl border p-3.5 ${
              activeSkillReport.riskLevel === "critico"
                ? "border-danger/35 bg-danger/[0.06]"
                : activeSkillReport.riskLevel === "atencion"
                ? "border-warning/35 bg-warning/[0.07]"
                : "border-done/30 bg-done/[0.06]"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      activeSkillReport.riskLevel === "critico"
                        ? "border-danger/40 bg-panel text-danger"
                        : activeSkillReport.riskLevel === "atencion"
                        ? "border-warning/40 bg-panel text-warning"
                        : "border-done/40 bg-panel text-done"
                    }`}
                  >
                    {activeSkillReport.riskLevel === "critico"
                      ? "Alerta Bus Factor = 1"
                      : activeSkillReport.riskLevel === "atencion"
                      ? "Relevo Próximo (<50h)"
                      : "Cobertura Saludable"}
                  </span>
                  <span className="text-xs font-semibold text-ink">
                    {activeSkillReport.skill.label} ({activeSkillReport.skill.domain})
                  </span>
                </div>
                <p className="text-xs font-medium text-ink">{activeSkillReport.riskMessage}</p>
                <p className="text-[11px] text-muted">
                  <strong className="font-medium text-ink">Criterio de verificación:</strong>{" "}
                  {activeSkillReport.skill.verificationRule}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSkillId(null)}
                className="btn btn-secondary btn-sm shrink-0"
              >
                <X size={12} /> Limpiar filtro
              </button>
            </div>

            {activeSkillReport.holders.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
                <span className="text-[11px] font-medium text-muted">Titulares verificados:</span>
                {activeSkillReport.holders.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setActivePerson(h)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo/30 bg-panel px-2.5 py-0.5 text-[11px] font-medium text-ink transition-colors hover:border-indigo hover:text-indigo"
                  >
                    <span>{h.name}</span>
                    <span className="font-hud text-[10px] text-muted">
                      ({h.hoursCompleted}/{h.hoursTarget}h)
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {/* Tarjeta compacta de Puntos Únicos de Falla */}
            <div className="rounded-xl border border-danger/25 bg-danger/[0.04] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-danger">
                  <ShieldAlert size={14} /> Puntos Únicos de Falla ({criticalBusSkills.length})
                </span>
                <span className="text-[11px] text-muted">Bus Factor ≤ 1</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {criticalBusSkills.map((rep) => (
                  <button
                    key={rep.skill.id}
                    type="button"
                    onClick={() => setSelectedSkillId(rep.skill.id)}
                    className="rounded-md border border-danger/30 bg-panel px-2 py-1 text-[11px] font-medium text-danger transition-colors hover:bg-danger/10"
                  >
                    {rep.skill.label} · {rep.holders[0]?.name.split(" ")[0] || "Sin titular"}
                  </button>
                ))}
              </div>
            </div>

            {/* Tarjeta compacta de Alertas de Relevo (<50h) */}
            <div className="rounded-xl border border-warning/30 bg-warning/[0.05] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning">
                  <AlertTriangle size={14} /> Relevos de Liderazgo &lt; 50h ({handoffRiskNodes.length})
                </span>
                <span className="text-[11px] text-muted">Activar handoff</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {handoffRiskNodes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setActivePerson(n)}
                    className="rounded-md border border-warning/35 bg-panel px-2 py-1 text-[11px] font-medium text-ink transition-colors hover:border-warning hover:text-warning"
                  >
                    {n.name} ·{" "}
                    <span className="font-hud text-danger">{n.hoursRemaining}h restantes</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Barra de búsqueda + filtros rápidos por tronco y estado */}
        <div className="flex flex-col gap-2.5 border-t border-border/80 pt-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar integrante, área, marca (Iberia, Lady Genny) o habilidad..."
              aria-label="Buscar en el árbol de habilidades"
              className="input h-9 pl-8 pr-3 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "al_dia", label: `Al día (${pulseSummary.alDia})` },
                { id: "atencion", label: `Atención (${pulseSummary.atencion})` },
                { id: "revisar", label: `Revisar (${pulseSummary.revisar})` },
                { id: "handoff", label: `Relevo <50h (${handoffRiskNodes.length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedPulse(opt.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  selectedPulse === opt.id
                    ? "border-indigo bg-indigo/10 text-indigo"
                    : "border-border bg-base text-muted hover:border-borderLight hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Selector rápido de tronco */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTrunk("all")}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              selectedTrunk === "all"
                ? "border-ink bg-ink text-white"
                : "border-border bg-panel text-muted hover:text-ink"
            }`}
          >
            Los 4 troncos (14 áreas)
          </button>
          {OPERATIONAL_TRUNKS.map((trunk) => (
            <button
              key={trunk.id}
              type="button"
              onClick={() => setSelectedTrunk(trunk.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                selectedTrunk === trunk.id
                  ? "border-indigo bg-indigo/10 text-indigo"
                  : "border-border bg-panel text-muted hover:border-borderLight hover:text-ink"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: trunk.accentHex }}
                aria-hidden="true"
              />
              {trunk.name}
            </button>
          ))}
        </div>
      </section>

      {/* NIVEL 1, 2 Y 3: LOS 4 TRONCOS OPERATIVOS (ACORDEÓN NO EXCLUSIVO <details>) */}
      <section aria-labelledby={trunksHeadingId} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={trunksHeadingId} className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Network size={15} className="text-indigo" />
            Estructura por Tronco Operativo y Casillas de Cuadrilla
          </h2>
          <p className="text-xs text-muted">
            Toca cualquier casilla para abrir la <strong className="font-medium text-ink">Ficha 360° del Fundador</strong>
          </p>
        </div>

        <div className="space-y-3">
          {visibleTrunks.map((trunk) => {
            const trunkAreas = trunk.areaIds
              .map((aid) => areaById[aid])
              .filter((a): a is NonNullable<typeof a> => Boolean(a));

            const trunkNodes = allNodes.filter((n) => trunk.areaIds.includes(n.areaId));
            const filteredTrunkNodes = trunkNodes.filter(matchesNonSkillFilters);
            const trunkHandoffs = trunkNodes.filter((n) => n.handoffRisk).length;
            const trunkReview = trunkNodes.filter((n) => n.pulseStatus === "revisar").length;
            const trunkSkillMatches = selectedSkillId
              ? filteredTrunkNodes.filter((n) => n.verifiedSkillIds.includes(selectedSkillId)).length
              : 0;

            return (
              <details
                key={trunk.id}
                open={openTrunks[trunk.id]}
                onToggle={(e) => {
                  const isOpen = (e.currentTarget as HTMLDetailsElement).open;
                  setOpenTrunks((prev) =>
                    prev[trunk.id] === isOpen ? prev : { ...prev, [trunk.id]: isOpen }
                  );
                }}
                className="org-trunk-details surface overflow-hidden"
              >
                {/* SIN headings dentro de <summary> (guía accordion) */}
                <summary className="org-trunk-summary flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5 transition-colors hover:bg-base/70">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: trunk.accentHex }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-ink">{trunk.name}</span>
                  <span className="hidden text-xs text-muted md:inline">— {trunk.subtitle}</span>

                  <span className="ml-auto flex flex-wrap items-center gap-1.5">
                    {selectedSkillId && trunkSkillMatches > 0 && (
                      <span className="rounded-full border border-indigo/35 bg-indigo/10 px-2 py-0.5 font-hud text-[11px] font-semibold text-indigo">
                        {trunkSkillMatches} con habilidad
                      </span>
                    )}
                    {trunkHandoffs > 0 && (
                      <span className="rounded-full border border-danger/35 bg-danger/10 px-2 py-0.5 font-hud text-[11px] font-medium text-danger">
                        {trunkHandoffs} relevo &lt;50h
                      </span>
                    )}
                    {trunkReview > 0 && (
                      <span className="rounded-full border border-danger/30 bg-danger/10 px-2 py-0.5 font-hud text-[11px] font-medium text-danger">
                        {trunkReview} revisar
                      </span>
                    )}
                    <span className="rounded-full border border-border bg-base px-2 py-0.5 font-hud text-[11px] text-muted">
                      {trunkAreas.length} áreas · {filteredTrunkNodes.length} personas
                    </span>
                  </span>
                </summary>

                <div className="border-t border-border bg-base/45 p-4 sm:p-5">
                  {trunkAreas.length === 0 ? (
                    <EmptyState
                      compact
                      icon={<Users size={18} />}
                      title="Sin áreas visibles en este tronco"
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                      {trunkAreas.map((area) => {
                        const areaNodesAll = allNodes.filter((n) => n.areaId === area.id);
                        const areaNodes = areaNodesAll.filter(matchesNonSkillFilters);

                        // Si hay búsqueda o filtro de pulso activo y esta área no tiene coincidencias, se oculta suavemente
                        if (
                          (normalizedSearch || selectedPulse !== "all") &&
                          areaNodes.length === 0
                        ) {
                          return null;
                        }

                        const leaders = areaNodes.filter(
                          (n) => n.hierarchyRole === "leader" || n.hierarchyRole === "hr"
                        );
                        const managers = areaNodes.filter((n) => n.hierarchyRole === "manager");
                        const interns = areaNodes.filter((n) => n.hierarchyRole === "intern");
                        const openTasksCount = tasks.filter(
                          (t) => t.area_id === area.id && t.status !== "completado"
                        ).length;
                        const satCount = areaNodesAll.filter((n) => n.saturdayRecoveryActive).length;

                        return (
                          <article
                            key={area.id}
                            className="flex flex-col gap-3.5 rounded-xl border border-border bg-panel p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                          >
                            {/* Cabecera del Área */}
                            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/80 pb-3">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border"
                                  style={{ backgroundColor: `${area.color}14` }}
                                >
                                  <DynamicIcon icon={area.icon} color={area.color} size={17} />
                                </span>
                                <div className="min-w-0">
                                  <h3 className="truncate text-sm font-semibold text-ink">
                                    {area.name}
                                  </h3>
                                  <p className="text-[11px] text-muted">
                                    {areaNodesAll.length} integrante{areaNodesAll.length === 1 ? "" : "s"} ·{" "}
                                    {openTasksCount} tarea{openTasksCount === 1 ? "" : "s"} abierta{openTasksCount === 1 ? "" : "s"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {satCount > 0 && (
                                  <span className="rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 font-hud text-[10px] font-medium text-warning">
                                    {satCount} Sáb
                                  </span>
                                )}
                                {onOpenArea && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenArea(area.id)}
                                    className="btn btn-secondary btn-sm"
                                  >
                                    Abrir área <ArrowRight size={11} />
                                  </button>
                                )}
                              </div>
                            </div>

                            {area.id === "bienestar" && (
                              <div className="flex items-center gap-2 rounded-lg border border-done/25 bg-done/[0.06] px-2.5 py-1.5 text-[11px] text-done">
                                <Lock size={12} className="shrink-0" />
                                <span>Notas 1:1 confidenciales aisladas del seguimiento de productividad.</span>
                              </div>
                            )}

                            {/* Nivel Jerárquico 1: Líder del Área */}
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-hud font-semibold uppercase tracking-wider text-faint">
                                {area.id === "rrhh" || area.id === "bienestar"
                                  ? "Coordinación del área"
                                  : "Líder del área"}
                              </p>
                              {leaders.length > 0 ? (
                                <div className="space-y-2">
                                  {leaders.map((p) => renderPersonCard(p, "leader"))}
                                </div>
                              ) : (
                                <div className="rounded-lg border border-dashed border-border bg-base/50 px-3 py-2 text-[11px] text-faint">
                                  Sin líder exclusivo registrado · Supervisión directa de Dirección / Coordinación
                                </div>
                              )}
                            </div>

                            {/* Nivel Jerárquico 2: Gestores (cuando aplica, ej. Falabella) */}
                            {managers.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="text-[10px] font-hud font-semibold uppercase tracking-wider text-faint">
                                  Gestores operativos ({managers.length})
                                </p>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {managers.map((p) => renderPersonCard(p, "manager"))}
                                </div>
                              </div>
                            )}

                            {/* Nivel Jerárquico 3: Cuadrilla de Practicantes */}
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-hud font-semibold uppercase tracking-wider text-faint">
                                Cuadrilla de practicantes ({interns.length})
                              </p>
                              {interns.length > 0 ? (
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {interns.map((p) => renderPersonCard(p, "intern"))}
                                </div>
                              ) : (
                                <p className="text-[11px] text-faint">
                                  {areaNodesAll.length === 0
                                    ? "Área habilitada en catálogo (0 practicantes asignados actualmente)."
                                    : "Sin practicantes adicionales bajo este filtro."}
                                </p>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      {/* MODAL NATIVO <dialog>: FICHA 360° DEL FUNDADOR (6 PREGUNTAS DE CONTROL) */}
      <dialog
        ref={dialogRef}
        aria-labelledby={modalTitleId}
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => {
          if (dialogRef.current) dialogRef.current.returnValue = "";
          setActivePerson(null);
        }}
        onPointerDown={(e) => {
          if (!("closedBy" in HTMLDialogElement.prototype)) {
            pressedOutsideRef.current = isPointerOutsideDialog(e);
          }
        }}
        onPointerUp={(e) => {
          if (
            !("closedBy" in HTMLDialogElement.prototype) &&
            pressedOutsideRef.current &&
            isPointerOutsideDialog(e)
          ) {
            dialogRef.current?.close();
          }
          pressedOutsideRef.current = false;
        }}
        className="w-[min(46rem,94vw)] max-h-[90dvh] rounded-2xl border border-border bg-panel p-0 text-ink shadow-2xl"
      >
        {activePerson && (() => {
          const pulse = PULSE_META[activePerson.pulseStatus];
          const PulseIcon = pulse.icon;
          const q = activePerson.sixQuestions;
          const areaObj = areaById[activePerson.areaId];
          const pct = activePerson.hoursTarget > 0
            ? Math.min(100, Math.round((activePerson.hoursCompleted / activePerson.hoursTarget) * 100))
            : 0;

          return (
            <div className="flex max-h-[90dvh] flex-col">
              {/* Cabecera Modal (<h1 id={modalTitleId}> obligatorio en modal nativo) */}
              <div className="flex items-start justify-between gap-4 border-b border-border bg-base/60 px-5 py-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo/30 bg-indigo/10 text-sm font-bold text-indigo">
                    {activePerson.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 id={modalTitleId} className="text-base font-semibold text-ink">
                        {activePerson.name}
                      </h1>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${pulse.badgeCls}`}>
                        <PulseIcon size={11} /> {pulse.label}
                      </span>
                      {activePerson.handoffRisk && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-danger/35 bg-danger/10 px-2 py-0.5 font-hud text-[11px] font-semibold text-danger">
                          <AlertTriangle size={11} /> Relevo urgente ({activePerson.hoursRemaining}h)
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {activePerson.roleTitle} · {areaObj?.name || activePerson.areaId} · {activePerson.university}
                    </p>
                    <p className="mt-1 text-xs text-ink">{activePerson.pulseReason}</p>
                  </div>
                </div>

                <form method="dialog">
                  <button
                    type="submit"
                    value="close"
                    autoFocus
                    aria-label="Cerrar ficha 360"
                    className="btn btn-ghost btn-sm btn-icon"
                  >
                    <X size={16} />
                  </button>
                </form>
              </div>

              {/* Cuerpo desplazable: 6 preguntas del fundador + habilidades */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {activePerson.isConfidentialWellbeing && (
                  <div className="flex items-center gap-2 rounded-xl border border-done/30 bg-done/[0.08] px-3.5 py-2.5 text-xs text-done">
                    <Lock size={14} className="shrink-0" />
                    <span>
                      <strong>Confidencialidad Bienestar:</strong> solo se muestran indicadores
                      institucionales agregados. Ninguna nota personal 1:1 se mezcla con KPIs.
                    </span>
                  </div>
                )}

                <div>
                  <p className="mb-2.5 text-[11px] font-hud font-semibold uppercase tracking-wider text-faint">
                    Las 6 preguntas del fundador (trazabilidad sin vigilancia invasiva)
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* 1. Horas registradas vs aprobadas */}
                    <div className="rounded-xl border border-border bg-base/50 p-3.5 space-y-2">
                      <p className="text-[11px] font-semibold text-indigo">
                        1. Horas registradas vs aprobadas
                      </p>
                      <div className="flex items-baseline justify-between">
                        <span className="font-hud text-base font-semibold text-ink">
                          {q.hoursRegistered}h{" "}
                          <span className="text-xs font-normal text-muted">/ {q.hoursTarget}h</span>
                        </span>
                        <span className="font-hud text-xs text-muted">
                          Aprobadas: <strong className="text-done">{q.hoursApproved ?? "—"}h</strong>
                        </span>
                      </div>
                      <ProgressBar value={pct} tone={activePerson.handoffRisk ? "danger" : "indigo"} />
                      <p className="text-[11px] text-muted">
                        Fuente: <span className="text-ink">{q.hoursSource}</span>
                      </p>
                      {activePerson.saturdayDetail && (
                        <p className="inline-flex items-center gap-1 rounded border border-warning/30 bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning">
                          <CalendarClock size={11} /> {activePerson.saturdayDetail}
                        </p>
                      )}
                    </div>

                    {/* 2. Tareas asignadas vs entregadas */}
                    <div className="rounded-xl border border-border bg-base/50 p-3.5 space-y-2">
                      <p className="text-[11px] font-semibold text-indigo">
                        2. Tareas asignadas vs entregadas
                      </p>
                      <div className="flex items-baseline justify-between">
                        <span className="font-hud text-base font-semibold text-ink">
                          {q.deliveredCount}{" "}
                          <span className="text-xs font-normal text-muted">
                            / {Math.max(q.assignedCount, q.deliveredCount)} entregadas
                          </span>
                        </span>
                        <span className="font-hud text-xs font-medium text-done">
                          {q.firstPassApprovedPct}% 1ra revisión
                        </span>
                      </div>
                      <p className="text-[11px] text-muted">
                        Último entregable:{" "}
                        <span className="font-medium text-ink">{q.latestDeliverable}</span>
                      </p>
                    </div>

                    {/* 3. Evidencia en Drive */}
                    <div className="rounded-xl border border-border bg-base/50 p-3.5 space-y-2">
                      <p className="text-[11px] font-semibold text-indigo">
                        3. Evidencia comprobable en Drive
                      </p>
                      <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
                        <FolderOpen size={13} className="shrink-0 text-info" />
                        <span className="truncate">{q.driveFolderLabel}</span>
                      </p>
                      <a
                        href={q.driveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo hover:underline"
                      >
                        Abrir carpeta / planilla en Drive <ExternalLink size={11} />
                      </a>
                    </div>

                    {/* 4. Quién revisó y qué encontró */}
                    <div className="rounded-xl border border-border bg-base/50 p-3.5 space-y-1.5">
                      <p className="text-[11px] font-semibold text-indigo">
                        4. Quién revisó y qué encontró
                      </p>
                      <p className="text-xs font-medium text-ink">
                        {q.reviewerName}{" "}
                        <span className="font-hud text-[11px] font-normal text-faint">
                          · {q.lastReviewDate}
                        </span>
                      </p>
                      <p className="text-[11px] leading-relaxed text-muted">{q.lastReviewFinding}</p>
                    </div>

                    {/* 5. Resultado observado vs declarado (full width) */}
                    <div className="rounded-xl border border-border bg-base/50 p-3.5 space-y-2 sm:col-span-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold text-indigo">
                          5. Resultado observado en tienda / sistema vs declarado
                        </p>
                        <span className="rounded border border-border bg-panel px-2 py-0.5 font-hud text-[10px] text-muted">
                          Corte verificado: {q.storeCutDate}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="rounded-lg border border-done/25 bg-panel p-2.5">
                          <p className="text-[10px] font-hud font-semibold uppercase tracking-wider text-done">
                            Observado (hecho verificado)
                          </p>
                          <p className="mt-1 text-xs text-ink">{q.storeObservedSummary}</p>
                        </div>
                        <div className="rounded-lg border border-border bg-panel p-2.5">
                          <p className="text-[10px] font-hud font-semibold uppercase tracking-wider text-faint">
                            Declarado en hoja / tablero
                          </p>
                          <p className="mt-1 text-xs text-muted">{q.storeDeclaredSummary}</p>
                        </div>
                      </div>
                    </div>

                    {/* 6. Bloqueos abiertos y dueño */}
                    <div
                      className={`rounded-xl border p-3.5 sm:col-span-2 ${
                        q.openBlocker
                          ? "border-warning/35 bg-warning/[0.06]"
                          : "border-done/30 bg-done/[0.05]"
                      }`}
                    >
                      <p
                        className={`text-[11px] font-semibold ${
                          q.openBlocker ? "text-warning" : "text-done"
                        }`}
                      >
                        6. Bloqueos abiertos y responsable de destrabar
                      </p>
                      {q.openBlocker ? (
                        <div className="mt-1.5 space-y-1">
                          <p className="text-xs font-medium text-ink">{q.openBlocker}</p>
                          <p className="text-[11px] text-muted">
                            Dueño de resolver:{" "}
                            <strong className="font-semibold text-ink">
                              {q.blockerOwner || "Dirección / Líder"}
                            </strong>
                          </p>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-done">
                          Sin bloqueos externos abiertos en este corte.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Habilidades verificadas de la persona */}
                <div className="rounded-xl border border-border bg-panel p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-hud font-semibold uppercase tracking-wider text-faint">
                      Habilidades verificadas ({activePerson.verifiedSkillIds.length})
                    </p>
                    <span className="text-[11px] text-muted">
                      Toca una habilidad para filtrar el árbol
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activePerson.verifiedSkillIds.map((sid) => {
                      const rep = reportBySkillId[sid];
                      if (!rep) return null;
                      const isSingle = rep.riskLevel === "critico";
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => {
                            setSelectedSkillId(sid);
                            dialogRef.current?.close();
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                            isSingle
                              ? "border-danger/35 bg-danger/10 text-danger hover:bg-danger/15"
                              : "border-indigo/30 bg-indigo/[0.07] text-indigo hover:bg-indigo/15"
                          }`}
                        >
                          {isSingle && <ShieldAlert size={11} />}
                          <span>{rep.skill.label}</span>
                          <span className="font-hud text-[10px] opacity-80">
                            ({rep.holdersCount})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Footer Modal */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-base/60 px-5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  {activePerson.uid && (
                    <button
                      type="button"
                      onClick={() => handleImpersonate(activePerson)}
                      className="btn btn-primary btn-sm"
                    >
                      <UserCheck size={13} />
                      Probar vista como {activePerson.name.split(" ")[0]}
                    </button>
                  )}
                  {onOpenArea && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetArea = activePerson.areaId;
                        dialogRef.current?.close();
                        onOpenArea(targetArea);
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Abrir {areaObj?.name || "área"} <ArrowRight size={12} />
                    </button>
                  )}
                </div>

                <form method="dialog">
                  <button type="submit" value="close" className="btn btn-secondary btn-sm">
                    Cerrar
                  </button>
                </form>
              </div>
            </div>
          );
        })()}
      </dialog>
    </div>
  );
}
