// "MONDAY" -> "Monday"
export function formatDay(day) {
  return day[0] + day.slice(1).toLowerCase();
}

// "16:00:00" saha "18:00:00" -> "16:00 – 18:00"
export function formatTimeRange(c) {
  return `${c.startTime.slice(0, 5)} – ${c.endTime.slice(0, 5)}`;
}

// 5000 -> "LKR 5,000"
export function formatLKR(amount) {
  return `LKR ${amount.toLocaleString()}`;
}

// 2411724 -> "2.3 MB", 51200 -> "50 KB"
export function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// "Kasun Perera" -> "KP"
export function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

export const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

// Ada dawasa "MONDAY" widiyata (local time)
export function todayDay() {
  return DAYS[(new Date().getDay() + 6) % 7];
}

// Class eka kiyak welawa da (minutes)
export function classMinutes(c) {
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return Math.max(0, toMin(c.endTime) - toMin(c.startTime));
}

// 270 -> "4h 30m", 120 -> "2h"
export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

// Classes sathiye dawasa saha patan ganna welawa anuwa piliwelata
export function sortBySchedule(classes) {
  return [...classes].sort((a, b) =>
    DAYS.indexOf(a.dayOfWeek) - DAYS.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime));
}

// "2026-10" -> "October 2026"
export function formatMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

// "2026-10-04" -> "4 Oct 2026"
export function formatDate(date) {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
