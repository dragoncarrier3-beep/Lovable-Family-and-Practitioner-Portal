import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft, CalendarClock, HandHelping, Lightbulb, MessageCircleHeart, MessagesSquare, Send, Sparkles, Target, Trophy,
} from "lucide-react";
import { AREAS } from "@/lib/areas";
import { addComment, requestHelp } from "@/store/actions";
import { familyCalendar, userById, userName } from "@/store/selectors";
import { goalPoints, graduationStatus } from "@/lib/engine";
import { fmtDate, fmtDateLong, relDay, timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Avatar, Card, CardHeader, EmptyState, ProgressBar } from "@/components/ui/misc";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import * as D from "@radix-ui/react-dialog";
import { AreaChip, GentleDue, PrivacyNote, RatingPill, RATING_STYLE, SOURCE_LABEL, SampleTag, TaskCheck, TaskMeta } from "@/components/domain";
import { AskNatPanel } from "@/components/AskNatPanel";
import { KIND_ICON, ResourceDialog, useParent, useTaskCompletion } from "./shared";
import type { Resource } from "@/data/types";

export function GoalDetail() {
  const { goalId } = useParams();
  const { s, user, family } = useParent();
  const { toggle, ui } = useTaskCompletion(family);
  const [comment, setComment] = React.useState("");
  const [natOpen, setNatOpen] = React.useState(false);
  const [resource, setResource] = React.useState<Resource | null>(null);
  const goal = s.goals.find((g) => g.id === goalId);

  if (!goal || goal.familyId !== family.id || goal.status === "paused" || !family.enabledAreas.includes(goal.area)) {
    return (
      <EmptyState
        icon={<Target />}
        title="We couldn't find that goal"
        body="It may have been paused or moved by your practitioner. Your goals are always in My goals."
        action={<Button asChild variant="outline"><Link to="/parent/goals">Back to My goals</Link></Button>}
      />
    );
  }

  const m = AREAS[goal.area];
  const tpl = goal.templateId ? s.goalBank.find((t) => t.id === goal.templateId) : null;
  const cal = familyCalendar(family);
  const tasks = s.tasks
    .filter((t) => t.goalId === goal.id && (t.week >= cal.week - 1 || t.status === "todo"))
    .sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || b.week - a.week);
  const resources = [...new Set([...(tpl?.resourceIds ?? []), ...goal.extraResourceIds])]
    .map((id) => s.resources.find((r) => r.id === id))
    .filter(Boolean) as Resource[];
  const pts = goalPoints(goal.id, s.points);
  const grad = graduationStatus(goal, s.points, s.config);
  const reviews = [...goal.ratings].sort((a, b) => a.review - b.review);
  const coach = userName(s, family.practitionerIds[0]);

  return (
    <div className="space-y-6">
      {ui}
      <Link to="/parent/goals" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> My goals
      </Link>

      {/* Header */}
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl p-6 sm:p-8" style={{ background: `linear-gradient(135deg, ${m.soft}, #ffffff 70%)` }}>
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full" style={{ background: `${m.color}1A` }} />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <AreaChip area={goal.area} />
            <span className="chip bg-white/80 text-ink-soft">Level {goal.level}</span>
            {goal.status === "achieved" && <span className="chip bg-[#E3FAF3] text-[#0B8A6B]"><Trophy className="h-3 w-3" />Achieved</span>}
            {goal.status === "suggested" && <span className="chip bg-brand-purple/10 text-[#8A1DB3]">Waiting for practitioner to confirm</span>}
            {tpl?.gateway && <span className="chip bg-brand-yellow/20 text-[#8A6200]"><Sparkles className="h-3 w-3" />Gateway goal</span>}
          </div>
          <h1 className="mt-3 font-display text-[28px] leading-tight text-ink sm:text-[34px]">{goal.title}</h1>
          <p className="mt-2 text-[13px] text-ink-soft">
            Added by {userName(s, goal.addedBy)} · {SOURCE_LABEL[goal.source]}
            {goal.note ? ` · ${goal.note}` : ""}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="brand" onClick={() => setNatOpen(true)}><MessageCircleHeart /> Ask Nat</Button>
            <Button
              variant="outline"
              onClick={() => {
                requestHelp(goal.id, user.id);
                toast.success(`${coach} has been let know`, { description: "Simulated — they'll see a notification to help with this goal." });
              }}
            >
              <HandHelping /> I'd like some help
            </Button>
          </div>
        </div>
      </motion.section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          {/* How to achieve it */}
          <Card className="p-5 sm:p-6">
            <div className="label-eyebrow mb-2">How to achieve it</div>
            <p className="text-[15px] leading-relaxed text-ink">{tpl?.why ?? "Your practitioner added this goal for your family. Use the activities and tips below, and ask for help any time."}</p>
            {resources.length > 0 && (
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {resources.map((r) => {
                  const Icon = KIND_ICON[r.kind];
                  return (
                    <button key={r.id} onClick={() => setResource(r)} className="group flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-brand-cream/60 p-3 text-left transition hover:border-black/10 hover:bg-white hover:shadow-soft">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white shadow-soft" style={{ color: m.ink }}><Icon className="h-5 w-5" /></span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium text-ink">{r.title}</span>
                        <span className="text-[12px] text-ink-faint">{r.kind} · {r.minutes} min{goal.extraResourceIds.includes(r.id) ? " · added for your family" : ""}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Activities */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="label-eyebrow">Activities to try at home</div>
              <SampleTag />
            </div>
            <ol className="mt-3 space-y-2">
              {(tpl?.activities ?? []).map((a, i) => (
                <li key={a} className="flex items-start gap-3 rounded-xl px-1 py-1.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold" style={{ background: m.soft, color: m.ink }}>{i + 1}</span>
                  <span className="text-[14.5px] text-ink">{a}</span>
                </li>
              ))}
            </ol>

            <div className="mt-6 border-t border-black/5 pt-5">
              <div className="label-eyebrow mb-2">This week's tasks for this goal</div>
              {tasks.length === 0 ? (
                <div className="rounded-xl bg-brand-cream px-4 py-3 text-[13px] text-ink-soft">No tasks this week — keep practising the activities above when it suits your family.</div>
              ) : (
                <ul className="divide-y divide-black/[0.04]">
                  {tasks.map((t) => (
                    <li key={t.id} className="flex items-start gap-3 py-3">
                      <TaskCheck done={t.status === "done"} color={m.color} label={t.title} onClick={() => toggle(t)} />
                      <div className="min-w-0 flex-1">
                        <div className={cn("text-[14.5px] font-medium", t.status === "done" ? "text-ink-faint line-through decoration-black/20" : "text-ink")}>{t.title}</div>
                        <TaskMeta task={t} />
                        {t.note && <div className="mt-1 text-[12px] italic text-ink-soft">“{t.note}”</div>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          {/* Recommendations */}
          {goal.recommendations.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-[21px] text-ink">Tips from your practitioner</h2>
              {goal.recommendations.map((r) => (
                <div key={r.id} className="flex gap-3 rounded-2xl border border-brand-yellow/40 bg-[#FFF9E8] p-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-[#9A6E00]"><Lightbulb className="h-4 w-4" /></span>
                  <div>
                    <p className="text-[14.5px] leading-relaxed text-ink">{r.text}</p>
                    <div className="mt-1 text-[12px] text-ink-faint">{userName(s, r.by)} · {relDay(r.at)}</div>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Comments */}
          <Card>
            <CardHeader title="Conversation" subtitle={`You and ${coach} — either of you can add to it.`} icon={<MessagesSquare className="mt-0.5 h-5 w-5 text-brand-purple" />} />
            <div className="space-y-3 px-5 py-4">
              {goal.comments.length === 0 && <div className="text-[13px] text-ink-faint">No messages yet. Share how it's going or ask a question.</div>}
              {goal.comments.map((c) => {
                const mine = c.by === user.id;
                const author = userById(s, c.by);
                return (
                  <motion.div key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn("flex gap-2.5", mine && "flex-row-reverse")}>
                    <Avatar name={author?.name ?? "?"} color={mine ? "#E62291" : "#B935E6"} size={30} />
                    <div className={cn("max-w-[80%] rounded-2xl px-3.5 py-2.5", mine ? "rounded-tr-md bg-brand-pink/[0.07]" : "rounded-tl-md bg-brand-cream")}>
                      <div className="text-[14px] leading-relaxed text-ink">{c.text}</div>
                      <div className="mt-1 text-[11px] text-ink-faint">{author?.name} · {timeAgo(c.at)}</div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
            <form
              className="border-t border-black/5 px-5 py-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!comment.trim()) return;
                addComment(goal.id, user.id, comment.trim());
                setComment("");
                toast.success(`Sent to ${coach}`, { description: "They'll get a notification." });
              }}
            >
              <div className="flex items-end gap-2">
                <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a message…" className="min-h-[48px]" rows={2} />
                <Button type="submit" variant="brand" size="icon" className="h-12 w-12 shrink-0 rounded-2xl" disabled={!comment.trim()} aria-label="Send">
                  <Send />
                </Button>
              </div>
              <PrivacyNote className="mt-2" />
            </form>
          </Card>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <Card className="p-5">
            <div className="label-eyebrow mb-2 flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> Accountability date</div>
            <div className="font-display text-[22px] text-ink">{fmtDateLong(goal.accountabilityDate)}</div>
            <div className="mt-2"><GentleDue date={goal.accountabilityDate} /></div>
            <p className="mt-2 text-[12px] text-ink-faint">We'll send a gentle reminder a few days before. Usually your next six-weekly review.</p>
          </Card>

          <Card className="p-5">
            <div className="label-eyebrow mb-2">Points earned</div>
            <div className="flex items-end gap-2">
              <span className="font-display text-[34px] leading-none" style={{ color: m.ink }}>{pts}</span>
              <span className="pb-1 text-[13px] text-ink-faint">points for this goal</span>
            </div>
            <ProgressBar value={Math.min(100, (grad.streak / s.config.graduationReviews) * 100)} color={m.color} className="mt-4" />
            <p className="mt-2 text-[12px] text-ink-soft">
              {goal.status === "achieved"
                ? "This goal has graduated — wonderful progress!"
                : grad.eligible
                  ? "Ready for the next step — your practitioner will confirm graduation."
                  : `Holding at 3–4 for ${grad.streak} of ${s.config.graduationReviews} reviews in a row. Let's keep practising!`}
            </p>
          </Card>

          <Card className="p-5">
            <div className="label-eyebrow mb-3">Progress history</div>
            {reviews.length === 0 ? (
              <div className="text-[13px] text-ink-faint">Your first rating for this goal comes at the next six-weekly review.</div>
            ) : (
              <ol className="relative space-y-3 pl-5">
                <span className="absolute bottom-2 left-[7px] top-2 w-px bg-black/10" />
                {reviews.map((r) => (
                  <li key={`${r.review}-${r.at}`} className="relative">
                    <span className="absolute -left-5 top-1 h-3.5 w-3.5 rounded-full ring-4 ring-white" style={{ background: RATING_STYLE[r.rating].fg }} />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-ink">{r.review === 0 ? "Starting point" : `Review ${r.review}`}</span>
                      <RatingPill rating={r.rating} />
                    </div>
                    <div className="text-[11px] text-ink-faint">{fmtDate(r.at)}{!r.confirmed ? " · awaiting practitioner" : ""}</div>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <button onClick={() => setNatOpen(true)} className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-br from-[#FDEAF4] to-[#F5E8FC] p-4 text-left shadow-soft transition hover:-translate-y-0.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-purple"><MessageCircleHeart className="h-5 w-5" /></span>
            <span className="text-[13px]"><b className="block text-ink">Stuck on this goal?</b><span className="text-ink-soft">Ask Nat for ideas from PLECS guides.</span></span>
          </button>
        </aside>
      </div>

      <ResourceDialog resource={resource} open={!!resource} onOpenChange={(o) => !o && setResource(null)} />

      <Dialog open={natOpen} onOpenChange={setNatOpen}>
        <DialogContent className="h-[88dvh] sm:h-[80vh]">
          <D.Title className="sr-only">Ask Nat</D.Title>
          <D.Description className="sr-only">Help with this goal from PLECS guides</D.Description>
          <AskNatPanel familyId={family.id} goalId={goal.id} compact onNavigate={() => setNatOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
