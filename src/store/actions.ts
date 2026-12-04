import type {
  AreaId, AssessmentResult, DemoState, Family, FamilyGoal, GoalSource, GoalTemplate, Notification, OnboardingStep,
  Program, Rating, Resource, Role, Task, User,
} from "@/data/types";
import { AREAS } from "@/lib/areas";
import { addDays, familyWeek, iso, nextReviewWeek, startOfDay, weekEnd } from "@/lib/dates";
import { allocateArea, areaProgress, graduationStatus, latestRatings, levelUnlock, type Suggestion } from "@/lib/engine";
import { mutate } from "./store";

let counter = 0;
const id = (p: string) => `${p}-${Date.now().toString(36)}${(++counter).toString(36)}`;
const now = () => iso(new Date());

// ── internal helpers (operate on a draft) ───────────────────────────────────
function fam(d: DemoState, familyId: string) {
  const f = d.families.find((x) => x.id === familyId);
  if (!f) throw new Error("Family not found");
  return f;
}
function notify(d: DemoState, userIds: string[], title: string, link: string, tone: Notification["tone"] = "info") {
  userIds.forEach((userId) => d.notifications.unshift({ id: id("nt"), userId, at: now(), title, link, read: false, tone }));
}
function notifyPractitioners(d: DemoState, f: Family, title: string, link: string, tone: Notification["tone"] = "info") {
  notify(d, f.practitionerIds, title, link, tone);
}
function audit(d: DemoState, actorId: string, familyId: string | null, action: string, detail = "") {
  d.audit.unshift({ id: id("au"), at: now(), actorId, familyId, action, detail });
}
function addPoints(d: DemoState, familyId: string, area: AreaId, pts: number, reason: "task" | "rating-improvement" | "adjustment", by: string, extra: { goalId?: string; taskId?: string; note?: string } = {}) {
  const before = areaProgress(familyId, area, d.points, d.goals, d.config);
  d.points.push({ id: id("pt"), familyId, area, points: pts, reason, by, at: now(), ...extra });
  const after = areaProgress(familyId, area, d.points, d.goals, d.config);
  return { before, after, levelUp: after.level > before.level };
}
function accountabilityDefault(f: Family) {
  return iso(weekEnd(f, Math.min(52, nextReviewWeek(familyWeek(f)))));
}
function activeInArea(d: DemoState, familyId: string, area: AreaId) {
  return d.goals.filter((g) => g.familyId === familyId && g.area === area && (g.status === "active" || g.status === "suggested")).length;
}
function newGoal(_d: DemoState, f: Family, t: GoalTemplate, by: string, source: GoalSource, status: FamilyGoal["status"], extra: Partial<FamilyGoal> = {}): FamilyGoal {
  const week = familyWeek(f);
  return {
    id: id("g"), familyId: f.id, templateId: t.id, title: t.title, area: t.area, level: t.level, status, source,
    addedBy: by, addedAt: now(), accountabilityDate: accountabilityDefault(f), startWeek: week, endWeek: Math.min(52, nextReviewWeek(week) + 6),
    ratings: [], recommendations: [], comments: [], extraResourceIds: [], ...extra,
  };
}

function suggestForArea(d: DemoState, f: Family, area: AreaId, by: string, source: GoalSource, levelOnly?: number): Suggestion[] {
  const taken = new Set(d.goals.filter((g) => g.familyId === f.id && g.templateId && g.status !== "upcoming").map((g) => g.templateId!));
  // drop any "upcoming" placeholders in this area — the engine re-plans them
  const ratings = latestRatings(f.id, d.questionnaires, d.goals);
  const pool = d.goalBank.filter((t) => t.area === area && (levelOnly ? t.level === levelOnly : true));
  // Only consider the lowest level that still has unfinished goals (areas move level by level)
  const levels = [...new Set(pool.filter((t) => !taken.has(t.id)).map((t) => t.level))].sort();
  const lvl = levelOnly ?? levels[0];
  const levelPool = pool.filter((t) => t.level === lvl);
  const slots = Math.max(0, d.config.maxActivePerArea - activeInArea(d, f.id, area));
  const res = allocateArea(levelPool, ratings, taken, slots, d.config);
  res.chosen.forEach((sug) => {
    d.goals = d.goals.filter((g) => !(g.familyId === f.id && g.templateId === sug.template.id && g.status === "upcoming"));
    d.goals.push(newGoal(d, f, sug.template, by, source, "suggested", { explanation: sug.explanation }));
  });
  return res.chosen;
}

// ── Parent actions ──────────────────────────────────────────────────────────
export function completeTask(taskId: string, by: string, note?: string) {
  return mutate((d) => {
    const t = d.tasks.find((x) => x.id === taskId);
    if (!t || t.status === "done") return { awarded: 0, levelUp: false, allDone: false, area: null as AreaId | null };
    t.status = "done";
    t.completedAt = now();
    if (note) t.note = note;
    const f = fam(d, t.familyId);
    let awarded = 0;
    let levelUp = false;
    // idempotent: never award twice for the same task
    if (t.area && t.points > 0 && !d.points.some((p) => p.taskId === t.id)) {
      const r = addPoints(d, f.id, t.area, t.points, "task", by, { goalId: t.goalId ?? undefined, taskId: t.id });
      awarded = t.points;
      levelUp = r.levelUp;
    }
    audit(d, by, f.id, "Task completed", t.title);
    notifyPractitioners(d, f, `${f.childFirstName}'s family ticked off a task`, `/practitioner/family/${f.id}?tab=goals`);
    const week = familyWeek(f);
    const allDone = d.tasks.filter((x) => x.familyId === f.id && x.week === week).every((x) => x.status === "done");
    return { awarded, levelUp, allDone, area: t.area };
  });
}

export function undoTask(taskId: string, by: string) {
  mutate((d) => {
    const t = d.tasks.find((x) => x.id === taskId);
    if (!t || t.status !== "done") return;
    t.status = "todo";
    t.completedAt = undefined;
    // correction of a mistaken tick: remove that task's award (ratings never reduce points)
    d.points = d.points.filter((p) => p.taskId !== taskId);
    audit(d, by, t.familyId, "Task un-ticked", t.title);
  });
}

export function submitCheckIn(familyId: string, by: string, data: { mood: 1 | 2 | 3 | 4 | 5; practisedGoalIds: string[]; wins: string; struggles: string; wantsSupport: boolean }) {
  return mutate((d) => {
    const f = fam(d, familyId);
    const week = familyWeek(f);
    d.checkIns = d.checkIns.filter((c) => !(c.familyId === familyId && c.week === week));
    d.checkIns.push({ id: id("ci"), familyId, week, submittedAt: now(), readByPractitioner: false, ...data });
    d.tasks.filter((t) => t.familyId === familyId && t.week === week && t.formType === "checkin").forEach((t) => {
      t.status = "done";
      t.completedAt = now();
    });
    audit(d, by, familyId, "Weekly check-in submitted", `Week ${week}`);
    notifyPractitioners(d, f, `${f.childFirstName}'s family submitted a weekly check-in`, `/practitioner/family/${f.id}?tab=forms`, data.wantsSupport ? "attention" : "info");
    return { week };
  });
}

export function submitLearning(familyId: string, by: string, data: { resourceId: string; learned: string; willTry: string; question: string }) {
  return mutate((d) => {
    const f = fam(d, familyId);
    const week = familyWeek(f);
    d.learningForms = d.learningForms.filter((c) => !(c.familyId === familyId && c.week === week));
    d.learningForms.push({ id: id("lf"), familyId, week, submittedAt: now(), readByPractitioner: false, ...data });
    d.tasks
      .filter((t) => t.familyId === familyId && t.week === week && (t.formType === "learnings" || (t.kind === "learning" && t.resourceId === data.resourceId)))
      .forEach((t) => {
        t.status = "done";
        t.completedAt ??= now();
      });
    audit(d, by, familyId, "Weekly learnings submitted", `Week ${week}`);
    notifyPractitioners(d, f, `${f.childFirstName}'s family shared their weekly learnings`, `/practitioner/family/${f.id}?tab=forms`);
  });
}

export function addComment(goalId: string, by: string, text: string) {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    g.comments.push({ id: id("c"), by, text, at: now() });
    const f = fam(d, g.familyId);
    const author = d.users.find((u) => u.id === by);
    if (author?.role === "parent") notifyPractitioners(d, f, `New comment from ${f.childFirstName}'s family`, `/practitioner/family/${f.id}?tab=goals&goal=${g.id}`);
    else notify(d, [f.parentUserId], `${author?.name ?? "Your practitioner"} replied on a goal`, `/parent/goals/${g.id}`);
    audit(d, by, f.id, "Comment added", AREAS[g.area].name);
  });
}

export function addRecommendation(goalId: string, by: string, text: string) {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    g.recommendations.unshift({ id: id("rec"), by, text, at: now() });
    const f = fam(d, g.familyId);
    notify(d, [f.parentUserId], "A new tip was added to one of your goals", `/parent/goals/${g.id}`);
    audit(d, by, f.id, "Recommendation added", AREAS[g.area].name);
  });
}

export function requestHelp(goalId: string, by: string) {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    const f = fam(d, g.familyId);
    notifyPractitioners(d, f, `${f.childFirstName}'s family asked for help with a goal`, `/practitioner/family/${f.id}?tab=goals&goal=${g.id}`, "attention");
    audit(d, by, f.id, "Help requested", AREAS[g.area].name);
  });
}

export function toggleOnboarding(familyId: string, stepId: string, by: string) {
  mutate((d) => {
    const list = new Set(d.onboardingDone[familyId] ?? []);
    if (list.has(stepId)) list.delete(stepId);
    else list.add(stepId);
    d.onboardingDone[familyId] = [...list];
    audit(d, by, familyId, "Get Started step updated", d.onboarding.find((s) => s.id === stepId)?.title ?? "");
  });
}

export function dismissNotice(userId: string, noticeId: string) {
  mutate((d) => {
    d.dismissedNotices[userId] = [...new Set([...(d.dismissedNotices[userId] ?? []), noticeId])];
  });
}

export function markAllRead(userId: string) {
  mutate((d) => d.notifications.forEach((n) => n.userId === userId && (n.read = true)));
}
export function markRead(notificationId: string) {
  mutate((d) => {
    const n = d.notifications.find((x) => x.id === notificationId);
    if (n) n.read = true;
  });
}
export function setNotifyPref(userId: string, pref: "instant" | "daily") {
  mutate((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (u) u.notifyPref = pref;
  });
}

export function replyFeedback(feedbackId: string, by: string, text: string) {
  mutate((d) => {
    const fb = d.feedback.find((x) => x.id === feedbackId)!;
    fb.parentReply = { text, at: now() };
    const f = fam(d, fb.familyId);
    notify(d, [fb.practitionerId], `${f.childFirstName}'s family replied to session feedback`, `/practitioner/family/${f.id}?tab=feedback`);
    audit(d, by, f.id, "Session feedback reply", fb.sessionLabel);
  });
}

// ── Questionnaires ───────────────────────────────────────────────────────────
export function answerQuestion(runId: string, templateId: string, rating: Rating, index: number) {
  mutate((d) => {
    const q = d.questionnaires.find((x) => x.id === runId)!;
    q.answers[templateId] = rating;
    q.status = "in-progress";
    q.currentIndex = index;
  });
}
export function setQuestionIndex(runId: string, index: number) {
  mutate((d) => {
    const q = d.questionnaires.find((x) => x.id === runId)!;
    q.currentIndex = index;
  });
}

export function completeQuestionnaire(runId: string, by: string, withWho: "parent" | "together") {
  return mutate((d) => {
    const q = d.questionnaires.find((x) => x.id === runId)!;
    q.status = "completed";
    q.completedAt = now();
    q.completedWith = withWho;
    const f = fam(d, q.familyId);
    const areas: AreaId[] = q.area ? [q.area] : (Object.keys(AREAS) as AreaId[]).filter((a) => AREAS[a].questionnaire && f.enabledAreas.includes(a));
    const suggestions: Suggestion[] = [];
    areas.forEach((a) => suggestions.push(...suggestForArea(d, f, a, by, "questionnaire", q.level ?? undefined)));
    audit(d, by, f.id, "Questionnaire completed", `${q.area ? AREAS[q.area].name : "Screener"}${q.level ? ` · Level ${q.level}` : ""}${withWho === "together" ? " (done together on a call)" : ""}`);
    notifyPractitioners(d, f, `${f.childFirstName}'s family completed a questionnaire — goals to review`, `/practitioner/family/${f.id}?tab=planning`);
    return suggestions.map((s) => ({ title: s.template.title, area: s.template.area, explanation: s.explanation }));
  });
}

/** Screener preview: runs the engine without changing the family's plan. */
export function previewScreener(familyId: string, answers: Record<string, Rating>, d: DemoState) {
  const f = d.families.find((x) => x.id === familyId)!;
  const out: { area: AreaId; chosen: Suggestion[]; established: number; opensFull: boolean }[] = [];
  (Object.keys(AREAS) as AreaId[]).filter((a) => AREAS[a].questionnaire && f.enabledAreas.includes(a)).forEach((a) => {
    const pool = d.goalBank.filter((t) => t.area === a && t.level === 1 && t.sequence <= 4);
    const res = allocateArea(pool, answers, new Set(), d.config.maxActivePerArea, d.config);
    const rated = pool.map((t) => answers[t.id]).filter(Boolean) as Rating[];
    out.push({ area: a, chosen: res.chosen, established: res.established.length, opensFull: rated.some((r) => r <= 2) });
  });
  return out;
}

// ── Practitioner goal planning ──────────────────────────────────────────────
export function approveGoal(goalId: string, by: string, opts: { accountabilityDate?: string; startWeek?: number; endWeek?: number } = {}) {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    g.status = "active";
    if (opts.accountabilityDate) g.accountabilityDate = opts.accountabilityDate;
    if (opts.startWeek) g.startWeek = opts.startWeek;
    if (opts.endWeek) g.endWeek = opts.endWeek;
    g.addedBy = by;
    g.addedAt = now();
    const f = fam(d, g.familyId);
    // add a first activity for this week so the goal shows up in "This week"
    const t = g.templateId ? d.goalBank.find((x) => x.id === g.templateId) : null;
    if (t) {
      d.tasks.push({
        id: id("t"), familyId: f.id, goalId: g.id, area: g.area, title: t.activities[0], kind: "activity", minutes: 10,
        dueDate: iso(weekEnd(f, familyWeek(f))), week: familyWeek(f), status: "todo", points: d.config.pointsPerTask,
        createdBy: by, createdAt: now(),
      });
    }
    audit(d, by, f.id, "Goal approved", `${AREAS[g.area].name}: ${g.title}`);
  });
}

export function publishPlan(familyId: string, by: string) {
  mutate((d) => {
    const f = fam(d, familyId);
    notify(d, [f.parentUserId], "Your goal plan has been updated", "/parent/goals");
    audit(d, by, familyId, "Goal plan published", "");
  });
}

export function replaceGoal(goalId: string, newTemplateId: string, reason: string, by: string) {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    const t = d.goalBank.find((x) => x.id === newTemplateId)!;
    g.replacedTemplateId = g.templateId ?? undefined;
    g.templateId = t.id;
    g.title = t.title;
    g.level = t.level;
    g.area = t.area;
    g.overrideReason = reason;
    g.explanation = `Practitioner override: ${reason}`;
    g.source = "call";
    audit(d, by, g.familyId, "Goal overridden", `${t.title} — ${reason}`);
  });
}

export function dismissSuggestion(goalId: string, by: string) {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    d.goals = d.goals.filter((x) => x.id !== goalId);
    audit(d, by, g.familyId, "Suggestion removed", g.title);
  });
}

export function addGoalManual(familyId: string, templateId: string, by: string, source: GoalSource, note: string, accountabilityDate?: string) {
  return mutate((d) => {
    const f = fam(d, familyId);
    const t = d.goalBank.find((x) => x.id === templateId)!;
    const before = activeInArea(d, familyId, t.area);
    d.goals = d.goals.filter((g) => !(g.familyId === familyId && g.templateId === templateId && g.status === "upcoming"));
    const g = newGoal(d, f, t, by, source, "active", { note, accountabilityDate: accountabilityDate ?? accountabilityDefault(f) });
    d.goals.push(g);
    d.tasks.push({
      id: id("t"), familyId, goalId: g.id, area: t.area, title: t.activities[0], kind: "activity", minutes: 10,
      dueDate: iso(weekEnd(f, familyWeek(f))), week: familyWeek(f), status: "todo", points: d.config.pointsPerTask, createdBy: by, createdAt: now(),
    });
    notify(d, [f.parentUserId], "You have a new goal in your PLECS portal", `/parent/goals/${g.id}`);
    audit(d, by, familyId, "Goal added by hand", `${AREAS[t.area].name}: ${t.title}`);
    return { goalId: g.id, overLimit: before + 1 > d.config.maxActivePerArea };
  });
}

export function pauseGoal(goalId: string, by: string, paused: boolean, reason = "Paused by practitioner") {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    g.status = paused ? "paused" : "active";
    g.pausedReason = paused ? reason : undefined;
    audit(d, by, g.familyId, paused ? "Goal paused" : "Goal resumed", g.title);
  });
}

export function setAccountabilityDate(goalId: string, by: string, date: string) {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    g.accountabilityDate = date;
    const f = fam(d, g.familyId);
    notify(d, [f.parentUserId], "A goal date was updated", `/parent/goals/${g.id}`);
    audit(d, by, f.id, "Accountability date changed", g.title);
  });
}

export function addActivity(goalId: string, by: string, title: string, minutes: number) {
  mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    const f = fam(d, g.familyId);
    d.tasks.push({
      id: id("t"), familyId: f.id, goalId, area: g.area, title, kind: "activity", minutes, dueDate: iso(weekEnd(f, familyWeek(f))),
      week: familyWeek(f), status: "todo", points: d.config.pointsPerTask, createdBy: by, createdAt: now(),
    });
    notify(d, [f.parentUserId], "A new activity was added for this week", `/parent/goals/${g.id}`);
    audit(d, by, f.id, "Activity added", title);
  });
}

export function confirmTask(taskId: string, by: string) {
  mutate((d) => {
    const t = d.tasks.find((x) => x.id === taskId)!;
    t.confirmedBy = by;
    audit(d, by, t.familyId, "Task completion confirmed", t.title);
  });
}

export function adjustPoints(familyId: string, area: AreaId, pts: number, reason: string, by: string) {
  return mutate((d) => {
    const r = addPoints(d, familyId, area, pts, "adjustment", by, { note: reason });
    audit(d, by, familyId, "Points adjusted", `${AREAS[area].name} ${pts > 0 ? "+" : ""}${pts} — ${reason}`);
    return r;
  });
}

export function markFormsRead(familyId: string) {
  mutate((d) => {
    d.checkIns.forEach((c) => c.familyId === familyId && (c.readByPractitioner = true));
    d.learningForms.forEach((c) => c.familyId === familyId && (c.readByPractitioner = true));
  });
}

// ── Reviews & graduation ────────────────────────────────────────────────────
export interface GraduationOutcome {
  goal: FamilyGoal;
  next: { title: string; explanation: string; goalId: string } | null;
  unlocked: { area: AreaId; level: number } | null;
}

function graduateInDraft(d: DemoState, g: FamilyGoal, by: string): GraduationOutcome {
  g.status = "achieved";
  g.achievedAt = now();
  const f = fam(d, g.familyId);
  audit(d, by, f.id, "Goal graduated", `${AREAS[g.area].name}: ${g.title}`);
  notify(d, [f.parentUserId], "Wonderful news — a goal has graduated!", "/parent/goals?tab=achieved", "celebrate");
  // level unlock check → open next questionnaire
  let unlocked: GraduationOutcome["unlocked"] = null;
  const lv = levelUnlock(f.id, g.area, g.level, d.goalBank, d.goals, d.config);
  const nextLevel = (g.level + 1) as 2 | 3;
  const hasNext = d.goalBank.some((t) => t.area === g.area && t.level === nextLevel);
  const alreadyOpen = d.questionnaires.some((q) => q.familyId === f.id && q.area === g.area && q.level === nextLevel);
  if (lv.ready && hasNext && !alreadyOpen && AREAS[g.area].questionnaire) {
    d.questionnaires.push({
      id: id("q"), familyId: f.id, kind: "level", area: g.area, level: nextLevel, status: "ready", answers: {},
      openedAt: now(), dueDate: iso(addDays(weekEnd(f, nextReviewWeek(familyWeek(f))), -7)), currentIndex: 0,
    });
    unlocked = { area: g.area, level: nextLevel };
    notify(d, [f.parentUserId], `Your ${AREAS[g.area].name} Level ${nextLevel} questionnaire is ready`, "/parent/questionnaires");
    notifyPractitioners(d, f, `${AREAS[g.area].name} Level ${nextLevel} questionnaire opened — ${f.childFirstName}'s family`, `/practitioner/family/${f.id}?tab=questionnaires`);
  }
  const sug = suggestForArea(d, f, g.area, by, "questionnaire");
  const nextGoal = sug[0] ? d.goals.find((x) => x.familyId === f.id && x.templateId === sug[0].template.id && x.status === "suggested") : null;
  return { goal: structuredClone(g), next: nextGoal ? { title: nextGoal.title, explanation: nextGoal.explanation ?? "", goalId: nextGoal.id } : null, unlocked };
}

export function saveReview(familyId: string, review: number, ratings: Record<string, Rating>, by: string, asPractitioner: boolean) {
  return mutate((d) => {
    const f = fam(d, familyId);
    let improvementPoints = 0;
    const graduated: GraduationOutcome[] = [];
    const ready: string[] = [];
    for (const [goalId, rating] of Object.entries(ratings)) {
      const g = d.goals.find((x) => x.id === goalId);
      if (!g || g.status !== "active") continue;
      const prev = [...g.ratings].filter((r) => r.review > 0 && r.review < review).sort((a, b) => b.review - a.review)[0];
      g.ratings = g.ratings.filter((r) => r.review !== review);
      g.ratings.push({ review, rating, by, at: now(), confirmed: asPractitioner });
      // improvement points — once per goal per review; a lower rating never removes points
      const key = `review ${review}`;
      if (prev && rating > prev.rating && !d.points.some((p) => p.goalId === g.id && p.reason === "rating-improvement" && p.note === key)) {
        const pts = (rating - prev.rating) * d.config.pointsPerRatingStep;
        addPoints(d, f.id, g.area, pts, "rating-improvement", by, { goalId: g.id, note: key });
        improvementPoints += pts;
      }
      if (graduationStatus(g, d.points, d.config).eligible) {
        if (asPractitioner) graduated.push(graduateInDraft(d, g, by));
        else ready.push(g.title);
      }
    }
    audit(d, by, f.id, asPractitioner ? "Six-weekly review confirmed" : "Six-weekly review submitted", `Review ${review}`);
    if (!asPractitioner) notifyPractitioners(d, f, `${f.childFirstName}'s family submitted their six-weekly review`, `/practitioner/family/${f.id}?tab=reviews`);
    return { improvementPoints, graduated, ready };
  });
}

export function graduateGoal(goalId: string, by: string) {
  return mutate((d) => {
    const g = d.goals.find((x) => x.id === goalId)!;
    g.ratings.forEach((r) => (r.confirmed = true));
    return graduateInDraft(d, g, by);
  });
}

// ── Consults & feedback ─────────────────────────────────────────────────────
export function publishConsultAction(
  consultId: string, by: string,
  a: { mode: "existing" | "new" | "one-off"; title: string; goalId?: string; templateId?: string; dueDate: string; minutes: number },
) {
  return mutate((d) => {
    const c = d.consults.find((x) => x.id === consultId)!;
    const f = fam(d, c.familyId);
    let goalId: string | null = a.goalId ?? null;
    let area: AreaId | null = null;
    if (a.mode === "new" && a.templateId) {
      const t = d.goalBank.find((x) => x.id === a.templateId)!;
      d.goals = d.goals.filter((g) => !(g.familyId === f.id && g.templateId === t.id && g.status === "upcoming"));
      const g = newGoal(d, f, t, by, "consult", "active", { accountabilityDate: a.dueDate, note: `Added after ${c.type.toLowerCase()}` });
      d.goals.push(g);
      goalId = g.id;
      area = t.area;
    } else if (goalId) {
      area = d.goals.find((g) => g.id === goalId)?.area ?? null;
    }
    const task: Task = {
      id: id("t"), familyId: f.id, goalId, area, title: a.title, kind: a.mode === "one-off" ? "one-off" : "consult-action",
      minutes: a.minutes, dueDate: a.dueDate, week: familyWeek(f), status: "todo", points: d.config.pointsPerTask,
      createdBy: by, createdAt: now(), consultId,
    };
    d.tasks.push(task);
    c.goalUpdateDoneAt = now();
    notify(d, [f.parentUserId], "You have a new task in your PLECS portal", "/parent");
    audit(d, by, f.id, "Consult action published", `${c.type}: ${a.title}`);
    return { taskId: task.id, goalId };
  });
}

export function markConsultDone(consultId: string, by: string) {
  mutate((d) => {
    const c = d.consults.find((x) => x.id === consultId)!;
    c.goalUpdateDoneAt = now();
    audit(d, by, c.familyId, "Consult goal update completed", c.type);
  });
}

export function publishFeedback(
  familyId: string, by: string,
  fb: { sessionLabel: string; workedOn: string; wentWell: string; practiseAtHome: string; linkedGoalIds: string[]; newTask?: { title: string; goalId?: string; dueDate: string } },
) {
  mutate((d) => {
    const f = fam(d, familyId);
    const addedTaskIds: string[] = [];
    if (fb.newTask?.title) {
      const g = fb.newTask.goalId ? d.goals.find((x) => x.id === fb.newTask!.goalId) : null;
      const t: Task = {
        id: id("t"), familyId, goalId: g?.id ?? null, area: g?.area ?? null, title: fb.newTask.title, kind: "one-off", minutes: 10,
        dueDate: fb.newTask.dueDate, week: familyWeek(f), status: "todo", points: d.config.pointsPerTask, createdBy: by, createdAt: now(),
      };
      d.tasks.push(t);
      addedTaskIds.push(t.id);
    }
    d.feedback.unshift({
      id: id("fb"), familyId, practitionerId: by, sessionLabel: fb.sessionLabel, at: now(), workedOn: fb.workedOn, wentWell: fb.wentWell,
      practiseAtHome: fb.practiseAtHome, linkedGoalIds: fb.linkedGoalIds, addedTaskIds,
    });
    notify(d, [f.parentUserId], "New session feedback in your PLECS portal", "/parent/feedback");
    audit(d, by, familyId, "Session feedback published", fb.sessionLabel);
  });
}

export function addSchoolDate(familyId: string, by: string, sd: { title: string; kind: "School visit" | "Teacher meeting" | "Key date"; at: string; note?: string }) {
  mutate((d) => {
    d.schoolDates.push({ id: id("sd"), familyId, addedBy: by, ...sd });
    const f = fam(d, familyId);
    notify(d, [f.parentUserId], "A new school date was added", "/parent/school");
    audit(d, by, familyId, "School date added", sd.kind);
  });
}

// ── Ask Nat ─────────────────────────────────────────────────────────────────
export function logAskNat(familyId: string, question: string, answerId: string | null, urgent: boolean, goalId?: string) {
  mutate((d) => {
    d.askNat.unshift({ id: id("an"), familyId, question, answerId, at: now(), urgent, reviewed: false, goalId });
    const f = fam(d, familyId);
    if (urgent) notifyPractitioners(d, f, `Urgent Ask Nat message — ${f.childFirstName}'s family`, "/practitioner/ask-nat", "urgent");
  });
}
export function reviewAskNat(msgId: string, by: string) {
  mutate((d) => {
    const m = d.askNat.find((x) => x.id === msgId)!;
    m.reviewed = true;
    audit(d, by, m.familyId, "Ask Nat message reviewed", m.urgent ? "Urgent follow-up" : "");
  });
}
export function messagePractitioner(familyId: string, by: string, topic: string) {
  mutate((d) => {
    const f = fam(d, familyId);
    notifyPractitioners(d, f, `${f.childFirstName}'s family sent you a message`, `/practitioner/family/${f.id}`, "attention");
    audit(d, by, familyId, "Message to practitioner", topic);
  });
}

// ── Programs & areas ────────────────────────────────────────────────────────
export function setFamilyProgram(familyId: string, programId: string, areas: AreaId[], by: string) {
  return mutate((d) => {
    const f = fam(d, familyId);
    const before = new Set(f.enabledAreas);
    const after = new Set(areas);
    const added = areas.filter((a) => !before.has(a));
    const removed = f.enabledAreas.filter((a) => !after.has(a));
    f.programId = programId;
    f.enabledAreas = areas;
    removed.forEach((a) =>
      d.goals.forEach((g) => {
        if (g.familyId === f.id && g.area === a && (g.status === "active" || g.status === "suggested")) {
          g.status = "paused";
          g.pausedReason = "Area removed from plan";
        }
      }),
    );
    added.forEach((a) => {
      let restored = 0;
      d.goals.forEach((g) => {
        if (g.familyId === f.id && g.area === a && g.status === "paused" && g.pausedReason === "Area removed from plan") {
          g.status = "active";
          g.pausedReason = undefined;
          restored++;
        }
      });
      if (!restored) {
        if (AREAS[a].questionnaire) {
          d.questionnaires.push({
            id: id("q"), familyId: f.id, kind: "level", area: a, level: 1, status: "ready", answers: {}, openedAt: now(),
            dueDate: iso(addDays(startOfDay(), 10)), currentIndex: 0,
          });
        }
        notify(d, [f.parentUserId], `${AREAS[a].name} has been added to your plan`, AREAS[a].questionnaire ? "/parent/questionnaires" : "/parent/goals");
        notifyPractitioners(d, f, `${AREAS[a].name} ${AREAS[a].questionnaire ? "questionnaire" : "assessment"} is ready — ${f.childFirstName}'s family`, `/practitioner/family/${f.id}?tab=${AREAS[a].questionnaire ? "questionnaires" : "planning"}`);
      }
    });
    audit(d, by, f.id, "Program / areas changed", `${d.programs.find((p) => p.id === programId)?.name}: +${added.length} / −${removed.length}`);
    return { added, removed };
  });
}

// ── Assessments (code → target mapping) ─────────────────────────────────────
export function saveAssessment(familyId: string, area: AreaId, results: AssessmentResult["results"], by: string) {
  return mutate((d) => {
    const f = fam(d, familyId);
    d.assessments.push({ id: id("as"), familyId, area, at: now(), by, results });
    const codes = d.assessmentCodes.filter((c) => c.area === area);
    let graduated = 0;
    // achieved codes graduate matching active targets
    codes.filter((c) => results[c.code] === "achieved").forEach((c) =>
      c.templateIds.forEach((tid) => {
        const g = d.goals.find((x) => x.familyId === f.id && x.templateId === tid && x.status === "active");
        if (g) {
          g.status = "achieved";
          g.achievedAt = now();
          graduated++;
        }
      }),
    );
    // not-yet codes suggest targets using the same ordering + limit rules
    const notYet = new Set(codes.filter((c) => results[c.code] === "not-yet").flatMap((c) => c.templateIds));
    const taken = new Set(d.goals.filter((g) => g.familyId === f.id && g.templateId && g.status !== "upcoming").map((g) => g.templateId!));
    const pool = d.goalBank.filter((t) => notYet.has(t.id));
    const slots = Math.max(0, d.config.maxActivePerArea - activeInArea(d, f.id, area));
    const res = allocateArea(pool, {}, taken, slots, d.config);
    res.chosen.forEach((s) => {
      d.goals.push(newGoal(d, f, s.template, by, "assessment", "suggested", { explanation: `Suggested from assessment: code marked "not yet" and is step ${s.template.sequence} in ${AREAS[area].name}.` }));
    });
    audit(d, by, f.id, "Assessment entered", `${AREAS[area].name}: ${Object.keys(results).length} codes`);
    return { graduated, suggested: res.chosen.length, queued: res.queued.length };
  });
}

// ── Admin ───────────────────────────────────────────────────────────────────
export function changeRole(actor: User, userId: string, role: Role) {
  if (actor.role !== "admin") throw new Error("Only an admin can change roles.");
  mutate((d) => {
    const u = d.users.find((x) => x.id === userId)!;
    const from = u.role;
    u.role = role;
    audit(d, actor.id, null, "Role changed", `${u.name}: ${from} → ${role}`);
  });
}
export function setUserStatus(actor: User, userId: string, status: User["status"]) {
  if (actor.role !== "admin") throw new Error("Only an admin can change access.");
  mutate((d) => {
    const u = d.users.find((x) => x.id === userId)!;
    u.status = status;
    audit(d, actor.id, null, status === "removed" ? "Access removed" : "Access restored", u.name);
  });
}
export function inviteUser(actor: User, data: { name: string; email: string; orgId: string; title: string }) {
  mutate((d) => {
    d.users.push({ id: id("u"), role: "practitioner", status: "invited", twoFactor: "pending", ...data });
    audit(d, actor.id, null, "Practitioner invited", `${data.name} · ${d.organisations.find((o) => o.id === data.orgId)?.name}`);
  });
}
export function assignPractitioner(actor: User, familyId: string, userId: string, on: boolean) {
  mutate((d) => {
    const f = fam(d, familyId);
    f.practitionerIds = on ? [...new Set([...f.practitionerIds, userId])] : f.practitionerIds.filter((x) => x !== userId);
    audit(d, actor.id, familyId, on ? "Practitioner assigned" : "Practitioner unassigned", d.users.find((u) => u.id === userId)?.name ?? "");
  });
}
export function addOrganisation(actor: User, name: string, kind: "Partner centre" | "Certified practitioner", city: string) {
  mutate((d) => {
    d.organisations.push({ id: id("org"), name, kind, city, createdAt: now() });
    audit(d, actor.id, null, "Organisation created", name);
  });
}
export function upsertProgram(actor: User, p: Program) {
  mutate((d) => {
    const i = d.programs.findIndex((x) => x.id === p.id);
    if (i >= 0) d.programs[i] = p;
    else d.programs.push(p);
    audit(d, actor.id, null, i >= 0 ? "Program updated" : "Program created", p.name);
  });
}
export function upsertGoalTemplate(actor: User, t: GoalTemplate) {
  mutate((d) => {
    const i = d.goalBank.findIndex((x) => x.id === t.id);
    if (i >= 0) d.goalBank[i] = t;
    else d.goalBank.push(t);
    audit(d, actor.id, null, i >= 0 ? "Goal edited" : "Goal created", `${t.id} ${t.title}`);
  });
}
export function upsertResource(actor: User, r: Resource) {
  mutate((d) => {
    const i = d.resources.findIndex((x) => x.id === r.id);
    if (i >= 0) d.resources[i] = r;
    else d.resources.push(r);
    audit(d, actor.id, null, i >= 0 ? "Resource edited" : "Resource added", r.title);
  });
}
export function linkResourceToGoal(actor: User, templateId: string, resourceId: string, on: boolean) {
  mutate((d) => {
    const t = d.goalBank.find((x) => x.id === templateId)!;
    t.resourceIds = on ? [...new Set([...t.resourceIds, resourceId])] : t.resourceIds.filter((x) => x !== resourceId);
    audit(d, actor.id, null, on ? "Resource linked to goal" : "Resource unlinked", `${t.id}`);
  });
}
export function moveOnboardingStep(actor: User, stepId: string, dir: -1 | 1) {
  mutate((d) => {
    const step = d.onboarding.find((s) => s.id === stepId)!;
    const sameStage = d.onboarding.filter((s) => s.stage === step.stage).sort((a, b) => a.order - b.order);
    const i = sameStage.findIndex((s) => s.id === stepId);
    const j = i + dir;
    if (j < 0 || j >= sameStage.length) return;
    const other = sameStage[j];
    [step.order, other.order] = [other.order, step.order];
    audit(d, actor.id, null, "Get Started step reordered", step.title);
  });
}
export function upsertOnboardingStep(actor: User, s: OnboardingStep) {
  mutate((d) => {
    const i = d.onboarding.findIndex((x) => x.id === s.id);
    if (i >= 0) d.onboarding[i] = s;
    else d.onboarding.push({ ...s, order: Math.max(0, ...d.onboarding.map((x) => x.order)) + 1 });
    audit(d, actor.id, null, i >= 0 ? "Get Started step edited" : "Get Started step added", s.title);
  });
}
export function removeOnboardingStep(actor: User, stepId: string) {
  mutate((d) => {
    const s = d.onboarding.find((x) => x.id === stepId);
    d.onboarding = d.onboarding.filter((x) => x.id !== stepId);
    audit(d, actor.id, null, "Get Started step removed", s?.title ?? "");
  });
}
export function upsertNotice(actor: User, n: { id?: string; title: string; body: string; tone: "info" | "celebrate"; active: boolean }) {
  mutate((d) => {
    if (n.id) {
      const x = d.notices.find((y) => y.id === n.id)!;
      Object.assign(x, n);
    } else d.notices.unshift({ id: id("n"), at: now(), ...n, active: n.active });
    audit(d, actor.id, null, n.id ? "Notice updated" : "Notice published", n.title);
  });
}
export function updateConfig(actor: User, patch: Partial<DemoState["config"]>) {
  mutate((d) => {
    d.config = { ...d.config, ...patch };
    audit(d, actor.id, null, "Allocation rules updated", Object.keys(patch).join(", "));
  });
}
export function logView(actorId: string, familyId: string, what: string) {
  mutate((d) => {
    const last = d.audit[0];
    if (last && last.actorId === actorId && last.familyId === familyId && last.action === "Family profile viewed" && Date.now() - new Date(last.at).getTime() < 60_000) return;
    audit(d, actorId, familyId, "Family profile viewed", what);
  });
}
export function recordTiming(label: string, ms: number) {
  mutate((d) => {
    d.timings.unshift({ label, ms, at: now() });
    d.timings = d.timings.slice(0, 30);
  });
}
