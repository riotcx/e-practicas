import { useState, type FormEvent } from "react";
import {
  Download,
  Trash2,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Smartphone,
  Laptop,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Palette,
  BookOpen,
  Compass,
  Share,
  PlusSquare,
  Copy,
  Check,
  Monitor,
} from "lucide-react";
import { reauthenticateWithCredential, EmailAuthProvider, updatePassword } from "../local/localAuth";
import { auth } from "../firebase";
import { usePWA } from "../services/pwa";
import { PWAInstallModal } from "../components/PWAInstallModal";
import { useWorkOS } from "../store";
import { AreaIconBadge } from "../components/AreaIconBadge";
import { DynamicIcon } from "../components/DynamicIcon";
import { IconPickerModal } from "../components/IconPickerModal";
import { SectionManualModal } from "../components/SectionManualModal";
import type { ManualSection } from "../data/areaManuals";
import { useCustomNavIcons, NAV_ITEMS_CATALOG, DEFAULT_NAV_ICONS } from "../services/customIcons";
import type { Area } from "../types";

type Theme = "dark" | "light";

const commandCenterManual: ManualSection = {
  id: "command-center-copilot",
  title: "Command Center Universal & Copilot IA (⌘K)",
  areaName: "Work OS",
  areaType: "company",
  icon: "⚡",
  color: "#FACC15",
  badge: "BÚSQUEDA < 5MS & INTELIGENCIA TOTAL",
  quote: "El tiempo perdido buscando información o esperando respuestas es un impuesto al crecimiento. La velocidad de navegación y la claridad estratégica deben ser instantáneas.",
  context: "El Command Center Híbrido unifica en una sola interfaz HUD ultra veloz el motor de búsqueda universal (< 5ms) en memoria con un Copilot IA ejecutivo conectado a todas las colecciones de Cloud Firestore y las 6 dimensiones del holding de Brandon y Nicolás.",
  whatItIs: [
    "Buscador Universal en memoria (< 5ms) con coincidencia difusa (fuzzy search) de tareas P1, proyectos, objetivos, manuales y áreas.",
    "Copilot IA Estratégico impulsado por Gemini 1.5 Flash y motor analítico contextual local.",
    "Conexión integral en tiempo real con todas las colecciones de Firestore (finanzas, CRM, oportunidades, tareas, contenidos, aprendizajes).",
    "Navegación 100% por teclado (⌘K / Ctrl+K, Tab, ↑, ↓, Enter, Esc).",
  ],
  benefits: [
    "Velocidad de ejecución radical: Encuentra cualquier tarea, objetivo o sección en menos de 5 milisegundos sin latencia de red.",
    "Claridad ejecutiva total: Consulta a la IA sobre cuellos de botella, balance financiero, estado de Titan o tareas de Brandon y Nicolás al instante.",
    "Cero fricción operativa: Sin necesidad de navegar manualmente entre menús complejos o buscar entre decenas de páginas.",
    "Arquitectura resiliente: Funciona con Gemini 1.5 Flash cuando hay API Key configurada y con motor analítico local gratuito cuando no la hay.",
  ],
  protocol: [
    { step: "Paso 1: Invocación Instantánea", action: "Presiona ⌘K (Mac) o Ctrl+K (Windows) desde cualquier pantalla o haz clic en el botón de búsqueda." },
    { step: "Paso 2: Búsqueda Rápida", action: "Escribe cualquier palabra clave para saltar directamente a tareas P1, proyectos o manuales operativos." },
    { step: "Paso 3: Consulta al Copilot", action: "Presiona Tab para cambiar a Copilot IA y haz preguntas estratégicas o usa los prompts rápidos (cuellos de botella, finanzas, Titan, etc.)." },
  ],
  goldenRule: "Nunca operes a ciegas: si tienes una duda sobre cuellos de botella, flujo de caja o prioridades, consulta al Command Center antes de iniciar el día.",
};

export function Settings() {
  const { areas, updateArea } = useWorkOS();
  const { icons: navIcons, setIcon: setNavIcon, resetIcons: resetNavIcons } = useCustomNavIcons();

  const [editingArea, setEditingArea] = useState<Area | null>(null);
  const [editingNavKey, setEditingNavKey] = useState<string | null>(null);
  const [showCommandCenterManual, setShowCommandCenterManual] = useState(false);

  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem("epracticas-theme-v2") as Theme) || "light";
  });
  const [message, setMessage] = useState("");

  // PWA & Estado de Instalación
  const {
    isStandalone,
    isIOS,
    isMac,
    isSafari,
    isMacSafari,
    isIOSSafari,
    hasNativePrompt,
    hasUpdate,
    showInstallGuide,
    guidePlatform,
    setShowInstallGuide,
    openSafariGuide,
    applyUpdate,
    installPrompt,
  } = usePWA();
  const [installing, setInstalling] = useState(false);
  const [safariTab, setSafariTab] = useState<"ios" | "mac">(() => (isMacSafari ? "mac" : "ios"));
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyUrl = async () => {
    try {
      const url = typeof window !== "undefined" ? window.location.href : "";
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {}
  };

  // Estado para cambio de contraseña
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);
  const [pwdError, setPwdError] = useState<string | null>(null);

  const handleThemeChange = (t: Theme) => {
    setTheme(t);
    localStorage.setItem("epracticas-theme-v2", t);
    localStorage.setItem("workos-theme", t);
    document.documentElement.classList.toggle("light", t === "light");
    document.documentElement.classList.toggle("dark", t === "dark");
  };

  const handleExport = async () => {
    try {
      const { areas, areaMembers, projects, goals, objectives, sprints, tasks } = useWorkOS.getState();
      const blob = new Blob([JSON.stringify({ source: "localStorage", areas, areaMembers, projects, goals, objectives, sprints, tasks, exportedAt: new Date().toISOString() }, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `practica-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage(`Backup exportado: ${tasks.length} tareas, ${areaMembers.length} integrantes y ${areas.length} áreas.`);
    } catch {
      setMessage("Error al exportar backup.");
    }
  };

  const handleReset = () => {
    if (confirm("Esto reinicia los datos locales de práctica en ESTE navegador y recarga la semilla inicial. ¿Continuar?")) {
      localStorage.removeItem("workos_practice_db_v2");
      localStorage.removeItem("workos_practice_db_v3");
      localStorage.removeItem("workos_practice_auth_session_v2");
      localStorage.removeItem("epracticas_attendance_v1");
      localStorage.removeItem("epracticas_user_permissions_v1");
      window.location.reload();
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    setPwdSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwdError("Por favor completa todos los campos de contraseña.");
      return;
    }

    if (newPassword.length < 6) {
      setPwdError("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwdError("La nueva contraseña y la confirmación no coinciden.");
      return;
    }

    if (newPassword === currentPassword) {
      setPwdError("La nueva contraseña debe ser diferente a la actual.");
      return;
    }

    const user = auth.currentUser;
    if (!user || !user.email) {
      setPwdError("No se encontró sesión de usuario activa.");
      return;
    }

    setPwdLoading(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      setPwdSuccess("¡Contraseña actualizada exitosamente!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      const code = err.code;
      if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setPwdError("La contraseña actual es incorrecta.");
      } else if (code === "auth/weak-password") {
        setPwdError("La nueva contraseña es demasiado débil (mínimo 6 caracteres).");
      } else if (code === "auth/requires-recent-login") {
        setPwdError("Por seguridad, debes cerrar sesión y volver a ingresar antes de cambiar tu contraseña.");
      } else {
        setPwdError(err.message || "Error al actualizar la contraseña.");
      }
    } finally {
      setPwdLoading(false);
    }
  };

  return (
    <div className="page max-w-4xl gap-8">
      {/* Header Corporativo */}
      <div>
        <h1 className="page-title flex items-center gap-2">
          Configuración del sistema
        </h1>
        <p className="mt-0.5 text-sm text-muted">
          Preferencias de interfaz, personalización de áreas, respaldo local y seguridad de cuenta.
        </p>
      </div>

      {/* Seguridad de la Cuenta */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck size={16} className="text-signal" />
          <h2 className="section-title">Seguridad de la cuenta</h2>
        </div>
        <div className="bg-panel border border-border rounded-lg p-5">
          <div className="mb-4 pb-4 border-b border-border flex items-center justify-between">
            <div>
              <p className="text-xs text-muted">Sesión iniciada como</p>
              <p className="text-sm font-medium text-ink font-hud mt-0.5">
                {auth.currentUser?.email || "No autenticado"}
              </p>
            </div>
            <span className="text-2xs font-hud bg-signal/10 border border-signal/30 text-signal px-2.5 py-1 rounded">
              Allowlist activa
            </span>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <h3 className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <KeyRound size={13} className="text-muted" />
              Cambiar Contraseña
            </h3>

            {pwdSuccess && (
              <div className="p-3 bg-done/10 border border-done/30 rounded-lg text-xs text-done font-medium">
                {pwdSuccess}
              </div>
            )}

            {pwdError && (
              <div className="p-3 bg-danger/10 border border-danger/30 rounded-lg text-xs text-danger font-medium">
                {pwdError}
              </div>
            )}

            <div>
              <label className="block text-2xs font-hud text-muted mb-1">
                Contraseña Actual
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Contraseña actual"
                  required
                  className="w-full bg-panelRaised border border-border focus:border-signal text-ink placeholder-faint text-sm pl-3 pr-9 py-2 rounded-lg outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  tabIndex={-1}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-muted p-1"
                >
                  {showCurrent ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-2xs font-hud text-muted mb-1">
                Nueva Contraseña
              </label>
              <div className="relative">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  required
                  className="w-full bg-panelRaised border border-border focus:border-signal text-ink placeholder-faint text-sm pl-3 pr-9 py-2 rounded-lg outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  tabIndex={-1}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-muted p-1"
                >
                  {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-2xs font-hud text-muted mb-1">
                Confirmar Nueva Contraseña
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  required
                  className="w-full bg-panelRaised border border-border focus:border-signal text-ink placeholder-faint text-sm pl-3 pr-9 py-2 rounded-lg outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  tabIndex={-1}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-faint hover:text-muted p-1"
                >
                  {showConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={pwdLoading}
              className="btn btn-primary btn-sm"
            >
              {pwdLoading ? "Actualizando..." : "Actualizar Contraseña"}
            </button>
          </form>
        </div>
      </section>

      {/* Aplicación Nativa & PWA */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Smartphone size={16} className="text-accent" />
          <h2 className="section-title">Aplicación nativa & PWA</h2>
        </div>
        <div className="bg-panel border border-border rounded-lg p-5">
          {isStandalone ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
                      Modo Nativo Activo
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    </h3>
                    <p className="text-xs text-emerald-400/80 mt-0.5">
                      Work OS está ejecutándose como aplicación independiente instalada en este dispositivo.
                    </p>
                  </div>
                </div>
                <span className="text-2xs font-hud bg-emerald-500/20 text-emerald-300 px-2 py-1 rounded font-semibold border border-emerald-500/30">
                  Standalone
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <div className="p-2.5 bg-panelRaised/60 rounded-md border border-border/40 text-xs">
                  <span className="text-ink font-medium flex items-center gap-1.5 mb-1">
                    <CheckCircle2 size={13} className="text-emerald-400" /> Pantalla Completa
                  </span>
                  <p className="text-2xs text-muted">Sin barra de direcciones del navegador ni distracciones.</p>
                </div>
                <div className="p-2.5 bg-panelRaised/60 rounded-md border border-border/40 text-xs">
                  <span className="text-ink font-medium flex items-center gap-1.5 mb-1">
                    <CheckCircle2 size={13} className="text-emerald-400" /> Acceso Directo
                  </span>
                  <p className="text-2xs text-muted">Icono en el Dock de Mac, barra de tareas o pantalla de inicio.</p>
                </div>
                <div className="p-2.5 bg-panelRaised/60 rounded-md border border-border/40 text-xs">
                  <span className="text-ink font-medium flex items-center gap-1.5 mb-1">
                    <CheckCircle2 size={13} className="text-emerald-400" /> Rendimiento & Caché
                  </span>
                  <p className="text-2xs text-muted">Carga instantánea y persistencia de sesión local optimizada.</p>
                </div>
              </div>

              {/* Botón informativo para instalar en otros dispositivos Apple con Safari */}
              <div className="p-3 bg-panelRaised/30 border border-borderSubtle/50 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <Compass size={16} className="text-cyan-400 shrink-0" />
                  <span className="text-muted">
                    ¿Quieres instalar Work OS también en tu <strong>iPhone, iPad o Mac</strong> usando <strong>Safari</strong>?
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openSafariGuide()}
                  className="shrink-0 px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 rounded-lg text-xs font-hud font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Compass size={13} />
                  <span>Ver Guía Safari</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Alerta inteligente de Safari detectado */}
              {isSafari && (
                <div className="bg-cyan-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 border border-cyan-500/35 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
                      <Compass size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-cyan-300 section-title">
                          Navegador safari detectado ({isMacSafari ? "macos" : "ios / ipados"})
                        </h4>
                        <span className="w-2 h-2 rounded-full bg-cyan-400" />
                      </div>
                      <p className="text-2xs text-cyan-100/80 mt-0.5">
                        Safari no usa diálogos emergentes genéricos. Requiere el menú nativo de Apple ({isMacSafari ? "Archivo > Añadir al Dock" : "Compartir > Agregar a pantalla de inicio"}).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openSafariGuide()}
                    className="shrink-0 px-3.5 py-1.5 bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-hud text-xs font-bold rounded-lg shadow-md transition-all cursor-pointer"
                  >
                    Instalar en Safari
                  </button>
                </div>
              )}

              {/* Banner de instalación principal con botones */}
              <div className="bg-accent/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-accent/25 rounded-xl">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-ink">
                      Instalar Work OS en tu Dispositivo
                    </h3>
                    <span className="text-2xs font-hud bg-accent/20 text-accent border border-accent/30 px-1.5 py-0.5 rounded font-bold">
                      PWA
                    </span>
                  </div>
                  <p className="text-xs text-muted max-w-md">
                    Convierte Work OS en aplicación de escritorio o móvil independiente sin marcos de navegador, con máxima velocidad y presencia en vivo.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {/* Botón dedicado de Safari */}
                  <button
                    type="button"
                    onClick={() => openSafariGuide()}
                    className="bg-cyan-600/30 flex items-center justify-center gap-2 px-3.5 py-2.5 border border-cyan-500/40 text-cyan-300 font-hud text-xs font-bold rounded-lg transition-all cursor-pointer"
                  >
                    <Compass size={15} />
                    <span>Instalar en Safari</span>
                  </button>

                  {/* Botón estándar PWA */}
                  <button
                    type="button"
                    onClick={async () => {
                      setInstalling(true);
                      try {
                        await installPrompt();
                      } finally {
                        setInstalling(false);
                      }
                    }}
                    disabled={installing}
                    className="btn btn-primary btn-sm text-slate-950 cursor-pointer"
                  >
                    <Download size={15} className="stroke-[2.5]" />
                    <span>{installing ? "Abriendo..." : "Instalar Aplicación"}</span>
                  </button>
                </div>
              </div>

              {/* CARD DEDICADO: INSTALADOR PWA SAFARI (APPLE iOS & macOS) */}
              <div className="p-4 sm:p-5 rounded-xl from-[#101726]/90 to-[#0a0e17]/90 border border-cyan-500/30 space-y-4 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-borderSubtle/60">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-400 shrink-0">
                      <Compass size={18} />
                    </div>
                    <div>
                      <h4 className="text-ink flex items-center gap-2 section-title">
                        <span>Instalador PWA Safari (Apple)</span>
                        <span className="text-2xs font-hud px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          Apple oficial
                        </span>
                      </h4>
                      <p className="text-2xs text-muted">
                        Guía de instalación paso a paso en iPhone, iPad y Mac sin App Store
                      </p>
                    </div>
                  </div>

                  {/* Selector de pestañas iOS vs Mac */}
                  <div className="flex items-center gap-1 p-1 bg-black/50 border border-borderSubtle/60 rounded-lg shrink-0">
                    <button
                      type="button"
                      onClick={() => setSafariTab("ios")}
                      className={`px-3 py-1 rounded text-xs font-hud font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        safariTab === "ios"
                          ? "bg-cyan-500/25 text-cyan-300 border border-cyan-500/50 shadow-sm"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      <Smartphone size={13} />
                      <span>iPhone / iPad</span>
                      {(isIOS || isSafari) && !isMacSafari && (
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSafariTab("mac")}
                      className={`px-3 py-1 rounded text-xs font-hud font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        safariTab === "mac"
                          ? "bg-emerald-500/25 text-emerald-300 border border-emerald-500/50 shadow-sm"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      <Laptop size={13} />
                      <span>Mac (macOS)</span>
                      {isMacSafari && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Contenido pestaña: iPhone / iPad */}
                {safariTab === "ios" ? (
                  <div className="space-y-3">
                    <p className="text-xs text-muted leading-relaxed">
                      En <strong>Safari para iOS / iPadOS</strong>, Apple permite agregar la aplicación a la pantalla de inicio directamente desde el menú Compartir:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="p-3 rounded-lg bg-panelRaised/60 border border-borderSubtle/60 text-xs space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center justify-center font-hud font-bold text-2xs shrink-0">
                            1
                          </span>
                          <span className="font-semibold text-ink flex items-center gap-1">
                            <Share size={13} className="text-cyan-400" /> Botón Compartir
                          </span>
                        </div>
                        <p className="text-2xs text-muted leading-relaxed">
                          En la barra inferior de Safari en tu iPhone (o superior en iPad), pulsa el icono de Compartir (un recuadro con flecha hacia arriba).
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-panelRaised/60 border border-borderSubtle/60 text-xs space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center justify-center font-hud font-bold text-2xs shrink-0">
                            2
                          </span>
                          <span className="font-semibold text-ink flex items-center gap-1">
                            <PlusSquare size={13} className="text-amber-400" /> Agregar a Inicio
                          </span>
                        </div>
                        <p className="text-2xs text-muted leading-relaxed">
                          Desplaza la lista de opciones hacia abajo y pulsa sobre <strong className="text-amber-300">"Agregar a pantalla de inicio"</strong>.
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-panelRaised/60 border border-borderSubtle/60 text-xs space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center justify-center font-hud font-bold text-2xs shrink-0">
                            3
                          </span>
                          <span className="font-semibold text-ink flex items-center gap-1">
                            <CheckCircle2 size={13} className="text-emerald-400" /> Confirmar
                          </span>
                        </div>
                        <p className="text-2xs text-muted leading-relaxed">
                          Toca <strong className="text-emerald-300">"Agregar"</strong> en la esquina superior derecha. ¡Listo! La app se ejecutará como nativa sin barras de web.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-muted leading-relaxed">
                      En <strong>macOS Sonoma (14+) y Sequoia (15+)</strong>, Safari te permite anclar Work OS directamente a tu Dock como app de escritorio independiente:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="p-3 rounded-lg bg-panelRaised/60 border border-borderSubtle/60 text-xs space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center justify-center font-hud font-bold text-2xs shrink-0">
                            1
                          </span>
                          <span className="font-semibold text-ink flex items-center gap-1">
                            <Laptop size={13} className="text-emerald-400" /> Archivo &gt; Añadir al Dock
                          </span>
                        </div>
                        <p className="text-2xs text-muted leading-relaxed">
                          Con Work OS abierto en Safari para Mac, ve a la barra de menús superior: haz clic en <strong>Archivo (File)</strong> y selecciona <strong className="text-emerald-300">"Añadir al Dock..."</strong>.
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-panelRaised/60 border border-borderSubtle/60 text-xs space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center justify-center font-hud font-bold text-2xs shrink-0">
                            2
                          </span>
                          <span className="font-semibold text-ink flex items-center gap-1">
                            <PlusSquare size={13} className="text-amber-400" /> Confirmar Nombre
                          </span>
                        </div>
                        <p className="text-2xs text-muted leading-relaxed">
                          Verifica el nombre "Work OS" con su icono oficial ⚔️ y haz clic en el botón azul <strong className="text-amber-300">"Añadir"</strong>.
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-panelRaised/60 border border-borderSubtle/60 text-xs space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center justify-center font-hud font-bold text-2xs shrink-0">
                            3
                          </span>
                          <span className="font-semibold text-ink flex items-center gap-1">
                            <Sparkles size={13} className="text-accent" /> App Autónoma
                          </span>
                        </div>
                        <p className="text-2xs text-muted leading-relaxed">
                          ¡Listo! Abre Work OS directamente desde tu Dock: se abrirá en su propia ventana dedicada sin barras de navegador y con persistencia total.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Acciones del Card de Safari */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-borderSubtle/50">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openSafariGuide(safariTab)}
                      className="px-3.5 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-lg text-xs font-hud font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Compass size={14} />
                      <span>Abrir Guía Visual Completa</span>
                    </button>

                    {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.share({
                              title: "Work OS",
                              text: "Acceso al ecosistema Work OS",
                              url: window.location.href,
                            });
                          } catch {}
                        }}
                        className="btn btn-secondary btn-sm cursor-pointer"
                      >
                        <Share size={13} />
                        <span>Menú Compartir de iOS</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className={`px-3 py-1.5 rounded-lg text-xs font-hud font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      copiedUrl
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : "bg-panelRaised hover:bg-panel border border-borderSubtle text-muted hover:text-ink"
                    }`}
                  >
                    {copiedUrl ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedUrl ? "¡Enlace copiado!" : "Copiar enlace para abrir en Safari"}</span>
                  </button>
                </div>
              </div>

              {/* Grid de beneficios PWA */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <div className="p-2.5 bg-panelRaised/40 rounded-md border border-border/40 text-xs">
                  <span className="text-ink font-medium flex items-center gap-1.5 mb-1">
                    <Laptop size={13} className="text-accent" /> Escritorio (Mac / Win)
                  </span>
                  <p className="text-2xs text-muted">Ventana autónoma sin pestañas ni barras de búsqueda.</p>
                </div>
                <div className="p-2.5 bg-panelRaised/40 rounded-md border border-border/40 text-xs">
                  <span className="text-ink font-medium flex items-center gap-1.5 mb-1">
                    <Smartphone size={13} className="text-accent" /> Móvil (iOS / Android)
                  </span>
                  <p className="text-2xs text-muted">Acceso directo desde tu pantalla de inicio como una app real.</p>
                </div>
                <div className="p-2.5 bg-panelRaised/40 rounded-md border border-border/40 text-xs">
                  <span className="text-ink font-medium flex items-center gap-1.5 mb-1">
                    <Sparkles size={13} className="text-accent" /> Presencia en Vivo
                  </span>
                  <p className="text-2xs text-muted">Sincronización en tiempo real y persistencia local.</p>
                </div>
              </div>
            </div>
          )}

          {/* Actualización de versión pendiente */}
          {hasUpdate && (
            <div className="mt-4 p-3 bg-signal/10 border border-signal/30 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw size={15} className="text-signal animate-spin" />
                <span className="text-xs text-ink font-medium">Nueva actualización de Work OS disponible</span>
              </div>
              <button
                onClick={applyUpdate}
                className="btn btn-primary btn-sm"
              >
                Actualizar ahora
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Personalización de Iconos & Áreas */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Palette size={16} className="text-signal" />
            <h2 className="section-title">
              Personalización de iconos & áreas
            </h2>
          </div>
          <span className="text-2xs font-hud bg-signal/10 border border-signal/30 text-signal px-2 py-0.5 rounded font-semibold">
            100% Personalizable
          </span>
        </div>

        <div className="bg-panel border border-border rounded-xl p-5 space-y-6">
          {/* Sub-bloque 1: Áreas de Trabajo */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-xs font-semibold text-ink">Áreas de Trabajo</h3>
                <p className="text-2xs text-muted mt-0.5">
                  Haz clic en el icono o en "Personalizar" para cambiar el icono (vectorial o emoji) y el color distintivo de cada área.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {areas.map((area) => {
                const isFinancial =
                  area.area_type === "financial" ||
                  area.name.toLowerCase().includes("ingreso") ||
                  area.name.toLowerCase().includes("finanza");
                const displayName = isFinancial ? "Finanzas" : area.name;
                const displayType = isFinancial ? "ADMINISTRACIÓN" : area.area_type;

                return (
                  <div
                    key={area.id}
                    className="p-3.5 rounded-xl border border-border/70 bg-panelRaised/30 flex items-center justify-between gap-3 hover:border-borderLight transition-all group"
                    style={{ borderLeftWidth: 3, borderLeftColor: area.color || "var(--color-signal)" }}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <AreaIconBadge area={area} size={22} badgeSize="md" />
                      <div className="truncate">
                        <span className="text-xs font-semibold text-ink block truncate">
                          {displayName}
                        </span>
                        <span className="text-2xs font-hud text-faint font-hud">
                          {displayType}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingArea(area)}
                      className="px-2.5 py-1 text-xs font-hud rounded-md bg-panel border border-border/80 text-muted hover:text-ink hover:border-signal/50 transition-colors shrink-0"
                    >
                      Personalizar
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-border/60" />

          {/* Sub-bloque 2: Iconos de Navegación del Sistema */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-xs font-semibold text-ink">Iconos de Navegación del Sistema</h3>
                <p className="text-2xs text-muted mt-0.5">
                  Personaliza los iconos vectoriales o emojis de las vistas y secciones de la barra lateral.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetNavIcons();
                  setMessage("Iconos de navegación restablecidos a valores por defecto.");
                  setTimeout(() => setMessage(""), 3000);
                }}
                className="text-2xs font-hud text-faint hover:text-signal transition-colors flex items-center gap-1"
                title="Restablecer todos los iconos de navegación a los predeterminados"
              >
                <RotateCcw size={11} />
                <span>Restablecer</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {NAV_ITEMS_CATALOG.map((item) => {
                const current = navIcons[item.id] || item.defaultIcon;
                return (
                  <div
                    key={item.id}
                    onClick={() => setEditingNavKey(item.id)}
                    className="p-2.5 rounded-xl border border-border/60 bg-panelRaised/20 flex items-center justify-between gap-2 hover:border-signal/40 hover:bg-panelRaised/50 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <div className="w-7 h-7 rounded-lg bg-panel border border-border flex items-center justify-center text-signal shrink-0 transition-transform">
                        <DynamicIcon icon={current} size={15} />
                      </div>
                      <div className="truncate">
                        <span className="text-xs font-medium text-ink block truncate">
                          {item.label}
                        </span>
                        <span className="text-2xs font-hud text-faint font-hud">
                          {current}
                        </span>
                      </div>
                    </div>
                    <span className="text-2xs font-hud text-faint group-hover:text-signal transition-colors">
                      Cambiar
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal de personalización de área */}
        {editingArea && (
          <IconPickerModal
            isOpen={true}
            onClose={() => setEditingArea(null)}
            onSelect={async (newIcon, newColor) => {
              await updateArea(editingArea.id, { icon: newIcon, color: newColor });
              setMessage(`¡Icono y color de "${editingArea.name}" actualizados!`);
              setTimeout(() => setMessage(""), 3000);
            }}
            currentIcon={editingArea.icon}
            currentColor={editingArea.color}
            title={`Personalizar Área: ${editingArea.name}`}
            subtitle={`Elige el icono vectorial o emoji y color distintivo para ${editingArea.name}. Se sincronizará en toda la aplicación.`}
          />
        )}

        {/* Modal de personalización de navegación */}
        {editingNavKey && (
          <IconPickerModal
            isOpen={true}
            onClose={() => setEditingNavKey(null)}
            onSelect={(newIcon) => {
              setNavIcon(editingNavKey, newIcon);
              const item = NAV_ITEMS_CATALOG.find((n) => n.id === editingNavKey);
              setMessage(`¡Icono de navegación "${item?.label || editingNavKey}" actualizado a ${newIcon}!`);
              setTimeout(() => setMessage(""), 3000);
            }}
            currentIcon={navIcons[editingNavKey] || DEFAULT_NAV_ICONS[editingNavKey]}
            currentColor="#6366F1"
            title="Personalizar Icono de Navegación"
            subtitle="Elige el icono vectorial o emoji que representará a esta sección en la barra lateral."
          />
        )}
      </section>

      {/* Appearance */}
      <section>
        <h2 className="text-faint mb-3 section-title">Appearance</h2>
        <div className="bg-panel border border-border rounded-lg p-4">
          <div className="flex items-center gap-3">
            {(["dark", "light"] as Theme[]).map((t) => (
              <button
                key={t}
                onClick={() => handleThemeChange(t)}
                className={`px-4 py-2 rounded-md text-sm border transition-colors capitalize ${
                  theme === t
                    ? "border-signal/40 bg-signal/10 text-signal"
                    : "border-border text-muted hover:text-ink hover:border-borderLight"
                }`}
              >
                {t === "dark" ? "Dark" : "Light"}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Data */}
      <section>
        <h2 className="text-faint mb-3 section-title">Data</h2>
        <div className="bg-panel border border-border rounded-lg p-4">
          <p className="text-sm text-muted mb-4">
            Los datos de práctica se guardan localmente en tu navegador (localStorage). Exporta un backup cuando quieras o reinicia la semilla inicial.
          </p>
          <div className="flex gap-3">
            <button
              onClick={handleExport}
              className="btn btn-secondary"
            >
              <Download size={14} />
              Exportar backup
            </button>
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md border border-danger/30 text-faint hover:text-danger hover:border-danger/50 transition-colors"
            >
              <Trash2 size={14} />
              Resetear datos
            </button>
          </div>
        </div>
      </section>

      {/* About */}
      <section>
        <h2 className="text-faint mb-3 section-title">About</h2>
        <div className="bg-panel border border-border rounded-lg p-4">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Versión</span>
              <span className="text-ink font-hud">v0.1.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Arquitectura</span>
              <span className="text-ink">Práctica Local (Browser Storage)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Stack</span>
              <span className="text-ink">React + TypeScript + Vite</span>
            </div>
          </div>
        </div>
      </section>

      {/* Keyboard Shortcuts */}
      <section>
        <h2 className="text-faint mb-3 section-title">Keyboard shortcuts</h2>
        <div className="bg-panel border border-border rounded-lg p-4">
          <div className="space-y-2.5 text-sm">
            {[
              { key: "⌘ K", desc: "Command Center & Copilot IA", isHighlight: true },
              { key: "N", desc: "Quick add (próximamente)" },
              { key: "F", desc: "Focus mode (próximamente)" },
              { key: "H", desc: "Ir a Inicio" },
              { key: "T", desc: "Ir a Hoy" },
              { key: "K", desc: "Ir a Kanban" },
            ].map((sc) => {
              if (sc.isHighlight) {
                return (
                  <div
                    key={sc.key}
                    onClick={() => setShowCommandCenterManual(true)}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-indigo/10 border border-indigo/35 hover:bg-indigo/15 hover:border-indigo/50 transition-all cursor-pointer group"
                    title="Haz clic para ver el manual explicativo y los beneficios"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-indigo shrink-0" />
                      <span className="text-ink font-hud font-semibold text-xs sm:text-sm transition-colors truncate">
                        {sc.desc}
                      </span>
                      <span className="text-2xs font-hud px-2 py-0.5 rounded-full bg-indigo/15 border border-indigo/35 text-indigo flex items-center gap-1 shrink-0 font-semibold transition-colors">
                        <BookOpen size={11} /> MANUAL
                      </span>
                    </div>
                    <kbd className="text-xs font-hud font-semibold text-indigo bg-indigo/15 border border-indigo/35 rounded-lg px-2.5 py-1 shrink-0 transition-transform">
                      {sc.key}
                    </kbd>
                  </div>
                );
              }

              return (
                <div key={sc.key} className="flex justify-between items-center px-1">
                  <span className="text-muted">{sc.desc}</span>
                  <kbd className="text-xs font-hud text-faint bg-panelRaised border border-border rounded px-2 py-0.5">
                    {sc.key}
                  </kbd>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {message && (
        <div className="mt-4 text-sm text-signal font-hud bg-signal/5 border border-signal/20 rounded-md px-3 py-2">
          {message}
        </div>
      )}

      {/* Modal explicativo del Command Center & Copilot IA */}
      <SectionManualModal
        manual={commandCenterManual}
        isOpen={showCommandCenterManual}
        onClose={() => setShowCommandCenterManual(false)}
      />

      {/* Modal Guía PWA con soporte completo para Safari iOS, Mac y Chrome */}
      <PWAInstallModal
        isOpen={showInstallGuide}
        onClose={() => setShowInstallGuide(false)}
        isIOS={isIOS}
        isSafari={isSafari}
        isMacSafari={isMacSafari}
        guidePlatform={guidePlatform}
        hasNativePrompt={hasNativePrompt}
        onInstall={installPrompt}
      />
    </div>
  );
}
