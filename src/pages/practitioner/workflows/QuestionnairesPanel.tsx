import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, BellRing, CheckCircle2, ClipboardList, Phone, Users } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { familyById } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ProgressBar } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogHeader, DialogBody } from "@/components/ui/dialog";
import { AreaChip, AreaIcon, RatingPill } from "@/components/domain";
import { PersistedRunner, ResultsList, questionsFor, runTitle, type RunResult } from "@/components/QuestionnaireRunner";
import { daysFrom, fmtDate, relDay } from "@/lib/dates";
import { remindParent } from "../helpers";

export function QuestionnairesPanel({ familyId, onGoPlanning }: { familyId: string; onGoPlanning: () => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const fam = familyById(s, familyId)!;
  const runs = s.questionnaires.filter((q) => q.familyId === familyId);
  const open = runs.filter((q) => q.status !== "completed");
  const done = runs.filter((q) => q.status === "completed").sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const [running, setRunning] = React.useState<string | null>(null);
  const [results, setResults] = React.useState<RunResult[] | null>(null);
  const [expanded, setExpanded] = React.useState<string | null>(null);

  return (
    <div className="space-y-5">
      <div>
        <div className="label-eyebrow mb-2">Open questionnaires</div>
        {open.length === 0 ? (
          <EmptyState icon={<ClipboardList />} title="Nothing open right now" body="Next-level questionnaires open automatically when an area is ready — or when it's about to run out of goals." />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {open.map((q) => {
              const total = questionsFor(q, s, fam.enabledAreas).length;
              const answered = Object.keys(q.answers).length;
              const overdue = daysFrom(q.dueDate) < 0;
              return (
                <Card key={q.id} className="p-5">
                  <div className="flex items-start gap-3">
                    {q.area ? <AreaIcon area={q.area} size={40} /> : <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-sand"><ClipboardList className="h-5 w-5" /></span>}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{runTitle(q)}</div>
                      <div className="mt-0.5 text-[12px] text-ink-faint">
                        Opened {fmtDate(q.openedAt)} · due {fmtDate(q.dueDate)} ({relDay(q.dueDate)}) · ~10 min
                      </div>
                    </div>
                    <span className={overdue ? "chip bg-[#FFF3D6] text-[#8A6200]" : q.status === "in-progress" ? "chip bg-brand-blue/10 text-[#2238C8]" : "chip bg-brand-purple/10 text-[#8A1DB3]"}>
                      {overdue ? "Overdue" : q.status === "in-progress" ? "Saved part-way" : "Ready"}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <ProgressBar value={(answered / total) * 100} height={6} />
                    <span className="shrink-0 text-[12px] tabular-nums text-ink-faint">{answered}/{total}</span>
                  </div>
                  <div className="mt-3 rounded-xl bg-brand-cream/80 px-3 py-2 text-[12px] text-ink-soft">
                    Added to the agenda for the next parent consult, so it can be done together if not finished.
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="brand" onClick={() => { setRunning(q.id); setResults(null); }}><Phone /> Complete together on a call</Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        remindParent(familyId, user.id, "questionnaire");
                        toast.success(`Reminder sent to ${fam.parentFirstName}`, { description: "Simulated — the email only says there's something new in the portal." });
                      }}
                    >
                      <BellRing /> Remind parent
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <div className="label-eyebrow mb-2">Completed</div>
        <Card className="divide-y divide-black/5">
          {done.map((q) => {
            const qs = questionsFor(q, s, fam.enabledAreas).filter((t) => q.answers[t.id]);
            return (
              <div key={q.id} className="px-4 py-3">
                <button className="flex w-full flex-wrap items-center gap-3 text-left" onClick={() => setExpanded(expanded === q.id ? null : q.id)}>
                  <CheckCircle2 className="h-4 w-4 text-[#0B8A6B]" />
                  <span className="flex-1 text-[13.5px] font-medium">{runTitle(q)}</span>
                  <span className="chip bg-black/[0.04] text-ink-soft">{q.completedWith === "together" ? <><Users className="h-3 w-3" /> Done together</> : "By parent"}</span>
                  <span className="text-[12px] text-ink-faint">{q.completedAt && fmtDate(q.completedAt)}</span>
                </button>
                {expanded === q.id && (
                  <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {qs.map((t) => (
                      <div key={t.id} className="flex items-center gap-2 rounded-lg bg-brand-cream/60 px-2.5 py-1.5 text-[12.5px]">
                        <AreaChip area={t.area} short />
                        <span className="min-w-0 flex-1 truncate">{t.title}</span>
                        <RatingPill rating={q.answers[t.id]} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {!done.length && <div className="px-4 py-6 text-center text-sm text-ink-faint">No completed questionnaires yet.</div>}
        </Card>
      </div>

      <Dialog open={!!running} onOpenChange={(o) => { if (!o) { setRunning(null); setResults(null); } }}>
        <DialogContent wide className="bg-brand-cream">
          {results ? (
            <>
              <DialogHeader title="Suggested goals" description="Calculated with the allocation rules from the answers you just recorded together." />
              <DialogBody className="pb-6">
                <ResultsList results={results} childName={fam.childFirstName} />
                <Button
                  variant="brand"
                  className="mt-4 w-full"
                  onClick={() => {
                    setRunning(null);
                    setResults(null);
                    onGoPlanning();
                  }}
                >
                  Review in Goal planning <ArrowRight />
                </Button>
              </DialogBody>
            </>
          ) : running ? (
            <>
              <DialogHeader title="Questionnaire on a call" description={`Read each statement to ${fam.parentFirstName} and record their answer.`} />
              <DialogBody className="pb-6">
                <PersistedRunner
                  runId={running}
                  together
                  onSaved={() => setRunning(null)}
                  onComplete={(r) => {
                    setResults(r);
                    toast.success("Questionnaire completed", { description: `Recorded as done together · ${r.length} goal${r.length === 1 ? "" : "s"} suggested.` });
                  }}
                />
              </DialogBody>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
