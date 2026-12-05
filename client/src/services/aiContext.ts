import { collection, getDocs } from "../local/localFirestore";
import { db } from "../firebase";
import { USERS } from "../auth";
import type { Area, AreaMember, Task, Project, Goal, Objective, Sprint } from "../types";

export interface SystemContextSnapshot {
  timestamp: string;
  organization: {
    name: string;
    mode: string;
  };
  metricsSummary: {
    totalTasks: number;
    pendingTasks: number;
    completedTasks: number;
    p1TasksCount: number;
    activeProjects: number;
    activeGoals: number;
    activeObjectives: number;
    totalMembers: number;
    saturdayRecoveryCount: number;
  };
  saturdayRecoveries: Array<{
    name: string;
    area: string;
    date: string;
    start_time: string;
    end_time: string;
    hours: number;
    status: string;
    reason: string;
  }>;
  p1Tasks: Array<{
    id: string;
    title: string;
    area: string;
    status: string;
    priority: string;
    assignedTo: string;
    due?: string | null;
  }>;
  allTasksSample: Array<{
    id: string;
    title: string;
    area: string;
    status: string;
    priority: string;
    assignedTo: string;
  }>;
  areas: Array<{ id: string; name: string; type: string }>;
}

async function fetchCollectionSafe(collName: string): Promise<any[]> {
  try {
    const snap = await getDocs(collection(db, collName));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

export async function gatherAiContextSnapshot(store: {
  areas: Area[];
  areaMembers?: AreaMember[];
  tasks: Task[];
  projects: Project[];
  goals: Goal[];
  objectives?: Objective[];
  sprints?: Sprint[];
}): Promise<SystemContextSnapshot> {
  const { areas = [], areaMembers = [], tasks = [], projects = [], goals = [], objectives = [] } = store;

  const membersList: AreaMember[] =
    areaMembers.length > 0 ? areaMembers : ((await fetchCollectionSafe("area_members")) as AreaMember[]);

  const getAreaName = (areaId: string | null | undefined) => {
    if (!areaId) return "General";
    return areas.find((a) => a.id === areaId)?.name || "General";
  };

  const mapAssignee = (assignedTo: string | null | undefined) => {
    if (!assignedTo) return "Sin asignar";
    if (assignedTo === "ambos" || assignedTo === "equipo") return "Equipo";
    return (
      membersList.find((m) => m.uid === assignedTo)?.name ||
      USERS[assignedTo]?.name ||
      assignedTo
    );
  };

  const completed = tasks.filter((t) => t.status === "completado").length;
  const pending = tasks.filter((t) => t.status !== "completado").length;

  const p1Tasks = tasks
    .filter((t) => t.priority === "P1" && t.status !== "completado")
    .map((t) => ({
      id: t.id,
      title: t.title,
      area: getAreaName(t.area_id),
      status: t.status,
      priority: t.priority,
      assignedTo: mapAssignee(t.assigned_to),
      due: t.due_date,
    }));

  const saturdayRecoveries = membersList
    .filter((m) => m.saturday_recovery?.active)
    .map((m) => ({
      name: m.name,
      area: getAreaName(m.area_id),
      date: m.saturday_recovery.date,
      start_time: m.saturday_recovery.start_time,
      end_time: m.saturday_recovery.end_time,
      hours: m.saturday_recovery.hours,
      status: m.saturday_recovery.status,
      reason: m.saturday_recovery.reason,
    }));

  return {
    timestamp: new Date().toISOString(),
    organization: {
      name: "Sistema de Práctica",
      mode: "Local (Browser Storage)",
    },
    metricsSummary: {
      totalTasks: tasks.length,
      pendingTasks: pending,
      completedTasks: completed,
      p1TasksCount: p1Tasks.length,
      activeProjects: projects.filter((p) => p.status !== "completado" && p.status !== "archivado").length,
      activeGoals: goals.length,
      activeObjectives: objectives.length,
      totalMembers: membersList.length,
      saturdayRecoveryCount: saturdayRecoveries.length,
    },
    saturdayRecoveries,
    p1Tasks,
    allTasksSample: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      area: getAreaName(t.area_id),
      status: t.status,
      priority: t.priority,
      assignedTo: mapAssignee(t.assigned_to),
    })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, type: a.area_type })),
  };
}
