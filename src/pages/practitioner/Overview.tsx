import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ComposedChart,
} from "recharts";
import {
  ArrowRight, CalendarDays, CheckCheck, ClipboardList, GraduationCap, Hourglass, Inbox, Leaf, Users, Phone, Activity,
} from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import {
  engagementScore, familyAreaCards, familyCalendar, practitionerKpis, priorityActions, upcomingConsults, userName, visibleFamilies,
  weeklyCompletion, programOf,
} from "@/store/selectors";
import { AREAS, AREA_ORDER } from "@/lib/areas";
import { addDays, daysFrom, fmtDate, fmtDateLong, fmtShortDate, greeting, mondayOf, timeAgo } from "@/lib/dates";
import { Card, CardHeader, Stat, EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/primitives";
import { PageHeader } from "@/components/domain";
import { cn } from "@/lib/utils";
import { FlagChip, TONE, chartTooltip, engagementBand, useFamilyBase } from "./shared";

export function PractitionerOverview() {
  const s = useDemo();
  const user = useCurrentUser();
  const nav = useNavigate();
  const base = useFamilyBase();
  const fams = visibleFamilies(s, user);
  const ids = fams.map((f) => f.id);
  const k = practitionerKpis(s, user);
  const actions = priorityActions(s, user);
  const [showAll, setShowAll] = React.useState(false);

  const engagement = fams
    .map((f) => ({ name: f.childFirstName, score: engagementScore(s, f), id: f.id }))
    .sort((a, b) => b.score - a.score);
  const completion = weeklyCompletion(s, ids, 12);

  // Goal completion trend by calendar week
  const thisMonday = mondayOf(new Date());
  const trend = Array.from({ length: 12 }, (_, i) => {
    const start = addDays(thisMonday, -(11 - i) * 7);
    const end = addDays(start, 7);
    const inWeek = (d?: string) => !!d && new Date(d) >= start && new Date(d) < end;
    return {
      label: i === 11 ? "This wk" : fmtShortDate(start),
      goals: s.goals.filter((g) => ids.includes(g.familyId) && g.status === "achieved" && inWeek(g.achievedAt)).length,
      tasks: s.tasks.filter((t) => ids.includes(t.familyId) && t.status === "done" && inWeek(t.completedAt)).length,
    };
  });

  // Upcoming 6 weeks
  const upcoming = [
    ...fams.map((f) => {
      const c = familyCalendar(f);
      return { id: `rev-${f.id}`, at: c.nextReviewDate.toISOString(), title: `Review ${c.nextReviewNumber} · ${f.childFirstName}`, kind: "review" as const, familyId: f.id };
    }),
    ...fams.flatMap((f) => upcomingConsults(s, f.id).map((c) => ({ id: c.id, at: c.at, title: `${c.type} · ${f.childFirstName}`, kind: "consult" as const, familyId: f.id }))),
  ]
    .filter((e) => daysFrom(e.at) >= 0 && daysFrom(e.at) <= 42)
    .sort((a, b) => a.at.localeCompare(b.at));

  const feed = [
    ...s.audit.filter((a) => a.familyId && ids.includes(a.familyId) && !a.action.includes("viewed")).map((a) => ({
      id: a.id, at: a.at, text: `${userName(s, a.actorId)} · ${a.action.toLowerCase()}`, detail: a.detail, familyId: a.familyId!,
    })),
    ...s.checkIns.filter((c) => ids.includes(c.familyId)).map((c) => ({
      id: c.id, at: c.submittedAt, text: "Weekly check-in submitted", detail: `Week ${c.week}`, familyId: c.familyId,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 9);

  const kpis = [
    { label: "Active families", value: k.families, icon: <Users />, color: "#B935E6", to: "/practitioner/caseload", sub: `${fams.filter((f) => f.programId === "intensive").length} Intensive · ${fams.filter((f) => f.programId === "foundations").length} Foundations` },
    { label: "Check-ins received", value: k.checkinsReceived, icon: <CheckCheck />, color: "#0B8A6B", to: "/practitioner/forms", sub: "This week" },
    { label: "Awaiting check-in", value: k.checkinsAwaiting, icon: <Inbox />, color: "#5B48D6", to: "/practitioner/forms", sub: "A gentle nudge may help" },
    { label: "Overdue goal actions", value: k.overdueActions, icon: <Hourglass />, color: "#9A6E00", to: "/practitioner/caseload?support=1", sub: "Past their accountability date" },
    { label: "Ready to graduate", value: k.readyToGraduate, icon: <GraduationCap />, color: "#0B8A6B", to: "/practitioner/reviews", sub: "Held 3–4 for two reviews" },
    { label: "Consult updates due", value: k.consultsAwaiting, icon: <ClipboardList />, color: "#E62291", to: "/practitioner/consults", sub: "Actions to add to goals" },
  ];

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        eyebrow={fmtDateLong(new Date())}
        title={`${greeting()}, ${user.name}`}
        subtitle={fams.length ? `${fams.length} families in your caseload. Here's what needs you today.` : "No families are assigned to you yet."}
        actions={<Button asChild variant="outline"><Link to="/practitioner/caseload">Open caseload <ArrowRight /></Link></Button>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((x, i) => (
          <motion.div key={x.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Stat label={x.label} value={x.value} icon={x.icon} color={x.color} sub={x.sub} onClick={() => nav(x.to)} className="h-full" />
          </motion.div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <Card>
          <CardHeader title="Priority action centre" subtitle="Calculated live from your families' records" action={<span className="chip bg-black/[0.04] text-ink-soft">{actions.length} items</span>} />
          <div className="space-y-1.5 p-3 pt-3">
            {actions.length === 0 && <EmptyState icon={<CheckCheck />} title="Nothing needs you right now" className="m-2" />}
            {(showAll ? actions : actions.slice(0, 7)).map((a) => {
              const t = TONE[a.tone];
              return (
                <button
                  key={a.id + a.kind}
                  onClick={() => nav(a.link)}
                  className="group flex w-full items-center gap-3 rounded-2xl border bg-white px-3.5 py-3 text-left transition hover:shadow-soft"
                  style={{ borderColor: a.tone === "urgent" ? t.border : "rgba(0,0,0,0.04)", background: a.tone === "urgent" ? `${t.bg}80` : undefined }}
                >
                  <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: t.dot }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold text-ink">{a.title}</div>
                    <div className="truncate text-[12px] text-ink-soft">{a.detail}</div>
                  </div>
                  <FlagChip flag={{ kind: a.kind === "approaching" ? "accountability" : a.kind, label: a.kind, tone: a.tone }} compact />
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-faint transition group-hover:translate-x-0.5" />
                </button>
              );
            })}
            {actions.length > 7 && (
              <button onClick={() => setShowAll((x) => !x)} className="w-full rounded-xl py-2 text-[12.5px] font-medium text-[#8A1DB3] hover:bg-brand-purple/5">
                {showAll ? "Show fewer" : `Show all ${actions.length}`}
              </button>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Family engagement" subtitle="Check-ins, learnings and activities · last 4 weeks" />
          <div className="h-[330px] px-2 pb-3 pt-2">
            <ResponsiveContainer>
              <BarChart data={engagement} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                <CartesianGrid horizontal={false} stroke="#00000008" />
                <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={56} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltip} formatter={(v: number) => [`${v}% · ${engagementBand(v).label}`, "Engagement"]} />
                <Bar dataKey="score" radius={[0, 8, 8, 0]} barSize={16} onClick={(d: { id?: string }) => d.id && nav(`${base}${d.id}`)} className="cursor-pointer">
                  {engagement.map((e) => <Cell key={e.id} fill={engagementBand(e.score).color} fillOpacity={0.85} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Weekly form completion" subtitle="Share of families submitting each week" />
          <div className="h-[250px] px-2 pb-3 pt-2">
            <ResponsiveContainer>
              <LineChart data={completion} margin={{ left: 0, right: 16, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#00000008" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} width={40} />
                <Tooltip {...chartTooltip} formatter={(v: number, n: string) => [`${v}%`, n]} />
                <Legend iconType="circle" iconSize={8} />
                <Line type="monotone" dataKey="checkins" name="Check-ins" stroke="#B935E6" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="learning" name="Learnings" stroke="#3B54F4" strokeWidth={2} dot={false} strokeDasharray="5 4" />
                <Line type="monotone" dataKey="tasks" name="Activities done" stroke="#28DFB1" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Goal completion trend" subtitle="Goals achieved and tasks ticked off per week" />
          <div className="h-[250px] px-2 pb-3 pt-2">
            <ResponsiveContainer>
              <ComposedChart data={trend} margin={{ left: 0, right: 16, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#00000008" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} />
                <YAxis yAxisId="t" axisLine={false} tickLine={false} width={32} />
                <YAxis yAxisId="g" orientation="right" axisLine={false} tickLine={false} width={24} allowDecimals={false} />
                <Tooltip {...chartTooltip} />
                <Legend iconType="circle" iconSize={8} />
                <Bar yAxisId="t" dataKey="tasks" name="Tasks completed" fill="#B935E6" fillOpacity={0.22} radius={[6, 6, 0, 0]} barSize={18} />
                <Line yAxisId="g" type="monotone" dataKey="goals" name="Goals achieved" stroke="#0B8A6B" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Where families may need support" subtitle="Progress toward each area's next level · leaf = needs a little attention" />
          <div className="scrollbar-thin overflow-x-auto p-4">
            <table className="w-full min-w-[640px] border-separate border-spacing-1 text-[11px]">
              <thead>
                <tr>
                  <th className="w-20" />
                  {AREA_ORDER.map((a) => {
                    const Icon = AREAS[a].icon;
                    return (
                      <th key={a} className="font-medium text-ink-faint">
                        <Tip content={AREAS[a].name}><span className="inline-flex flex-col items-center gap-1"><Icon className="h-3.5 w-3.5" style={{ color: AREAS[a].ink }} />{AREAS[a].short}</span></Tip>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {fams.map((f) => {
                  const cards = familyAreaCards(s, f);
                  return (
                    <tr key={f.id}>
                      <td className="pr-2">
                        <Link to={`${base}${f.id}`} className="block text-[12.5px] font-semibold text-ink hover:underline">{f.childFirstName}</Link>
                        <span className="text-[10px] text-ink-faint">{programOf(s, f).name}</span>
                      </td>
                      {AREA_ORDER.map((a) => {
                        const c = cards.find((x) => x.area === a);
                        if (!c) return <td key={a} className="rounded-lg bg-black/[0.02] text-center text-[10px] text-ink-faint/60">n/a</td>;
                        const alpha = Math.round(20 + (c.pct / 100) * 70).toString(16).padStart(2, "0");
                        return (
                          <td key={a} className="h-10 rounded-lg p-0">
                            <Tip content={`${AREAS[a].name} · Level ${c.level} · ${c.pct}%${c.attention ? ` · ${c.attentionReason}` : ""}`}>
                              <Link
                                to={`${base}${f.id}?tab=areas`}
                                className="relative flex h-10 items-center justify-center rounded-lg text-[11px] font-semibold transition hover:ring-2 hover:ring-black/10"
                                style={{ background: `${AREAS[a].color}${alpha}`, color: c.pct > 60 ? "#fff" : AREAS[a].ink }}
                              >
                                L{c.level}
                                {c.attention && <Leaf className="absolute right-1 top-1 h-3 w-3 text-[#8A6200]" />}
                              </Link>
                            </Tip>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Coming up · next 6 weeks" icon={<CalendarDays className="h-5 w-5 text-ink-faint" />} />
            <div className="max-h-[260px] space-y-1 overflow-y-auto px-3 pb-3 pt-2 scrollbar-thin">
              {upcoming.slice(0, 14).map((e) => (
                <Link key={e.id} to={`${base}${e.familyId}?tab=${e.kind === "review" ? "reviews" : "consults"}`} className="flex items-center gap-3 rounded-xl px-2 py-2 text-[13px] transition hover:bg-brand-cream">
                  <span className="w-14 shrink-0 text-center">
                    <span className="block text-[10px] uppercase tracking-wider text-ink-faint">{fmtDate(e.at).split(" ")[0]}</span>
                    <span className="block font-display text-[17px] leading-none">{new Date(e.at).getDate()}</span>
                  </span>
                  <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-lg", e.kind === "review" ? "bg-[#E3FAF3] text-[#0B8A6B]" : "bg-brand-purple/10 text-[#8A1DB3]")}>
                    {e.kind === "review" ? <GraduationCap className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{e.title}</span>
                  <span className="text-[11px] text-ink-faint">{daysFrom(e.at) === 0 ? "today" : `${daysFrom(e.at)}d`}</span>
                </Link>
              ))}
              {!upcoming.length && <div className="p-3 text-sm text-ink-faint">Nothing in the next six weeks.</div>}
            </div>
          </Card>
          <Card>
            <CardHeader title="Recent family activity" icon={<Activity className="h-5 w-5 text-ink-faint" />} />
            <div className="space-y-0.5 px-3 pb-3 pt-2">
              {feed.map((e) => {
                const f = fams.find((x) => x.id === e.familyId)!;
                return (
                  <Link key={e.id} to={`${base}${e.familyId}?tab=history`} className="flex items-start gap-2.5 rounded-xl px-2 py-2 transition hover:bg-brand-cream">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-purple/50" />
                    <span className="min-w-0 flex-1 text-[12.5px]">
                      <b className="font-semibold">{f.childFirstName}</b> · {e.text}
                      {e.detail && <span className="text-ink-faint"> — {e.detail}</span>}
                    </span>
                    <span className="shrink-0 text-[11px] text-ink-faint">{timeAgo(e.at)}</span>
                  </Link>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
