import * as React from "react";
import { toast } from "sonner";
import { Check, MessageCircleReply, Send } from "lucide-react";
import { AREAS } from "@/lib/areas";
import { useCurrentUser, useDemo } from "@/store/store";
import { publishFeedback } from "@/store/actions";
import { familyById, familyCalendar, familyGoals, userName, visibleFamilies } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, Avatar } from "@/components/ui/misc";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { AreaChip, PrivacyNote, SampleTag } from "@/components/domain";
import { fmtDate, fmtDateTime, weekEnd } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { fromDateInput, toDateInput } from "../shared";

export const FEEDBACK_QUESTIONS = ["What did we work on today?", "What went well?", "What should the family practise at home?"];

export function FeedbackComposer({ familyId: fixedFamily, onDone }: { familyId?: string; onDone?: () => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const fams = visibleFamilies(s, user);
  const [familyId, setFamilyId] = React.useState(fixedFamily ?? fams[0]?.id ?? "");
  const fam = familyById(s, familyId);
  const [label, setLabel] = React.useState("Parent coaching");
  const [a1, setA1] = React.useState("");
  const [a2, setA2] = React.useState("");
  const [a3, setA3] = React.useState("");
  const [linked, setLinked] = React.useState<string[]>([]);
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskGoal, setTaskGoal] = React.useState("");
  const [taskDate, setTaskDate] = React.useState(fam ? toDateInput(weekEnd(fam, familyCalendar(fam).week + 1).toISOString()) : "");
  if (!fam) return <EmptyState icon={<MessageCircleReply />} title="No families in your caseload" />;
  const goals = familyGoals(s, fam.id, "active");
  const ok = a1.trim() && a2.trim() && a3.trim();

  const submit = () => {
    publishFeedback(fam.id, user.id, {
      sessionLabel: label, workedOn: a1.trim(), wentWell: a2.trim(), practiseAtHome: a3.trim(), linkedGoalIds: linked,
      newTask: taskTitle.trim() ? { title: taskTitle.trim(), goalId: taskGoal || undefined, dueDate: fromDateInput(taskDate) } : undefined,
    });
    toast.success("Feedback published", { description: `${fam.parentFirstName} has been notified and can reply.` });
    setA1(""); setA2(""); setA3(""); setLinked([]); setTaskTitle("");
    onDone?.();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13px] text-ink-soft">Three set questions, answered in plain words.</div>
        <SampleTag>Placeholder wording · final questions from Natalie</SampleTag>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {!fixedFamily && (
          <Field label="Family">
            <Select value={familyId} onChange={(e) => { setFamilyId(e.target.value); setLinked([]); setTaskGoal(""); }}>
              {fams.map((f) => <option key={f.id} value={f.id}>{f.childFirstName} ({f.parentFirstName})</option>)}
            </Select>
          </Field>
        )}
        <Field label="Session">
          <Select value={label} onChange={(e) => setLabel(e.target.value)}>
            {["Parent coaching", "Nutrition consult", "Literacy session", "Numeracy session", "Centre session", "Movement session"].map((x) => <option key={x}>{x}</option>)}
          </Select>
        </Field>
      </div>
      {[[a1, setA1, "e.g. Evening routine and the bedtime picture chart."], [a2, setA2, "e.g. Oliver led two steps of the routine himself."], [a3, setA3, "e.g. Use the chart every night and tick each picture."]].map(([v, set, ph], i) => (
        <Field key={i} label={`${i + 1}. ${FEEDBACK_QUESTIONS[i]}`}>
          <Textarea value={v as string} onChange={(e) => (set as (x: string) => void)(e.target.value)} placeholder={ph as string} className="min-h-[70px]" />
        </Field>
      ))}
      <div>
        <div className="mb-1.5 text-[13px] font-medium text-ink-soft">Link to goals</div>
        <div className="flex flex-wrap gap-1.5">
          {goals.map((g) => {
            const on = linked.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setLinked((l) => (on ? l.filter((x) => x !== g.id) : [...l, g.id]))}
                className={cn("flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] transition", on ? "border-transparent" : "border-black/10 bg-white text-ink-soft")}
                style={on ? { background: AREAS[g.area].soft, color: AREAS[g.area].ink } : undefined}
              >
                {on && <Check className="h-3 w-3" />} {g.title}
              </button>
            );
          })}
        </div>
      </div>
      <div className="rounded-2xl bg-brand-cream/80 p-4">
        <div className="mb-2 text-[13px] font-semibold">Add a task from this session (optional)</div>
        <div className="grid gap-3 sm:grid-cols-[1fr_200px_160px]">
          <Input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="e.g. Read together for 10 minutes each night" />
          <Select value={taskGoal} onChange={(e) => setTaskGoal(e.target.value)}>
            <option value="">No goal (one-off)</option>
            {goals.map((g) => <option key={g.id} value={g.id}>{AREAS[g.area].short} · {g.title}</option>)}
          </Select>
          <Input type="date" value={taskDate} onChange={(e) => setTaskDate(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PrivacyNote />
        <Button variant="brand" disabled={!ok} onClick={submit}><Send /> Publish feedback</Button>
      </div>
    </div>
  );
}

export function FeedbackList({ familyIds, showFamily }: { familyIds: string[]; showFamily?: boolean }) {
  const s = useDemo();
  const items = s.feedback.filter((f) => familyIds.includes(f.familyId)).sort((a, b) => b.at.localeCompare(a.at));
  if (!items.length) return <EmptyState icon={<MessageCircleReply />} title="No session feedback yet" />;
  return (
    <div className="space-y-3">
      {items.map((fb) => {
        const fam = familyById(s, fb.familyId)!;
        return (
          <Card key={fb.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Avatar name={userName(s, fb.practitionerId)} size={28} />
                <div className="text-[13.5px] font-semibold">{fb.sessionLabel}{showFamily && <span className="font-normal text-ink-faint"> · {fam.childFirstName}'s family</span>}</div>
              </div>
              <span className="text-[12px] text-ink-faint">{fmtDateTime(fb.at)} · {userName(s, fb.practitionerId)}</span>
            </div>
            <dl className="mt-3 grid gap-3 md:grid-cols-3">
              {[fb.workedOn, fb.wentWell, fb.practiseAtHome].map((v, i) => (
                <div key={i} className="rounded-xl bg-brand-cream/70 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">{FEEDBACK_QUESTIONS[i]}</dt>
                  <dd className="mt-1 text-[13px] text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {(fb.linkedGoalIds.length > 0 || fb.addedTaskIds.length > 0) && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-faint">
                {fb.linkedGoalIds.map((gid) => {
                  const g = s.goals.find((x) => x.id === gid);
                  return g ? <AreaChip key={gid} area={g.area} short /> : null;
                })}
                {fb.addedTaskIds.map((tid) => {
                  const t = s.tasks.find((x) => x.id === tid);
                  return t ? <span key={tid} className="chip bg-black/[0.04] text-ink-soft">Task: {t.title} · by {fmtDate(t.dueDate)}</span> : null;
                })}
              </div>
            )}
            {fb.parentReply ? (
              <div className="mt-3 flex gap-2 rounded-xl border border-brand-pink/15 bg-brand-pink/[0.04] p-3 text-[13px]">
                <MessageCircleReply className="mt-0.5 h-4 w-4 shrink-0 text-[#B0136C]" />
                <div><span className="font-medium">{fam.parentFirstName} replied:</span> {fb.parentReply.text} <span className="text-[11px] text-ink-faint">· {fmtDate(fb.parentReply.at)}</span></div>
              </div>
            ) : (
              <div className="mt-3 text-[12px] text-ink-faint">Awaiting a reply from {fam.parentFirstName}.</div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
