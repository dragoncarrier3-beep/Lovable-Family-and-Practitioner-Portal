import * as React from "react";
import { useSearchParams } from "react-router-dom";
import * as D from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  AlertTriangle, BadgeCheck, CalendarDays, ChevronRight, Coins, Lightbulb, ListPlus, MessageSquare, Pause, Play, Plus, Send, Trophy,
} from "lucide-react";
import type { AreaId, GoalSource } from "@/data/types";
import { AREAS } from "@/lib/areas";
import { graduationStatus } from "@/lib/engine";
import { useCurrentUser, useDemo } from "@/store/store";
import {
  addActivity, addComment, addGoalManual, addRecommendation, adjustPoints, confirmTask, pauseGoal, setAccountabilityDate,
} from "@/store/actions";
import { familyById, familyGoals, orderedAreas, userById, userName } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Avatar, Card, EmptyState, ProgressBar } from "@/components/ui/misc";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/dialog";
import { AreaChip, AreaIcon, GentleDue, RatingPill, SOURCE_LABEL, TaskCheck } from "@/components/domain";
import { fmtDate, fmtDateTime, timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { fromDateInput, toDateInput } from "../shared";

export function GoalsManager({ familyId }: { familyId: string }) {
  const s = useDemo();
  const fam = familyById(s, familyId)!;
  const [params, setParams] = useSearchParams();
  const openGoal = params.get("goal");
  const [addOpen, setAddOpen] = React.useState(false);
  const [ptsOpen, setPtsOpen] = React.useState(false);
  const active = familyGoals(s, familyId, "active");
  const paused = s.goals.filter((g) => g.familyId === familyId && g.status === "paused");
  const achieved = familyGoals(s, familyId, "achieved");
  const setGoal = (id: string | null) => {
    const p = new URLSearchParams(params);
    if (id) p.set("goal", id);
    else p.delete("goal");
    setParams(p, { replace: true });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13px] text-ink-soft">
          {active.length} active · {achieved.length} achieved · {paused.length} paused
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPtsOpen(true)}><Coins /> Adjust points</Button>
          <Button size="sm" onClick={() => setAddOpen(true)}><Plus /> Add goal from bank</Button>
        </div>
      </div>

      {orderedAreas(fam).map((a) => {
        const list = active.filter((g) => g.area === a);
        if (!list.length) return null;
        return (
          <div key={a}>
            <div className="mb-2 flex items-center gap-2"><AreaChip area={a} /><span className="text-[12px] text-ink-faint">{list.length}/{s.config.maxActivePerArea} slots</span></div>
            <div className="grid gap-2.5 xl:grid-cols-2">
              {list.map((g) => {
                const gs = graduationStatus(g, s.points, s.config);
                const lastRating = g.ratings.filter((r) => r.review > 0).sort((x, y) => y.review - x.review)[0]?.rating;
                const unreadComments = g.comments.length && userById(s, g.comments[g.comments.length - 1].by)?.role === "parent";
                const doneTasks = s.tasks.filter((t) => t.goalId === g.id && t.status === "done" && !t.confirmedBy).length;
                return (
                  <button key={g.id} onClick={() => setGoal(g.id)} className="card card-hover flex items-center gap-3 p-3.5 text-left">
                    <AreaIcon area={g.area} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-semibold">{g.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <RatingPill rating={lastRating} />
                        <GentleDue date={g.accountabilityDate} />
                        {gs.eligible && <span className="chip bg-[#E3FAF3] text-[#0B8A6B]"><Trophy className="h-3 w-3" />Ready to graduate</span>}
                        {unreadComments ? <span className="chip bg-brand-pink/10 text-[#B0136C]"><MessageSquare className="h-3 w-3" />Parent comment</span> : null}
                        {doneTasks > 0 && <span className="chip bg-brand-blue/10 text-[#2238C8]">{doneTasks} to confirm</span>}
                      </div>
                    </div>
                    <div className="hidden w-16 text-right sm:block">
                      <div className="text-[13px] font-semibold tabular-nums">{gs.points}</div>
                      <div className="text-[10px] text-ink-faint">points</div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-ink-faint" />
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {active.length === 0 && <EmptyState icon={<ListPlus />} title="No active goals" body="Add one from the goal bank or run a questionnaire." />}

      {paused.length > 0 && (
        <Card className="p-4">
          <div className="mb-2 text-[13px] font-semibold">Paused goals</div>
          <div className="space-y-2">
            {paused.map((g) => (
              <div key={g.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-brand-cream/70 px-3 py-2">
                <AreaIcon area={g.area} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium">{g.title}</div>
                  <div className="text-[11.5px] text-ink-faint">{g.pausedReason} · hidden from parent · points kept</div>
                </div>
                {fam.enabledAreas.includes(g.area) && (
                  <PauseButton goalId={g.id} paused />
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <D.Root open={!!openGoal} onOpenChange={(o) => !o && setGoal(null)}>
        <SheetContent className="max-w-2xl">
          {openGoal && <GoalSheet goalId={openGoal} />}
        </SheetContent>
      </D.Root>
      <AddGoalDialog familyId={familyId} open={addOpen} onOpenChange={setAddOpen} />
      <AdjustPointsDialog familyId={familyId} open={ptsOpen} onOpenChange={setPtsOpen} />
    </div>
  );
}

function PauseButton({ goalId, paused }: { goalId: string; paused: boolean }) {
  const user = useCurrentUser();
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => {
        pauseGoal(goalId, user.id, !paused);
        toast(paused ? "Goal resumed" : "Goal paused", { description: paused ? "Visible to the parent again." : "Hidden from the parent; history and points kept." });
      }}
    >
      {paused ? <><Play /> Resume</> : <><Pause /> Pause</>}
    </Button>
  );
}

function GoalSheet({ goalId }: { goalId: string }) {
  const s = useDemo();
  const user = useCurrentUser();
  const g = s.goals.find((x) => x.id === goalId);
  const [rec, setRec] = React.useState("");
  const [act, setAct] = React.useState("");
  const [mins, setMins] = React.useState(10);
  const [reply, setReply] = React.useState("");
  if (!g) return <div className="p-6">Goal not found.</div>;
  const a = AREAS[g.area];
  const gs = graduationStatus(g, s.points, s.config);
  const tasks = s.tasks.filter((t) => t.goalId === g.id).sort((x, y) => y.week - x.week).slice(0, 8);
  const reviews = g.ratings.filter((r) => r.review > 0).sort((x, y) => x.review - y.review);

  return (
    <>
      <div className="border-b border-black/5 bg-white px-6 pb-5 pt-6" style={{ backgroundImage: `linear-gradient(180deg, ${a.soft}80, #fff)` }}>
        <div className="flex items-center gap-2"><AreaChip area={g.area} /><span className="chip bg-black/[0.04] text-ink-soft">Level {g.level}</span>{g.status !== "active" && <span className="chip bg-black/[0.05]">{g.status}</span>}</div>
        <SheetTitle className="mt-2 pr-8 font-display text-2xl text-ink">{g.title}</SheetTitle>
        <SheetDescription className="mt-1 text-[12.5px] text-ink-soft">
          {SOURCE_LABEL[g.source]} · added by {userName(s, g.addedBy)} on {fmtDate(g.addedAt)}
          {g.templateId && ` · ${g.templateId}`}
        </SheetDescription>
        {(g.note || g.overrideReason) && (
          <div className="mt-2 text-[12.5px] text-ink-soft">{g.note && <>Note: {g.note} </>}{g.overrideReason && <>· Override: {g.overrideReason}</>}</div>
        )}
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 scrollbar-thin">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white p-3 shadow-soft"><div className="text-[11px] text-ink-faint">Points on goal</div><div className="font-display text-xl">{gs.points}</div></div>
          <div className="rounded-2xl bg-white p-3 shadow-soft"><div className="text-[11px] text-ink-faint">Holding 3–4</div><div className="font-display text-xl">{gs.streak}/{s.config.graduationReviews}</div></div>
          <div className="rounded-2xl bg-white p-3 shadow-soft"><div className="text-[11px] text-ink-faint">Graduation</div><div className={cn("text-[13px] font-semibold", gs.eligible ? "text-[#0B8A6B]" : "text-ink-soft")}>{gs.eligible ? "Ready" : gs.holding ? "Needs points" : "Building"}</div></div>
        </div>
        <ProgressBar value={Math.min(100, (gs.streak / s.config.graduationReviews) * 100)} color={a.color} />
        <div className="flex flex-wrap gap-1.5">
          {reviews.length ? reviews.map((r) => <span key={r.review} className="chip bg-white shadow-soft">Review {r.review}: <RatingPill rating={r.rating} className="ml-1" />{!r.confirmed && <span className="ml-1 text-[10px] text-[#5B48D6]">parent</span>}</span>) : <span className="text-[12px] text-ink-faint">No review ratings yet.</span>}
        </div>

        <section className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><CalendarDays className="h-4 w-4 text-ink-faint" /> Accountability date</div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              className="w-auto"
              defaultValue={toDateInput(g.accountabilityDate)}
              onChange={(e) => {
                if (!e.target.value) return;
                setAccountabilityDate(g.id, user.id, fromDateInput(e.target.value));
                toast.success("Date updated", { description: "The parent has been notified." });
              }}
            />
            <GentleDue date={g.accountabilityDate} />
            <div className="ml-auto"><PauseButton goalId={g.id} paused={g.status === "paused"} /></div>
          </div>
        </section>

        <section className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><BadgeCheck className="h-4 w-4 text-ink-faint" /> Activities & tasks</div>
          <div className="space-y-1.5">
            {tasks.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-xl px-2 py-1.5">
                <TaskCheck done={t.status === "done"} color={a.color} disabled label={t.title} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px]">{t.title}</div>
                  <div className="text-[11px] text-ink-faint">Week {t.week}{t.completedAt && ` · done ${fmtDate(t.completedAt)}`}{t.note && ` · “${t.note}”`}</div>
                </div>
                {t.status === "done" && (t.confirmedBy ? (
                  <span className="chip bg-[#E3FAF3] text-[#0B8A6B]">Confirmed</span>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => { confirmTask(t.id, user.id); toast.success("Completion confirmed"); }}>Confirm</Button>
                ))}
              </div>
            ))}
            {!tasks.length && <div className="text-[12px] text-ink-faint">No tasks yet.</div>}
          </div>
          <div className="mt-3 flex gap-2">
            <Input value={act} onChange={(e) => setAct(e.target.value)} placeholder="Add an activity for this week…" />
            <Input type="number" className="w-20" value={mins} min={5} step={5} onChange={(e) => setMins(Number(e.target.value))} aria-label="Minutes" />
            <Button
              disabled={act.trim().length < 3}
              onClick={() => {
                addActivity(g.id, user.id, act.trim(), mins);
                setAct("");
                toast.success("Activity added", { description: "It's on the parent's This week list." });
              }}
            >
              <Plus />
            </Button>
          </div>
        </section>

        <section className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><Lightbulb className="h-4 w-4 text-ink-faint" /> Practitioner recommendations</div>
          <div className="space-y-2">
            {g.recommendations.map((r) => (
              <div key={r.id} className="rounded-xl bg-brand-yellow/10 px-3 py-2 text-[13px]">
                {r.text}
                <div className="mt-0.5 text-[11px] text-ink-faint">{userName(s, r.by)} · {fmtDate(r.at)}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <Textarea value={rec} onChange={(e) => setRec(e.target.value)} placeholder="A tip or change for this goal, in plain words…" className="min-h-[60px]" />
            <Button
              className="self-end"
              disabled={rec.trim().length < 4}
              onClick={() => {
                addRecommendation(g.id, user.id, rec.trim());
                setRec("");
                toast.success("Recommendation shared");
              }}
            >
              <Send />
            </Button>
          </div>
        </section>

        <section className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><MessageSquare className="h-4 w-4 text-ink-faint" /> Comments with the family</div>
          <div className="space-y-2.5">
            {g.comments.map((c) => {
              const u = userById(s, c.by);
              const parent = u?.role === "parent";
              return (
                <div key={c.id} className={cn("flex gap-2", !parent && "flex-row-reverse")}>
                  <Avatar name={u?.name ?? "?"} color={parent ? "#E62291" : "#B935E6"} size={28} />
                  <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-[13px]", parent ? "rounded-tl-md bg-brand-cream" : "rounded-tr-md bg-brand-purple/10")}>
                    {c.text}
                    <div className="mt-0.5 text-[10.5px] text-ink-faint">{u?.name} · {timeAgo(c.at)}</div>
                  </div>
                </div>
              );
            })}
            {!g.comments.length && <div className="text-[12px] text-ink-faint">No comments yet.</div>}
          </div>
          <div className="mt-3 flex gap-2">
            <Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply to the family…" onKeyDown={(e) => { if (e.key === "Enter" && reply.trim()) { addComment(g.id, user.id, reply.trim()); setReply(""); } }} />
            <Button disabled={!reply.trim()} onClick={() => { addComment(g.id, user.id, reply.trim()); setReply(""); toast.success("Reply sent", { description: "The parent has been notified." }); }}><Send /></Button>
          </div>
        </section>
        <div className="pb-4 text-center text-[11px] text-ink-faint">Every change is logged with who made it and when · last points event {(() => { const p = s.points.filter((x) => x.goalId === g.id).sort((x, y) => y.at.localeCompare(x.at))[0]; return p ? fmtDateTime(p.at) : "—"; })()}</div>
      </div>
    </>
  );
}

function AddGoalDialog({ familyId, open, onOpenChange }: { familyId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const fam = familyById(s, familyId)!;
  const [area, setArea] = React.useState<AreaId>(orderedAreas(fam)[0]);
  const [tpl, setTpl] = React.useState("");
  const [source, setSource] = React.useState<GoalSource>("call");
  const [note, setNote] = React.useState("");
  const [date, setDate] = React.useState("");
  const taken = new Set(s.goals.filter((g) => g.familyId === familyId && g.templateId && (g.status === "active" || g.status === "achieved" || g.status === "suggested")).map((g) => g.templateId));
  const options = s.goalBank.filter((t) => t.area === area && !taken.has(t.id)).sort((a, b) => a.level - b.level || a.sequence - b.sequence);
  const activeInArea = s.goals.filter((g) => g.familyId === familyId && g.area === area && g.status === "active").length;
  const over = activeInArea + 1 > s.config.maxActivePerArea;
  const chosen = tpl || options[0]?.id || "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader title="Add a goal from the goal bank" description="Recorded with who added it, when, how and why." />
        <DialogBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Area">
              <Select value={area} onChange={(e) => { setArea(e.target.value as AreaId); setTpl(""); }}>
                {orderedAreas(fam).map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
              </Select>
            </Field>
            <Field label="How it was chosen">
              <Select value={source} onChange={(e) => setSource(e.target.value as GoalSource)}>
                <option value="call">Chosen together on a call</option>
                <option value="manual">Added by practitioner</option>
                <option value="assessment">From an assessment</option>
              </Select>
            </Field>
          </div>
          <Field label="Goal">
            <Select value={chosen} onChange={(e) => setTpl(e.target.value)}>
              {options.map((t) => <option key={t.id} value={t.id}>L{t.level} · {t.sequence}. {t.title}{t.gateway ? " (gateway)" : ""}</option>)}
            </Select>
          </Field>
          <Field label="Accountability date" hint="Leave empty to use the next six-weekly review."><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Note on why (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} className="min-h-[64px]" /></Field>
          {over && (
            <div className="flex items-start gap-2 rounded-xl bg-[#FFF6DB] p-3 text-[13px] text-[#8A6200]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {AREAS[area].name} already has {activeInArea} active goal{activeInArea === 1 ? "" : "s"} (limit {s.config.maxActivePerArea}). You can still add it — this is a gentle warning, not a block.
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!chosen}
            onClick={() => {
              const r = addGoalManual(familyId, chosen, user.id, source, note.trim(), date ? fromDateInput(date) : undefined);
              toast.success("Goal added", { description: r.overLimit ? "Added above the usual limit — noted in the history." : `${fam.parentFirstName} has been notified.` });
              onOpenChange(false);
              setNote("");
              setTpl("");
            }}
          >
            <Plus /> Add goal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AdjustPointsDialog({ familyId, open, onOpenChange }: { familyId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const fam = familyById(s, familyId)!;
  const [area, setArea] = React.useState<AreaId>(orderedAreas(fam)[0]);
  const [pts, setPts] = React.useState(5);
  const [reason, setReason] = React.useState("");
  const total = goalPointsArea(s.points, familyId, area);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader title="Adjust points" description="For corrections only — a reason is required and logged." />
        <DialogBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Area" hint={`Currently ${total} points`}>
              <Select value={area} onChange={(e) => setArea(e.target.value as AreaId)}>
                {orderedAreas(fam).map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
              </Select>
            </Field>
            <Field label="Points (+ or −)"><Input type="number" value={pts} onChange={(e) => setPts(Number(e.target.value))} /></Field>
          </div>
          <Field label="Reason (required)"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Activity completed at a centre session." className="min-h-[64px]" /></Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!pts || reason.trim().length < 4}
            onClick={() => {
              const r = adjustPoints(familyId, area, pts, reason.trim(), user.id);
              toast.success(`${pts > 0 ? "+" : ""}${pts} points · ${AREAS[area].name}`, { description: r.levelUp ? `Level ${r.after.level} reached!` : `Now ${r.after.pct}% toward the next level.` });
              onOpenChange(false);
              setReason("");
            }}
          >
            <Coins /> Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function goalPointsArea(points: { familyId: string; area: AreaId; points: number }[], familyId: string, area: AreaId) {
  return points.filter((p) => p.familyId === familyId && p.area === area).reduce((x, p) => x + p.points, 0);
}

