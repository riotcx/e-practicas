import { useEffect, useRef, useState } from "react";
import { useWorkOS } from "./store";
import { Sidebar } from "./components/Sidebar";
import { MobileNav } from "./components/MobileNav";
import { BrandMark } from "./components/BrandMark";
import { Home } from "./pages/Home";
import { Today } from "./pages/Today";
import { Kanban } from "./pages/Kanban";
import { Projects } from "./pages/Projects";
import { Tasks } from "./pages/Tasks";
import { Goals } from "./pages/Goals";
import { Settings } from "./pages/Settings";
import { AreaDetail } from "./pages/AreaDetail";
import { AreaCatalog } from "./pages/AreaCatalog";
import { AdminUsers } from "./pages/AdminUsers";
import { OrgSkillTree } from "./pages/OrgSkillTree";
import { Sprint } from "./pages/Sprint";
import { Analytics } from "./pages/Analytics";
import { Review } from "./pages/Review";
import { Week } from "./pages/Week";

import { onAuthStateChanged, type User, signOut } from "./local/localAuth";
import { auth } from "./firebase";
import { getUserByUid, isEmailAllowed, PERMISSIONS_EVENT, ROLE_META } from "./auth";
import { Login } from "./components/Login";
import { subscribeGoals } from "./services/goals";
import { subscribeObjectives } from "./services/objectives";
import { subscribeAreas } from "./services/areas";
import { subscribeAreaMembers } from "./services/areaMembers";
import { subscribeProjects } from "./services/projects";
import { subscribeSprints } from "./services/sprints";
import { subscribeTasks } from "./services/tasks";
import { usePWA } from "./services/pwa";
import { PWAInstallModal } from "./components/PWAInstallModal";
import { PWAUpdateToast } from "./components/PWAUpdateToast";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { Search } from "lucide-react";
import { useModalKeyboard, useResponsiveTables } from "./components/ui";
import { CommandCenterModal } from "./components/CommandCenterModal";
import { SectionManualModal } from "./components/SectionManualModal";
import { DeployChangelogModal } from "./components/DeployChangelogModal";
import type { ManualSection } from "./data/areaManuals";

export type View =
  | "home"
  | "today"
  | "kanban"
  | "projects"
  | "tasks"
  | "catalog"
  | "org_tree"
  | "admin_users"
  | "goals"
  | "settings"
  | "area"
  | "sprint"
  | "analytics"
  | "review"
  | "week";

const VIEW_TITLES: Record<View, string> = {
  home: "Mi Jornada",
  today: "Hoy",
  kanban: "Kanban",
  projects: "Proyectos",
  tasks: "Tareas",
  catalog: "Catálogo de Áreas",
  org_tree: "Árbol de Habilidades",
  admin_users: "Accesos y Usuarios",
  goals: "Objetivos",
  settings: "Configuración",
  area: "Área",
  sprint: "Sprint",
  analytics: "Indicadores",
  review: "Bitácora Semanal",
  week: "Semana",
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [commandCenterOpen, setCommandCenterOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [selectedManual, setSelectedManual] = useState<ManualSection | null>(null);
  const [, setPermTick] = useState(0);

  const {
    loadAll,
    areas,
    activeAreaId,
    setActiveArea,
    setGoals,
    setAreas,
    setAreaMembers,
    setProjects,
    setSprints,
    setTasks,
    setObjectives,
  } = useWorkOS();
  const [view, setView] = useState<View>("home");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [titleInHeader, setTitleInHeader] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  useModalKeyboard();
  useResponsiveTables();

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("epracticas-theme-v2") || "light";
      localStorage.setItem("epracticas-theme-v2", savedTheme);
      localStorage.setItem("workos-theme", savedTheme);
      document.documentElement.classList.toggle("light", savedTheme !== "dark");
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    } catch {}
  }, []);

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
    setTitleInHeader(false);
  }, [view, activeAreaId]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [sidebarOpen]);

  const {
    isIOS,
    isSafari,
    isMacSafari,
    isOnline,
    hasUpdate,
    showInstallGuide,
    guidePlatform,
    setShowInstallGuide,
    hasNativePrompt,
    installPrompt,
    applyUpdate,
  } = usePWA();

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const requestedView = params.get("view");
      if (
        requestedView &&
        [
          "home",
          "today",
          "kanban",
          "projects",
          "tasks",
          "catalog",
          "org_tree",
          "admin_users",
          "goals",
          "settings",
          "sprint",
          "analytics",
          "review",
          "week",
        ].includes(requestedView)
      ) {
        setView(requestedView as View);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const onPermChange = () => setPermTick((n) => n + 1);
    window.addEventListener(PERMISSIONS_EVENT, onPermChange);
    return () => window.removeEventListener(PERMISSIONS_EVENT, onPermChange);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandCenterOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        if (isEmailAllowed(user.email)) {
          setCurrentUser(user);
        } else {
          await signOut(auth);
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadAll().catch(() => {});
    }
  }, [currentUser, loadAll]);

  useEffect(() => {
    if (!currentUser) {
      setGoals([]);
      return;
    }
    return subscribeGoals(setGoals, (err) => console.error("Error subscribing to goals:", err));
  }, [currentUser, setGoals]);

  useEffect(() => {
    if (!currentUser) {
      setObjectives([]);
      return;
    }
    return subscribeObjectives(setObjectives, (err) => console.error("Error subscribing to objectives:", err));
  }, [currentUser, setObjectives]);

  useEffect(() => {
    if (!currentUser) {
      setAreas([]);
      return;
    }
    return subscribeAreas(setAreas, (err) => console.error("Error subscribing to areas:", err));
  }, [currentUser, setAreas]);

  useEffect(() => {
    if (!currentUser) {
      setAreaMembers([]);
      return;
    }
    return subscribeAreaMembers(setAreaMembers, (err) => console.error("Error subscribing to areaMembers:", err));
  }, [currentUser, setAreaMembers]);

  useEffect(() => {
    if (!currentUser) {
      setProjects([]);
      return;
    }
    return subscribeProjects(setProjects, (err) => console.error("Error subscribing to projects:", err));
  }, [currentUser, setProjects]);

  useEffect(() => {
    if (!currentUser) {
      setSprints([]);
      return;
    }
    return subscribeSprints(setSprints, (err) => console.error("Error subscribing to sprints:", err));
  }, [currentUser, setSprints]);

  useEffect(() => {
    if (!currentUser) {
      setTasks([]);
      return;
    }
    return subscribeTasks(setTasks, (err) => console.error("Error subscribing to tasks:", err));
  }, [currentUser, setTasks]);

  if (authLoading) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-base" role="status" aria-label="Cargando e-prácticas">
        <BrandMark compact showTagline={false} />
      </div>
    );
  }

  if (!currentUser) {
    return <Login />;
  }

  const currentProfile = getUserByUid(currentUser.uid);
  const currentTitle =
    view === "area"
      ? areas.find((a) => a.id === activeAreaId)?.name || VIEW_TITLES.area
      : view === "home" && currentProfile?.role === "admin"
      ? "Torre de Control"
      : VIEW_TITLES[view];

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-base">
      <div
        data-no-modal
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity md:hidden ${sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setSidebarOpen(false)}
      />
      <div className={`fixed bottom-0 left-0 top-0 z-50 transition-[transform,visibility] duration-200 md:relative md:z-auto md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full max-md:invisible"}`}>
        <Sidebar
          view={view}
          onNavigate={(v) => { setView(v); setSidebarOpen(false); }}
          onClose={() => setSidebarOpen(false)}
          currentUserId={currentUser.uid}
          onOpenCommandCenter={() => { setSidebarOpen(false); setCommandCenterOpen(true); }}
          onOpenChangelog={() => { setSidebarOpen(false); setChangelogOpen(true); }}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar minimalista escritorio (estilo e-prácticas) */}
        <header className="hidden h-14 shrink-0 items-center justify-between border-b border-border/70 bg-base px-6 lg:px-8 md:flex">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-sm font-semibold tracking-tight text-ink truncate">
              {currentTitle}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {currentProfile && (
              <div className="flex items-center gap-2 rounded-full border border-border bg-panel py-1 pl-1.5 pr-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo/20 text-[11px] font-semibold text-indigo">
                  {currentProfile.badgeLabel}
                </span>
                <span className="text-xs font-medium text-ink">{currentProfile.name}</span>
                <span className={`rounded border px-1.5 py-0.5 text-[10px] font-hud ${ROLE_META[currentProfile.role].colorClass}`}>
                  {currentProfile.roleLabel}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Header móvil */}
        <header className="box-content flex h-12 shrink-0 items-center gap-2 border-b border-border bg-rail pl-4 pr-2 pt-[env(safe-area-inset-top)] md:hidden">
          <button onClick={() => { setView("home"); setActiveArea(null); }} aria-label="Ir a inicio" className="mr-auto flex min-w-0 items-center gap-2 rounded text-sm font-semibold text-ink">
            <BrandMark compact showTagline={false} />
            <span className="truncate">
              {titleInHeader ? currentTitle : "e-prácticas"}
            </span>
          </button>
          <button
            onClick={() => setCommandCenterOpen(true)}
            aria-label="Buscar"
            className="btn btn-ghost btn-icon"
          >
            <Search size={18} />
          </button>
        </header>

        <main
          ref={mainRef}
          onScroll={(e) => setTitleInHeader(e.currentTarget.scrollTop > 56)}
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0"
        >
          {view === "home" && (
            <Home
              onNavigate={setView}
              onOpenArea={(areaId) => {
                setActiveArea(areaId);
                setView("area");
              }}
            />
          )}
          {view === "today" && <Today onNavigate={setView} />}
          {view === "kanban" && <Kanban />}
          {view === "projects" && <Projects />}
          {view === "tasks" && <Tasks />}
          {view === "catalog" && (
            <AreaCatalog
              onOpenArea={(areaId) => {
                setActiveArea(areaId);
                setView("area");
              }}
            />
          )}
          {view === "org_tree" && (
            <OrgSkillTree
              onNavigate={setView}
              onOpenArea={(areaId) => {
                setActiveArea(areaId);
                setView("area");
              }}
            />
          )}
          {view === "admin_users" && <AdminUsers />}
          {view === "goals" && <Goals />}
          {view === "settings" && <Settings />}
          {view === "sprint" && <Sprint onNavigate={setView} />}
          {view === "week" && <Week />}
          {view === "analytics" && <Analytics />}
          {view === "review" && <Review />}
          {view === "area" && activeAreaId && (
            <AreaDetail
              areaId={activeAreaId}
              onNavigateToCatalog={() => {
                setActiveArea(null);
                setView("catalog");
              }}
              onNavigateToTasks={() => setView("tasks")}
            />
          )}
        </main>
      </div>

      <MobileNav view={view} onNavigate={setView} onOpenMenu={() => setSidebarOpen(true)} />

      <OfflineIndicator isOnline={isOnline} />

      <PWAUpdateToast hasUpdate={hasUpdate} onUpdate={applyUpdate} />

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

      <CommandCenterModal
        isOpen={commandCenterOpen}
        onClose={() => setCommandCenterOpen(false)}
        onNavigate={(v) => {
          setView(v);
          setActiveArea(null);
        }}
        onNavigateArea={(areaId) => {
          setActiveArea(areaId);
          setView("area");
        }}
        onOpenManual={(manual) => setSelectedManual(manual)}
      />

      {selectedManual && (
        <SectionManualModal
          manual={selectedManual}
          isOpen={true}
          onClose={() => setSelectedManual(null)}
        />
      )}

      <DeployChangelogModal
        isOpen={changelogOpen}
        onClose={() => setChangelogOpen(false)}
      />
    </div>
  );
}
