import type { AreaId, DemoState, Family, FamilyGoal, Task, User } from "@/data/types";
import { AREA_ORDER, AREAS } from "@/lib/areas";
import {
  addDays, daysFrom, familyWeek, nextReviewNumber, nextReviewWeek, reviewsDone, roundOf, weekEnd, weekStart,
} from "@/lib/dates";
import { areaProgress, graduationStatus, type AreaProgress } from "@/lib/engine";

// ── Access (frontend demonstration of the production RLS rules) ─────────────
export function visibleFamilies(s: DemoState, u: User): Family[] {
  if (u.role === "admin") return s.families;
  if (u.role === "parent") return s.families.filter((f) => f.parentUserId === u.id);
  return s.families.filter((f) => f.orgId === u.orgId && f.practitionerIds.includes(u.id));
}
export function canSeeFamily(s: DemoState, u: User, familyId: string) {
  return visibleFamilies(s, u).some((f) => f.id === familyId);
}

export const userById = (s: DemoState, id: string) => s.users.find((u) => u.id === id);
export const userName = (s: DemoState, id: string) => userById(s, id)?.name ?? "PLECS team";
export const familyById = (s: DemoState, id: string) => s.families.find((f) => f.id === id);
export const programOf = (s: DemoState, f: Family) => s.programs.find((p) => p.id === f.programId)!;
export const orgName = (s: DemoState, id: string | null) => s.organisations.find((o) => o.id === id)?.name ?? "All organisations";

export function familyCalendar(f: Family) {
  const week = familyWeek(f);
  const nextRev = nextReviewWeek(week);
  return {
    week,
    round: roundOf(week),
    reviewsDone: reviewsDone(week),
    nextReviewWeek: nextRev,
    nextReviewNumber: nextReviewNumber(week),
    nextReviewDate: weekEnd(f, nextRev),
    weeksToReview: nextRev - week,
    lastReviewDate: reviewsDone(week) > 0 ? weekEnd(f, reviewsDone(week) * 6) : weekStart(f, 1),
  };
}

export const orderedAreas = (f: Family) => AREA_ORDER.filter((a) => f.enabledAreas.includes(a));

export interface AreaCard extends AreaProgress {
  attention: boolean;
  attentionReason?: string;
  overdue: number;
}

export function isOverdue(t: Task) {
  return t.status === "todo" && (t.kind === "consult-action" || t.kind === "one-off") && daysFrom(t.dueDate) < 0;
}

export function familyAreaCards(s: DemoState, f: Family): AreaCard[] {
  const cal = familyCalendar(f);
  return orderedAreas(f).map((a) => {
    const p = areaProgress(f.id, a, s.points, s.goals, s.config);
    const overdue = s.tasks.filter((t) => t.familyId === f.id && t.area === a && isOverdue(t)).length;
    const recent = s.points.some(
      (pt) => pt.familyId === f.id && pt.area === a && new Date(pt.at) > cal.lastReviewDate,
    );
    // "no progress since the last review" only once the family has had two weeks to act on it
    const weeksSinceReview = cal.week - cal.reviewsDone * 6;
    const attention = overdue > 0 || (!recent && cal.reviewsDone > 0 && weeksSinceReview >= 2);
    return {
      ...p, overdue, attention,
      attentionReason: overdue > 0 ? `${overdue} action${overdue > 1 ? "s" : ""} past its date` : !recent ? "No new points since the last review" : undefined,
    };
  });
}

export function overallProgress(cards: AreaCard[]) {
  if (!cards.length) return 0;
  return Math.round(cards.reduce((s, c) => s + c.pct, 0) / cards.length);
}

export function familyGoals(s: DemoState, familyId: string, status?: FamilyGoal["status"] | FamilyGoal["status"][]) {
  const want = status ? (Array.isArray(status) ? status : [status]) : null;
  const f = familyById(s, familyId);
  return s.goals.filter(
    (g) => g.familyId === familyId && (!want || want.includes(g.status)) && (!f || g.status === "paused" || f.enabledAreas.includes(g.area)),
  );
}

export function thisWeekTasks(s: DemoState, f: Family) {
  const { week } = familyCalendar(f);
  return s.tasks
    .filter((t) => t.familyId === f.id && (t.week === week || isOverdue(t)) && (!t.area || f.enabledAreas.includes(t.area)))
    .sort((a, b) => Number(isOverdue(b)) - Number(isOverdue(a)) || kindOrder(a) - kindOrder(b));
}
const kindOrder = (t: Task) => ({ "consult-action": 1, "one-off": 1, activity: 2, learning: 3, form: 4 })[t.kind];

export function checkInThisWeek(s: DemoState, f: Family) {
  const { week } = familyCalendar(f);
  return s.checkIns.find((c) => c.familyId === f.id && c.week === week);
}
export function learningThisWeek(s: DemoState, f: Family) {
  const { week } = familyCalendar(f);
  return s.learningForms.find((c) => c.familyId === f.id && c.week === week);
}
export function missedLastWeek(s: DemoState, f: Family) {
  const { week } = familyCalendar(f);
  if (week <= 1) return false;
  return !s.checkIns.some((c) => c.familyId === f.id && c.week === week - 1);
}

export function readyToGraduate(s: DemoState, familyIds: string[]) {
  return s.goals.filter(
    (g) => familyIds.includes(g.familyId) && g.status === "active" && graduationStatus(g, s.points, s.config).eligible,
  );
}

export function consultsAwaiting(s: DemoState, familyIds: string[]) {
  const now = Date.now();
  return s.consults
    .filter((c) => familyIds.includes(c.familyId) && !c.goalUpdateDoneAt && new Date(c.at).getTime() < now && daysFrom(c.at) > -21)
    .map((c) => ({ ...c, overdue: -daysFrom(c.at) > 2 }));
}

export function upcomingConsults(s: DemoState, familyId: string) {
  return s.consults.filter((c) => c.familyId === familyId && new Date(c.at).getTime() > Date.now()).sort((a, b) => a.at.localeCompare(b.at));
}

export function openQuestionnaires(s: DemoState, familyId: string) {
  return s.questionnaires.filter((q) => q.familyId === familyId && q.status !== "completed");
}

export function onboardingFor(s: DemoState, f: Family) {
  const prog = programOf(s, f);
  const steps = s.onboarding
    .filter((st) => (!st.centreOnly || prog.centreSessions) && (!st.areas || st.areas.some((a) => f.enabledAreas.includes(a))))
    .sort((a, b) => a.order - b.order);
  const done = new Set(s.onboardingDone[f.id] ?? []);
  return { steps, done, pct: steps.length ? Math.round((steps.filter((x) => done.has(x.id)).length / steps.length) * 100) : 0 };
}

// ── Practitioner caseload ────────────────────────────────────────────────────
export interface Flag {
  kind: "missed" | "accountability" | "feedback" | "graduate" | "urgent" | "overdue" | "consult" | "questionnaire" | "support";
  label: string;
  tone: "gentle" | "attention" | "celebrate" | "urgent";
}

export function familyFlags(s: DemoState, f: Family): Flag[] {
  const flags: Flag[] = [];
  const ids = [f.id];
  if (s.askNat.some((a) => a.familyId === f.id && a.urgent && !a.reviewed)) flags.push({ kind: "urgent", label: "Urgent Ask Nat", tone: "urgent" });
  const overdue = s.tasks.filter((t) => t.familyId === f.id && isOverdue(t)).length;
  if (overdue) flags.push({ kind: "overdue", label: `${overdue} overdue action${overdue > 1 ? "s" : ""}`, tone: "attention" });
  const consult = consultsAwaiting(s, ids)[0];
  if (consult) flags.push({ kind: "consult", label: consult.overdue ? "Consult update >2 days" : "Consult update due", tone: consult.overdue ? "attention" : "gentle" });
  if (missedLastWeek(s, f)) flags.push({ kind: "missed", label: "Missed last check-in", tone: "attention" });
  const grad = readyToGraduate(s, ids).length;
  if (grad) flags.push({ kind: "graduate", label: `${grad} ready to graduate`, tone: "celebrate" });
  const passed = s.goals.some((g) => g.familyId === f.id && g.status === "active" && daysFrom(g.accountabilityDate) < 0);
  if (passed) flags.push({ kind: "accountability", label: "Accountability date passed", tone: "attention" });
  const q = openQuestionnaires(s, f.id)[0];
  if (q) flags.push({ kind: "questionnaire", label: daysFrom(q.dueDate) < 0 ? "Questionnaire overdue" : "Questionnaire open", tone: "gentle" });
  const fb = s.feedback.some((x) => x.familyId === f.id && x.parentReply && daysFrom(x.parentReply.at) >= -3);
  const unread = s.checkIns.some((c) => c.familyId === f.id && !c.readByPractitioner) || s.learningForms.some((c) => c.familyId === f.id && !c.readByPractitioner);
  if (fb || unread) flags.push({ kind: "feedback", label: "New from family", tone: "gentle" });
  if (s.checkIns.some((c) => c.familyId === f.id && c.wantsSupport && !c.readByPractitioner)) flags.push({ kind: "support", label: "Asked for support", tone: "attention" });
  return flags;
}

export function engagementScore(s: DemoState, f: Family, weeks = 4) {
  const { week } = familyCalendar(f);
  const from = Math.max(1, week - weeks);
  const span = week - from;
  if (span <= 0) return checkInThisWeek(s, f) ? 100 : 60;
  const ci = s.checkIns.filter((c) => c.familyId === f.id && c.week >= from && c.week < week).length;
  const lf = s.learningForms.filter((c) => c.familyId === f.id && c.week >= from && c.week < week).length;
  const tasks = s.tasks.filter((t) => t.familyId === f.id && t.week >= from && t.week < week && t.kind !== "form");
  const done = tasks.filter((t) => t.status === "done").length;
  const taskRate = tasks.length ? done / tasks.length : 0.5;
  return Math.round(((ci / span) * 0.4 + (lf / span) * 0.2 + taskRate * 0.4) * 100);
}

export function practitionerKpis(s: DemoState, u: User) {
  const fams = visibleFamilies(s, u).filter((f) => f.status === "active");
  const ids = fams.map((f) => f.id);
  const received = fams.filter((f) => checkInThisWeek(s, f)).length;
  return {
    families: fams.length,
    checkinsReceived: received,
    checkinsAwaiting: fams.length - received,
    overdueActions: s.tasks.filter((t) => ids.includes(t.familyId) && isOverdue(t)).length,
    readyToGraduate: readyToGraduate(s, ids).length,
    consultsAwaiting: consultsAwaiting(s, ids).length,
  };
}

export interface PriorityAction {
  id: string;
  kind: Flag["kind"] | "approaching";
  familyId: string;
  title: string;
  detail: string;
  link: string;
  tone: Flag["tone"];
  rank: number;
}

export function priorityActions(s: DemoState, u: User): PriorityAction[] {
  const fams = visibleFamilies(s, u);
  const out: PriorityAction[] = [];
  for (const f of fams) {
    const base = `/practitioner/family/${f.id}`;
    const child = f.childFirstName;
    s.askNat.filter((a) => a.familyId === f.id && a.urgent && !a.reviewed).forEach((a) =>
      out.push({ id: a.id, kind: "urgent", familyId: f.id, title: `Ask Nat safety escalation · ${child}`, detail: "A parent message was flagged for a personal follow-up.", link: "/practitioner/ask-nat", tone: "urgent", rank: 0 }));
    consultsAwaiting(s, [f.id]).forEach((c) =>
      out.push({ id: c.id, kind: "consult", familyId: f.id, title: `${c.overdue ? "Consult goal update missing" : "Consult goal update due"} · ${child}`, detail: `${c.type} ${-daysFrom(c.at)} day${-daysFrom(c.at) === 1 ? "" : "s"} ago — add its actions to the goals.`, link: `${base}?tab=consults`, tone: c.overdue ? "attention" : "gentle", rank: c.overdue ? 1 : 3 }));
    s.tasks.filter((t) => t.familyId === f.id && isOverdue(t)).forEach((t) =>
      out.push({ id: t.id, kind: "overdue", familyId: f.id, title: `Overdue activity · ${child}`, detail: `“${t.title}” was due ${-daysFrom(t.dueDate)} days ago.`, link: `${base}?tab=goals`, tone: "attention", rank: 2 }));
    if (missedLastWeek(s, f)) out.push({ id: `missed-${f.id}`, kind: "missed", familyId: f.id, title: `Weekly check-in missed · ${child}`, detail: "Last week's check-in wasn't submitted. A gentle nudge may help.", link: `${base}?tab=forms`, tone: "attention", rank: 2 });
    readyToGraduate(s, [f.id]).forEach((g) =>
      out.push({ id: g.id, kind: "graduate", familyId: f.id, title: `Goal ready to graduate · ${child}`, detail: `“${g.title}” has held at 3–4 for two reviews.`, link: `${base}?tab=reviews`, tone: "celebrate", rank: 4 }));
    openQuestionnaires(s, f.id).forEach((q) =>
      out.push({ id: q.id, kind: "questionnaire", familyId: f.id, title: `Questionnaire awaiting completion · ${child}`, detail: `${q.area ? AREAS[q.area].name : "Screener"}${q.level ? ` · Level ${q.level}` : ""} — ${q.status === "in-progress" ? "started, saved part-way" : "ready"}; due ${daysFrom(q.dueDate) >= 0 ? `in ${daysFrom(q.dueDate)} days` : "already"}.`, link: `${base}?tab=questionnaires`, tone: "gentle", rank: 5 }));
    const { nextReviewDate, weeksToReview } = familyCalendar(f);
    if (weeksToReview <= 1 && daysFrom(nextReviewDate) >= 0)
      out.push({ id: `appr-${f.id}`, kind: "approaching", familyId: f.id, title: `Accountability date approaching · ${child}`, detail: `Six-weekly review and goal dates fall ${daysFrom(nextReviewDate) === 0 ? "today" : `in ${daysFrom(nextReviewDate)} days`}.`, link: `${base}?tab=reviews`, tone: "gentle", rank: 5 });
    const unreadCi = s.checkIns.filter((c) => c.familyId === f.id && !c.readByPractitioner);
    const unreadLf = s.learningForms.filter((c) => c.familyId === f.id && !c.readByPractitioner);
    if (unreadCi.length || unreadLf.length)
      out.push({ id: `fb-${f.id}`, kind: "feedback", familyId: f.id, title: `New parent feedback · ${child}`, detail: unreadCi.some((c) => c.wantsSupport) ? "Check-in received — they'd like some support." : `${unreadCi.length + unreadLf.length} new form${unreadCi.length + unreadLf.length > 1 ? "s" : ""} to read.`, link: `${base}?tab=forms`, tone: unreadCi.some((c) => c.wantsSupport) ? "attention" : "gentle", rank: 3 });
  }
  return out.sort((a, b) => a.rank - b.rank);
}

// ── Weekly series for charts ─────────────────────────────────────────────────
export function pointsAtReviews(s: DemoState, f: Family) {
  const { reviewsDone: done, week } = familyCalendar(f);
  const marks = Array.from({ length: done }, (_, i) => ({ label: `Review ${i + 1}`, at: weekEnd(f, (i + 1) * 6) }));
  marks.push({ label: `Now (wk ${week})`, at: addDays(new Date(), 1) });
  return marks.map((m) => {
    const row: Record<string, string | number> = { label: m.label };
    orderedAreas(f).forEach((a) => {
      row[a] = s.points.filter((p) => p.familyId === f.id && p.area === a && new Date(p.at) <= m.at).reduce((x, p) => x + p.points, 0);
    });
    return row;
  });
}

export function weeklyCompletion(s: DemoState, familyIds: string[], weeksBack = 12) {
  // aligned by calendar week (all program starts are Mondays)
  const rows: { label: string; checkins: number; learning: number; tasks: number; families: number }[] = [];
  const fams = s.families.filter((f) => familyIds.includes(f.id));
  for (let back = weeksBack - 1; back >= 0; back--) {
    let fam = 0, ci = 0, lf = 0, td = 0, tt = 0;
    fams.forEach((f) => {
      const w = familyCalendar(f).week - back;
      if (w < 1) return;
      fam++;
      if (s.checkIns.some((c) => c.familyId === f.id && c.week === w)) ci++;
      if (s.learningForms.some((c) => c.familyId === f.id && c.week === w)) lf++;
      const ts = s.tasks.filter((t) => t.familyId === f.id && t.week === w && (t.kind === "activity" || t.kind === "learning"));
      tt += ts.length;
      td += ts.filter((t) => t.status === "done").length;
    });
    rows.push({
      label: back === 0 ? "This wk" : `−${back}w`,
      families: fam,
      checkins: fam ? Math.round((ci / fam) * 100) : 0,
      learning: fam ? Math.round((lf / fam) * 100) : 0,
      tasks: tt ? Math.round((td / tt) * 100) : 0,
    });
  }
  return rows;
}

export function areaById(id: AreaId) {
  return AREAS[id];
}
