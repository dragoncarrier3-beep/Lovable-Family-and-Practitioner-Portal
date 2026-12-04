import * as React from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  Activity, AlarmClock, BookOpenCheck, CalendarCheck, ClipboardCheck, Clock3, GraduationCap, Info, ListChecks, RotateCcw,
  Sprout, Timer, Trophy, Users,
} from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import {
  consultsAwaiting, familyCalendar, isOverdue, onboardingFor, orgName, readyToGraduate, visibleFamilies, weeklyCompletion,
} from "@/store/selectors";
import { AREA_ORDER, AREAS } from "@/lib/areas";
import { addDays, DAY, fmtDateTime, mondayOf } from "@/lib/dates";
import { cn, pct } from "@/lib/utils";
import { PageHeader, SampleTag } from "@/components/domain";
import { Card, CardHeader, EmptyState, ProgressBar, Segmented } from "@/components/ui/misc";
import { Tip } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";

const SERIES = { checkins: "#B935E6", learning: "#3B54F4", tasks: "#0B8A6B" };
const MANUAL = "#D9772F";
const PORTAL = "#B935E6";
const CAPACITY = 8;

const DEFAULT_ASSUMPTIONS = [
  { id: "collect", label: "Collect family updates", manual: 80, portal: 20 },
  { id: "track", label: "Track goals and progress", manual: 120, portal: 35 },
  { id: "follow", label: "Follow up overdue activities", manual: 60, portal: 15 },
  { id: "review", label: "Prepare review summaries", manual: 90, portal: 25 },
  { id: "consult", label: "Organise consultation actions", manual: 50, portal: 15 },
];

function ChartTooltip({ active, payload, label, suffix = "" }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; suffix?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-black/5 bg-white px-3 py-2 text-[12px] shadow-lift">
      <div className="mb-1 font-medium text-ink">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-ink-soft">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="flex-1">{p.name}</span>
          <span className="font-semibold tabular-nums text-ink">{p.value}{suffix}</span>
        </div>
      ))}
    </div>
  );
}

function Metric({ label, value, sub, formula, icon, color }: { label: string; value: React.ReactNode; sub?: React.ReactNode; formula: string; icon: React.ReactNode; color: string }) {
  return (
    <div className="card flex flex-col gap-2.5 p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12.5px] font-medium leading-snug text-ink-soft">{label}</span>
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg [&_svg]:h-3.5 [&_svg]:w-3.5" style={{ background: `${color}17`, color }}>{icon}</span>
      </div>
      <div className="font-display text-[26px] leading-none text-ink">{value}</div>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11.5px] text-ink-faint">{sub}</span>
        <Tip content={formula}>
          <button className="shrink-0 text-ink-faint hover:text-ink" aria-label={`How "${label}" is calculated`}><Info className="h-3.5 w-3.5" /></button>
        </Tip>
      </div>
    </div>
  );
}

const fmtDuration = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function ProgramInsights() {
  const s = useDemo();
  const user = useCurrentUser();
  const isAdmin = user.role === "admin";
  const [org, setOrg] = React.useState<string>("all");
  const families = visibleFamilies(s, user).filter((f) => f.status === "active" && (org === "all" || f.orgId === org));
  const ids = families.map((f) => f.id);
  const idSet = new Set(ids);

  const m = React.useMemo(() => {
    let famWeeks = 0, ci = 0, lf = 0, taskTotal = 0, taskDone = 0;
    families.forEach((f) => {
      const { week } = familyCalendar(f);
      for (let w = Math.max(1, week - 11); w <= week; w++) {
        famWeeks++;
        if (s.checkIns.some((c) => c.familyId === f.id && c.week === w)) ci++;
        if (s.learningForms.some((c) => c.familyId === f.id && c.week === w)) lf++;
      }
      const ts = s.tasks.filter((t) => t.familyId === f.id && t.week >= week - 11 && (t.kind === "activity" || t.kind === "learning"));
      taskTotal += ts.length;
      taskDone += ts.filter((t) => t.status === "done").length;
    });
    const achieved = s.goals.filter((g) => idSet.has(g.familyId) && g.status === "achieved");
    const recentCut = Date.now() - 84 * DAY;
    const recent = achieved.filter((g) => g.achievedAt && new Date(g.achievedAt).getTime() >= recentCut);
    const durations = achieved.filter((g) => g.achievedAt).map((g) => (new Date(g.achievedAt!).getTime() - new Date(g.addedAt).getTime()) / (7 * DAY));
    const avgWeeks = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
    const actionTasks = s.tasks.filter((t) => idSet.has(t.familyId) && (t.kind === "consult-action" || t.kind === "one-off"));
    const overdue = actionTasks.filter(isOverdue).length;
    const pastConsults = s.consults.filter((c) => idSet.has(c.familyId) && new Date(c.at).getTime() < Date.now());
    const followed = pastConsults.filter((c) => c.goalUpdateDoneAt).length;
    const onboarding = families.map((f) => ({ name: f.childFirstName, pct: onboardingFor(s, f).pct, program: f.programId }));
    const onboardingAvg = onboarding.length ? Math.round(onboarding.reduce((a, b) => a + b.pct, 0) / onboarding.length) : 0;
    const practitioners = s.users.filter((u) => u.role === "practitioner" && u.status === "active" && (isAdmin ? org === "all" || u.orgId === org : u.id === user.id));
    const caseloads = practitioners.map((p) => ({ name: p.name, title: p.title, org: orgName(s, p.orgId), families: s.families.filter((f) => f.status === "active" && f.practitionerIds.includes(p.id)).length }));
    const utilisation = caseloads.length ? Math.round((caseloads.reduce((a, b) => a + b.families, 0) / (caseloads.length * CAPACITY)) * 100) : 0;
    return {
      checkinRate: pct(ci, famWeeks), learningRate: pct(lf, famWeeks), taskRate: pct(taskDone, taskTotal), ci, lf, famWeeks, taskDone, taskTotal,
      achieved: achieved.length, recent: recent.length, ready: readyToGraduate(s, ids).length, avgWeeks,
      overdue, actionTotal: actionTasks.length, overdueRate: pct(overdue, actionTasks.length),
      followed, pastConsults: pastConsults.length, followRate: pct(followed, pastConsults.length), awaiting: consultsAwaiting(s, ids).length,
      onboarding, onboardingAvg, caseloads, utilisation,
    };
  }, [s, families, ids, idSet, isAdmin, org, user.id]);

  const trend = weeklyCompletion(s, ids, 12);
  const goalsPerWeek = React.useMemo(() => {
    const thisMonday = mondayOf(new Date());
    return Array.from({ length: 12 }, (_, i) => {
      const back = 11 - i;
      const from = addDays(thisMonday, -back * 7).getTime();
      const to = from + 7 * DAY;
      const n = s.goals.filter((g) => idSet.has(g.familyId) && g.status === "achieved" && g.achievedAt && new Date(g.achievedAt).getTime() >= from && new Date(g.achievedAt).getTime() < to).length;
      return { label: back === 0 ? "This wk" : `−${back}w`, goals: n };
    });
  }, [s, idSet]);
  const pointsByArea = AREA_ORDER.map((a) => ({
    area: AREAS[a].short, id: a,
    points: s.points.filter((p) => idSet.has(p.familyId) && p.area === a).reduce((x, p) => x + p.points, 0),
  })).filter((r) => r.points > 0);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow={isAdmin ? "All organisations" : orgName(s, user.orgId)}
        title="Program insights"
        subtitle={`Calculated live from the sample records of ${families.length} ${families.length === 1 ? "family" : "families"}. Tap ⓘ on any figure to see how it's worked out.`}
        actions={isAdmin ? (
          <Segmented value={org} onChange={setOrg} options={[{ value: "all", label: "All" }, ...s.organisations.map((o) => ({ value: o.id, label: o.name.split(" (")[0].replace("PLECS Learning · ", "PLECS ") }))]} />
        ) : <SampleTag>Sample data</SampleTag>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Metric label="Weekly check-in completion" value={`${m.checkinRate}%`} sub={`${m.ci} of ${m.famWeeks} family-weeks`} formula="Check-ins submitted ÷ family-weeks in the last 12 weeks (including this week)." icon={<ClipboardCheck />} color="#B935E6" />
        <Metric label="Weekly activity completion" value={`${m.taskRate}%`} sub={`${m.taskDone} of ${m.taskTotal} activities`} formula="Activities and learning tasks ticked off ÷ all assigned, last 12 weeks." icon={<Activity />} color="#0B8A6B" />
        <Metric label="Learning form participation" value={`${m.learningRate}%`} sub={`${m.lf} of ${m.famWeeks} family-weeks`} formula="Weekly learnings forms submitted ÷ family-weeks in the last 12 weeks." icon={<BookOpenCheck />} color="#3B54F4" />
        <Metric label="Goals achieved" value={m.achieved} sub={`${m.recent} in the last 12 weeks`} formula="Goals with status 'achieved' (graduated) across these families." icon={<Trophy />} color="#9A6E00" />
        <Metric label="Goals ready to graduate" value={m.ready} sub="held at 3–4 for two reviews" formula="Active goals whose last two consecutive six-weekly ratings are 3–4 and that have earned their minimum points." icon={<GraduationCap />} color="#B935E6" />
        <Metric label="Average goal completion time" value={`${m.avgWeeks.toFixed(1)} wks`} sub="from added to achieved" formula="Mean of (achieved date − date added) for every achieved goal, in weeks." icon={<Clock3 />} color="#3B54F4" />
        <Metric label="Overdue action rate" value={`${m.overdueRate}%`} sub={`${m.overdue} of ${m.actionTotal} consult & one-off actions`} formula="Consult actions and one-off tasks past their date and not done ÷ all consult actions and one-off tasks." icon={<AlarmClock />} color="#B65A28" />
        <Metric label="Consultation follow-up rate" value={`${m.followRate}%`} sub={`${m.awaiting} update${m.awaiting === 1 ? "" : "s"} still due`} formula="Past consults whose goal update has been completed ÷ all past consults." icon={<ListChecks />} color="#0B8A6B" />
        <Metric label="Family onboarding completion" value={`${m.onboardingAvg}%`} sub="average Get Started progress" formula="Average of each family's Get Started checklist completion (only the steps that apply to their program and areas)." icon={<CalendarCheck />} color="#E62291" />
        <Metric label="Caseload utilisation" value={`${m.utilisation}%`} sub={`capacity ${CAPACITY} families each`} formula={`Families assigned per practitioner ÷ a capacity of ${CAPACITY} families (the brief's typical caseload).`} icon={<Users />} color="#8A1DB3" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Weekly engagement" subtitle="Share of families completing each, by week (last 12 weeks)" />
          <div className="h-72 px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ left: -18, right: 12, top: 4 }}>
                <defs>
                  {Object.entries(SERIES).map(([k, c]) => (
                    <linearGradient key={k} id={`g-${k}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={c} stopOpacity={0.14} />
                      <stop offset="100%" stopColor={c} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid vertical={false} stroke="#EDE7DE" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip content={<ChartTooltip suffix="%" />} cursor={{ stroke: "#C9C2B7", strokeDasharray: "3 3" }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ paddingTop: 8 }} />
                <Area type="monotone" dataKey="checkins" name="Check-ins" stroke={SERIES.checkins} strokeWidth={2} fill="url(#g-checkins)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} />
                <Area type="monotone" dataKey="learning" name="Learning forms" stroke={SERIES.learning} strokeWidth={2} fill="url(#g-learning)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} />
                <Area type="monotone" dataKey="tasks" name="Activities" stroke={SERIES.tasks} strokeWidth={2} fill="url(#g-tasks)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Goals achieved per week" subtitle="Graduations, last 12 weeks" />
          <div className="h-72 px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={goalsPerWeek} margin={{ left: -24, right: 8, top: 16 }}>
                <CartesianGrid vertical={false} stroke="#EDE7DE" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} interval={1} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(185,53,230,0.06)" }} />
                <Bar dataKey="goals" name="Goals achieved" fill="#B935E6" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Points earned by area" subtitle="All families in view · points only ever count up" />
          <div className="px-2 pb-3 pt-3" style={{ height: Math.max(220, pointsByArea.length * 34 + 40) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pointsByArea} layout="vertical" margin={{ left: 8, right: 44, top: 4 }}>
                <CartesianGrid horizontal={false} stroke="#EDE7DE" />
                <XAxis type="number" tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="area" tickLine={false} axisLine={false} width={78} />
                <Tooltip content={<ChartTooltip suffix=" pts" />} cursor={{ fill: "rgba(29,29,27,0.03)" }} />
                <Bar dataKey="points" name="Points" radius={[0, 4, 4, 0]} maxBarSize={18}>
                  {pointsByArea.map((r) => <Cell key={r.id} fill={AREAS[r.id].color} />)}
                  <LabelList dataKey="points" position="right" style={{ fontSize: 11, fill: "#55534E", fontFamily: "Poppins" }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title={isAdmin ? "Onboarding & caseloads" : "Get Started progress by family"} subtitle="Share of each family's applicable steps completed" />
          <div className="max-h-[360px] space-y-3 overflow-y-auto px-5 pb-5 pt-4 scrollbar-thin">
            {m.onboarding.sort((a, b) => a.pct - b.pct).map((o) => (
              <div key={o.name}>
                <div className="mb-1 flex items-center justify-between text-[13px]">
                  <span className="font-medium text-ink">{o.name} <span className="font-normal text-ink-faint">· {o.program === "intensive" ? "Intensive" : "Foundations"}</span></span>
                  <span className="tabular-nums text-ink-soft">{o.pct}%</span>
                </div>
                <ProgressBar value={o.pct} color={o.pct === 100 ? "#0B8A6B" : "#E62291"} height={7} />
              </div>
            ))}
            {isAdmin && (
              <div className="mt-4 border-t border-black/5 pt-4">
                <div className="label-eyebrow mb-2">Practitioner caseloads (capacity {CAPACITY})</div>
                <div className="space-y-2">
                  {m.caseloads.map((c) => (
                    <div key={c.name} className="flex items-center gap-3 text-[13px]">
                      <span className="w-40 min-w-0 truncate"><span className="font-medium">{c.name}</span> <span className="text-ink-faint">· {c.title}</span></span>
                      <ProgressBar value={(c.families / CAPACITY) * 100} color="#8A1DB3" height={7} className="flex-1" />
                      <span className="w-10 text-right tabular-nums text-ink-soft">{c.families}/{CAPACITY}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      <EfficiencyComparison />
      <PrototypeMeasurements />
    </div>
  );
}

function EfficiencyComparison() {
  const [rows, setRows] = React.useState(DEFAULT_ASSUMPTIONS);
  const manual = rows.reduce((a, r) => a + r.manual, 0);
  const portal = rows.reduce((a, r) => a + r.portal, 0);
  const saved = manual - portal;
  const improvement = manual ? (saved / manual) * 100 : 0;
  const weeklyH = Math.floor(Math.max(0, saved) / 60);
  const weeklyM = Math.max(0, saved) % 60;
  const annual = Math.round((saved * 52) / 60);
  const set = (id: string, key: "manual" | "portal", v: number) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [key]: Math.max(0, Math.min(600, Number.isFinite(v) ? v : 0)) } : r)));
  const changed = JSON.stringify(rows) !== JSON.stringify(DEFAULT_ASSUMPTIONS);
  const chart = rows.map((r) => ({ name: r.label.replace("Organise consultation actions", "Consult actions").replace("Prepare review summaries", "Review summaries").replace("Follow up overdue activities", "Overdue follow-up").replace("Track goals and progress", "Track goals").replace("Collect family updates", "Family updates"), Manual: r.manual, Portal: r.portal }));

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="label-eyebrow mb-1">Per practitioner, per week</div>
          <h2 className="font-display text-[24px] text-ink">Operational efficiency comparison</h2>
        </div>
        <Button variant="outline" size="sm" onClick={() => setRows(DEFAULT_ASSUMPTIONS)} disabled={!changed}><RotateCcw /> Reset assumptions</Button>
      </div>
      <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#D9772F]/30 bg-[#FFF4EC] px-4 py-3 text-[13.5px] text-[#8A4A17]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span><b>Illustrative estimate using adjustable assumptions — not measured PLECS results.</b> Change any minutes below to match how your team works today; results update instantly.</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="overflow-hidden lg:col-span-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-[13px]">
              <thead>
                <tr className="border-b border-black/5 bg-brand-cream/60 text-left text-[11px] uppercase tracking-wider text-ink-faint">
                  <th className="px-5 py-3 font-semibold">Workflow per week</th>
                  <th className="px-3 py-3 text-right font-semibold"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: MANUAL }} />Manual (min)</span></th>
                  <th className="px-5 py-3 text-right font-semibold"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: PORTAL }} />Portal (min)</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-black/[0.04]">
                    <td className="px-5 py-2.5 font-medium text-ink">{r.label}</td>
                    {(["manual", "portal"] as const).map((k) => (
                      <td key={k} className={cn("py-2.5 text-right", k === "manual" ? "px-3" : "px-5")}>
                        <input
                          type="number" min={0} max={600} step={5} value={r[k]}
                          onChange={(e) => set(r.id, k, Number(e.target.value))}
                          aria-label={`${r.label} — ${k} minutes`}
                          className="h-9 w-20 rounded-lg border border-input bg-white px-2 text-right tabular-nums focus:border-brand-purple/50 focus:outline-none focus:ring-4 focus:ring-brand-purple/10"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="bg-brand-cream/40 font-semibold">
                  <td className="px-5 py-3">Total</td>
                  <td className="px-3 py-3 text-right tabular-nums">{manual} min</td>
                  <td className="px-5 py-3 text-right tabular-nums">{portal} min</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="h-64 border-t border-black/5 px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -16, right: 8, top: 16 }} barGap={2}>
                <CartesianGrid vertical={false} stroke="#EDE7DE" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 10 }} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip suffix=" min" />} cursor={{ fill: "rgba(29,29,27,0.03)" }} />
                <Legend iconType="circle" iconSize={8} />
                <Bar dataKey="Manual" fill={MANUAL} radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar dataKey="Portal" name="Portal-assisted" fill={PORTAL} radius={[4, 4, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3 lg:col-span-2 lg:grid-cols-1 lg:content-start">
          <Result label="Estimated weekly time saved" value={`${saved} min`} />
          <Result label="Estimated efficiency improvement" value={`${improvement.toFixed(1).replace(/\.0$/, "")}%`} />
          <Result label="Estimated weekly hours saved" value={`${weeklyH} h ${weeklyM} min`} />
          <Result label="Estimated annual hours saved" value={`≈ ${annual} hours`} sub="assuming 52 weeks" highlight />
          <p className="col-span-2 text-[11.5px] leading-relaxed text-ink-faint lg:col-span-1">
            Formulae: saved = manual − portal; improvement = saved ÷ manual; annual = saved × 52 ÷ 60. These are planning assumptions to discuss, not outcomes.
          </p>
        </div>
      </div>
    </section>
  );
}

function Result({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={cn("card p-4", highlight && "border-brand-purple/20 bg-gradient-to-br from-white to-brand-purple/[0.05]")}>
      <div className="text-[12.5px] font-medium text-ink-soft">{label}</div>
      <div className="mt-2 font-display text-[28px] leading-none text-ink">{value}</div>
      {sub && <div className="mt-1.5 text-[11.5px] text-ink-faint">{sub}</div>}
    </div>
  );
}

function PrototypeMeasurements() {
  const s = useDemo();
  return (
    <section className="mt-10">
      <Card>
        <CardHeader
          icon={<span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-teal/15 text-[#0B8A6B]"><Timer className="h-4 w-4" /></span>}
          title="Prototype measurements"
          subtitle="Real interaction timings recorded in this browser while using the demo — reported separately from the estimate above."
        />
        <div className="px-5 pb-5 pt-4">
          {s.timings.length === 0 ? (
            <EmptyState
              icon={<Sprout />}
              title="No timings recorded yet"
              body="Timings appear when you complete a questionnaire, submit a weekly check-in, publish a consult action, or run the Presenter guide timer (start at step 1, then “Finish & record time”)."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-[13px]">
                <thead>
                  <tr className="border-b border-black/5 text-left text-[11px] uppercase tracking-wider text-ink-faint">
                    <th className="py-2 pr-3 font-semibold">Interaction</th>
                    <th className="px-3 py-2 text-right font-semibold">Duration</th>
                    <th className="py-2 pl-3 text-right font-semibold">Recorded</th>
                  </tr>
                </thead>
                <tbody>
                  {s.timings.map((t, i) => (
                    <tr key={i} className="border-b border-black/[0.04] last:border-0">
                      <td className="py-2.5 pr-3 text-ink">{t.label}</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{fmtDuration(t.ms)}</td>
                      <td className="py-2.5 pl-3 text-right text-ink-faint">{fmtDateTime(t.at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-[11.5px] text-ink-faint">Measured on a fictional dataset by whoever is using this demo. Useful for a feel of speed — not evidence of PLECS outcomes.</p>
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
