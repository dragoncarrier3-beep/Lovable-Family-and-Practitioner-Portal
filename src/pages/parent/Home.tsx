import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, CalendarHeart, CheckCircle2, ClipboardList, Lightbulb, Megaphone, MessageCircleHeart, PartyPopper, School,
  Sparkles, Trophy, Video, X, Apple, Users,
} from "lucide-react";
import { AREAS } from "@/lib/areas";
import {
  checkInThisWeek, familyAreaCards, familyCalendar, learningThisWeek, openQuestionnaires, overallProgress, programOf,
  thisWeekTasks, upcomingConsults, userName,
} from "@/store/selectors";
import { dismissNotice } from "@/store/actions";
import { daysFrom, fmtDate, fmtDateTime, fmtShortDate, greeting, relDay, REVIEW_WEEKS, ROUNDS, weekStart } from "@/lib/dates";
import { cn, plural } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, ProgressBar, Ring, Skeleton } from "@/components/ui/misc";
import { AreaChip, AreaIcon, AreaProgressCard, TaskCheck, TaskMeta } from "@/components/domain";
import { runTitle } from "@/components/QuestionnaireRunner";
import { SectionTitle, useParent, useTaskCompletion } from "./shared";

const ROUND_COLORS = ["#E62291", "#B935E6", "#3B54F4", "#28DFB1"];

export function ParentHome() {
  const { s, user, family } = useParent();
  const nav = useNavigate();
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    const t = setTimeout(() => setLoading(false), 320);
    return () => clearTimeout(t);
  }, []);
  const { toggle, ui } = useTaskCompletion(family);

  const cal = familyCalendar(family);
  const prog = programOf(s, family);
  const cards = familyAreaCards(s, family);
  const overall = overallProgress(cards);
  const tasks = thisWeekTasks(s, family);
  const weekTasks = tasks.filter((t) => t.week === cal.week);
  const doneCount = weekTasks.filter((t) => t.status === "done").length;
  const allDone = weekTasks.length > 0 && doneCount === weekTasks.length;
  const notices = s.notices.filter((n) => n.active && !(s.dismissedNotices[user.id] ?? []).includes(n.id));
  const openQs = openQuestionnaires(s, family.id);
  const wkStart = weekStart(family, cal.week);
  const pointsThisWeek = s.points
    .filter((p) => p.familyId === family.id && new Date(p.at) >= wkStart && p.reason !== "history")
    .reduce((x, p) => x + p.points, 0);
  const checkin = checkInThisWeek(s, family);
  const learning = learningThisWeek(s, family);
  const consults = upcomingConsults(s, family.id);
  const nextCoaching = consults.find((c) => c.type === "Parent coaching");
  const nextNutrition = consults.find((c) => c.type === "Nutrition consult");
  const familyGoals = s.goals.filter((g) => g.familyId === family.id);
  const latestRec = familyGoals
    .filter((g) => g.status === "active" && family.enabledAreas.includes(g.area))
    .flatMap((g) => g.recommendations.map((r) => ({ r, g })))
    .sort((a, b) => b.r.at.localeCompare(a.r.at))[0];
  const school = s.schoolDates.filter((d) => d.familyId === family.id && daysFrom(d.at) >= 0).sort((a, b) => a.at.localeCompare(b.at))[0];
  const achievements = familyGoals
    .filter((g) => g.status === "achieved" && g.achievedAt && daysFrom(g.achievedAt) >= -45 && family.enabledAreas.includes(g.area))
    .sort((a, b) => b.achievedAt!.localeCompare(a.achievedAt!))
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {ui}
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-white p-5 shadow-soft sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-pink/[0.07]" />
        <div className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-brand-teal/[0.08]" />
        <div className="pointer-events-none absolute right-10 top-10 hidden h-3 w-3 rounded-full bg-brand-yellow sm:block" />
        <div className="pointer-events-none absolute right-24 top-24 hidden h-2 w-2 rounded-full bg-brand-purple/60 sm:block" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <motion.h1 initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-display text-[28px] leading-tight text-ink sm:text-[34px]">
              {greeting()}, {user.name}!
            </motion.h1>
            <p className="mt-1.5 text-[15px] text-ink-soft">Small steps today. Wonderful progress tomorrow.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="chip bg-brand-pink/10 px-3 py-1 text-[12px] text-[#B0136C]">{family.childFirstName} · {family.childAge} · {family.schoolYear}</span>
              <span className="chip bg-brand-purple/10 px-3 py-1 text-[12px] text-[#8A1DB3]">{prog.name} Program</span>
              <span className="chip bg-brand-blue/10 px-3 py-1 text-[12px] text-[#2238C8]">Round {cal.round} of 4</span>
              <span className="chip bg-brand-teal/15 px-3 py-1 text-[12px] text-[#0B8A6B]">Week {cal.week} of 52</span>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl bg-brand-cream px-4 py-3">
            <Ring value={overall} size={64} stroke={7} color="#B935E6">{overall}%</Ring>
            <div className="text-[13px] leading-snug">
              <div className="font-semibold text-ink">Next six-weekly review</div>
              <div className="text-ink-soft">
                {cal.weeksToReview === 0 ? "This week" : `In ${plural(cal.weeksToReview, "week")}`} · {fmtShortDate(cal.nextReviewDate)}
              </div>
              <div className="mt-0.5 text-[12px] text-ink-faint">Average progress toward next levels</div>
            </div>
          </div>
        </div>
        <JourneyTimeline week={cal.week} />
      </section>

      {/* Notices */}
      <AnimatePresence initial={false}>
        {notices.map((n) => (
          <motion.div key={n.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <div className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3", n.tone === "celebrate" ? "border-brand-teal/30 bg-[#E3FAF3]/70" : "border-brand-yellow/40 bg-[#FFF6DB]/70")}>
              <span className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl", n.tone === "celebrate" ? "bg-white text-[#0B8A6B]" : "bg-white text-[#9A6E00]")}>
                {n.tone === "celebrate" ? <Sparkles className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold text-ink">{n.title}</div>
                <div className="text-[13px] text-ink-soft">{n.body}</div>
              </div>
              <button onClick={() => dismissNotice(user.id, n.id)} className="rounded-full p-1.5 text-ink-faint transition hover:bg-black/5 hover:text-ink" aria-label="Dismiss notice">
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {openQs.map((q) => (
        <Link key={q.id} to={`/parent/questionnaire/${q.id}`} className="card card-hover flex items-center gap-4 p-4">
          {q.area ? <AreaIcon area={q.area} size={44} /> : <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-purple/10 text-brand-purple"><ClipboardList className="h-5 w-5" /></span>}
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold text-ink">Your {runTitle(q)} is ready</div>
            <div className="text-[13px] text-ink-soft">
              About 10 minutes · {q.status === "in-progress" ? "you've already started — pick up where you left off" : "save and finish later any time"} · due {fmtDate(q.dueDate)}
            </div>
          </div>
          <span className="hidden rounded-xl bg-brand-dark px-4 py-2 text-[13px] font-medium text-white sm:block">{q.status === "in-progress" ? "Continue" : "Start"}</span>
          <ArrowRight className="h-4 w-4 text-ink-faint sm:hidden" />
        </Link>
      ))}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {/* Progress overview */}
          <section>
            <SectionTitle
              title={`How ${family.childFirstName} is growing`}
              action={<Link to="/parent/goals?tab=scores" className="text-[13px] font-medium text-[#8A1DB3] hover:underline">My scores</Link>}
            />
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {loading
                ? cards.map((c) => <Skeleton key={c.area} className="h-[104px] rounded-2xl" />)
                : cards.map((c, i) => <AreaProgressCard key={c.area} card={c} index={i} to={`/parent/goals?area=${c.area}`} />)}
            </div>
          </section>

          {/* This week */}
          <section>
            <SectionTitle
              title="This week's activities"
              action={<span className="text-[13px] text-ink-faint">{doneCount} of {weekTasks.length} done</span>}
            />
            <Card className="overflow-hidden">
              <div className="border-b border-black/5 px-4 py-3 sm:px-5">
                <ProgressBar value={weekTasks.length ? (doneCount / weekTasks.length) * 100 : 0} color="#28DFB1" height={6} />
              </div>
              <AnimatePresence>
                {allDone && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-3 bg-gradient-to-r from-[#E3FAF3] to-[#F5E8FC] px-5 py-4"
                  >
                    <PartyPopper className="h-6 w-6 text-[#8A1DB3]" />
                    <div>
                      <div className="font-semibold text-ink">What a week, {user.name}!</div>
                      <div className="text-[13px] text-ink-soft">Every activity is ticked off. {family.childFirstName} is lucky to have you.</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <ul className="divide-y divide-black/[0.04]">
                {tasks.map((t) => {
                  const color = t.area ? AREAS[t.area].color : "#B935E6";
                  const isForm = t.kind === "form";
                  return (
                    <li key={t.id} className={cn("flex items-start gap-3 px-4 py-3.5 transition sm:px-5", t.status === "done" && "bg-black/[0.012]")}>
                      <div className="pt-0.5">
                        <TaskCheck done={t.status === "done"} color={color} label={t.title} onClick={() => toggle(t)} />
                      </div>
                      <button className="min-w-0 flex-1 text-left" onClick={() => (t.goalId ? nav(`/parent/goals/${t.goalId}`) : toggle(t))}>
                        <div className={cn("text-[14.5px] font-medium", t.status === "done" ? "text-ink-faint line-through decoration-black/20" : "text-ink")}>{t.title}</div>
                        <TaskMeta task={t} />
                        {t.note && t.status === "done" && <div className="mt-1 text-[12px] italic text-ink-soft">“{t.note}”</div>}
                        {(t.kind === "consult-action" || t.kind === "one-off") && t.status !== "done" && (
                          <div className="mt-1 text-[11px] text-ink-faint">From {userName(s, t.createdBy)} · {t.kind === "one-off" ? "one-off to-do" : "after your consult"}</div>
                        )}
                      </button>
                      {isForm && t.status !== "done" && (
                        <Button size="sm" variant="soft" onClick={() => toggle(t)}>Open</Button>
                      )}
                      {t.kind === "learning" && t.status !== "done" && (
                        <Button size="sm" variant="outline" onClick={() => toggle(t)}><Video /> Watch</Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          </section>
        </div>

        {/* Side column */}
        <aside className="space-y-4">
          <Card className="p-5">
            <div className="label-eyebrow mb-3">This week so far</div>
            <div className="flex items-center gap-4">
              <Ring value={weekTasks.length ? (doneCount / weekTasks.length) * 100 : 0} size={72} stroke={8} color="#28DFB1">
                <span className="text-sm">{doneCount}/{weekTasks.length}</span>
              </Ring>
              <div className="space-y-1.5 text-[13px]">
                <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-brand-purple" /><b className="text-ink">{pointsThisWeek}</b> points earned</div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={cn("h-4 w-4", checkin ? "text-[#0B8A6B]" : "text-ink-faint")} />
                  {checkin ? "Check-in sent" : <Link className="font-medium text-[#8A1DB3] hover:underline" to="/parent/checkin">Check-in to do</Link>}
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={cn("h-4 w-4", learning ? "text-[#0B8A6B]" : "text-ink-faint")} />
                  {learning ? "Learnings shared" : <Link className="font-medium text-[#8A1DB3] hover:underline" to="/parent/learnings">Learnings to share</Link>}
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="label-eyebrow mb-3">Coming up</div>
            <div className="space-y-3">
              {nextCoaching && (
                <BookingRow icon={<Users className="h-4 w-4" />} color="#B935E6" title="Parent coaching" who={userName(s, nextCoaching.practitionerId)} at={nextCoaching.at} />
              )}
              {nextNutrition && family.enabledAreas.includes("nutrition") && (
                <BookingRow icon={<Apple className="h-4 w-4" />} color="#0B8A6B" title="Nutrition consult" who={userName(s, nextNutrition.practitionerId)} at={nextNutrition.at} />
              )}
              {school && (
                <Link to="/parent/school" className="flex items-start gap-3 rounded-xl p-1 transition hover:bg-brand-sand/50">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-yellow/15 text-[#9A6E00]"><School className="h-4 w-4" /></span>
                  <div className="min-w-0 text-[13px]">
                    <div className="font-medium text-ink">{school.title}</div>
                    <div className="text-ink-faint">{fmtDateTime(school.at)} · {relDay(school.at)}</div>
                  </div>
                </Link>
              )}
              {!nextCoaching && !nextNutrition && !school && <div className="text-[13px] text-ink-faint">Nothing booked yet — see the Parent Guide for booking links.</div>}
            </div>
          </Card>

          {latestRec && (
            <Link to={`/parent/goals/${latestRec.g.id}`} className="card card-hover block p-5">
              <div className="mb-2 flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-yellow/20 text-[#9A6E00]"><Lightbulb className="h-4 w-4" /></span>
                <div className="label-eyebrow">Tip from {userName(s, latestRec.r.by)}</div>
              </div>
              <p className="text-[14px] leading-relaxed text-ink">“{latestRec.r.text}”</p>
              <div className="mt-3 flex items-center justify-between">
                <AreaChip area={latestRec.g.area} />
                <span className="text-[12px] text-ink-faint">{relDay(latestRec.r.at)}</span>
              </div>
            </Link>
          )}

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="label-eyebrow">Recent achievements</div>
              <Link to="/parent/goals?tab=achieved" className="text-[12px] font-medium text-[#8A1DB3] hover:underline">See all</Link>
            </div>
            {achievements.length === 0 ? (
              <div className="text-[13px] text-ink-faint">Your next achievement is on its way 🌱</div>
            ) : (
              <div className="space-y-2.5">
                {achievements.map((g) => (
                  <div key={g.id} className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: AREAS[g.area].soft, color: AREAS[g.area].ink }}>
                      <Trophy className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 text-[13px]">
                      <div className="truncate font-medium text-ink">{g.title}</div>
                      <div className="text-ink-faint">{AREAS[g.area].name} · {relDay(g.achievedAt!)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <button onClick={() => nav("/parent/ask-nat")} className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#FDEAF4] via-[#F5E8FC] to-[#E8ECFE] p-5 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-purple shadow-soft"><MessageCircleHeart className="h-5 w-5" /></span>
            <div className="mt-3 font-display text-lg text-ink">Have a question?</div>
            <div className="text-[13px] text-ink-soft">Ask Nat answers from PLECS guides, any time of day.</div>
            <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#8A1DB3]">Ask Nat <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
          </button>
        </aside>
      </div>
    </div>
  );
}

function BookingRow({ icon, color, title, who, at }: { icon: React.ReactNode; color: string; title: string; who: string; at: string }) {
  return (
    <div className="flex items-start gap-3 p-1">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: `${color}17`, color }}>{icon}</span>
      <div className="min-w-0 text-[13px]">
        <div className="font-medium text-ink">{title} with {who}</div>
        <div className="flex items-center gap-1 text-ink-faint"><CalendarHeart className="h-3 w-3" /> {fmtDateTime(at)} · {relDay(at)}</div>
      </div>
    </div>
  );
}

export function JourneyTimeline({ week }: { week: number }) {
  const pos = ((week - 0.5) / 52) * 100;
  return (
    <div className="relative mt-7">
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">
        <span>Your 52-week journey</span>
        <span className="hidden sm:inline">◆ six-weekly reviews</span>
      </div>
      <div className="relative pt-7">
        {/* current week pin */}
        <motion.div
          initial={{ left: 0, opacity: 0 }}
          animate={{ left: `${pos}%`, opacity: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-0 z-10 -translate-x-1/2"
        >
          <div className="whitespace-nowrap rounded-full bg-brand-dark px-2 py-0.5 text-[10px] font-semibold text-white shadow-soft">Week {week}</div>
          <div className="mx-auto h-2 w-px bg-brand-dark" />
        </motion.div>
        <div className="flex h-3.5 gap-1">
          {ROUNDS.map((r, i) => {
            const len = r.to - r.from + 1;
            const filled = Math.max(0, Math.min(len, week - r.from + 1));
            return (
              <div key={r.n} className="relative h-full overflow-hidden rounded-full" style={{ flex: len, background: `${ROUND_COLORS[i]}1A` }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: ROUND_COLORS[i] }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(filled / len) * 100}%` }}
                  transition={{ duration: 0.8, delay: 0.15 * i }}
                />
              </div>
            );
          })}
        </div>
        {/* review markers */}
        <div className="pointer-events-none absolute inset-x-0 top-7 h-3.5">
          {REVIEW_WEEKS.map((w) => (
            <span
              key={w}
              title={`Review at week ${w}`}
              className={cn("absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] ring-2 ring-white", w <= week ? "bg-white" : "bg-ink-faint/50")}
              style={{ left: `${(w / 52) * 100}%` }}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {ROUNDS.map((r, i) => {
          const current = week >= r.from && week <= r.to;
          return (
            <div key={r.n} className="min-w-0">
              <div className={cn("text-[12px] font-semibold", current ? "text-ink" : "text-ink-faint")} style={current ? { color: ROUND_COLORS[i] } : undefined}>
                {r.name}
                {current && <span className="ml-1 hidden text-[10px] font-medium text-ink-faint sm:inline">· now</span>}
              </div>
              <div className="hidden truncate text-[11px] text-ink-faint sm:block">{r.theme}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
