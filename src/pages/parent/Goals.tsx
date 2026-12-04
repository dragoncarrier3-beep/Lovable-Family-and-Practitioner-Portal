import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  ArrowRight, BadgeCheck, CalendarRange, CheckCircle2, Clock3, GraduationCap, HandHelping, Hourglass, ListChecks, Medal, Minus,
  Sparkles, Star, Target, TrendingUp, Trophy,
} from "lucide-react";
import type { AreaId, FamilyGoal, Rating } from "@/data/types";
import { AREAS } from "@/lib/areas";
import { familyAreaCards, familyCalendar, familyGoals, orderedAreas, pointsAtReviews, userName, weeklyCompletion } from "@/store/selectors";
import { requestHelp, saveReview } from "@/store/actions";
import { DAY, REVIEW_WEEKS, ROUNDS, fmtDate } from "@/lib/dates";
import { graduationStatus } from "@/lib/engine";
import { cn, plural } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, ProgressBar } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";
import { AreaChip, AreaIcon, AttentionMarker, GentleDue, PageHeader, RatingPicker, RatingPill, SOURCE_LABEL, celebrate } from "@/components/domain";
import { ChartTooltip, useParent } from "./shared";

type TabId = "active" | "plan" | "review" | "achieved" | "scores";
const TABS: { id: TabId; label: string; icon: typeof Target }[] = [
  { id: "active", label: "Active goals", icon: Target },
  { id: "plan", label: "My goal plan", icon: CalendarRange },
  { id: "review", label: "Six-weekly review", icon: Star },
  { id: "achieved", label: "Achieved goals", icon: Trophy },
  { id: "scores", label: "My scores", icon: TrendingUp },
];

export function ParentGoals() {
  const { s, family } = useParent();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "active") as TabId;
  const areaParam = params.get("area") as AreaId | null;
  const area = areaParam && family.enabledAreas.includes(areaParam) ? areaParam : null;
  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const areas = orderedAreas(family);
  const active = familyGoals(s, family.id, "active").filter((g) => !area || g.area === area);

  return (
    <div>
      <PageHeader
        eyebrow={`${family.childFirstName}'s goals`}
        title={area ? `${AREAS[area].name} goals` : "My goals"}
        subtitle={area ? `Everything for ${AREAS[area].name} in one place.` : "Your goals for the year, the plan ahead, reviews and everything you've achieved together."}
      />

      <div className="scrollbar-none -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button
          onClick={() => set("area", null)}
          className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition", !area ? "border-brand-dark bg-brand-dark text-white" : "border-black/10 bg-white text-ink-soft hover:text-ink")}
        >
          All areas
        </button>
        {areas.map((a) => {
          const m = AREAS[a];
          const on = area === a;
          return (
            <button
              key={a}
              onClick={() => set("area", on ? null : a)}
              className="flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition"
              style={on ? { background: m.soft, color: m.ink, borderColor: m.ring } : { background: "#fff", borderColor: "rgba(0,0,0,.08)", color: "#55534E" }}
            >
              <m.icon className="h-3.5 w-3.5" style={{ color: m.ink }} /> {m.short}
            </button>
          );
        })}
      </div>

      <Tabs value={tab} onValueChange={(v) => set("tab", v)}>
        <TabsList className="sm:inline-flex">
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              <t.icon /> {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="active"><ActiveGoals goals={active} area={area} /></TabsContent>
        <TabsContent value="plan"><GoalPlan area={area} /></TabsContent>
        <TabsContent value="review"><ReviewTab area={area} /></TabsContent>
        <TabsContent value="achieved"><AchievedTab area={area} /></TabsContent>
        <TabsContent value="scores"><ScoresTab area={area} /></TabsContent>
      </Tabs>
    </div>
  );
}

// ── Active goals ────────────────────────────────────────────────────────────
function ActiveGoals({ goals, area }: { goals: FamilyGoal[]; area: AreaId | null }) {
  const { s, user, family } = useParent();
  const cal = familyCalendar(family);
  const sinceWeek = cal.reviewsDone * 6 + 1;
  const suggested = familyGoals(s, family.id, "suggested").filter((g) => !area || g.area === area);
  const cards = familyAreaCards(s, family);
  const areaCard = area ? cards.find((c) => c.area === area) : null;

  return (
    <div className="space-y-5">
      {areaCard && (
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <AreaIcon area={areaCard.area} size={48} />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">Level {areaCard.level}</span>
              <span className="text-[13px] text-ink-faint">· {areaCard.achieved} of {areaCard.target} goals achieved · {areaCard.inLevel} points this level</span>
              {areaCard.attention && <AttentionMarker reason={areaCard.attentionReason} />}
            </div>
            <ProgressBar value={areaCard.pct} color={AREAS[areaCard.area].color} height={10} className="mt-2" />
          </div>
          <div className="font-display text-3xl" style={{ color: AREAS[areaCard.area].ink }}>{areaCard.pct}%</div>
        </Card>
      )}

      {goals.length === 0 ? (
        <EmptyState icon={<Target />} title="No active goals here right now" body="Your practitioner will add the next goal with you. In the meantime, your achieved goals are worth celebrating!" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g, i) => {
            const m = AREAS[g.area];
            const tasks = s.tasks.filter((t) => t.goalId === g.id && t.week >= sinceWeek);
            const done = tasks.filter((t) => t.status === "done").length;
            const latest = [...g.ratings].filter((r) => r.review > 0).sort((a, b) => b.review - a.review)[0];
            const grad = graduationStatus(g, s.points, s.config);
            return (
              <motion.div key={g.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className="flex h-full flex-col overflow-hidden">
                  <div className="h-1.5" style={{ background: m.color }} />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <AreaChip area={g.area} />
                      <span className="text-[12px] font-medium text-ink-faint">Level {g.level}</span>
                    </div>
                    <Link to={`/parent/goals/${g.id}`} className="mt-3 font-sans text-[17px] font-semibold leading-snug text-ink hover:underline">{g.title}</Link>
                    <div className="mt-1 text-[12px] text-ink-faint">With {userName(s, g.addedBy)} · {SOURCE_LABEL[g.source]}</div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-[12px]">
                        <span className="text-ink-soft">Activities since last review</span>
                        <span className="font-semibold tabular-nums text-ink">{done}/{tasks.length || 0}</span>
                      </div>
                      <ProgressBar value={tasks.length ? (done / tasks.length) * 100 : 0} color={m.color} height={7} delay={i * 0.04} />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <GentleDue date={g.accountabilityDate} />
                      {latest && <RatingPill rating={latest.rating} />}
                      {grad.streak >= 1 && <span className="chip bg-[#E3FAF3] text-[#0B8A6B]"><Sparkles className="h-3 w-3" />{grad.eligible ? "Ready for the next step" : "Wonderful progress"}</span>}
                    </div>

                    <div className="mt-auto flex gap-2 pt-5">
                      <Button asChild variant="outline" size="sm" className="flex-1">
                        <Link to={`/parent/goals/${g.id}`}>Open goal <ArrowRight /></Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          requestHelp(g.id, user.id);
                          toast.success(`${userName(s, family.practitionerIds[0])} has been let know`, { description: "Simulated — they'll see a notification to help with this goal." });
                        }}
                      >
                        <HandHelping /> Help
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {suggested.length > 0 && (
        <Card className="border-dashed p-5">
          <div className="mb-3 flex items-center gap-2">
            <Hourglass className="h-4 w-4 text-brand-purple" />
            <span className="text-[14px] font-semibold text-ink">Coming soon — waiting for your practitioner to confirm</span>
          </div>
          <div className="space-y-2">
            {suggested.map((g) => (
              <div key={g.id} className="flex items-center gap-3 rounded-xl bg-brand-cream px-3 py-2.5">
                <AreaIcon area={g.area} size={30} />
                <span className="flex-1 text-[14px] text-ink">{g.title}</span>
                <span className="chip bg-brand-purple/10 text-[#8A1DB3]">Suggested</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

// ── Goal plan (Gantt) ───────────────────────────────────────────────────────
function GoalPlan({ area }: { area: AreaId | null }) {
  const { s, family } = useParent();
  const cal = familyCalendar(family);
  const areas = orderedAreas(family).filter((a) => !area || a === area);
  const goals = s.goals.filter((g) => g.familyId === family.id && g.status !== "paused" && g.status !== "suggested");
  const left = (w: number) => `${((w - 1) / 52) * 100}%`;
  const width = (a: number, b: number) => `${(Math.max(1, b - a + 1) / 52) * 100}%`;
  const roundTint = ["#E62291", "#B935E6", "#3B54F4", "#28DFB1"];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink-soft">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-6 rounded-full bg-brand-purple/35" /> Achieved</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-6 rounded-full bg-brand-purple" /> Working on now</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-6 rounded-full border border-dashed border-brand-purple bg-brand-purple/5" /> Coming up</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rotate-45 rounded-[2px] bg-ink-faint" /> Six-weekly review</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-brand-pink" /> This week (week {cal.week})</span>
      </div>

      {/* Desktop Gantt */}
      <Card className="hidden overflow-hidden md:block">
        <div className="grid grid-cols-[200px_1fr]">
          <div className="border-b border-r border-black/5 bg-brand-cream/60 px-4 py-3 text-[12px] font-semibold text-ink-soft">Goal</div>
          <div className="relative border-b border-black/5 bg-brand-cream/60">
            <div className="flex h-7">
              {ROUNDS.map((r, i) => (
                <div key={r.n} className="flex items-center border-r border-white px-2 text-[11px] font-semibold" style={{ flex: r.to - r.from + 1, background: `${roundTint[i]}12`, color: roundTint[i] }}>
                  {r.name}
                </div>
              ))}
            </div>
            <div className="relative h-6">
              {REVIEW_WEEKS.map((w) => (
                <span key={w} className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${(w / 52) * 100}%` }}>
                  <span className={cn("h-2 w-2 rotate-45 rounded-[2px]", w <= cal.week ? "bg-ink-soft" : "bg-ink-faint/50")} />
                </span>
              ))}
              {[1, 13, 26, 39, 52].map((w) => (
                <span key={w} className="absolute bottom-0 -translate-x-1/2 text-[9px] text-ink-faint" style={{ left: `${((w - 0.5) / 52) * 100}%` }}>wk {w}</span>
              ))}
            </div>
          </div>
        </div>
        <div className="relative max-h-[620px] overflow-y-auto scrollbar-thin">
          {areas.map((a) => {
            const m = AREAS[a];
            const ag = goals.filter((g) => g.area === a);
            const achieved = ag.filter((g) => g.status === "achieved").sort((x, y) => x.startWeek - y.startWeek);
            const current = ag.filter((g) => g.status === "active" || g.status === "upcoming").sort((x, y) => x.startWeek - y.startWeek);
            return (
              <div key={a} className="border-b border-black/[0.04]">
                <div className="grid grid-cols-[200px_1fr] bg-white">
                  <div className="flex items-center gap-2 border-r border-black/5 px-4 py-2">
                    <AreaIcon area={a} size={24} />
                    <span className="truncate text-[13px] font-semibold text-ink">{m.name}</span>
                  </div>
                  <div className="relative">
                    <GridLines week={cal.week} />
                  </div>
                </div>
                {achieved.length > 0 && (
                  <PlanRow label={`${achieved.length} achieved`} week={cal.week} muted>
                    {achieved.map((g, i) => (
                      <PlanBar key={g.id} g={g} color={m.color} lane={i % 2} left={left(g.startWeek)} width={width(g.startWeek, g.endWeek)} />
                    ))}
                  </PlanRow>
                )}
                {current.map((g) => (
                  <PlanRow key={g.id} label={g.title} week={cal.week} to={g.status === "active" ? `/parent/goals/${g.id}` : undefined}>
                    <PlanBar g={g} color={m.color} left={left(g.startWeek)} width={width(g.startWeek, g.endWeek)} />
                  </PlanRow>
                ))}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Mobile milestone cards */}
      <div className="space-y-3 md:hidden">
        {ROUNDS.map((r, i) => {
          const inRound = (w: number) => w >= r.from && w <= r.to;
          const isNow = inRound(cal.week);
          const fam = goals.filter((g) => !area || g.area === area);
          const achievedHere = fam.filter((g) => g.status === "achieved" && inRound(g.endWeek));
          const activeHere = isNow ? fam.filter((g) => g.status === "active") : [];
          const upcomingHere = fam.filter((g) => g.status === "upcoming" && inRound(g.startWeek));
          const reviews = REVIEW_WEEKS.filter(inRound);
          return (
            <Card key={r.n} className={cn("overflow-hidden", isNow && "ring-2 ring-brand-purple/20")}>
              <div className="flex items-center justify-between px-4 py-3" style={{ background: `${roundTint[i]}10` }}>
                <div>
                  <div className="text-[14px] font-semibold" style={{ color: roundTint[i] }}>{r.name} · weeks {r.from}–{r.to}</div>
                  <div className="text-[12px] text-ink-soft">{r.theme}</div>
                </div>
                {isNow && <span className="chip bg-white text-ink">You're here · wk {cal.week}</span>}
              </div>
              <div className="space-y-2 px-4 py-3 text-[13px]">
                <div className="flex flex-wrap gap-1.5">
                  {reviews.map((w) => (
                    <span key={w} className={cn("chip", w <= cal.week ? "bg-[#E3FAF3] text-[#0B8A6B]" : "bg-black/[0.04] text-ink-soft")}>◆ Review wk {w}</span>
                  ))}
                </div>
                {achievedHere.length > 0 && <div className="flex items-center gap-2 text-ink-soft"><BadgeCheck className="h-4 w-4 text-[#0B8A6B]" /> {plural(achievedHere.length, "goal")} achieved</div>}
                {activeHere.map((g) => (
                  <Link key={g.id} to={`/parent/goals/${g.id}`} className="flex items-center gap-2 rounded-lg bg-brand-cream px-2 py-1.5">
                    <AreaIcon area={g.area} size={22} /> <span className="flex-1 truncate font-medium text-ink">{g.title}</span>
                  </Link>
                ))}
                {upcomingHere.map((g) => (
                  <div key={g.id} className="flex items-center gap-2 rounded-lg border border-dashed border-black/10 px-2 py-1.5 text-ink-soft">
                    <AreaIcon area={g.area} size={22} /> <span className="flex-1 truncate">{g.title}</span> <span className="text-[11px]">wk {g.startWeek}</span>
                  </div>
                ))}
                {!achievedHere.length && !activeHere.length && !upcomingHere.length && <div className="text-ink-faint">Goals for this Round are planned at your reviews.</div>}
              </div>
            </Card>
          );
        })}
      </div>
      <p className="text-[12px] text-ink-faint">Your practitioner schedules goals across the 48–52 weeks and adjusts the plan at each six-weekly review.</p>
    </div>
  );
}

function GridLines({ week }: { week: number }) {
  return (
    <>
      {[13, 26, 39].map((w) => (
        <span key={w} className="absolute inset-y-0 w-px bg-black/[0.04]" style={{ left: `${(w / 52) * 100}%` }} />
      ))}
      <span className="absolute inset-y-0 z-[1] w-0.5 bg-brand-pink/70" style={{ left: `${((week - 0.5) / 52) * 100}%` }} />
    </>
  );
}

function PlanRow({ label, week, children, muted, to }: { label: string; week: number; children: React.ReactNode; muted?: boolean; to?: string }) {
  return (
    <div className="grid grid-cols-[200px_1fr]">
      <div className={cn("truncate border-r border-black/5 py-2 pl-12 pr-3 text-[12px]", muted ? "italic text-ink-faint" : "text-ink-soft")} title={label}>
        {to ? <Link to={to} className="hover:text-ink hover:underline">{label}</Link> : label}
      </div>
      <div className="relative h-9">
        <GridLines week={week} />
        {children}
      </div>
    </div>
  );
}

function PlanBar({ g, color, left, width, lane }: { g: FamilyGoal; color: string; left: string; width: string; lane?: number }) {
  const achieved = g.status === "achieved";
  const upcoming = g.status === "upcoming";
  return (
    <motion.div
      initial={{ opacity: 0, scaleX: 0.6 }}
      animate={{ opacity: 1, scaleX: 1 }}
      style={{
        left, width, transformOrigin: "left",
        background: achieved ? `${color}55` : upcoming ? `${color}0F` : color,
        border: upcoming ? `1.5px dashed ${color}` : undefined,
      }}
      title={`${g.title} · weeks ${g.startWeek}–${g.endWeek}`}
      className={cn("absolute rounded-full", lane === undefined ? "top-1/2 h-4 -translate-y-1/2" : lane === 0 ? "top-2 h-2" : "bottom-2 h-2")}
    >
      {g.status === "active" && <span className="absolute inset-y-0 left-2 flex items-center text-[10px] font-semibold text-white">now</span>}
    </motion.div>
  );
}

// ── Six-weekly review ───────────────────────────────────────────────────────
function ReviewTab({ area }: { area: AreaId | null }) {
  const { s, user, family } = useParent();
  const cal = familyCalendar(family);
  const review = cal.nextReviewNumber;
  const goals = familyGoals(s, family.id, "active").filter((g) => !area || g.area === area);
  const [ratings, setRatings] = React.useState<Record<string, Rating>>(() =>
    Object.fromEntries(goals.flatMap((g) => g.ratings.filter((r) => r.review === review).map((r) => [g.id, r.rating]))),
  );
  const [result, setResult] = React.useState<{ improvementPoints: number; ready: string[] } | null>(null);
  const prevOf = (g: FamilyGoal) => [...g.ratings].filter((r) => r.review > 0 && r.review < review).sort((a, b) => b.review - a.review)[0];
  const rated = goals.filter((g) => ratings[g.id]).length;

  if (goals.length === 0) return <EmptyState icon={<Star />} title="No active goals to review" body="When goals are active, you'll re-rate them here every six weeks." />;

  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-3 bg-gradient-to-r from-[#F5E8FC] to-[#E8ECFE] p-5 sm:flex-row sm:items-center">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-brand-purple shadow-soft"><Star className="h-5 w-5" /></span>
        <div className="flex-1">
          <div className="font-semibold text-ink">Review {review} · opens in week {cal.nextReviewWeek}</div>
          <div className="text-[13px] text-ink-soft">
            Re-rate each goal from 1 to 4. A goal graduates when it holds at 3–4 for two reviews in a row. For this demo you can complete it early.
          </div>
        </div>
        <div className="text-[13px] font-medium text-ink-soft">{rated}/{goals.length} rated</div>
      </Card>

      {result && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card flex items-start gap-3 border-brand-teal/30 bg-[#E3FAF3]/70 p-5">
          <GraduationCap className="mt-0.5 h-6 w-6 shrink-0 text-[#0B8A6B]" />
          <div>
            <div className="font-semibold text-ink">Thank you — your review is with {userName(s, family.practitionerIds[0])}</div>
            <div className="text-[13px] text-ink-soft">
              {result.improvementPoints > 0 ? `You earned ${result.improvementPoints} points for improvements. ` : "Every rating helps plan the next steps. "}
              {result.ready.length > 0 && <>“{result.ready.join("”, “")}” {result.ready.length > 1 ? "look" : "looks"} ready to graduate — your practitioner will confirm.</>}
            </div>
          </div>
        </motion.div>
      )}

      <div className="space-y-3">
        {goals.map((g) => {
          const prev = prevOf(g);
          const cur = ratings[g.id];
          const diff = prev && cur ? cur - prev.rating : null;
          return (
            <Card key={g.id} className="p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <AreaIcon area={g.area} size={36} />
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-ink">{g.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-ink-faint">
                      Last time: <RatingPill rating={prev?.rating} />
                      {diff !== null && diff > 0 && <span className="chip bg-[#E3FAF3] text-[#0B8A6B]"><TrendingUp className="h-3 w-3" />+{diff} · Wonderful progress</span>}
                      {diff === 0 && <span className="chip bg-black/[0.04] text-ink-soft"><Minus className="h-3 w-3" />Holding steady</span>}
                      {diff !== null && diff < 0 && <span className="chip bg-[#FFF6DB] text-[#8A6200]">Let's keep practising</span>}
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <RatingPicker value={cur} onChange={(r) => setRatings((x) => ({ ...x, [g.id]: r }))} />
              </div>
            </Card>
          );
        })}
      </div>

      <div className="sticky bottom-20 z-10 flex justify-end lg:bottom-4">
        <Button
          variant="brand"
          size="lg"
          className="w-full shadow-lift sm:w-auto"
          disabled={rated === 0}
          onClick={() => {
            const r = saveReview(family.id, review, ratings, user.id, false);
            setResult({ improvementPoints: r.improvementPoints, ready: r.ready });
            if (r.ready.length) celebrate("big");
            else if (r.improvementPoints) celebrate("small");
            toast.success("Review submitted", {
              description: r.improvementPoints ? `+${r.improvementPoints} points for improvements.` : "Your practitioner will look over it with you.",
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <CheckCircle2 /> Submit review {review}
        </Button>
      </div>
      <p className="text-[12px] text-ink-faint">Points only ever go up — a lower rating never takes points away.</p>
    </div>
  );
}

// ── Achieved ────────────────────────────────────────────────────────────────
function AchievedTab({ area }: { area: AreaId | null }) {
  const { s, family } = useParent();
  const achieved = familyGoals(s, family.id, "achieved").filter((g) => !area || g.area === area);
  const byArea = orderedAreas(family).filter((a) => !area || a === area).map((a) => ({ a, goals: achieved.filter((g) => g.area === a).sort((x, y) => (y.achievedAt ?? "").localeCompare(x.achievedAt ?? "")) })).filter((x) => x.goals.length);
  if (!achieved.length) return <EmptyState icon={<Trophy />} title="Your first achievement is on its way" body="When a goal holds at 3–4 for two reviews, it graduates and is celebrated here." />;
  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-yellow/15" />
        <div className="relative flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-yellow/20 text-[#9A6E00]"><Medal className="h-7 w-7" /></span>
          <div>
            <div className="font-display text-[28px] leading-none text-ink">{achieved.length} goals achieved</div>
            <div className="mt-1 text-[14px] text-ink-soft">Every one of these is now part of everyday life for {family.childFirstName}. Wonderful progress!</div>
          </div>
        </div>
      </Card>
      {byArea.map(({ a, goals }) => (
        <section key={a}>
          <div className="mb-2 flex items-center gap-2">
            <AreaIcon area={a} size={28} />
            <h3 className="font-sans text-[15px] font-semibold text-ink">{AREAS[a].name}</h3>
            <span className="text-[12px] text-ink-faint">· {goals.length}</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {goals.map((g) => (
              <div key={g.id} className="flex items-start gap-3 rounded-2xl border p-3.5" style={{ background: `${AREAS[a].soft}99`, borderColor: AREAS[a].ring }}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white" style={{ color: AREAS[a].ink }}><Trophy className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <div className="text-[14px] font-medium leading-snug text-ink">{g.title}</div>
                  <div className="mt-0.5 text-[12px] text-ink-faint">Level {g.level} · achieved {g.achievedAt ? fmtDate(g.achievedAt) : ""}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// ── Scores & charts ─────────────────────────────────────────────────────────
function ScoresTab({ area }: { area: AreaId | null }) {
  const { s, family } = useParent();
  const cards = familyAreaCards(s, family).filter((c) => !area || c.area === area);
  const areas = orderedAreas(family).filter((a) => !area || a === area);
  const series = pointsAtReviews(s, family);
  const cal = familyCalendar(family);
  const start = new Date(family.programStart).getTime();
  const periods = Array.from({ length: Math.max(1, cal.reviewsDone + 1) }, (_, i) => ({
    label: i < cal.reviewsDone ? `Review ${i + 1}` : "Since last",
    from: i * 6 + 1,
    to: i < cal.reviewsDone ? (i + 1) * 6 : 52,
  }));
  const achievedRows = periods.map((p) => {
    const row: Record<string, string | number> = { label: p.label };
    areas.forEach((a) => {
      row[a] = s.goals.filter((g) => {
        if (g.familyId !== family.id || g.area !== a || g.status !== "achieved" || !g.achievedAt) return false;
        const wk = Math.floor((new Date(g.achievedAt).getTime() - start) / (7 * DAY)) + 1;
        return wk >= p.from && wk <= p.to;
      }).length;
    });
    return row;
  });
  const weekly = weeklyCompletion(s, [family.id], Math.min(12, cal.week));

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const m = AREAS[c.area];
          return (
            <Card key={c.area} className="p-4">
              <div className="flex items-center gap-3">
                <AreaIcon area={c.area} size={40} />
                <div className="flex-1">
                  <div className="text-[13px] font-semibold text-ink">{m.name}</div>
                  <div className="text-[12px] text-ink-faint">{c.total} points in total</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-[22px] leading-none" style={{ color: m.ink }}>L{c.level}</div>
                  <div className="text-[11px] text-ink-faint">{c.pct}% to next</div>
                </div>
              </div>
              <ProgressBar value={c.pct} color={m.color} className="mt-3" />
              <div className="mt-2 flex items-center justify-between text-[12px] text-ink-faint">
                <span>{c.achieved} of {c.target} goals achieved</span>
                {c.attention ? <span className="text-[#8A6200]">Needs a little attention</span> : <span className="text-[#0B8A6B]">Growing well</span>}
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader title="Points by area at each review" subtitle="Scores only ever count up." />
        <div className="h-72 px-2 pb-4 pt-2">
          <ResponsiveContainer>
            <LineChart data={series} margin={{ left: -12, right: 16, top: 10 }}>
              <CartesianGrid stroke="rgba(0,0,0,.05)" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} />
              {areas.map((a) => (
                <Line key={a} type="monotone" dataKey={a} name={AREAS[a].name} stroke={AREAS[a].color} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Goals achieved per review period" icon={<Trophy className="h-5 w-5 text-[#9A6E00]" />} />
          <div className="h-64 px-2 pb-4 pt-2">
            <ResponsiveContainer>
              <BarChart data={achievedRows} margin={{ left: -20, right: 8, top: 10 }}>
                <CartesianGrid stroke="rgba(0,0,0,.05)" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(0,0,0,.03)" }} />
                {areas.map((a, i) => (
                  <Bar key={a} dataKey={a} name={AREAS[a].name} stackId="a" fill={AREAS[a].color} radius={i === areas.length - 1 ? [6, 6, 0, 0] : 0} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Weekly activities & learning" subtitle="Last 12 weeks" icon={<ListChecks className="h-5 w-5 text-[#0B8A6B]" />} />
          <div className="h-64 px-2 pb-4 pt-2">
            <ResponsiveContainer>
              <ComposedChart data={weekly} margin={{ left: -20, right: 8, top: 10 }}>
                <defs>
                  <linearGradient id="tasksFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#28DFB1" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#28DFB1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(0,0,0,.05)" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis unit="%" domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip suffix="%" />} />
                <Legend iconType="circle" iconSize={8} />
                <Area type="monotone" dataKey="tasks" name="Activities done" stroke="#0B8A6B" strokeWidth={2} fill="url(#tasksFill)" />
                <Line type="monotone" dataKey="learning" name="Weekly learnings" stroke="#B935E6" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <p className="flex items-center gap-1.5 text-[12px] text-ink-faint"><Clock3 className="h-3.5 w-3.5" /> Charts are calculated from your family's records — the same numbers your practitioner sees. Points rules are demo settings to confirm with PLECS.</p>
    </div>
  );
}
