import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, CalendarClock, CheckCircle2, CircleDashed, ClipboardList, Coins, GraduationCap, History, LayoutGrid, ListChecks,
  Lock, MessagesSquare, Rocket, Shapes, Smile, Target, CalendarRange, Sparkles, Send, Phone,
} from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { logView, markFormsRead } from "@/store/actions";
import {
  canSeeFamily, checkInThisWeek, familyAreaCards, familyById, familyCalendar, familyFlags, onboardingFor, openQuestionnaires,
  overallProgress, programOf, thisWeekTasks, upcomingConsults, userById, userName, engagementScore,
} from "@/store/selectors";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";
import { Avatar, Card, CardHeader, EmptyState, ProgressBar, Ring } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { AreaChip, AreaProgressCard, TaskCheck, TaskMeta } from "@/components/domain";
import { DemoNote } from "@/components/DemoBar";
import { AREAS } from "@/lib/areas";
import { fmtDate, fmtDateTime, timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { FlagChips, EngagementBar, useFamilyBase } from "./shared";
import { PlanningPanel } from "./workflows/PlanningPanel";
import { ReviewPanel } from "./workflows/ReviewPanel";
import { ConsultsPanel } from "./workflows/ConsultComposer";
import { FeedbackComposer, FeedbackList } from "./workflows/FeedbackComposer";
import { AreasEditor, AssessmentEntry } from "./workflows/AreasEditor";
import { GoalsManager } from "./workflows/GoalsManager";
import { PlanGantt } from "./workflows/PlanGantt";
import { QuestionnairesPanel } from "./workflows/QuestionnairesPanel";
import { FormsPanel, MOOD_EMOJI, MOODS } from "./workflows/FormsPanel";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "areas", label: "Development areas", icon: Shapes },
  { id: "goals", label: "Active goals", icon: Target },
  { id: "planning", label: "Goal planning", icon: Sparkles },
  { id: "plan", label: "Goal plan", icon: CalendarRange },
  { id: "questionnaires", label: "Questionnaires", icon: ClipboardList },
  { id: "forms", label: "Weekly forms", icon: Smile },
  { id: "reviews", label: "Reviews", icon: GraduationCap },
  { id: "consults", label: "Consult actions", icon: ListChecks },
  { id: "feedback", label: "Session feedback", icon: MessagesSquare },
  { id: "history", label: "Activity history", icon: History },
];

export function FamilyWorkspace() {
  const { familyId = "" } = useParams();
  const s = useDemo();
  const user = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab")! : "overview";
  const base = useFamilyBase();
  const visible = canSeeFamily(s, user, familyId);
  const fam = familyById(s, familyId);

  React.useEffect(() => {
    if (visible && fam) logView(user.id, familyId, TABS.find((t) => t.id === tab)?.label ?? tab);
    if (visible && fam && tab === "forms") {
      const t = setTimeout(() => markFormsRead(familyId), 400);
      return () => clearTimeout(t);
    }
  }, [familyId, tab, visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const backTo = base.startsWith("/admin") ? "/admin/assignments" : "/practitioner/caseload";

  if (!fam || !visible) {
    return (
      <div className="mx-auto max-w-lg pt-10">
        <EmptyState
          icon={<Lock />}
          title="This family isn't in your caseload"
          body="Practitioners only see families they're assigned to in their own organisation. In production this is enforced by row-level security in the database, so the records are never sent to this browser at all."
          action={<Button asChild variant="outline"><Link to={backTo}><ArrowLeft /> Back to caseload</Link></Button>}
        />
      </div>
    );
  }

  const prog = programOf(s, fam);
  const cal = familyCalendar(fam);
  const cards = familyAreaCards(s, fam);
  const overall = overallProgress(cards);
  const flags = familyFlags(s, fam);
  const setTab = (t: string) => {
    const p = new URLSearchParams(params);
    p.set("tab", t);
    p.delete("goal");
    setParams(p, { replace: false });
  };
  const suggestedCount = s.goals.filter((g) => g.familyId === familyId && g.status === "suggested").length;
  const openQ = openQuestionnaires(s, familyId).length;
  const unreadForms = s.checkIns.filter((c) => c.familyId === familyId && !c.readByPractitioner).length + s.learningForms.filter((c) => c.familyId === familyId && !c.readByPractitioner).length;
  const badge: Record<string, number> = { planning: suggestedCount, questionnaires: openQ, forms: unreadForms };

  return (
    <div className="mx-auto max-w-[1400px]">
      <Link to={backTo} className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-ink-faint hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> {base.startsWith("/admin") ? "Family assignments" : "My caseload"}
      </Link>

      <Card className="mb-5 overflow-hidden">
        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Ring value={overall} size={68} stroke={7} color="#B935E6">
              <span className="text-[13px]">{overall}%</span>
            </Ring>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[28px] leading-none">{fam.childFirstName}</h1>
                <span className="chip bg-brand-purple/10 text-[#8A1DB3]">{prog.name}</span>
                <span className="chip bg-black/[0.04] text-ink-soft">Round {cal.round} · Week {cal.week}</span>
              </div>
              <div className="mt-1.5 text-[13px] text-ink-soft">
                {fam.childAge} years · {fam.schoolYear} · parent {fam.parentFirstName} · next review week {cal.nextReviewWeek} ({fmtDate(cal.nextReviewDate)})
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {fam.practitionerIds.map((id) => {
                  const u = userById(s, id);
                  return u ? (
                    <span key={id} className="inline-flex items-center gap-1.5 rounded-full bg-white py-0.5 pl-0.5 pr-2.5 text-[11.5px] shadow-soft">
                      <Avatar name={u.name} size={20} /> {u.name} · {u.title}
                    </span>
                  ) : null;
                })}
              </div>
            </div>
          </div>
          <div className="w-full shrink-0 md:w-[300px]">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Needs attention</div>
            <FlagChips flags={flags} max={5} />
            <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Engagement (4 weeks)</div>
            <EngagementBar score={engagementScore(s, fam)} className="mt-1" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-px border-t border-black/5 bg-black/5 sm:grid-cols-9">
          {cards.map((c) => (
            <button key={c.area} onClick={() => setTab("areas")} className="bg-white px-2 py-2.5 text-left transition hover:bg-brand-cream" title={AREAS[c.area].name}>
              <div className="truncate text-[10.5px] text-ink-faint">{AREAS[c.area].short}</div>
              <div className="mt-1 flex items-center gap-1.5">
                <ProgressBar value={c.pct} color={AREAS[c.area].color} height={5} />
                <span className="text-[10.5px] font-semibold tabular-nums">L{c.level}</span>
              </div>
            </button>
          ))}
        </div>
      </Card>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-white/70 shadow-soft">
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              <t.icon /> {t.label}
              {!!badge[t.id] && <span className="ml-0.5 rounded-full bg-brand-pink px-1.5 text-[10px] font-semibold text-white">{badge[t.id]}</span>}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview"><OverviewTab familyId={familyId} go={setTab} /></TabsContent>
        <TabsContent value="areas">
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {cards.map((c, i) => <AreaProgressCard key={c.area} card={c} compact index={i} />)}
            </div>
            <div className="grid gap-5 xl:grid-cols-2">
              <AreasEditor familyId={familyId} />
              <AssessmentEntry familyId={familyId} />
            </div>
          </div>
        </TabsContent>
        <TabsContent value="goals"><GoalsManager familyId={familyId} /></TabsContent>
        <TabsContent value="planning"><PlanningPanel familyId={familyId} onGoQuestionnaires={() => setTab("questionnaires")} /></TabsContent>
        <TabsContent value="plan"><PlanGantt familyId={familyId} /></TabsContent>
        <TabsContent value="questionnaires"><QuestionnairesPanel familyId={familyId} onGoPlanning={() => setTab("planning")} /></TabsContent>
        <TabsContent value="forms"><FormsPanel familyId={familyId} /></TabsContent>
        <TabsContent value="reviews"><ReviewPanel familyId={familyId} /></TabsContent>
        <TabsContent value="consults"><ConsultsPanel familyId={familyId} /></TabsContent>
        <TabsContent value="feedback">
          <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
            <Card className="p-5"><div className="mb-3 font-semibold">New session feedback</div><FeedbackComposer familyId={familyId} /></Card>
            <div><FeedbackList familyIds={[familyId]} /></div>
          </div>
        </TabsContent>
        <TabsContent value="history"><HistoryTab familyId={familyId} /></TabsContent>
      </Tabs>
    </div>
  );
}

function OverviewTab({ familyId, go }: { familyId: string; go: (t: string) => void }) {
  const s = useDemo();
  const fam = familyById(s, familyId)!;
  const cards = familyAreaCards(s, fam);
  const tasks = thisWeekTasks(s, fam);
  const ci = checkInThisWeek(s, fam) ?? s.checkIns.filter((c) => c.familyId === familyId).sort((a, b) => b.week - a.week)[0];
  const consults = upcomingConsults(s, familyId).slice(0, 3);
  const openQ = openQuestionnaires(s, familyId);
  const ob = onboardingFor(s, fam);
  const done = tasks.filter((t) => t.status === "done").length;

  return (
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c, i) => <AreaProgressCard key={c.area} card={c} compact index={i} />)}
        </div>
        <Card>
          <CardHeader title="This week's tasks" subtitle={`${done} of ${tasks.length} done`} action={<Button size="sm" variant="outline" onClick={() => go("consults")}><Send /> Add consult action</Button>} />
          <div className="divide-y divide-black/5 px-5 pb-3 pt-2">
            {tasks.map((t) => (
              <div key={t.id} className="flex items-start gap-3 py-2.5">
                <TaskCheck done={t.status === "done"} disabled label={t.title} color={t.area ? AREAS[t.area].color : "#B935E6"} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px]">{t.title}</div>
                  <TaskMeta task={t} />
                </div>
              </div>
            ))}
            {!tasks.length && <div className="py-4 text-sm text-ink-faint">No tasks this week.</div>}
          </div>
        </Card>
      </div>
      <div className="space-y-5">
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between"><div className="text-[14px] font-semibold">Latest check-in</div><Button size="sm" variant="ghost" onClick={() => go("forms")}>All forms</Button></div>
          {ci ? (
            <div className="space-y-2 text-[13px]">
              <div className="text-ink-faint">Week {ci.week} · {fmtDateTime(ci.submittedAt)} · {MOOD_EMOJI[ci.mood]} {MOODS[ci.mood]} week</div>
              <div className="rounded-xl bg-[#E3FAF3]/60 px-3 py-2">{ci.wins}</div>
              <div className="rounded-xl bg-[#FFF6DB]/70 px-3 py-2">{ci.struggles}</div>
            </div>
          ) : <div className="text-sm text-ink-faint">No check-ins yet.</div>}
          {!checkInThisWeek(s, fam) && <div className="mt-2 text-[12px] text-[#8A6200]">This week's check-in hasn't arrived yet.</div>}
        </Card>
        <Card className="p-5">
          <div className="mb-3 text-[14px] font-semibold">Coming up</div>
          <div className="space-y-2">
            {consults.map((c) => (
              <div key={c.id} className="flex items-center gap-3 text-[13px]"><Phone className="h-4 w-4 text-ink-faint" /><span className="flex-1">{c.type} · {userName(s, c.practitionerId)}</span><span className="text-ink-faint">{fmtDateTime(c.at)}</span></div>
            ))}
            {s.schoolDates.filter((d) => d.familyId === familyId && new Date(d.at) > new Date()).slice(0, 2).map((d) => (
              <div key={d.id} className="flex items-center gap-3 text-[13px]"><CalendarClock className="h-4 w-4 text-ink-faint" /><span className="flex-1">{d.title}</span><span className="text-ink-faint">{fmtDate(d.at)}</span></div>
            ))}
            {!consults.length && <div className="text-sm text-ink-faint">Nothing booked.</div>}
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between"><div className="text-[14px] font-semibold">Questionnaires</div>{openQ.length > 0 && <Button size="sm" variant="soft" onClick={() => go("questionnaires")}>Open</Button>}</div>
          {openQ.length ? openQ.map((q) => (
            <div key={q.id} className="flex items-center gap-2 py-1 text-[13px]">{q.area && <AreaChip area={q.area} short />}<span className="flex-1">Level {q.level} · {q.status === "in-progress" ? "saved part-way" : "ready"}</span><span className="text-ink-faint">due {fmtDate(q.dueDate)}</span></div>
          )) : <div className="text-sm text-ink-faint">None open.</div>}
        </Card>
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between text-[14px] font-semibold"><span className="flex items-center gap-2"><Rocket className="h-4 w-4 text-ink-faint" /> Get Started progress</span><span className="text-[13px] tabular-nums">{ob.pct}%</span></div>
          <ProgressBar value={ob.pct} color="#28DFB1" />
          <div className="mt-2 text-[12px] text-ink-faint">{ob.steps.filter((x) => ob.done.has(x.id)).length} of {ob.steps.length} steps done</div>
        </Card>
      </div>
    </div>
  );
}

function HistoryTab({ familyId }: { familyId: string }) {
  const s = useDemo();
  const audit = s.audit.filter((a) => a.familyId === familyId).slice(0, 60);
  const pts = s.points.filter((p) => p.familyId === familyId && p.reason !== "history").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40);
  const reasonLabel: Record<string, string> = { task: "Task completed", "rating-improvement": "Rating improved", adjustment: "Adjustment", history: "Weekly summary" };
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card>
        <CardHeader title="Audit trail" subtitle="Who viewed or changed this family's records, and when." />
        <div className="px-5 pb-4 pt-3">
          <DemoNote className="mb-3">In production this log is written by the database itself and can't be edited from the app.</DemoNote>
          <ol className="relative space-y-3 border-l border-black/10 pl-4">
            {audit.map((a) => (
              <li key={a.id} className="relative">
                <span className={cn("absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white", a.action.includes("viewed") ? "bg-black/20" : "bg-brand-purple")} />
                <div className="text-[13px]"><span className="font-medium">{userName(s, a.actorId)}</span> · {a.action}{a.detail && <span className="text-ink-soft"> — {a.detail}</span>}</div>
                <div className="text-[11px] text-ink-faint">{fmtDateTime(a.at)} · {timeAgo(a.at)}</div>
              </li>
            ))}
            {!audit.length && <li className="text-sm text-ink-faint">No activity yet.</li>}
          </ol>
        </div>
      </Card>
      <Card>
        <CardHeader title="Points ledger" subtitle="Points only ever count up from ratings; corrections need a reason." icon={<Coins className="h-5 w-5 text-[#9A6E00]" />} />
        <div className="divide-y divide-black/5 px-5 pb-3 pt-2">
          {pts.map((p) => (
            <div key={p.id} className="flex items-center gap-3 py-2.5 text-[13px]">
              {p.points > 0 ? <CheckCircle2 className="h-4 w-4 text-[#0B8A6B]" /> : <CircleDashed className="h-4 w-4 text-ink-faint" />}
              <div className="min-w-0 flex-1">
                <div>{reasonLabel[p.reason]}{p.note && <span className="text-ink-soft"> · {p.note}</span>}</div>
                <div className="text-[11px] text-ink-faint">{userName(s, p.by)} · {fmtDateTime(p.at)}</div>
              </div>
              <AreaChip area={p.area} short />
              <span className={cn("w-10 text-right font-semibold tabular-nums", p.points >= 0 ? "text-[#0B8A6B]" : "text-ink-soft")}>{p.points > 0 ? "+" : ""}{p.points}</span>
            </div>
          ))}
          {!pts.length && <div className="py-4 text-sm text-ink-faint">Earlier weeks are stored as weekly summaries.</div>}
        </div>
      </Card>
    </div>
  );
}
