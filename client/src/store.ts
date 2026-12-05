import { create } from "zustand";
import { createFirestoreGoal, updateFirestoreGoal, deleteFirestoreGoal } from "./services/goals";
import { updateFirestoreArea } from "./services/areas";
import { mergeAreasWithCustomConfig, setCustomAreaConfig } from "./services/customAreaIcons";
import { createFirestoreObjective, updateFirestoreObjective, deleteFirestoreObjective } from "./services/objectives";
import { createFirestoreProject, updateFirestoreProject, deleteFirestoreProject } from "./services/projects";
import { createFirestoreSprint, closeFirestoreSprint, type CloseSprintStats } from "./services/sprints";
import { createFirestoreTask, updateFirestoreTask, moveFirestoreTask, deleteFirestoreTask } from "./services/tasks";
import {
  updateAreaMember as updateLocalAreaMember,
  updateMemberSaturdayRecovery as updateLocalMemberSaturdayRecovery,
  updateMemberSchedule as updateLocalMemberSchedule,
  createAreaMember as createLocalAreaMember,
  deleteAreaMember as deleteLocalAreaMember,
} from "./services/areaMembers";
import type {
  Area,
  AreaMember,
  DayKey,
  DaySchedule,
  Goal,
  Objective,
  Project,
  SaturdayRecovery,
  Sprint,
  Task,
  TaskStatus,
} from "./types";
import { checkWipLimit } from "./utils/wipLimit";
import { checkActiveLimit } from "./utils/activeLimits";
import { localDateInTimeZone, pickCurrentSprint, sprintCoversDate } from "../../shared/planning-rules.mjs";

interface WorkOSState {
  areas: Area[];
  areaMembers: AreaMember[];
  sprint: Sprint | null;
  sprints: Sprint[];
  tasks: Task[];
  projects: Project[];
  goals: Goal[];
  objectives: Objective[];
  loading: boolean;
  error: string | null;
  activeAreaFilter: string | null;
  activeAreaId: string | null;

  loadAll: () => Promise<void>;

  addTask: (d: Partial<Task>) => Promise<void>;
  updateTask: (id: string, d: Partial<Task>) => Promise<void>;
  moveTask: (id: string, s: TaskStatus) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  setTasks: (tasks: Task[]) => void;

  setAreaFilter: (id: string | null) => void;
  setActiveArea: (id: string | null) => void;
  setAreas: (areas: Area[]) => void;
  updateArea: (id: string, updates: Partial<Area>) => Promise<void>;

  setAreaMembers: (members: AreaMember[]) => void;
  updateAreaMember: (id: string, updates: Partial<AreaMember>) => Promise<void>;
  updateMemberSaturdayRecovery: (id: string, recovery: SaturdayRecovery, pendingHours?: number) => Promise<void>;
  updateMemberSchedule: (id: string, schedule: Record<DayKey, DaySchedule>) => Promise<void>;
  createAreaMember: (data: Omit<AreaMember, "id"> & { id?: string }) => Promise<string>;
  deleteAreaMember: (id: string) => Promise<void>;

  addProject: (d: Partial<Project>) => Promise<void>;
  updateProject: (id: string, d: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  setProjects: (projects: Project[]) => void;

  setGoals: (goals: Goal[]) => void;
  addGoal: (d: Partial<Goal>) => Promise<void>;
  updateGoal: (id: string, d: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;

  setObjectives: (objectives: Objective[]) => void;
  addObjective: (d: Partial<Objective>) => Promise<void>;
  updateObjective: (id: string, d: Partial<Objective>) => Promise<void>;
  deleteObjective: (id: string) => Promise<void>;

  setSprints: (sprints: Sprint[]) => void;
  closeSprint: (id: string, stats?: CloseSprintStats) => Promise<void>;
  createSprint: (data: Partial<Sprint>) => Promise<Sprint>;
}

export const useWorkOS = create<WorkOSState>((set, get) => ({
  areas: [],
  areaMembers: [],
  sprint: null,
  sprints: [],
  tasks: [],
  projects: [],
  goals: [],
  objectives: [],
  loading: true,
  error: null,
  activeAreaFilter: null,
  activeAreaId: null,

  loadAll: async () => {
    set({ loading: false, error: null });
  },

  setTasks: (tasks) => set({ tasks }),
  addTask: async (d) => {
    if (d.status === "en_ejecucion") {
      const wip = checkWipLimit(d.status, get().tasks);
      if (!wip.allowed) {
        set({ error: wip.message });
        throw new Error(wip.message);
      }
    }
    const sprint = get().sprint;
    const dates = [d.start_date, d.due_date].filter(Boolean) as string[];
    const inherits = sprint && dates.every((x) => sprintCoversDate(sprint, x.slice(0, 10)));
    await createFirestoreTask({
      ...d,
      sprint_id: d.sprint_id !== undefined ? d.sprint_id : (inherits ? sprint.id : null),
    });
  },
  updateTask: async (id, d) => {
    if (d.status === "en_ejecucion") {
      const wip = checkWipLimit(d.status, get().tasks, id);
      if (!wip.allowed) {
        set({ error: wip.message });
        throw new Error(wip.message);
      }
    }
    await updateFirestoreTask(id, d);
  },
  moveTask: async (id, s) => {
    if (s === "en_ejecucion") {
      const wip = checkWipLimit(s, get().tasks, id);
      if (!wip.allowed) {
        set({ error: wip.message });
        throw new Error(wip.message);
      }
    }
    await moveFirestoreTask(id, s);
  },
  deleteTask: async (id) => {
    await deleteFirestoreTask(id);
  },

  setAreaFilter: (id) => set({ activeAreaFilter: id }),
  setActiveArea: (id) => set({ activeAreaId: id }),
  setAreas: (areas) => set({ areas: mergeAreasWithCustomConfig(areas) }),
  updateArea: async (id, updates) => {
    const existingArea = get().areas.find((a) => a.id === id);

    if (updates.icon !== undefined || updates.color !== undefined) {
      setCustomAreaConfig(
        id,
        { icon: updates.icon, color: updates.color },
        existingArea?.name,
        existingArea?.area_type
      );
    }

    set((state) => ({
      areas: state.areas.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    }));

    try {
      await updateFirestoreArea(id, updates);
    } catch (err) {
      console.warn("[LocalFirestore updateArea fallback]", err);
    }
  },

  setAreaMembers: (areaMembers) => set({ areaMembers }),
  updateAreaMember: async (id, updates) => {
    await updateLocalAreaMember(id, updates);
  },
  updateMemberSaturdayRecovery: async (id, recovery, pendingHours) => {
    await updateLocalMemberSaturdayRecovery(id, recovery, pendingHours);
  },
  updateMemberSchedule: async (id, schedule) => {
    await updateLocalMemberSchedule(id, schedule);
  },
  createAreaMember: async (data) => {
    return await createLocalAreaMember(data);
  },
  deleteAreaMember: async (id) => {
    await deleteLocalAreaMember(id);
  },

  setProjects: (projects) => set({ projects }),
  addProject: async (d) => { await createFirestoreProject(d); },
  updateProject: async (id, d) => { await updateFirestoreProject(id, d); },
  deleteProject: async (id) => { await deleteFirestoreProject(id); },

  setGoals: (goals) => set({ goals }),
  addGoal: async (d) => {
    const status = d.status || "activo";
    if (status === "activo") {
      const limit = checkActiveLimit(get().goals, status, null, 4, "metas activas");
      if (!limit.allowed) {
        set({ error: limit.message });
        throw new Error(limit.message);
      }
    }
    await createFirestoreGoal(d);
  },
  updateGoal: async (id, d) => {
    if (d.status === "activo") {
      const limit = checkActiveLimit(get().goals, d.status, id, 4, "metas activas");
      if (!limit.allowed) {
        set({ error: limit.message });
        throw new Error(limit.message);
      }
    }
    await updateFirestoreGoal(id, d);
  },
  deleteGoal: async (id) => { await deleteFirestoreGoal(id); },

  setObjectives: (objectives) => set({ objectives }),
  addObjective: async (d) => {
    const status = d.status || "activo";
    if (status === "activo") {
      const limit = checkActiveLimit(get().objectives, status, null, 4, "objetivos semanales activos");
      if (!limit.allowed) {
        set({ error: limit.message });
        throw new Error(limit.message);
      }
    }
    await createFirestoreObjective(d);
  },
  updateObjective: async (id, d) => {
    if (d.status === "activo") {
      const limit = checkActiveLimit(get().objectives, d.status, id, 4, "objetivos semanales activos");
      if (!limit.allowed) {
        set({ error: limit.message });
        throw new Error(limit.message);
      }
    }
    await updateFirestoreObjective(id, d);
  },
  deleteObjective: async (id) => { await deleteFirestoreObjective(id); },

  setSprints: (sprints) => {
    const active = pickCurrentSprint(sprints, localDateInTimeZone());
    set({ sprints, sprint: active });
  },
  closeSprint: async (id, stats) => {
    await closeFirestoreSprint(id, stats);
  },
  createSprint: async (data) => {
    return await createFirestoreSprint(data);
  },
}));
