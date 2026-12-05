export const SPRINT_CAPACITY = 20;
export const WEEK_CAPACITY = 30;
export const MAX_DAILY_PRIORITIES = 3;
export const MAX_EN_EJECUCION = 1;

export function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dayStr = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dayStr}`;
}

export function getCurrentWeekRange(): { start: string; end: string } {
  const days = getWeekDays(0);
  return { start: toLocalDateStr(days[0]), end: toLocalDateStr(days[6]) };
}

export function getWeekDays(weekOffset: number = 0): Date[] {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday + weekOffset * 7);
  monday.setHours(0, 0, 0, 0);

  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d);
  }
  return days;
}

export function formatTime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatWeekLabel(days: Date[]): string {
  if (days.length < 7) return "";
  const first = days[0];
  const last = days[6];
  const fmt = (d: Date, withYear = false) =>
    d.toLocaleDateString("es-ES", {
      day: "numeric",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
    });

  if (first.getFullYear() !== last.getFullYear()) {
    return `${fmt(first, true)} — ${fmt(last, true)}`;
  }
  return `${fmt(first)} — ${fmt(last, true)}`;
}

