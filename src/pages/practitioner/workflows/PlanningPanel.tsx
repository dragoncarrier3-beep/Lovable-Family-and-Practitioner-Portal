import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { Check, ClipboardList, Replace, Send, Sparkles, Trash2, CalendarDays, Info } from "lucide-react";
import type { Rating } from "@/data/types";
import { AREAS } from "@/lib/areas";
import { latestRatings } from "@/lib/engine";
import { useCurrentUser, useDemo } from "@/store/store";
import { approveGoal, dismissSuggestion, publishPlan, replaceGoal } from "@/store/actions";
import { familyById, familyCalendar, orderedAreas, userName } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/misc";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { AreaChip, AreaIcon, RatingPill, SOURCE_LABEL, celebrate } from "@/components/domain";
import { fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { fromDateInput, toDateInput } from "../shared";

export function PlanningPanel({ familyId, onGoQuestionnaires }: { familyId: string; onGoQuestionnaires?: () => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const fam = familyById(s, familyId)!;
  const cal = familyCalendar(fam);
  const suggested = s.goals.filter((g) => g.familyId === familyId && g.status === "suggested");
  const [approved, setApproved] = React.useState<string[]>([]);
  const [replacing, setReplacing] = React.useState<string | null>(null);
  const ratings = latestRatings(familyId, s.questionnaires, s.goals);
  const approvedGoals = approved.map((id) => s.goals.find((g) => g.id === id)).filter(Boolean);
  const max = s.config.maxActivePerArea;

  const publish = () => {
    publishPlan(familyId, user.id);
    setApproved([]);
    celebrate("small");
    toast.success("Plan published", { description: `${fam.parentFirstName} will see the new goals on This week straight away.` });
  };

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[13px] font-semibold text-ink">Active goal slots by area</div>
          <div className="text-[12px] text-ink-faint">Limit {max} per area · total cap {s.config.maxActiveTotal} (to confirm)</div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {orderedAreas(fam).map((a) => {
            const active = s.goals.filter((g) => g.familyId === familyId && g.area === a && g.status === "active").length;
            const sug = suggested.filter((g) => g.area === a).length;
            return (
              <div key={a} className="flex items-center gap-2 rounded-xl border border-black/[0.05] bg-white px-2.5 py-2">
                <AreaIcon area={a} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-medium">{AREAS[a].short}</div>
                  <div className="flex gap-0.5 pt-1">
                    {Array.from({ length: Math.max(max, active + sug) }).map((_, i) => (
                      <span
                        key={i}
                        className="h-1.5 flex-1 rounded-full"
                        style={{ background: i < active ? AREAS[a].color : i < active + sug ? `${AREAS[a].color}66` : `${AREAS[a].color}1F` }}
                      />
                    ))}
                  </div>
                </div>
                <span className={cn("text-[11px] tabular-nums", active + sug > max ? "font-semibold text-[#8A6200]" : "text-ink-faint")}>{active + sug}/{max}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {suggested.length === 0 && approvedGoals.length === 0 && (
        <EmptyState
          icon={<ClipboardList />}
          title="No suggested goals waiting"
          body="When a questionnaire or assessment is completed, the allocation engine suggests goals here for you to approve, replace or remove."
          action={onGoQuestionnaires && <Button variant="outline" onClick={onGoQuestionnaires}>Open questionnaires</Button>}
        />
      )}

      <AnimatePresence initial={false}>
        {suggested.map((g) => (
          <motion.div key={g.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }}>
            <SuggestionCard
              goalId={g.id}
              rating={g.templateId ? (ratings[g.templateId] ?? null) : null}
              defaultStart={cal.week}
              onApproved={() => setApproved((a) => [...a, g.id])}
              onReplace={() => setReplacing(g.id)}
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {approvedGoals.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 bg-[#E3FAF3]/60 px-5 py-4">
            <div>
              <div className="font-semibold text-ink">Ready to publish</div>
              <div className="text-[13px] text-ink-soft">{approvedGoals.length} goal{approvedGoals.length > 1 ? "s" : ""} approved — publish to add them to {fam.parentFirstName}'s portal.</div>
            </div>
            <Button variant="brand" onClick={publish}><Send /> Publish plan to parent</Button>
          </div>
          <div className="divide-y divide-black/5">
            {approvedGoals.map((g) => (
              <div key={g!.id} className="flex items-center gap-3 px-5 py-3">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[#0B8A6B] text-white"><Check className="h-3.5 w-3.5" /></span>
                <span className="flex-1 text-sm font-medium">{g!.title}</span>
                <AreaChip area={g!.area} short />
                <span className="hidden text-[12px] text-ink-faint sm:inline">by {fmtDate(g!.accountabilityDate)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {replacing && <ReplaceDialog goalId={replacing} onClose={() => setReplacing(null)} />}
    </div>
  );
}

function SuggestionCard({ goalId, rating, defaultStart, onApproved, onReplace }: { goalId: string; rating: Rating | null; defaultStart: number; onApproved: () => void; onReplace: () => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const g = s.goals.find((x) => x.id === goalId);
  const t = g?.templateId ? s.goalBank.find((x) => x.id === g.templateId) : null;
  const [date, setDate] = React.useState(g ? toDateInput(g.accountabilityDate) : "");
  const [start, setStart] = React.useState(g?.startWeek ?? defaultStart);
  const [end, setEnd] = React.useState(g?.endWeek ?? Math.min(52, defaultStart + 10));
  if (!g) return null;
  const a = AREAS[g.area];
  return (
    <Card className="overflow-hidden">
      <div className="h-1" style={{ background: a.color }} />
      <div className="grid gap-5 p-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <div className="flex items-start gap-3">
            <AreaIcon area={g.area} size={42} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <AreaChip area={g.area} />
                <span className="chip bg-black/[0.04] text-ink-soft">Level {g.level}</span>
                {t?.gateway && <span className="chip bg-brand-yellow/20 text-[#8A6200]"><Sparkles className="h-3 w-3" />Gateway</span>}
                <RatingPill rating={rating} />
                <span className="chip bg-brand-purple/10 text-[#8A1DB3]">Suggested</span>
              </div>
              <div className="mt-2 text-[17px] font-semibold leading-snug text-ink">{g.title}</div>
              {t && <div className="mt-0.5 text-[12px] text-ink-faint">{t.id} · {t.focus} · step {t.sequence}</div>}
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-brand-purple/15 bg-brand-purple/[0.04] px-4 py-3">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A1DB3]"><Sparkles className="h-3 w-3" /> Why this goal</div>
            <p className="text-[13.5px] leading-relaxed text-ink-soft">{g.explanation ?? "Suggested by the allocation rules."}</p>
            {g.overrideReason && <p className="mt-1.5 text-[12px] text-ink-faint">Override recorded: {g.overrideReason}</p>}
          </div>
          <div className="mt-3 text-[12px] text-ink-faint">
            {SOURCE_LABEL[g.source]} · added by {userName(s, g.addedBy)} · {fmtDate(g.addedAt)}
          </div>
        </div>
        <div className="space-y-3 rounded-2xl bg-brand-cream/70 p-4">
          <Field label="Accountability date" hint="Defaults to the next six-weekly review.">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Start week"><Input type="number" min={1} max={52} value={start} onChange={(e) => setStart(Number(e.target.value))} /></Field>
            <Field label="End week"><Input type="number" min={1} max={52} value={end} onChange={(e) => setEnd(Number(e.target.value))} /></Field>
          </div>
          <Button
            variant="success"
            className="w-full"
            onClick={() => {
              approveGoal(g.id, user.id, { accountabilityDate: fromDateInput(date), startWeek: start, endWeek: Math.max(start, end) });
              onApproved();
              toast.success("Goal approved", { description: `${g.title} — scheduled weeks ${start}–${Math.max(start, end)}.` });
            }}
          >
            <Check /> Approve & schedule
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={onReplace}><Replace /> Replace</Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                dismissSuggestion(g.id, user.id);
                toast("Suggestion removed", { description: "Logged in the family's history." });
              }}
            >
              <Trash2 /> Remove
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function ReplaceDialog({ goalId, onClose }: { goalId: string; onClose: () => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const g = s.goals.find((x) => x.id === goalId)!;
  const taken = new Set(s.goals.filter((x) => x.familyId === g.familyId && x.templateId && x.status !== "upcoming").map((x) => x.templateId));
  const options = s.goalBank.filter((t) => t.area === g.area && !taken.has(t.id)).sort((a, b) => a.level - b.level || a.sequence - b.sequence);
  const [pick, setPick] = React.useState(options.find((o) => o.level === g.level)?.id ?? options[0]?.id ?? "");
  const [reason, setReason] = React.useState("");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader title="Replace suggested goal" description={`Choose another ${AREAS[g.area].name} goal. The reason is recorded with the goal.`} />
        <DialogBody className="space-y-4">
          <div className="rounded-xl bg-brand-cream px-3 py-2 text-[13px] text-ink-soft">Replacing: <b className="text-ink">{g.title}</b></div>
          <Field label="Replacement goal">
            <Select value={pick} onChange={(e) => setPick(e.target.value)}>
              {options.map((o) => (
                <option key={o.id} value={o.id}>L{o.level} · {o.sequence}. {o.title}{o.gateway ? " (gateway)" : ""}</option>
              ))}
            </Select>
          </Field>
          <Field label="Override reason (required)">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Family wants to start with mornings first — agreed on the call." />
          </Field>
          <div className="flex items-start gap-2 text-[12px] text-ink-faint"><Info className="mt-0.5 h-3.5 w-3.5" /> Overrides are visible in the audit log and the goal's history.</div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            disabled={!pick || reason.trim().length < 4}
            onClick={() => {
              replaceGoal(goalId, pick, reason.trim(), user.id);
              toast.success("Goal replaced", { description: "Override reason recorded." });
              onClose();
            }}
          >
            <CalendarDays /> Replace goal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
