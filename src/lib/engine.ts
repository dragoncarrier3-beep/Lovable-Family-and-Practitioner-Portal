// Goal allocation engine — pure functions, no React, no storage.
// In production this logic would run server-side (database function / edge function)
// and be verified row-by-row against the PLECS Excel workbook.

import type {
  AllocationConfig, AreaId, FamilyGoal, GoalTemplate, Level, PointEvent, QuestionnaireRun, Rating,
} from "@/data/types";
import { AREAS, RATING_LABELS } from "./areas";

export interface Suggestion {
  template: GoalTemplate;
  rating: Rating | null;
  rank: number;
  explanation: string;
}

export interface AllocationResult {
  chosen: Suggestion[];
  queued: Suggestion[]; // eligible but no free slot yet
  established: { template: GoalTemplate; rating: Rating }[]; // rated 3–4, never selected
}

/** Sort key per the allocation rules. Lower sorts first. */
function sortKey(t: GoalTemplate, rating: Rating | null, cfg: AllocationConfig): number[] {
  const r = rating ?? 5; // unrated goals come after rated ones
  const seq = t.gateway ? 0 : t.sequence;
  if (cfg.gatewayMode === "first") return [t.gateway ? 0 : 1, r, t.level, seq];
  return [r, t.level, seq];
}

function compare(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function explain(t: GoalTemplate, rating: Rating | null, pool: { t: GoalTemplate; r: Rating | null }[]): string {
  const where = `${AREAS[t.area].name} Level ${t.level}`;
  const ratingText = rating ? `currently rated ${rating} (${RATING_LABELS[rating]})` : "not rated yet";
  if (t.gateway) {
    return `Recommended because this is a gateway goal, ${ratingText}, and is the next eligible step in ${where}.`;
  }
  const sameRating = pool.filter((p) => p.r === rating && p.t.id !== t.id).length;
  const lowest = rating !== null && pool.every((p) => p.r === null || (p.r ?? 5) >= rating);
  const parts = [`Recommended because it is ${ratingText}`];
  if (lowest) parts.push(`the lowest rating among eligible ${where} goals`);
  if (sameRating > 0) parts.push(`and comes first in sequence (step ${t.sequence}) among goals with the same rating`);
  else parts.push(`and is step ${t.sequence} in ${where}`);
  return parts.join(", ") + ".";
}

/**
 * Allocate goals for one area.
 * @param pool        bank goals that could be allocated (already filtered to the area/level being considered)
 * @param ratings     latest parent/practitioner ratings by template id
 * @param excludeIds  template ids already active, suggested or achieved for this family
 * @param slots       free active slots in the area (max per area − currently active)
 */
export function allocateArea(
  pool: GoalTemplate[],
  ratings: Record<string, Rating | undefined>,
  excludeIds: Set<string>,
  slots: number,
  cfg: AllocationConfig,
): AllocationResult {
  const established: AllocationResult["established"] = [];
  const eligible: { t: GoalTemplate; r: Rating | null }[] = [];
  for (const t of pool) {
    if (excludeIds.has(t.id)) continue;
    const r = ratings[t.id] ?? null;
    if (r !== null && r >= 3) {
      established.push({ template: t, rating: r });
      continue;
    }
    eligible.push({ t, r });
  }
  eligible.sort((a, b) => compare(sortKey(a.t, a.r, cfg), sortKey(b.t, b.r, cfg)));
  const ranked = eligible.map((e, i) => ({
    template: e.t, rating: e.r, rank: i + 1, explanation: explain(e.t, e.r, eligible),
  }));
  return {
    chosen: ranked.slice(0, Math.max(0, slots)),
    queued: ranked.slice(Math.max(0, slots)),
    established,
  };
}

/** Latest known rating for each template (questionnaire answers and review ratings). */
export function latestRatings(
  familyId: string, runs: QuestionnaireRun[], goals: FamilyGoal[],
): Record<string, Rating> {
  const stamped: Record<string, { r: Rating; at: string }> = {};
  const put = (id: string, r: Rating, at: string) => {
    if (!stamped[id] || stamped[id].at <= at) stamped[id] = { r, at };
  };
  runs.filter((q) => q.familyId === familyId).forEach((q) => {
    const at = q.completedAt ?? q.openedAt;
    Object.entries(q.answers).forEach(([id, r]) => put(id, r, at));
  });
  goals.filter((g) => g.familyId === familyId && g.templateId).forEach((g) => {
    g.ratings.forEach((e) => put(g.templateId!, e.rating, e.at));
  });
  return Object.fromEntries(Object.entries(stamped).map(([k, v]) => [k, v.r]));
}

export function goalPoints(goalId: string, points: PointEvent[]) {
  return points.filter((p) => p.goalId === goalId).reduce((s, p) => s + p.points, 0);
}

/** A goal graduates when it holds at 3–4 for N reviews in a row and has earned its points. */
export function graduationStatus(goal: FamilyGoal, points: PointEvent[], cfg: AllocationConfig) {
  const reviews = goal.ratings.filter((r) => r.review > 0).sort((a, b) => a.review - b.review);
  const lastN = reviews.slice(-cfg.graduationReviews);
  let consecutive = lastN.length === cfg.graduationReviews;
  for (let i = 1; i < lastN.length; i++) if (lastN[i].review !== lastN[i - 1].review + 1) consecutive = false;
  const holding = consecutive && lastN.every((r) => r.rating >= 3);
  const pts = goalPoints(goal.id, points);
  const enoughPoints = pts >= cfg.graduationMinPoints;
  let streak = 0;
  for (let i = reviews.length - 1; i >= 0 && reviews[i].rating >= 3; i--) streak++;
  return { eligible: goal.status === "active" && holding && enoughPoints, holding, enoughPoints, points: pts, streak };
}

export interface AreaProgress {
  area: AreaId;
  total: number;
  level: Level;
  inLevel: number;
  pct: number;
  achieved: number;
  active: number;
  target: number;
}

export function areaProgress(
  familyId: string, areaId: AreaId, points: PointEvent[], goals: FamilyGoal[], cfg: AllocationConfig,
): AreaProgress {
  const total = points.filter((p) => p.familyId === familyId && p.area === areaId).reduce((s, p) => s + p.points, 0);
  const level = Math.min(3, Math.floor(Math.max(0, total) / cfg.pointsPerLevel) + 1) as Level;
  const inLevel = Math.max(0, total - (level - 1) * cfg.pointsPerLevel);
  const pct = Math.min(100, Math.round((inLevel / cfg.pointsPerLevel) * 100));
  const fg = goals.filter((g) => g.familyId === familyId && g.area === areaId);
  return {
    area: areaId, total, level, inLevel, pct,
    achieved: fg.filter((g) => g.status === "achieved").length,
    active: fg.filter((g) => g.status === "active").length,
    target: cfg.goalsPerLevelTarget,
  };
}

/** Is the next questionnaire level ready to open for an area? */
export function levelUnlock(
  familyId: string, areaId: AreaId, level: Level, bank: GoalTemplate[], goals: FamilyGoal[], cfg: AllocationConfig,
) {
  const levelGoals = bank.filter((t) => t.area === areaId && t.level === level);
  const fam = goals.filter((g) => g.familyId === familyId && g.area === areaId);
  const achievedIds = new Set(fam.filter((g) => g.status === "achieved").map((g) => g.templateId));
  const gateways = levelGoals.filter((t) => t.gateway);
  const gatewaysHeld = gateways.every((t) => achievedIds.has(t.id));
  const share = levelGoals.length ? levelGoals.filter((t) => achievedIds.has(t.id)).length / levelGoals.length : 0;
  // "upcoming" placeholders are still waiting to come in, so they don't count as taken
  const takenIds = new Set(fam.filter((g) => g.status !== "upcoming").map((g) => g.templateId));
  const waiting = levelGoals.filter((t) => !takenIds.has(t.id)).length;
  const ready = gatewaysHeld && share >= cfg.levelUnlockShare;
  const safetyNet = waiting === 0;
  return { ready: ready || safetyNet, gatewaysHeld, share, waiting, safetyNet, reason: ready ? "threshold" : safetyNet ? "safety-net" : null };
}
