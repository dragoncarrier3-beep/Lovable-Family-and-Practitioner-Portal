import type { Family } from "@/data/types";

export const DAY = 86_400_000;

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function addDays(d: Date | string, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
export function mondayOf(d: Date) {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7; // 0 = Monday
  return addDays(x, -day);
}
export const iso = (d: Date) => d.toISOString();

const fmtDay = new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short" });
const fmtLong = new Intl.DateTimeFormat("en-AU", { weekday: "long", day: "numeric", month: "long" });
const fmtShort = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short" });
const fmtTime = new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit" });

export const fmtDate = (s: string | Date) => fmtDay.format(new Date(s));
export const fmtDateLong = (s: string | Date) => fmtLong.format(new Date(s));
export const fmtShortDate = (s: string | Date) => fmtShort.format(new Date(s));
export const fmtTimeOnly = (s: string | Date) => fmtTime.format(new Date(s)).replace(" ", "").toLowerCase();
export const fmtDateTime = (s: string | Date) => `${fmtDate(s)} · ${fmtTimeOnly(s)}`;

/** Whole days from today to the date (negative = past). */
export function daysFrom(s: string | Date) {
  return Math.round((startOfDay(new Date(s)).getTime() - startOfDay().getTime()) / DAY);
}

export function relDay(s: string | Date) {
  const d = daysFrom(s);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  if (d > 1 && d < 7) return `in ${d} days`;
  if (d < -1 && d > -7) return `${-d} days ago`;
  if (d >= 7) {
    const w = Math.round(d / 7);
    return `in ${w} week${w > 1 ? "s" : ""}`;
  }
  const w = Math.round(-d / 7);
  return `${w} week${w > 1 ? "s" : ""} ago`;
}

export function timeAgo(s: string) {
  const mins = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return fmtShortDate(s);
}

// ── Program calendar ────────────────────────────────────────────────────────
export const WEEKS_IN_PROGRAM = 52;
export const REVIEW_EVERY = 6;

export function familyWeek(f: Pick<Family, "programStart">, now = new Date()) {
  const days = Math.floor((startOfDay(now).getTime() - startOfDay(new Date(f.programStart)).getTime()) / DAY);
  return Math.max(1, Math.min(WEEKS_IN_PROGRAM, Math.floor(days / 7) + 1));
}
export const roundOf = (week: number) => Math.min(4, Math.ceil(week / 13));
export const reviewsDone = (week: number) => Math.floor((week - 1) / REVIEW_EVERY);
export const nextReviewWeek = (week: number) => (reviewsDone(week) + 1) * REVIEW_EVERY;
export const nextReviewNumber = (week: number) => reviewsDone(week) + 1;
export function weekStart(f: Pick<Family, "programStart">, week: number) {
  return addDays(f.programStart, (week - 1) * 7);
}
export function weekEnd(f: Pick<Family, "programStart">, week: number) {
  const d = addDays(f.programStart, (week - 1) * 7 + 6);
  d.setHours(20, 0, 0, 0);
  return d;
}
export const REVIEW_WEEKS = Array.from({ length: 8 }, (_, i) => (i + 1) * REVIEW_EVERY);
export const ROUNDS = [
  { n: 1, from: 1, to: 13, name: "Round 1", theme: "Foundations & first goals" },
  { n: 2, from: 14, to: 26, name: "Round 2", theme: "Building routines" },
  { n: 3, from: 27, to: 39, name: "Round 3", theme: "Growing independence" },
  { n: 4, from: 40, to: 52, name: "Round 4", theme: "Consolidate & celebrate" },
];

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
