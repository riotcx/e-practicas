import { useEffect, useState } from "react";
import { toLocalDateStr } from "../constants";

export type AttendanceStep = "entry" | "lunch_out" | "lunch_back" | "exit";

export interface AttendanceDayRecord {
  date: string; // YYYY-MM-DD
  uid: string;
  status: "sin_iniciar" | "en_curso" | "colacion" | "completa";
  entryAt: string | null; // HH:mm
  lunchOutAt: string | null;
  lunchBackAt: string | null;
  exitAt: string | null;
  workedHours: number;
  observation: string;
  completedTaskCount?: number;
  completedTaskTitles?: string[];
}

const STORAGE_KEY = "epracticas_attendance_v1";
const EVENT_NAME = "epracticas-attendance-changed";

function formatTimeHHMM(d = new Date()): string {
  return d.toLocaleTimeString("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function calcWorkedHours(record: AttendanceDayRecord): number {
  if (!record.entryAt || !record.exitAt) return 0;
  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };
  let mins = toMinutes(record.exitAt) - toMinutes(record.entryAt);
  if (record.lunchOutAt && record.lunchBackAt) {
    mins -= Math.max(0, toMinutes(record.lunchBackAt) - toMinutes(record.lunchOutAt));
  }
  return Math.max(0, Math.round((mins / 60) * 10) / 10);
}

function buildSeedHistory(uid: string): AttendanceDayRecord[] {
  const now = new Date();
  const daysBack = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    return toLocalDateStr(d);
  };
  return [
    {
      date: daysBack(3),
      uid,
      status: "completa",
      entryAt: "09:58",
      lunchOutAt: "14:00",
      lunchBackAt: "15:00",
      exitAt: "19:02",
      workedHours: 8,
      observation: "Carga de planillas Falabella y revisión de precios.",
      completedTaskCount: 3,
    },
    {
      date: daysBack(2),
      uid,
      status: "completa",
      entryAt: "10:01",
      lunchOutAt: "14:05",
      lunchBackAt: "15:03",
      exitAt: "19:00",
      workedHours: 8,
      observation: "Validación de SKUs activos y respaldo Drive.",
      completedTaskCount: 2,
    },
    {
      date: daysBack(1),
      uid,
      status: "completa",
      entryAt: "09:59",
      lunchOutAt: "14:00",
      lunchBackAt: "15:00",
      exitAt: "19:05",
      workedHours: 8.1,
      observation: "Sincronización semanal y cierre de pendientes.",
      completedTaskCount: 4,
    },
  ];
}

function readAllRecords(): Record<string, AttendanceDayRecord[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeAllRecords(all: Record<string, AttendanceDayRecord[]>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {}
}

export function getUserAttendanceHistory(uid: string): AttendanceDayRecord[] {
  if (!uid) return [];
  const all = readAllRecords();
  if (!all[uid]) {
    all[uid] = buildSeedHistory(uid);
    writeAllRecords(all);
  }
  return [...all[uid]].sort((a, b) => b.date.localeCompare(a.date));
}

export function getTodayAttendance(uid: string): AttendanceDayRecord {
  const today = toLocalDateStr(new Date());
  const history = getUserAttendanceHistory(uid);
  const existing = history.find((r) => r.date === today);
  if (existing) return existing;
  return {
    date: today,
    uid,
    status: "sin_iniciar",
    entryAt: null,
    lunchOutAt: null,
    lunchBackAt: null,
    exitAt: null,
    workedHours: 0,
    observation: "",
  };
}

export function markAttendanceStep(
  uid: string,
  step: AttendanceStep,
  options?: { observation?: string; completedTaskTitles?: string[] }
): AttendanceDayRecord {
  const all = readAllRecords();
  const list = all[uid] ? [...all[uid]] : buildSeedHistory(uid);
  const today = toLocalDateStr(new Date());
  const timeStr = formatTimeHHMM();

  let idx = list.findIndex((r) => r.date === today);
  let record: AttendanceDayRecord =
    idx >= 0
      ? { ...list[idx] }
      : {
          date: today,
          uid,
          status: "sin_iniciar",
          entryAt: null,
          lunchOutAt: null,
          lunchBackAt: null,
          exitAt: null,
          workedHours: 0,
          observation: "",
        };

  if (options?.observation !== undefined) {
    record.observation = options.observation.trim();
  }

  if (step === "entry") {
    record.entryAt = record.entryAt || timeStr;
    record.status = "en_curso";
  } else if (step === "lunch_out") {
    record.entryAt = record.entryAt || timeStr;
    record.lunchOutAt = timeStr;
    record.status = "colacion";
  } else if (step === "lunch_back") {
    record.lunchBackAt = timeStr;
    record.status = "en_curso";
  } else if (step === "exit") {
    record.entryAt = record.entryAt || timeStr;
    record.exitAt = timeStr;
    record.status = "completa";
    record.workedHours = calcWorkedHours(record);
    if (options?.completedTaskTitles) {
      record.completedTaskTitles = options.completedTaskTitles;
      record.completedTaskCount = options.completedTaskTitles.length;
    }
  }

  if (idx >= 0) {
    list[idx] = record;
  } else {
    list.unshift(record);
  }
  all[uid] = list;
  writeAllRecords(all);
  return record;
}

export function useAttendance(uid: string) {
  const [history, setHistory] = useState<AttendanceDayRecord[]>(() =>
    getUserAttendanceHistory(uid)
  );
  const [todayRecord, setTodayRecord] = useState<AttendanceDayRecord>(() =>
    getTodayAttendance(uid)
  );

  useEffect(() => {
    const sync = () => {
      setHistory(getUserAttendanceHistory(uid));
      setTodayRecord(getTodayAttendance(uid));
    };
    sync();
    window.addEventListener(EVENT_NAME, sync);
    return () => window.removeEventListener(EVENT_NAME, sync);
  }, [uid]);

  return {
    todayRecord,
    history,
    markStep: (
      step: AttendanceStep,
      options?: { observation?: string; completedTaskTitles?: string[] }
    ) => markAttendanceStep(uid, step, options),
  };
}
