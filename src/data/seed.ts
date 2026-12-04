// Fictional demonstration dataset. Every person, child and organisation here is invented.
// Dates are generated relative to "today" so the demo always looks current.

import { buildAssessmentCodes, buildGoalBank, buildResources } from "./goalBank";
import type {
  AllocationConfig, AreaId, AskNatMessage, AuditEntry, CheckIn, Consult, DemoState, Family, FamilyGoal,
  GoalTemplate, LearningForm, Notice, Notification, OnboardingStep, Organisation, PointEvent, Program,
  QuestionnaireRun, Rating, SchoolDate, SessionFeedback, Task, User,
} from "./types";
import {
  addDays, familyWeek, iso, mondayOf, nextReviewWeek, reviewsDone, startOfDay, weekEnd, weekStart,
} from "@/lib/dates";
import { AREA_ORDER, SCREENER_AREAS } from "@/lib/areas";

export const STATE_VERSION = 7;

export const DEFAULT_CONFIG: AllocationConfig = {
  maxActivePerArea: 2,
  maxActiveTotal: 14,
  gatewayMode: "first",
  graduationReviews: 2,
  graduationMinPoints: 10,
  pointsPerLevel: 100,
  pointsPerTask: 5,
  pointsPerRatingStep: 5,
  levelUnlockShare: 0.75,
  goalsPerLevelTarget: 10,
};

// Deterministic PRNG so the "random" history is identical on every reset.
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface AreaSpec { pts: number; achieved: number; active: number; ratings?: Rating[][]; achievedIds?: string[]; activeIds?: string[] }
interface Profile {
  id: string; orgId: string; child: string; age: number; year: string; parent: string; parentUserId: string;
  program: "intensive" | "foundations"; week: number; practitioners: string[]; engagement: number;
  checkinThisWeek: boolean; learningThisWeek: boolean; missedLastWeek?: boolean;
  areas: Partial<Record<AreaId, AreaSpec>>;
}

const INTENSIVE: AreaId[] = [...AREA_ORDER];
const FOUNDATIONS: AreaId[] = ["parent", "sleep", "nutrition", "social", "motor"];

const PROFILES: Profile[] = [
  {
    id: "fam-oliver", orgId: "org-plecs", child: "Oliver", age: 6, year: "Year 1", parent: "Sarah", parentUserId: "u-sarah",
    program: "intensive", week: 14, practitioners: ["u-emma", "u-priya", "u-james"], engagement: 0.86,
    checkinThisWeek: false, learningThisWeek: false,
    areas: {
      parent: { pts: 180, achieved: 8, active: 2, ratings: [[2, 3], [2, 2]] },
      sleep: {
        pts: 170, achieved: 7, active: 2, ratings: [[2, 3], [1, 2]],
        achievedIds: ["SL1-01", "SL1-02", "SL1-03", "SL1-04", "SL1-05", "SL1-06", "SL2-03"],
        activeIds: ["SL2-01", "SL2-02"],
      },
      nutrition: { pts: 60, achieved: 6, active: 1, ratings: [[2, 2]] },
      social: { pts: 50, achieved: 5, active: 2, ratings: [[1, 2], [2, 2]] },
      motor: { pts: 180, achieved: 8, active: 2, ratings: [[2, 3], [1, 2]] },
      literacy: { pts: 40, achieved: 4, active: 2, ratings: [[1, 2], [2, 2]] },
      numeracy: { pts: 30, achieved: 3, active: 2, ratings: [[1, 1], [1, 2]] },
      cognition: { pts: 50, achieved: 5, active: 2, ratings: [[2, 2], [2, 3]] },
      sensory: { pts: 60, achieved: 6, active: 2, ratings: [[2, 3], [1, 2]] },
    },
  },
  {
    id: "fam-mia", orgId: "org-plecs", child: "Mia", age: 5, year: "Pre-primary", parent: "Jess", parentUserId: "u-jess",
    program: "foundations", week: 9, practitioners: ["u-emma"], engagement: 0.82,
    checkinThisWeek: true, learningThisWeek: true,
    areas: {
      parent: { pts: 45, achieved: 3, active: 2, ratings: [[2], [1]] },
      sleep: { pts: 55, achieved: 3, active: 2, ratings: [[2], [2]] },
      nutrition: { pts: 40, achieved: 2, active: 1, ratings: [[1]] },
      social: { pts: 35, achieved: 2, active: 2, ratings: [[1], [2]] },
      motor: { pts: 50, achieved: 3, active: 2, ratings: [[2], [2]] },
    },
  },
  {
    id: "fam-noah", orgId: "org-plecs", child: "Noah", age: 7, year: "Year 2", parent: "Ben", parentUserId: "u-ben",
    program: "intensive", week: 26, practitioners: ["u-emma", "u-priya", "u-james"], engagement: 0.92,
    checkinThisWeek: true, learningThisWeek: true,
    areas: {
      parent: { pts: 150, achieved: 10, active: 2, ratings: [[2, 2, 3], [1, 2, 2]] },
      sleep: { pts: 130, achieved: 9, active: 2, ratings: [[2, 3, 3], [2, 2, 2]] },
      nutrition: { pts: 120, achieved: 8, active: 2, ratings: [[1, 2, 2], [2, 2, 3]] },
      social: { pts: 110, achieved: 8, active: 2, ratings: [[2, 2, 2], [1, 1, 2]] },
      motor: { pts: 140, achieved: 9, active: 2, ratings: [[2, 3, 4], [2, 2, 3]] },
      literacy: { pts: 70, achieved: 5, active: 2, ratings: [[1, 2, 2], [2, 2, 2]] },
      numeracy: { pts: 60, achieved: 4, active: 2, ratings: [[2, 2, 2], [1, 2, 2]] },
      cognition: { pts: 80, achieved: 5, active: 2, ratings: [[2, 2, 3], [2, 2, 2]] },
      sensory: { pts: 90, achieved: 6, active: 2, ratings: [[2, 3, 2], [1, 2, 2]] },
    },
  },
  {
    id: "fam-ava", orgId: "org-plecs", child: "Ava", age: 6, year: "Year 1", parent: "Hannah", parentUserId: "u-hannah",
    program: "intensive", week: 31, practitioners: ["u-emma", "u-priya"], engagement: 0.74,
    checkinThisWeek: true, learningThisWeek: false,
    areas: {
      parent: { pts: 140, achieved: 9, active: 2, ratings: [[2, 2], [1, 2]] },
      sleep: { pts: 115, achieved: 8, active: 2, ratings: [[2, 2], [2, 3]] },
      nutrition: { pts: 95, achieved: 7, active: 2, ratings: [[1, 2], [2, 2]] },
      social: { pts: 85, achieved: 6, active: 2, ratings: [[1, 1], [2, 2]] },
      motor: { pts: 120, achieved: 8, active: 2, ratings: [[2, 2], [2, 2]] },
      literacy: { pts: 55, achieved: 4, active: 2, ratings: [[1, 2], [2, 2]] },
      numeracy: { pts: 65, achieved: 4, active: 2, ratings: [[2, 2], [2, 2]] },
      cognition: { pts: 60, achieved: 4, active: 2, ratings: [[1, 2], [2, 2]] },
      sensory: { pts: 75, achieved: 5, active: 2, ratings: [[2, 2], [1, 2]] },
    },
  },
  {
    id: "fam-leo", orgId: "org-plecs", child: "Leo", age: 8, year: "Year 3", parent: "Tom", parentUserId: "u-tom",
    program: "foundations", week: 5, practitioners: ["u-emma"], engagement: 0.52,
    checkinThisWeek: false, learningThisWeek: false, missedLastWeek: true,
    areas: {
      parent: { pts: 25, achieved: 1, active: 2 },
      sleep: { pts: 30, achieved: 1, active: 2 },
      nutrition: { pts: 20, achieved: 0, active: 2 },
      social: { pts: 15, achieved: 0, active: 1 },
      motor: { pts: 35, achieved: 1, active: 2 },
    },
  },
  {
    id: "fam-isla", orgId: "org-plecs", child: "Isla", age: 5, year: "Pre-primary", parent: "Kate", parentUserId: "u-kate",
    program: "intensive", week: 40, practitioners: ["u-emma", "u-priya"], engagement: 0.88,
    checkinThisWeek: true, learningThisWeek: true,
    areas: {
      parent: { pts: 210, achieved: 11, active: 2, ratings: [[2, 3, 2], [2, 2, 2]] },
      sleep: { pts: 190, achieved: 10, active: 2, ratings: [[2, 3, 4], [2, 2, 3]] },
      nutrition: { pts: 160, achieved: 9, active: 2, ratings: [[2, 2, 2], [1, 2, 2]] },
      social: { pts: 140, achieved: 9, active: 2, ratings: [[2, 2, 3], [1, 2, 2]] },
      motor: { pts: 175, achieved: 10, active: 2, ratings: [[2, 2, 2], [2, 3, 2]] },
      literacy: { pts: 95, achieved: 5, active: 2, ratings: [[2, 2, 2], [1, 2, 2]] },
      numeracy: { pts: 85, achieved: 4, active: 2, ratings: [[2, 2, 2], [2, 2, 2]] },
      cognition: { pts: 105, achieved: 6, active: 2, ratings: [[2, 2, 3], [2, 2, 2]] },
      sensory: { pts: 110, achieved: 7, active: 2, ratings: [[2, 2, 2], [2, 3, 2]] },
    },
  },
  {
    id: "fam-lucas", orgId: "org-plecs", child: "Lucas", age: 7, year: "Year 2", parent: "Amira", parentUserId: "u-amira",
    program: "foundations", week: 20, practitioners: ["u-emma"], engagement: 0.62,
    checkinThisWeek: true, learningThisWeek: false, missedLastWeek: true,
    areas: {
      parent: { pts: 95, achieved: 6, active: 2, ratings: [[1, 2, 2], [2, 2, 2]] },
      sleep: { pts: 70, achieved: 5, active: 2, ratings: [[1, 1, 2], [2, 2, 2]] },
      nutrition: { pts: 80, achieved: 5, active: 2, ratings: [[2, 2, 2], [1, 2, 2]] },
      social: { pts: 60, achieved: 4, active: 2, ratings: [[1, 2, 2], [1, 1, 2]] },
      motor: { pts: 105, achieved: 6, active: 2, ratings: [[2, 2, 3], [2, 2, 2]] },
    },
  },
  {
    id: "fam-ruby", orgId: "org-plecs", child: "Ruby", age: 6, year: "Year 1", parent: "Chloe", parentUserId: "u-chloe",
    program: "intensive", week: 47, practitioners: ["u-emma", "u-priya", "u-james"], engagement: 0.95,
    checkinThisWeek: true, learningThisWeek: true,
    areas: {
      parent: { pts: 250, achieved: 11, active: 2, ratings: [[3, 4, 3], [2, 2, 3]] },
      sleep: { pts: 230, achieved: 11, active: 2, ratings: [[2, 3, 2], [2, 2, 2]] },
      nutrition: { pts: 205, achieved: 11, active: 2, ratings: [[2, 2, 3], [2, 2, 2]] },
      social: { pts: 180, achieved: 9, active: 2, ratings: [[2, 2, 2], [2, 3, 2]] },
      motor: { pts: 215, achieved: 10, active: 2, ratings: [[2, 2, 2], [2, 2, 3]] },
      literacy: { pts: 120, achieved: 6, active: 2, ratings: [[2, 2, 3], [2, 2, 2]] },
      numeracy: { pts: 110, achieved: 5, active: 2, ratings: [[2, 2, 2], [2, 2, 3]] },
      cognition: { pts: 125, achieved: 6, active: 2, ratings: [[2, 3, 2], [2, 2, 2]] },
      sensory: { pts: 130, achieved: 7, active: 2, ratings: [[2, 2, 2], [2, 2, 3]] },
    },
  },
  // Second organisation — demonstrates multi-organisation separation.
  {
    id: "fam-archie", orgId: "org-bright", child: "Archie", age: 6, year: "Year 1", parent: "Lauren", parentUserId: "u-lauren",
    program: "foundations", week: 11, practitioners: ["u-daniel"], engagement: 0.78,
    checkinThisWeek: true, learningThisWeek: true,
    areas: {
      parent: { pts: 60, achieved: 3, active: 2, ratings: [[2], [1]] },
      sleep: { pts: 45, achieved: 2, active: 2, ratings: [[1], [2]] },
      nutrition: { pts: 55, achieved: 3, active: 2, ratings: [[2], [2]] },
      social: { pts: 40, achieved: 2, active: 2, ratings: [[1], [1]] },
      motor: { pts: 65, achieved: 4, active: 2, ratings: [[2], [2]] },
    },
  },
  {
    id: "fam-zoe", orgId: "org-bright", child: "Zoe", age: 7, year: "Year 2", parent: "Mei", parentUserId: "u-mei",
    program: "intensive", week: 3, practitioners: ["u-daniel"], engagement: 0.7,
    checkinThisWeek: false, learningThisWeek: false,
    areas: {
      parent: { pts: 15, achieved: 0, active: 2 }, sleep: { pts: 20, achieved: 0, active: 2 },
      nutrition: { pts: 15, achieved: 0, active: 2 }, social: { pts: 10, achieved: 0, active: 1 },
      motor: { pts: 20, achieved: 0, active: 2 }, literacy: { pts: 10, achieved: 0, active: 1 },
      numeracy: { pts: 10, achieved: 0, active: 1 }, cognition: { pts: 10, achieved: 0, active: 1 },
      sensory: { pts: 15, achieved: 0, active: 1 },
    },
  },
];

// Goals ready to graduate: parent has submitted two qualifying ratings, awaiting confirmation.
// (Noah ×2, Isla ×1, Ruby ×1) — encoded through the ratings above: last two reviews 3–4.

export function buildSeed(): DemoState {
  const rnd = mulberry32(20261204);
  const now = new Date();
  const today = startOfDay(now);
  let n = 0;
  const uid = (p: string) => `${p}-${(++n).toString(36)}`;
  const ago = (d: number) => iso(new Date(now.getTime() - d * 86_400_000));

  const organisations: Organisation[] = [
    { id: "org-plecs", name: "PLECS Learning · Perth", kind: "PLECS", city: "Perth, WA", createdAt: iso(addDays(today, -400)) },
    { id: "org-bright", name: "Bright Steps Centre (sample partner)", kind: "Partner centre", city: "Bunbury, WA", createdAt: iso(addDays(today, -90)) },
  ];

  const programs: Program[] = [
    {
      id: "intensive", name: "Intensive", areas: INTENSIVE, centreSessions: true,
      description: "All nine goal areas with centre sessions and parent coaching.",
      delivery: "Centre sessions plus parent coaching",
    },
    {
      id: "foundations", name: "Foundations", areas: FOUNDATIONS, centreSessions: false,
      description: "Five whole-child foundations, coached remotely with the parent.",
      delivery: "Mostly remote, with a practitioner coaching the parent",
    },
  ];

  const users: User[] = [
    { id: "u-admin", name: "Program Admin", role: "admin", orgId: null, title: "PLECS administrator (demo)", email: "admin@example.test", status: "active", twoFactor: "app" },
    { id: "u-emma", name: "Emma", role: "practitioner", orgId: "org-plecs", title: "Parent coach", email: "emma@example.test", status: "active", twoFactor: "app" },
    { id: "u-priya", name: "Priya", role: "practitioner", orgId: "org-plecs", title: "Nutrition practitioner", email: "priya@example.test", status: "active", twoFactor: "app" },
    { id: "u-james", name: "James", role: "practitioner", orgId: "org-plecs", title: "Education practitioner", email: "james@example.test", status: "active", twoFactor: "app" },
    { id: "u-daniel", name: "Daniel", role: "practitioner", orgId: "org-bright", title: "Parent coach", email: "daniel@example.test", status: "active", twoFactor: "app" },
    { id: "u-grace", name: "Grace", role: "practitioner", orgId: "org-bright", title: "Movement practitioner", email: "grace@example.test", status: "invited", twoFactor: "pending" },
  ];
  PROFILES.forEach((p) =>
    users.push({
      id: p.parentUserId, name: p.parent, role: "parent", orgId: p.orgId, title: `Parent of ${p.child}`,
      email: `${p.parent.toLowerCase()}@example.test`, status: "active",
      twoFactor: p.parentUserId === "u-tom" ? "sms" : p.parentUserId === "u-amira" ? "email" : "app",
      notifyPref: p.parentUserId === "u-ben" ? "daily" : "instant",
    }),
  );

  const goalBank = buildGoalBank();
  const byArea = (a: AreaId) =>
    goalBank.filter((t) => t.area === a).sort((x, y) => x.level - y.level || x.sequence - y.sequence);
  const tpl = (id: string) => goalBank.find((t) => t.id === id)!;

  const families: Family[] = [];
  const goals: FamilyGoal[] = [];
  const tasks: Task[] = [];
  const points: PointEvent[] = [];
  const checkIns: CheckIn[] = [];
  const learningForms: LearningForm[] = [];
  const questionnaires: QuestionnaireRun[] = [];
  const resources = buildResources();

  for (const p of PROFILES) {
    const start = addDays(mondayOf(now), -(p.week - 1) * 7);
    const fam: Family = {
      id: p.id, orgId: p.orgId, childFirstName: p.child, childAge: p.age, schoolYear: p.year,
      parentUserId: p.parentUserId, parentFirstName: p.parent, programId: p.program,
      enabledAreas: p.program === "intensive" ? [...INTENSIVE] : [...FOUNDATIONS],
      practitionerIds: p.practitioners, programStart: iso(start), consentAt: iso(addDays(start, -5)), status: "active",
    };
    families.push(fam);
    const week = familyWeek(fam, now);
    const done = reviewsDone(week);
    const nextRev = nextReviewWeek(week);
    const lead = p.practitioners[0];
    const accountability = iso(weekEnd(fam, Math.min(52, nextRev)));

    // Baseline screener + level-1 questionnaires (week 1)
    const screenerAnswers: Record<string, Rating> = {};
    const level1Answers: Record<string, Record<string, Rating>> = {};

    for (const areaId of fam.enabledAreas) {
      const spec = p.areas[areaId];
      if (!spec) continue;
      const ordered = byArea(areaId);
      const achievedT = spec.achievedIds ? spec.achievedIds.map(tpl) : ordered.slice(0, spec.achieved);
      const remaining = ordered.filter((t) => !achievedT.includes(t));
      const activeT = spec.activeIds ? spec.activeIds.map(tpl) : remaining.slice(0, spec.active);
      const upcomingT = remaining.filter((t) => !activeT.includes(t)).slice(0, 2);

      // Baseline questionnaire answers: achieved goals started low and climbed; active start 1–2.
      const recordBaseline = (t: GoalTemplate, r: Rating) => {
        if (t.level === 1 && SCREENER_AREAS.includes(areaId)) {
          if (t.sequence <= 4) screenerAnswers[t.id] = r;
          (level1Answers[areaId] ??= {})[t.id] = r;
        }
      };

      const span = Math.max(2, Math.floor((week - 1) / Math.max(1, Math.ceil(achievedT.length / 2))));
      achievedT.forEach((t, i) => {
        const startW = 1 + Math.floor(i / 2) * span;
        const endW = Math.min(week - 1, startW + span - 1);
        const achievedAt = iso(addDays(weekEnd(fam, Math.max(1, endW)), -1));
        recordBaseline(t, (1 + Math.floor(rnd() * 2)) as Rating);
        const g: FamilyGoal = {
          id: uid("g"), familyId: fam.id, templateId: t.id, title: t.title, area: areaId, level: t.level,
          status: "achieved", source: SCREENER_AREAS.includes(areaId) ? "questionnaire" : "assessment",
          addedBy: lead, addedAt: iso(weekStart(fam, startW)), accountabilityDate: achievedAt,
          startWeek: startW, endWeek: Math.max(startW, endW), achievedAt,
          ratings: [
            { review: Math.max(1, Math.round(endW / 6) - 1), rating: 3, by: fam.parentUserId, at: achievedAt, confirmed: true },
            { review: Math.max(2, Math.round(endW / 6)), rating: 4, by: fam.parentUserId, at: achievedAt, confirmed: true },
          ],
          recommendations: [], comments: [], extraResourceIds: [],
        };
        goals.push(g);
      });

      activeT.forEach((t, i) => {
        const pattern = spec.ratings?.[i] ?? [];
        const usable = pattern.slice(-Math.max(0, done));
        const startW = Math.max(1, week - 3 - i * 2 - (usable.length > 1 ? 6 : 0));
        recordBaseline(t, (pattern[0] ?? 1) as Rating);
        const g: FamilyGoal = {
          id: uid("g"), familyId: fam.id, templateId: t.id, title: t.title, area: areaId, level: t.level,
          status: "active", source: areaId === "literacy" || areaId === "numeracy" ? "assessment" : i === 1 && week > 8 ? "call" : "questionnaire",
          addedBy: lead, addedAt: iso(weekStart(fam, startW)), accountabilityDate: accountability,
          startWeek: startW, endWeek: Math.min(52, nextRev + 6),
          ratings: usable.map((r, k) => {
            const review = done - usable.length + 1 + k;
            const last = k === usable.length - 1;
            return {
              review, rating: r, by: fam.parentUserId,
              at: iso(weekEnd(fam, review * 6)),
              confirmed: !(last && r >= 3 && (usable[k - 1] ?? 0) >= 3),
            };
          }),
          recommendations: [], comments: [], extraResourceIds: [],
        };
        goals.push(g);
        points.push({
          id: uid("pt"), familyId: fam.id, area: areaId, points: 15, reason: "history", goalId: g.id,
          note: "Activities completed since this goal started", by: fam.parentUserId, at: iso(weekEnd(fam, Math.max(1, week - 1))),
        });
      });

      upcomingT.forEach((t, i) => {
        const startW = Math.min(51, nextRev + 1 + i * 6);
        if (t.level === 1) recordBaseline(t, (1 + Math.floor(rnd() * 2)) as Rating);
        goals.push({
          id: uid("g"), familyId: fam.id, templateId: t.id, title: t.title, area: areaId, level: t.level,
          status: "upcoming", source: "questionnaire", addedBy: lead, addedAt: iso(weekStart(fam, Math.max(1, week - 2))),
          accountabilityDate: iso(weekEnd(fam, Math.min(52, startW + 6))), startWeek: startW, endWeek: Math.min(52, startW + 11),
          ratings: [], recommendations: [], comments: [], extraResourceIds: [],
        });
      });

      // Points history: spread the remaining total across past weeks (weekly summaries).
      const activePts = activeT.length * 15;
      let rest = Math.max(0, spec.pts - activePts);
      const weeks = Math.max(1, week - 1);
      for (let w = 1; w <= weeks && rest > 0; w++) {
        const share = w === weeks ? rest : Math.min(rest, Math.round((spec.pts - activePts) / weeks + (rnd() - 0.5) * 4));
        if (share <= 0) continue;
        rest -= share;
        points.push({
          id: uid("pt"), familyId: fam.id, area: areaId, points: share, reason: "history",
          note: `Week ${w} summary`, by: fam.parentUserId, at: iso(addDays(weekEnd(fam, w), -1)),
        });
      }
    }

    // Questionnaire runs: screener + Level 1 questionnaires completed in week 1–2
    if (Object.keys(screenerAnswers).length) {
      questionnaires.push({
        id: uid("q"), familyId: fam.id, kind: "screener", area: null, level: null, status: "completed",
        answers: screenerAnswers, openedAt: iso(weekStart(fam, 1)), dueDate: iso(weekEnd(fam, 1)),
        completedAt: iso(addDays(weekStart(fam, 1), 2)), completedWith: "parent", currentIndex: 0,
      });
    }
    Object.entries(level1Answers).forEach(([areaId, answers]) => {
      questionnaires.push({
        id: uid("q"), familyId: fam.id, kind: "level", area: areaId as AreaId, level: 1, status: "completed",
        answers, openedAt: iso(weekStart(fam, 1)), dueDate: iso(weekEnd(fam, 2)),
        completedAt: iso(addDays(weekStart(fam, 1), 4)), completedWith: areaId === "parent" ? "together" : "parent", currentIndex: 0,
      });
    });

    // Weekly task history (last 12 weeks) — practice activities and learning, for engagement analytics.
    const activeGoals = goals.filter((g) => g.familyId === fam.id && g.status === "active");
    for (let w = Math.max(1, week - 12); w < week; w++) {
      const picks = activeGoals.filter((_, i) => (i + w) % 3 === 0).slice(0, 4);
      picks.forEach((g) => {
        const t = tpl(g.templateId!);
        const doneIt = rnd() < p.engagement;
        tasks.push({
          id: uid("t"), familyId: fam.id, goalId: g.id, area: g.area, title: t.activities[w % t.activities.length],
          kind: "activity", minutes: 10 + Math.floor(rnd() * 3) * 5, dueDate: iso(weekEnd(fam, w)), week: w,
          status: doneIt ? "done" : "todo", completedAt: doneIt ? iso(addDays(weekStart(fam, w), 1 + Math.floor(rnd() * 5))) : undefined,
          points: 5, createdBy: lead, createdAt: iso(weekStart(fam, w)),
        });
      });
      const learnDone = rnd() < p.engagement - 0.08;
      tasks.push({
        id: uid("t"), familyId: fam.id, goalId: null, area: null, title: "Watch this week's learning resource", kind: "learning",
        minutes: 12, dueDate: iso(weekEnd(fam, w)), week: w, status: learnDone ? "done" : "todo",
        completedAt: learnDone ? iso(addDays(weekStart(fam, w), 3)) : undefined, points: 0, createdBy: lead,
        createdAt: iso(weekStart(fam, w)), resourceId: resources[(w + 1) % resources.length].id,
      });

      const lastWeek = w === week - 1;
      const submitted = lastWeek && p.missedLastWeek ? false : rnd() < p.engagement + 0.05;
      if (submitted) {
        checkIns.push({
          id: uid("ci"), familyId: fam.id, week: w, submittedAt: iso(addDays(weekStart(fam, w), 5 + Math.floor(rnd() * 2))),
          mood: (3 + Math.floor(rnd() * 3)) as CheckIn["mood"], practisedGoalIds: activeGoals.slice(0, 2).map((g) => g.id),
          wins: SAMPLE_WINS[Math.floor(rnd() * SAMPLE_WINS.length)], struggles: SAMPLE_STRUGGLES[Math.floor(rnd() * SAMPLE_STRUGGLES.length)],
          wantsSupport: rnd() < 0.15, readByPractitioner: true,
        });
      }
      if ((lastWeek && p.missedLastWeek) ? false : rnd() < p.engagement - 0.05) {
        learningForms.push({
          id: uid("lf"), familyId: fam.id, week: w, submittedAt: iso(addDays(weekStart(fam, w), 6)),
          resourceId: resources[(w + 1) % resources.length].id, learned: SAMPLE_LEARNED[Math.floor(rnd() * SAMPLE_LEARNED.length)],
          willTry: SAMPLE_TRY[Math.floor(rnd() * SAMPLE_TRY.length)], question: "", readByPractitioner: true,
        });
      }
    }

    // This week's check-in / learnings for families who have already submitted
    const thisStart = weekStart(fam, week).getTime();
    const submittedThisWeek = () => iso(new Date(thisStart + (now.getTime() - thisStart) * (0.35 + rnd() * 0.5)));
    if (p.checkinThisWeek) {
      checkIns.push({
        id: uid("ci"), familyId: fam.id, week, submittedAt: submittedThisWeek(), mood: (3 + Math.floor(rnd() * 3)) as CheckIn["mood"],
        practisedGoalIds: activeGoals.slice(0, 3).map((g) => g.id), wins: SAMPLE_WINS[Math.floor(rnd() * SAMPLE_WINS.length)],
        struggles: SAMPLE_STRUGGLES[Math.floor(rnd() * SAMPLE_STRUGGLES.length)], wantsSupport: p.id === "fam-lucas",
        readByPractitioner: p.id !== "fam-lucas" && p.id !== "fam-isla",
      });
    }
    if (p.learningThisWeek) {
      learningForms.push({
        id: uid("lf"), familyId: fam.id, week, submittedAt: submittedThisWeek(), resourceId: "r-wind-down",
        learned: SAMPLE_LEARNED[Math.floor(rnd() * SAMPLE_LEARNED.length)], willTry: SAMPLE_TRY[Math.floor(rnd() * SAMPLE_TRY.length)],
        question: p.id === "fam-noah" ? "Is it OK to do the routine in a different order on weekends?" : "", readByPractitioner: p.id !== "fam-noah",
      });
    }

    // This week's activities for every family (Oliver's are hand-written below)
    if (p.id !== "fam-oliver") {
      activeGoals.slice(0, 4).forEach((g, i) => {
        const t = tpl(g.templateId!);
        const doneIt = rnd() < p.engagement * 0.6;
        tasks.push({
          id: uid("t"), familyId: fam.id, goalId: g.id, area: g.area, title: t.activities[i % t.activities.length], kind: "activity",
          minutes: 10 + i * 5, dueDate: iso(weekEnd(fam, week)), week, status: doneIt ? "done" : "todo",
          completedAt: doneIt ? iso(new Date(thisStart + (now.getTime() - thisStart) * 0.5)) : undefined,
          points: 5, createdBy: lead, createdAt: iso(weekStart(fam, week)),
        });
      });
    }
  }

  // ── Oliver: hand-crafted week for the presentation flow ───────────────────
  const oliver = families.find((f) => f.id === "fam-oliver")!;
  const ow = familyWeek(oliver, now);
  const og = (tid: string) => goals.find((g) => g.familyId === oliver.id && g.templateId === tid)!;
  const sleepGoal = og("SL2-01");
  const socialGoal = goals.find((g) => g.familyId === oliver.id && g.area === "social" && g.status === "active" && g.templateId === "SE1-06")!;
  const motorGoal = goals.find((g) => g.familyId === oliver.id && g.area === "motor" && g.status === "active")!;
  const litGoal = goals.find((g) => g.familyId === oliver.id && g.area === "literacy" && g.status === "active")!;
  const wEnd = iso(weekEnd(oliver, ow));
  const wStart = weekStart(oliver, ow);
  const mk = (t: Partial<Task> & Pick<Task, "title" | "kind">): Task => ({
    id: uid("t"), familyId: oliver.id, goalId: null, area: null, minutes: 10, dueDate: wEnd, week: ow, status: "todo",
    points: 5, createdBy: "u-emma", createdAt: iso(wStart), ...t,
  });
  tasks.push(
    mk({ title: "Practise the bedtime routine", kind: "activity", goalId: sleepGoal.id, area: "sleep", minutes: 20, id: "t-oliver-sleep" }),
    mk({ title: "Prepare a protein and fibre breakfast", kind: "consult-action", area: "nutrition", minutes: 15, createdBy: "u-priya" }),
    mk({ title: "Practise naming feelings", kind: "activity", goalId: socialGoal?.id ?? null, area: "social", minutes: 10 }),
    mk({
      title: "Complete a movement activity", kind: "activity", goalId: motorGoal.id, area: "motor", minutes: 20, status: "done",
      completedAt: iso(new Date(Math.max(wStart.getTime() + 3600_000, now.getTime() - 26 * 3600_000))), note: "Scootered to the park after school!",
    }),
    mk({ title: "Watch this week's parent learning resource", kind: "learning", minutes: 9, points: 0, resourceId: "r-wind-down" }),
    mk({ title: "Complete the weekly check-in", kind: "form", minutes: 5, points: 0, formType: "checkin" }),
    mk({ title: "Submit weekly learnings", kind: "form", minutes: 5, points: 0, formType: "learnings" }),
    mk({
      title: "Practise 5 letter-sound cards each day", kind: "one-off", goalId: litGoal.id, area: "literacy", minutes: 10,
      dueDate: iso(addDays(today, -3)), week: ow - 1, createdBy: "u-james", createdAt: iso(addDays(today, -10)),
    }),
  );
  // Award points for the already-completed movement activity
  const movementTask = tasks.find((t) => t.familyId === oliver.id && t.title === "Complete a movement activity")!;
  points.push({
    id: uid("pt"), familyId: oliver.id, area: "motor", points: 5, reason: "task", taskId: movementTask.id, goalId: motorGoal.id,
    by: "u-sarah", at: movementTask.completedAt!,
  });
  // Rebalance so Motor still shows exactly 80% toward Level 2 (the brief's snapshot)
  const motorHistory = points.filter((pt) => pt.familyId === oliver.id && pt.area === "motor" && pt.reason === "history" && !pt.goalId);
  motorHistory[motorHistory.length - 1].points -= 5;

  // Sleep goal detail content
  sleepGoal.recommendations.push(
    { id: uid("rec"), by: "u-emma", at: iso(addDays(today, -6)), text: "Try starting the routine 10 minutes earlier on school nights — bath, pyjamas, two books, lights out. Keep the order the same every night." },
    { id: uid("rec"), by: "u-emma", at: iso(addDays(today, -20)), text: "A picture chart on the bedroom door can help Oliver lead the routine himself." },
  );
  sleepGoal.extraResourceIds.push("r-routine-chart");
  sleepGoal.comments.push(
    { id: uid("c"), by: "u-sarah", at: iso(addDays(today, -5)), text: "The picture chart is working really well! Bedtime took 25 minutes instead of 45 last night." },
    { id: uid("c"), by: "u-emma", at: iso(addDays(today, -4)), text: "That's wonderful, Sarah! Keep the order exactly the same this week and let him tick each picture off." },
  );
  sleepGoal.note = "Chosen together on the Round 2 planning call.";

  // Oliver: Nutrition Level 2 questionnaire is ready (Level 1 gateways held, 6 of 7 achieved → unlock)
  questionnaires.push({
    id: "q-oliver-nu2", familyId: oliver.id, kind: "level", area: "nutrition", level: 2, status: "ready", answers: {},
    openedAt: iso(addDays(today, -2)), dueDate: iso(weekEnd(oliver, nextReviewWeek(ow) - 1)), currentIndex: 0,
  });
  // Earlier completed Level 2 questionnaires (give baseline ratings for future goals)
  const l2 = (area: AreaId, ans: Record<string, Rating>, wk: number): QuestionnaireRun => ({
    id: uid("q"), familyId: oliver.id, kind: "level", area, level: 2, status: "completed", answers: ans,
    openedAt: iso(weekStart(oliver, wk)), dueDate: iso(weekEnd(oliver, wk + 1)), completedAt: iso(addDays(weekStart(oliver, wk), 3)),
    completedWith: "parent", currentIndex: 0,
  });
  questionnaires.push(
    l2("sleep", { "SL2-01": 1, "SL2-02": 1, "SL2-03": 2, "SL2-04": 2, "SL2-05": 1 }, 6),
    l2("parent", { "PC2-01": 2, "PC2-02": 1, "PC2-03": 1, "PC2-04": 2, "PC2-05": 2 }, 5),
    l2("motor", { "MM2-01": 2, "MM2-02": 1, "MM2-03": 1, "MM2-04": 1, "MM2-05": 2 }, 6),
  );

  // Leo: a Level 1 questionnaire saved part-way (save-and-return)
  const leo = families.find((f) => f.id === "fam-leo")!;
  questionnaires.push({
    id: uid("q"), familyId: leo.id, kind: "level", area: "social", level: 1, status: "in-progress",
    answers: { "SE1-01": 2, "SE1-02": 1, "SE1-03": 2 }, openedAt: iso(addDays(today, -6)), dueDate: iso(addDays(today, 4)), currentIndex: 3,
  });

  // Overdue consult actions (Noah, Lucas)
  for (const [fid, title, by] of [
    ["fam-noah", "Book the hearing check with your GP", "u-emma"],
    ["fam-lucas", "Set up the calm corner together", "u-emma"],
  ] as const) {
    const fam = families.find((f) => f.id === fid)!;
    tasks.push({
      id: uid("t"), familyId: fid, goalId: null, area: fid === "fam-lucas" ? "social" : null, title, kind: "consult-action",
      minutes: 15, dueDate: iso(addDays(today, -4)), week: familyWeek(fam, now) - 1, status: "todo", points: 5,
      createdBy: by, createdAt: iso(addDays(today, -12)),
    });
  }

  // ── Consults ──────────────────────────────────────────────────────────────
  const consults: Consult[] = [];
  const at = (d: number, h: number) => { const x = addDays(today, d); x.setHours(h, 0, 0, 0); return iso(x); };
  consults.push(
    { id: "c-oliver-last", familyId: "fam-oliver", type: "Parent coaching", practitionerId: "u-emma", at: at(-1, 10) },
    { id: uid("cs"), familyId: "fam-oliver", type: "Parent coaching", practitionerId: "u-emma", at: at(-15, 10), goalUpdateDoneAt: at(-14, 9) },
    { id: uid("cs"), familyId: "fam-oliver", type: "Nutrition consult", practitionerId: "u-priya", at: at(-8, 14), goalUpdateDoneAt: at(-8, 16) },
    { id: uid("cs"), familyId: "fam-oliver", type: "Parent coaching", practitionerId: "u-emma", at: at(6, 10) },
    { id: uid("cs"), familyId: "fam-oliver", type: "Nutrition consult", practitionerId: "u-priya", at: at(9, 14) },
    { id: "c-ava-last", familyId: "fam-ava", type: "Parent coaching", practitionerId: "u-emma", at: at(-3, 13) },
    { id: uid("cs"), familyId: "fam-noah", type: "Parent coaching", practitionerId: "u-emma", at: at(-6, 11), goalUpdateDoneAt: at(-5, 9) },
    { id: uid("cs"), familyId: "fam-noah", type: "Parent coaching", practitionerId: "u-emma", at: at(2, 15) },
    { id: uid("cs"), familyId: "fam-mia", type: "Parent coaching", practitionerId: "u-emma", at: at(-9, 9), goalUpdateDoneAt: at(-9, 12) },
    { id: uid("cs"), familyId: "fam-mia", type: "Parent coaching", practitionerId: "u-emma", at: at(5, 9) },
    { id: uid("cs"), familyId: "fam-leo", type: "Onboarding call", practitionerId: "u-emma", at: at(-20, 16), goalUpdateDoneAt: at(-19, 9) },
    { id: uid("cs"), familyId: "fam-leo", type: "Parent coaching", practitionerId: "u-emma", at: at(1, 16) },
    { id: uid("cs"), familyId: "fam-isla", type: "Parent coaching", practitionerId: "u-emma", at: at(-4, 10), goalUpdateDoneAt: at(-3, 10) },
    { id: uid("cs"), familyId: "fam-isla", type: "Nutrition consult", practitionerId: "u-priya", at: at(3, 11) },
    { id: uid("cs"), familyId: "fam-lucas", type: "Parent coaching", practitionerId: "u-emma", at: at(-12, 14), goalUpdateDoneAt: at(-11, 9) },
    { id: uid("cs"), familyId: "fam-lucas", type: "Parent coaching", practitionerId: "u-emma", at: at(4, 14) },
    { id: uid("cs"), familyId: "fam-ruby", type: "Parent coaching", practitionerId: "u-emma", at: at(-7, 9), goalUpdateDoneAt: at(-6, 15) },
    { id: uid("cs"), familyId: "fam-ruby", type: "Parent coaching", practitionerId: "u-emma", at: at(7, 9) },
    { id: uid("cs"), familyId: "fam-archie", type: "Parent coaching", practitionerId: "u-daniel", at: at(-2, 10), goalUpdateDoneAt: at(-2, 15) },
    { id: uid("cs"), familyId: "fam-zoe", type: "Onboarding call", practitionerId: "u-daniel", at: at(2, 10) },
  );
  // Tasks created from Oliver's previous coaching consult (shown at the top of the next consult)
  const prevConsult = consults[1];
  tasks.push(
    {
      id: uid("t"), familyId: "fam-oliver", goalId: og("PC2-03").id, area: "parent", title: "Use one 'when… then…' at bath time",
      kind: "consult-action", minutes: 5, dueDate: iso(addDays(today, -8)), week: ow - 1, status: "done", completedAt: iso(addDays(today, -9)),
      points: 5, createdBy: "u-emma", createdAt: prevConsult.goalUpdateDoneAt!, consultId: prevConsult.id, note: "Worked most nights!",
    },
    {
      id: uid("t"), familyId: "fam-oliver", goalId: sleepGoal.id, area: "sleep", title: "Make the bedtime picture chart together",
      kind: "consult-action", minutes: 20, dueDate: iso(addDays(today, -7)), week: ow - 1, status: "done", completedAt: iso(addDays(today, -10)),
      points: 5, createdBy: "u-emma", createdAt: prevConsult.goalUpdateDoneAt!, consultId: prevConsult.id,
    },
  );

  // ── Session feedback ──────────────────────────────────────────────────────
  const litTask = tasks.find((t) => t.familyId === "fam-oliver" && t.kind === "one-off")!;
  const feedback: SessionFeedback[] = [
    {
      id: "fb-oliver-lit", familyId: "fam-oliver", practitionerId: "u-james", sessionLabel: "Literacy session", at: at(-10, 15),
      workedOn: "Letter sounds s, a, t, p, i, n and blending them into short words like 'sat' and 'pin'.",
      wentWell: "Oliver blended three-sound words on his own by the end and was really proud of himself.",
      practiseAtHome: "Five letter-sound cards each day, then make one word together.",
      linkedGoalIds: [litGoal.id], addedTaskIds: [litTask.id],
    },
    {
      id: uid("fb"), familyId: "fam-oliver", practitionerId: "u-emma", sessionLabel: "Parent coaching", at: at(-15, 11),
      workedOn: "Evening routine and using 'when… then…' at bath time.",
      wentWell: "Sarah has already cut screen time before bed — a big step!",
      practiseAtHome: "Make a bedtime picture chart together and use it every night.",
      linkedGoalIds: [sleepGoal.id], addedTaskIds: [], parentReply: { text: "Thank you! We'll make the chart this weekend.", at: at(-14, 19) },
    },
    {
      id: uid("fb"), familyId: "fam-noah", practitionerId: "u-emma", sessionLabel: "Parent coaching", at: at(-6, 12),
      workedOn: "Morning routine and protein breakfasts.", wentWell: "Noah is choosing his own breakfast from the planner.",
      practiseAtHome: "Keep the planner on the fridge and let Noah tick it off.", linkedGoalIds: [], addedTaskIds: [],
      parentReply: { text: "He loves ticking it off!", at: at(-5, 8) },
    },
  ];

  // ── School dates ──────────────────────────────────────────────────────────
  const schoolDates: SchoolDate[] = [
    { id: uid("sd"), familyId: "fam-oliver", title: "Catch-up with Oliver's teacher", kind: "Teacher meeting", at: at(6, 15), note: "Bring the goal plan summary from the portal.", addedBy: "u-james" },
    { id: uid("sd"), familyId: "fam-oliver", title: "Classroom visit by the education practitioner", kind: "School visit", at: at(13, 9), addedBy: "u-james" },
    { id: uid("sd"), familyId: "fam-oliver", title: "Last day of term", kind: "Key date", at: at(15, 15), addedBy: "u-emma" },
    { id: uid("sd"), familyId: "fam-noah", title: "Teacher meeting", kind: "Teacher meeting", at: at(4, 8), addedBy: "u-james" },
    { id: uid("sd"), familyId: "fam-ruby", title: "Classroom visit", kind: "School visit", at: at(9, 10), addedBy: "u-james" },
  ];

  // ── Ask Nat history ───────────────────────────────────────────────────────
  const askNat: AskNatMessage[] = [
    { id: uid("an"), familyId: "fam-oliver", question: "What happens during a six-weekly review?", answerId: "review", at: at(-9, 20), urgent: false, reviewed: true },
    { id: uid("an"), familyId: "fam-oliver", question: "Bedtime keeps getting later on weekends, any tips?", answerId: "sleep-routine", at: at(-3, 21), urgent: false, reviewed: false, goalId: sleepGoal.id },
    { id: uid("an"), familyId: "fam-noah", question: "How do I complete my weekly check-in?", answerId: "checkin", at: at(-2, 19), urgent: false, reviewed: false },
    { id: uid("an"), familyId: "fam-lucas", question: "He refuses vegetables every night", answerId: "fussy-eating", at: at(-4, 18), urgent: false, reviewed: false },
    { id: "an-ruby-urgent", familyId: "fam-ruby", question: "I'm not coping at all this week and don't know what to do", answerId: null, at: at(0, 7), urgent: true, reviewed: false },
  ];

  // ── Onboarding ────────────────────────────────────────────────────────────
  const onboarding = buildOnboarding();
  const onboardingDone: Record<string, string[]> = {};
  const doneShare: Record<string, number> = {
    "fam-oliver": 0.9, "fam-mia": 0.82, "fam-noah": 1, "fam-ava": 1, "fam-leo": 0.45, "fam-isla": 1, "fam-lucas": 0.95,
    "fam-ruby": 1, "fam-archie": 0.85, "fam-zoe": 0.3,
  };
  families.forEach((f) => {
    const steps = onboarding.filter((s) => (!s.centreOnly || f.programId === "intensive") && (!s.areas || s.areas.some((a) => f.enabledAreas.includes(a))));
    const count = Math.round(steps.length * (doneShare[f.id] ?? 0.5));
    const skip = f.id === "fam-oliver" ? new Set(["ob-profile", "ob-stool", "ob-auditory"]) : new Set<string>();
    onboardingDone[f.id] = steps.filter((s) => !skip.has(s.id)).slice(0, count).map((s) => s.id);
  });

  const notices: Notice[] = [
    { id: "n-holiday", title: "Holiday closure", body: "Our centre is closed from 22 December to 6 January. The portal stays open, and your goals keep going over the break.", at: iso(addDays(today, -3)), tone: "info", active: true },
    { id: "n-recordings", title: "New group call recordings", body: "Last week's group call on calm bedtimes is now in My Courses.", at: iso(addDays(today, -6)), tone: "celebrate", active: true },
  ];

  const notifications: Notification[] = [
    { id: uid("nt"), userId: "u-sarah", at: ago(0.2), title: "Your Nutrition Level 2 questionnaire is ready", link: "/parent/questionnaires", read: false, tone: "info" },
    { id: uid("nt"), userId: "u-sarah", at: ago(4), title: "Emma replied on a goal", link: `/parent/goals/${sleepGoal.id}`, read: false, tone: "info" },
    { id: uid("nt"), userId: "u-sarah", at: ago(10), title: "New session feedback from James", link: "/parent/feedback", read: true, tone: "info" },
    { id: uid("nt"), userId: "u-emma", at: ago(0.1), title: "Urgent Ask Nat message — Ruby's family", link: "/practitioner/ask-nat", read: false, tone: "urgent" },
    { id: uid("nt"), userId: "u-emma", at: ago(0.3), title: "Noah's family has a question in their weekly learnings", link: "/practitioner/forms", read: false, tone: "info" },
    { id: uid("nt"), userId: "u-emma", at: ago(1), title: "Consult goal update due — Oliver's family", link: "/practitioner/family/fam-oliver?tab=consults", read: false, tone: "attention" },
    { id: uid("nt"), userId: "u-emma", at: ago(1.5), title: "Lucas's family asked for some support", link: "/practitioner/forms", read: true, tone: "attention" },
    { id: uid("nt"), userId: "u-emma", at: ago(2), title: "Nutrition questionnaire opened — Oliver's family", link: "/practitioner/family/fam-oliver?tab=questionnaires", read: true, tone: "info" },
    { id: uid("nt"), userId: "u-jess", at: ago(1), title: "You have something new in your PLECS portal", link: "/parent", read: false, tone: "info" },
    { id: uid("nt"), userId: "u-daniel", at: ago(0.5), title: "Archie's family submitted a weekly check-in", link: "/practitioner/forms", read: false, tone: "info" },
  ];

  const audit: AuditEntry[] = [
    { id: uid("au"), at: ago(30), actorId: "u-admin", familyId: null, action: "Organisation created", detail: "Bright Steps Centre (sample partner)" },
    { id: uid("au"), at: ago(29), actorId: "u-admin", familyId: null, action: "Practitioner invited", detail: "Daniel · Bright Steps Centre" },
    { id: uid("au"), at: ago(6), actorId: "u-emma", familyId: "fam-oliver", action: "Recommendation added", detail: "Sleep goal" },
    { id: uid("au"), at: ago(4), actorId: "u-emma", familyId: "fam-oliver", action: "Comment added", detail: "Sleep goal" },
    { id: uid("au"), at: ago(3), actorId: "u-admin", familyId: null, action: "Notice published", detail: "Holiday closure" },
    { id: uid("au"), at: ago(2), actorId: "u-emma", familyId: "fam-oliver", action: "Questionnaire opened", detail: "Nutrition · Level 2" },
    { id: uid("au"), at: ago(1), actorId: "u-admin", familyId: null, action: "Invitation sent", detail: "Grace · Bright Steps Centre" },
    { id: uid("au"), at: ago(0.4), actorId: "u-emma", familyId: "fam-oliver", action: "Family profile viewed", detail: "Overview" },
  ];

  return {
    version: STATE_VERSION, seededAt: iso(now), config: { ...DEFAULT_CONFIG },
    organisations, programs, users, families, goalBank, goals, tasks, points, checkIns, learningForms, consults, feedback,
    schoolDates, askNat, notifications, audit, resources, onboarding, onboardingDone, notices, dismissedNotices: {},
    questionnaires, assessmentCodes: buildAssessmentCodes(),
    assessments: [
      {
        id: uid("as"), familyId: "fam-oliver", area: "literacy", at: iso(addDays(today, -60)), by: "u-james",
        results: { "DEMO-LIT-PH1": "achieved", "DEMO-LIT-PH2": "achieved", "DEMO-LIT-BL1": "not-yet", "DEMO-LIT-SW1": "not-yet", "DEMO-LIT-NM1": "achieved", "DEMO-LIT-RT1": "not-yet", "DEMO-LIT-DB1": "not-yet" },
      },
      {
        id: uid("as"), familyId: "fam-oliver", area: "numeracy", at: iso(addDays(today, -58)), by: "u-james",
        results: { "DEMO-NUM-CT1": "achieved", "DEMO-NUM-ID1": "achieved", "DEMO-NUM-PT1": "achieved", "DEMO-NUM-CO1": "not-yet", "DEMO-NUM-SO1": "not-yet", "DEMO-NUM-AD1": "not-yet", "DEMO-NUM-ID2": "not-yet" },
      },
    ],
    timings: [],
  };
}

function buildOnboarding(): OnboardingStep[] {
  let order = 0;
  const s = (id: string, stage: 1 | 2 | 3 | 4, title: string, detail: string, extra: Partial<OnboardingStep> = {}): OnboardingStep => ({
    id, stage, title, detail, order: ++order, ...extra,
  });
  return [
    s("ob-how", 1, "How to use this app", "A 3-minute tour of your portal.", { action: "video" }),
    s("ob-overview", 1, "Our program overview and getting ready", "What your year with PLECS looks like.", { action: "video" }),
    s("ob-comms", 1, "Communication overview and calls", "How we keep in touch, and when calls happen."),
    s("ob-portal", 1, "Your child's portal and progress boards", "How goals, points and progress bars work."),
    s("ob-team", 1, "Meet the team", "Say hello to the people supporting your family.", { action: "video" }),
    s("ob-onboarding-call", 1, "Book your onboarding call", "Pick a time that suits you.", { action: "booking" }),
    s("ob-consults", 2, "Book all your parent consult sessions", "Lock in your coaching calls for the year.", { action: "booking" }),
    s("ob-nutrition", 2, "Book your nutrition sessions and watch the welcome video", "Meet your nutrition practitioner.", { action: "booking", areas: ["nutrition"] }),
    s("ob-centre", 2, "Book your centre session times", "Choose your regular centre session slot.", { action: "booking", centreOnly: true }),
    s("ob-teacher", 2, "Email your child's teacher", "A short template to introduce PLECS to the school.", { action: "download" }),
    s("ob-facebook", 2, "Join the Facebook groups", "Connect with other PLECS families.", { action: "link" }),
    s("ob-profile", 2, "Add your profile so others can get to know you", "A first name and a sentence is plenty."),
    s("ob-referral", 3, "Download and print the referral form", "Take it to your GP appointment.", { action: "download", areas: ["nutrition"] }),
    s("ob-gp", 3, "Book your GP appointment for blood tests", "Results go to your nutrition practitioner — never into this portal.", { areas: ["nutrition"] }),
    s("ob-bloods", 3, "Send your blood test results to your nutrition practitioner", "Sent outside the portal, so health records stay private.", { areas: ["nutrition"] }),
    s("ob-eyes", 3, "Check whether your child needs an eyesight or hearing test", "A quick checklist to help you decide."),
    s("ob-unyte", 3, "Check your listening program email, app and headphones", "Download the app and connect over-ear headphones.", { centreOnly: true, areas: ["sensory"] }),
    s("ob-booklets", 3, "Read your nutrition booklets before your first bookings", "Short and practical.", { action: "download", areas: ["nutrition"] }),
    s("ob-stool", 3, "Stool and gut microbiome testing", "Your nutrition practitioner will explain if this applies.", { areas: ["nutrition"], centreOnly: true }),
    s("ob-form-family", 4, "Child and family form", "About your family and goals.", { action: "form" }),
    s("ob-form-nutrition", 4, "Nutrition intake form", "Eating habits and routines.", { action: "form", areas: ["nutrition"] }),
    s("ob-form-food", 4, "Food preferences", "What your child loves and avoids.", { action: "form", areas: ["nutrition"] }),
    s("ob-form-education", 4, "Education", "How school is going.", { action: "form", areas: ["literacy", "numeracy"] }),
    s("ob-auditory", 4, "Auditory intake", "Listening and sound sensitivity.", { action: "form", areas: ["sensory"] }),
    s("ob-form-emotion", 4, "Emotional regulation", "Feelings and calming.", { action: "form", areas: ["social"] }),
  ];
}

const SAMPLE_WINS = [
  "Bedtime was calmer most nights this week.",
  "Tried a new vegetable without a fuss!",
  "Used the feelings chart at dinner — lovely chats.",
  "Scootered to school three mornings.",
  "Mornings were much smoother with the routine chart.",
  "Played a board game and coped well with losing.",
];
const SAMPLE_STRUGGLES = [
  "Weekend routine slipped a bit.",
  "Busy week, hard to fit in the movement routine.",
  "Breakfasts were rushed on two mornings.",
  "A couple of big meltdowns after school.",
  "Nothing major this week.",
];
const SAMPLE_LEARNED = [
  "That the hour before bed really matters for falling asleep.",
  "Connection before correction makes instructions easier.",
  "Protein at breakfast helps focus at school.",
  "Naming my own feelings helps my child name theirs.",
];
const SAMPLE_TRY = [
  "Screens off at 6:30pm on school nights.",
  "Ten minutes of special time after school.",
  "Add yoghurt to breakfast.",
  "Use the calm-down breathing before bed.",
];
