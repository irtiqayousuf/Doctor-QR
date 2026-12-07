/**
 * Date and time helpers. The API sends 24-hour clinic times (API.md 2.2);
 * pages show 12-hour with am/pm, ranges joined by "to" (DESIGN 3.4).
 */

export const pad = (n: number) => String(n).padStart(2, "0");

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayIso(): string {
  return isoDate(new Date());
}

export function parseIso(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: string, n: number): string {
  const d = parseIso(date);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

/** 1 = Monday … 7 = Sunday (API.md 2.2) */
export function isoWeekday(date: string): number {
  const w = parseIso(date).getDay();
  return w === 0 ? 7 : w;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(m: number): string {
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

export function nowMinutes(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/** "13:10" → "1:10 pm" */
export function formatTime(t: string, withSuffix = true): string {
  const [h, m] = t.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)}${withSuffix ? (h < 12 ? " am" : " pm") : ""}`;
}

/** ISO moment → "HH:mm" in clinic time (the string already carries +05:30). */
export function momentToTime(iso: string): string {
  return iso.slice(11, 16);
}

/** Range parts: drop the first am/pm when both match, e.g. "11:30" / "11:50 am". */
export function formatRange(fromIso: string, toIso: string): { from: string; to: string } {
  const f = momentToTime(fromIso);
  const t = momentToTime(toIso);
  const same = timeToMinutes(f) < 720 === timeToMinutes(t) < 720;
  return { from: formatTime(f, !same), to: formatTime(t) };
}

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Today", "Tomorrow" or "Wed 4" (day tabs) */
export function dayTabLabel(date: string): string {
  const t = todayIso();
  if (date === t) return "Today";
  if (date === addDays(t, 1)) return "Tomorrow";
  const d = parseIso(date);
  return `${WD[d.getDay()]} ${d.getDate()}`;
}

/** "Tue 3 Dec" */
export function formatDate(date: string): string {
  const d = parseIso(date);
  return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`;
}

/** "Today", "Tomorrow" or "Tue 3 Dec" */
export function formatDateRelative(date: string): string {
  const t = todayIso();
  if (date === t) return "Today";
  if (date === addDays(t, 1)) return "Tomorrow";
  return formatDate(date);
}

/** "1 minute ago", "just now" */
export function agoLabel(fromMs: number, nowMs: number): string {
  const s = Math.max(0, Math.round((nowMs - fromMs) / 1000));
  if (s < 30) return "just now";
  const m = Math.round(s / 60);
  return m <= 1 ? "1 minute ago" : `${m} minutes ago`;
}
