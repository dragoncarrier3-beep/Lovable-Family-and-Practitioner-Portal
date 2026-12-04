import * as React from "react";
import { toast } from "sonner";
import { Check, CheckCircle2, CircleDashed, ClipboardList, Hourglass, Info, Send, ShieldCheck } from "lucide-react";
import type { AreaId, Consult } from "@/data/types";
import { AREAS } from "@/lib/areas";
import { useCurrentUser, useDemo } from "@/store/store";
import { markConsultDone, publishConsultAction, recordTiming } from "@/store/actions";
import { familyById, familyCalendar, familyGoals, orderedAreas, userName } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, Segmented } from "@/components/ui/misc";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { AreaChip } from "@/components/domain";
import { daysFrom, fmtDate, fmtDateTime, relDay, weekEnd } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { fromDateInput, toDateInput } from "../shared";

export function consultStatus(c: Consult) {
  const past = new Date(c.at).getTime() < Date.now();
  if (!past) return { label: `Upcoming · ${relDay(c.at)}`, tone: "upcoming" as const };
  if (c.goalUpdateDoneAt) return { label: "Goals updated", tone: "done" as const };
  const days = -daysFrom(c.at);
  return days > 2 ? { label: `Update missing · ${days} days`, tone: "overdue" as const } : { label: "Goal update due", tone: "due" as const };
}

export function ConsultStatusChip({ c }: { c: Consult }) {
  const st = consultStatus(c);
  const style = {
    upcoming: "bg-black/[0.04] text-ink-soft",
    done: "bg-[#E3FAF3] text-[#0B8A6B]",
    overdue: "bg-[#FFF3D6] text-[#8A6200]",
    due: "bg-[#F1EEF9] text-[#5B48D6]",
  }[st.tone];
  const Icon = { upcoming: CircleDashed, done: CheckCircle2, overdue: Hourglass, due: ClipboardList }[st.tone];
  return <span className={cn("chip", style)}><Icon className="h-3 w-3" />{st.label}</span>;
}

/** All consults for one family, with the composer for the selected one. */
export function ConsultsPanel({ familyId }: { familyId: string }) {
  const s = useDemo();
  const consults = s.consults.filter((c) => c.familyId === familyId).sort((a, b) => b.at.localeCompare(a.at));
  const past = consults.filter((c) => new Date(c.at).getTime() < Date.now());
  const upcoming = consults.filter((c) => new Date(c.at).getTime() >= Date.now()).reverse();
  const firstOpen = past.find((c) => !c.goalUpdateDoneAt) ?? past[0];
  const [sel, setSel] = React.useState<string | undefined>(firstOpen?.id);
  const ordered = [...past.filter((c) => !c.goalUpdateDoneAt), ...past.filter((c) => c.goalUpdateDoneAt)];

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <div className="space-y-4">
        <div>
          <div className="label-eyebrow mb-2">Held consults</div>
          <div className="space-y-2">
            {ordered.map((c) => (
              <button
                key={c.id}
                onClick={() => setSel(c.id)}
                className={cn("card w-full p-3.5 text-left transition hover:shadow-lift", sel === c.id && "ring-2 ring-brand-purple/30")}
              >
                <div className="text-[13.5px] font-semibold">{c.type}</div>
                <div className="mt-0.5 text-[12px] text-ink-faint">{fmtDateTime(c.at)} · {userName(s, c.practitionerId)}</div>
                <div className="mt-2"><ConsultStatusChip c={c} /></div>
              </button>
            ))}
            {!ordered.length && <div className="text-sm text-ink-faint">No consults yet.</div>}
          </div>
        </div>
        {upcoming.length > 0 && (
          <div>
            <div className="label-eyebrow mb-2">Booked</div>
            <div className="space-y-1.5">
              {upcoming.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-[12.5px]">
                  <span className="font-medium">{c.type}</span>
                  <span className="text-ink-faint">{fmtDate(c.at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {sel ? <ConsultComposer key={sel} consultId={sel} /> : <EmptyState icon={<ClipboardList />} title="Select a consult" />}
    </div>
  );
}

export function ConsultComposer({ consultId, onDone }: { consultId: string; onDone?: () => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const c = s.consults.find((x) => x.id === consultId)!;
  const fam = familyById(s, c.familyId)!;
  const cal = familyCalendar(fam);
  const opened = React.useRef(Date.now());
  const prev = s.consults
    .filter((x) => x.familyId === c.familyId && x.at < c.at && x.id !== c.id && new Date(x.at).getTime() < Date.now())
    .sort((a, b) => b.at.localeCompare(a.at))
    .find((x) => s.tasks.some((t) => t.consultId === x.id));
  const prevTasks = prev ? s.tasks.filter((t) => t.consultId === prev.id) : [];
  const published = s.tasks.filter((t) => t.consultId === c.id);
  const activeGoals = familyGoals(s, fam.id, "active");
  const taken = new Set(s.goals.filter((g) => g.familyId === fam.id && g.templateId && g.status !== "upcoming").map((g) => g.templateId));

  const [text, setText] = React.useState("");
  const [mode, setMode] = React.useState<"existing" | "new" | "one-off">("existing");
  const [goalId, setGoalId] = React.useState(activeGoals.find((g) => g.area === "sleep")?.id ?? activeGoals[0]?.id ?? "");
  const [area, setArea] = React.useState<AreaId>(orderedAreas(fam)[0]);
  const bank = s.goalBank.filter((t) => t.area === area && !taken.has(t.id)).sort((a, b) => a.level - b.level || a.sequence - b.sequence);
  const [templateId, setTemplateId] = React.useState("");
  const [date, setDate] = React.useState(toDateInput(weekEnd(fam, cal.week).toISOString()));
  const [minutes, setMinutes] = React.useState(15);
  const past = new Date(c.at).getTime() < Date.now();
  const tpl = templateId || bank[0]?.id || "";

  const publish = () => {
    const res = publishConsultAction(c.id, user.id, {
      mode, title: text.trim(), goalId: mode === "existing" ? goalId : undefined, templateId: mode === "new" ? tpl : undefined,
      dueDate: fromDateInput(date), minutes,
    });
    recordTiming("Publish a consult action", Date.now() - opened.current);
    opened.current = Date.now();
    toast.success("Published", { description: `It's now on ${fam.parentFirstName}'s This week list${res.goalId && mode === "new" ? ", with a new goal" : ""}.` });
    setText("");
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-5 py-4">
        <div>
          <div className="label-eyebrow mb-0.5">Consult goal update</div>
          <div className="font-semibold text-ink">{c.type} · {fam.childFirstName}'s family</div>
          <div className="text-[12px] text-ink-faint">{fmtDateTime(c.at)} with {userName(s, c.practitionerId)}</div>
        </div>
        <ConsultStatusChip c={c} />
      </div>

      <div className="space-y-5 p-5">
        <div className="rounded-2xl bg-brand-cream/80 p-4">
          <div className="mb-2 text-[13px] font-semibold text-ink">Review first: last consult's actions</div>
          {prevTasks.length ? (
            <div className="space-y-1.5">
              {prevTasks.map((t) => (
                <div key={t.id} className="flex items-center gap-2.5 text-[13px]">
                  {t.status === "done" ? <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B8A6B]" /> : <CircleDashed className="h-4 w-4 shrink-0 text-[#9A6E00]" />}
                  <span className="flex-1">{t.title}</span>
                  <span className={cn("text-[12px]", t.status === "done" ? "text-[#0B8A6B]" : "text-[#8A6200]")}>{t.status === "done" ? "Done" : daysFrom(t.dueDate) < 0 ? "Still practising" : "In progress"}</span>
                </div>
              ))}
              {prevTasks.some((t) => t.note) && <div className="pt-1 text-[12px] italic text-ink-faint">Parent note: “{prevTasks.find((t) => t.note)?.note}”</div>}
            </div>
          ) : (
            <div className="text-[13px] text-ink-faint">No actions from an earlier consult.</div>
          )}
        </div>

        {published.length > 0 && (
          <div>
            <div className="mb-2 text-[13px] font-semibold text-ink">Published from this consult</div>
            <div className="space-y-1.5">
              {published.map((t) => (
                <div key={t.id} className="flex items-center gap-2.5 rounded-xl border border-black/5 bg-white px-3 py-2 text-[13px]">
                  <Check className="h-4 w-4 text-[#0B8A6B]" />
                  <span className="flex-1">{t.title}</span>
                  {t.area && <AreaChip area={t.area} short />}
                  <span className="text-[12px] text-ink-faint">by {fmtDate(t.dueDate)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {!past ? (
          <div className="flex items-start gap-2 rounded-xl bg-black/[0.03] p-3 text-[13px] text-ink-soft"><Info className="mt-0.5 h-4 w-4" /> This consult hasn't happened yet. Actions can be added once it's held.</div>
        ) : (
          <div className="space-y-4">
            <Field label="Action in plain, everyday words">
              <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Practise a consistent evening routine this week." className="min-h-[72px]" />
            </Field>
            <div className="flex flex-wrap gap-1.5">
              {["Practise a consistent evening routine this week.", "Lights out by 7:30 each night", "Offer water first at every meal"].map((x) => (
                <button key={x} onClick={() => setText(x)} className="rounded-full border border-black/10 bg-white px-3 py-1 text-[12px] text-ink-soft hover:text-ink">{x}</button>
              ))}
            </div>
            <div>
              <div className="mb-1.5 text-[13px] font-medium text-ink-soft">Add it as</div>
              <Segmented value={mode} onChange={setMode} options={[{ value: "existing", label: "Task under a goal" }, { value: "new", label: "New goal from bank" }, { value: "one-off", label: "Dated one-off to-do" }]} />
            </div>
            {mode === "existing" && (
              <Field label="Goal">
                <Select value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                  {activeGoals.map((g) => <option key={g.id} value={g.id}>{AREAS[g.area].short} · {g.title}</option>)}
                </Select>
              </Field>
            )}
            {mode === "new" && (
              <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                <Field label="Area">
                  <Select value={area} onChange={(e) => { setArea(e.target.value as AreaId); setTemplateId(""); }}>
                    {orderedAreas(fam).map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
                  </Select>
                </Field>
                <Field label="Goal from the bank">
                  <Select value={tpl} onChange={(e) => setTemplateId(e.target.value)}>
                    {bank.map((t) => <option key={t.id} value={t.id}>L{t.level} · {t.title}</option>)}
                  </Select>
                </Field>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Accountability date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <Field label="Minutes"><Input type="number" min={5} max={90} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></Field>
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-[#E3FAF3]/60 px-3 py-2 text-[12px] text-[#0B8A6B]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> No clinical notes are stored in the portal — plain everyday words only.
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="brand" disabled={text.trim().length < 4 || (mode === "existing" && !goalId) || (mode === "new" && !tpl)} onClick={publish}>
                <Send /> Publish to family
              </Button>
              {!c.goalUpdateDoneAt && (
                <Button
                  variant="outline"
                  onClick={() => {
                    markConsultDone(c.id, user.id);
                    toast.success("Consult update complete");
                    onDone?.();
                  }}
                >
                  <Check /> Mark update complete
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
