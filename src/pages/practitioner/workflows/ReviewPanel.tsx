import * as React from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ArrowRight, Check, GraduationCap, PartyPopper, Sparkles, Trophy, Unlock } from "lucide-react";
import type { Rating } from "@/data/types";
import { AREAS } from "@/lib/areas";
import { graduationStatus } from "@/lib/engine";
import { useCurrentUser, useDemo } from "@/store/store";
import { approveGoal, graduateGoal, saveReview, type GraduationOutcome } from "@/store/actions";
import { familyById, familyCalendar, familyGoals, readyToGraduate } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/misc";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { AreaChip, AreaIcon, RatingPicker, RatingPill, RATING_STYLE, celebrate } from "@/components/domain";
import { fmtDate } from "@/lib/dates";
import { cn, plural } from "@/lib/utils";

export function ReviewPanel({ familyId }: { familyId: string }) {
  const s = useDemo();
  const user = useCurrentUser();
  const fam = familyById(s, familyId)!;
  const cal = familyCalendar(fam);
  const n = cal.nextReviewNumber;
  const active = familyGoals(s, familyId, "active");
  const [ratings, setRatings] = React.useState<Record<string, Rating>>(() => {
    const init: Record<string, Rating> = {};
    active.forEach((g) => {
      const parent = g.ratings.find((r) => r.review === n);
      if (parent) init[g.id] = parent.rating;
    });
    return init;
  });
  const [queue, setQueue] = React.useState<GraduationOutcome[]>([]);
  const ready = readyToGraduate(s, [familyId]);

  const save = () => {
    const res = saveReview(familyId, n, ratings, user.id, true);
    if (res.improvementPoints) toast.success(`+${res.improvementPoints} improvement points`, { description: "Points only ever count up — a lower rating never removes them." });
    else toast.success(`Review ${n} saved`, { description: `${plural(Object.keys(ratings).length, "goal")} rated.` });
    if (res.graduated.length) {
      setQueue(res.graduated);
      setTimeout(() => celebrate("big"), 150);
    }
    setRatings({});
  };

  const areas = [...new Set(active.map((g) => g.area))];

  return (
    <div className="space-y-5">
      {ready.length > 0 && (
        <Card className="overflow-hidden border-[#AEEFDD]">
          <div className="flex items-center gap-3 bg-[#E3FAF3]/70 px-5 py-3.5">
            <GraduationCap className="h-5 w-5 text-[#0B8A6B]" />
            <div className="flex-1 text-[14px] font-semibold text-ink">Ready to graduate</div>
            <span className="text-[12px] text-ink-soft">Held at 3–4 for two reviews in a row</span>
          </div>
          <div className="divide-y divide-black/5">
            {ready.map((g) => (
              <div key={g.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <AreaIcon area={g.area} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{g.title}</div>
                  <div className="mt-0.5 flex gap-1">{g.ratings.filter((r) => r.review > 0).slice(-3).map((r) => <RatingPill key={r.review} rating={r.rating} />)}</div>
                </div>
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => {
                    const out = graduateGoal(g.id, user.id);
                    setQueue([out]);
                    setTimeout(() => celebrate("big"), 150);
                  }}
                >
                  <GraduationCap /> Graduate
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="label-eyebrow mb-1">Six-weekly review</div>
            <div className="font-display text-xl">Review {n} · week {cal.nextReviewWeek}</div>
            <p className="mt-1 text-[13px] text-ink-soft">
              {cal.weeksToReview > 0 ? `Due ${fmtDate(cal.nextReviewDate)} — opened early by the practitioner.` : "Due this week."} Rate each active goal with {fam.parentFirstName}. A goal graduates when it holds at 3–4 for {s.config.graduationReviews} reviews in a row and has earned {s.config.graduationMinPoints}+ points.
            </p>
          </div>
          <Button variant="brand" disabled={!Object.keys(ratings).length} onClick={save}>
            <Check /> Save review {Object.keys(ratings).length ? `(${Object.keys(ratings).length})` : ""}
          </Button>
        </div>
      </Card>

      {active.length === 0 && <EmptyState icon={<GraduationCap />} title="No active goals to review" />}

      {areas.map((a) => (
        <div key={a}>
          <div className="mb-2 flex items-center gap-2"><AreaChip area={a} /></div>
          <div className="grid gap-3 xl:grid-cols-2">
            {active.filter((g) => g.area === a).map((g) => {
              const prev = g.ratings.filter((r) => r.review > 0 && r.review < n).sort((x, y) => x.review - y.review);
              const parentNow = g.ratings.find((r) => r.review === n && !r.confirmed);
              const gs = graduationStatus(g, s.points, s.config);
              const last = prev[prev.length - 1]?.rating;
              const would = ratings[g.id] && ratings[g.id] >= 3 && last && last >= 3;
              return (
                <Card key={g.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink">{g.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-faint">
                        {prev.length ? prev.slice(-3).map((r) => (
                          <span key={r.review} className="chip" style={{ background: RATING_STYLE[r.rating].bg, color: RATING_STYLE[r.rating].fg }}>R{r.review}: {r.rating}</span>
                        )) : <span>No earlier reviews</span>}
                        <span>· {gs.points} pts</span>
                      </div>
                    </div>
                    {would ? (
                      <span className="chip shrink-0 bg-[#E3FAF3] text-[#0B8A6B]"><Sparkles className="h-3 w-3" />Will graduate</span>
                    ) : gs.streak >= 1 ? (
                      <span className="chip shrink-0 bg-[#E3FAF3] text-[#0B8A6B]">Holding {gs.streak}/{s.config.graduationReviews}</span>
                    ) : null}
                  </div>
                  {parentNow && (
                    <div className="mt-2 text-[12px] text-[#5B48D6]">{fam.parentFirstName} rated this {parentNow.rating} — confirm or adjust.</div>
                  )}
                  <div className="mt-3">
                    <RatingPicker value={ratings[g.id] ?? null} onChange={(r) => setRatings((x) => ({ ...x, [g.id]: r }))} />
                  </div>
                  {ratings[g.id] && last && ratings[g.id] < last && (
                    <div className="mt-2 text-[12px] text-ink-faint">A lower rating is fine — points earned so far are kept.</div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ))}

      <GraduationModal outcome={queue[0]} onNext={() => setQueue((q) => q.slice(1))} />
    </div>
  );
}

export function GraduationModal({ outcome, onNext }: { outcome?: GraduationOutcome; onNext: () => void }) {
  const user = useCurrentUser();
  const s = useDemo();
  const [approved, setApproved] = React.useState(false);
  React.useEffect(() => setApproved(false), [outcome?.goal.id]);
  if (!outcome) return null;
  const a = AREAS[outcome.goal.area];
  const fam = familyById(s, outcome.goal.familyId);
  return (
    <Dialog open onOpenChange={(o) => !o && onNext()}>
      <DialogContent>
        <div className="relative overflow-hidden px-6 pb-2 pt-8 text-center" style={{ background: `linear-gradient(180deg, ${a.soft}, #fff)` }}>
          <motion.div initial={{ scale: 0.5, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-white shadow-lift" style={{ color: a.ink }}>
            <Trophy className="h-8 w-8" />
          </motion.div>
          <DialogHeader title="A goal has graduated!" description={`${fam?.childFirstName ?? "This child"} has held this at 3–4 for two reviews in a row.`} />
        </div>
        <DialogBody className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-3.5">
            <AreaIcon area={outcome.goal.area} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{outcome.goal.title}</div>
              <div className="text-[12px] text-ink-faint">{a.name} · Level {outcome.goal.level} · moved to Achieved goals</div>
            </div>
            <PartyPopper className="h-5 w-5" style={{ color: a.ink }} />
          </div>
          {outcome.next ? (
            <div className="rounded-2xl border border-brand-purple/15 bg-brand-purple/[0.04] p-4">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A1DB3]"><ArrowRight className="h-3 w-3" /> Next recommended goal</div>
              <div className="font-semibold text-ink">{outcome.next.title}</div>
              <p className="mt-1 text-[13px] text-ink-soft">{outcome.next.explanation}</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-brand-cream p-4 text-[13px] text-ink-soft">No further goal waiting in this level — the next questionnaire opens so goals never stop.</div>
          )}
          {outcome.unlocked && (
            <div className="flex items-start gap-2 rounded-2xl bg-[#FFF6DB] p-3 text-[13px] text-[#8A6200]">
              <Unlock className="mt-0.5 h-4 w-4 shrink-0" />
              {AREAS[outcome.unlocked.area].name} Level {outcome.unlocked.level} questionnaire is now open — the parent and practitioner have both been notified.
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onNext}>Later</Button>
          {outcome.next && (
            <Button
              variant="brand"
              disabled={approved}
              className={cn(approved && "opacity-80")}
              onClick={() => {
                approveGoal(outcome.next!.goalId, user.id);
                setApproved(true);
                toast.success("Next goal approved", { description: `${outcome.next!.title} is now on the family's plan.` });
                setTimeout(onNext, 600);
              }}
            >
              {approved ? <><Check /> Approved</> : <>Approve next goal <ArrowRight /></>}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
