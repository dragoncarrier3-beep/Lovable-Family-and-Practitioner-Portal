import * as React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardList, Clock3, Sparkles, Users } from "lucide-react";
import { AREAS } from "@/lib/areas";
import { familyById } from "@/store/selectors";
import { daysFrom, fmtDate, relDay } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ProgressBar } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { AreaIcon, PageHeader, SampleTag } from "@/components/domain";
import { PersistedRunner, ResultsList, ScreenerPreview, questionsFor, runTitle, type RunResult } from "@/components/QuestionnaireRunner";
import { useParent } from "./shared";

export function ParentQuestionnaires() {
  const { s, family } = useParent();
  const [preview, setPreview] = React.useState(false);
  const runs = s.questionnaires.filter((q) => q.familyId === family.id && (!q.area || family.enabledAreas.includes(q.area)));
  const open = runs.filter((q) => q.status !== "completed");
  const done = runs.filter((q) => q.status === "completed").sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));

  return (
    <div>
      <PageHeader
        eyebrow="My goals"
        title="My questionnaires"
        subtitle="Short questionnaires (one area, one level, about 10 minutes) that help choose the right next goals. Save and finish later any time."
      />

      <section className="mb-8">
        <h2 className="mb-3 font-display text-[21px]">Ready for you</h2>
        {open.length === 0 ? (
          <EmptyState icon={<CheckCircle2 />} title="You're all up to date" body="When an area is ready for its next level, its questionnaire will appear here and on your Home screen." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {open.map((q) => {
              const total = questionsFor(q, s, family.enabledAreas).length;
              const answered = Object.keys(q.answers).length;
              const due = daysFrom(q.dueDate);
              return (
                <Card key={q.id} className="flex flex-col p-5">
                  <div className="flex items-start gap-3">
                    {q.area ? <AreaIcon area={q.area} size={44} /> : <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-purple/10 text-brand-purple"><ClipboardList className="h-5 w-5" /></span>}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-ink">{runTitle(q)}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-faint">
                        <Clock3 className="h-3.5 w-3.5" /> {total} questions · about 10 min · due {fmtDate(q.dueDate)} ({due >= 0 ? relDay(q.dueDate) : "let's catch up on this one"})
                      </div>
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-[12px] text-ink-soft">
                      <span>{q.status === "in-progress" ? "Saved part-way" : "Not started"}</span>
                      <span>{answered}/{total}</span>
                    </div>
                    <ProgressBar value={total ? (answered / total) * 100 : 0} color={q.area ? AREAS[q.area].color : "#B935E6"} height={7} />
                  </div>
                  <div className="mt-3 flex items-center gap-1.5 text-[12px] text-ink-faint">
                    <Users className="h-3.5 w-3.5" /> It's also on the agenda for your next coaching call, so you can do it together.
                  </div>
                  <Button asChild className="mt-4" size="lg">
                    <Link to={`/parent/questionnaire/${q.id}`}>{q.status === "in-progress" ? "Continue" : "Start"} <ArrowRight /></Link>
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="mb-8">
        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-yellow/15" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-yellow/20 text-[#9A6E00]"><Sparkles className="h-6 w-6" /></span>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">Try the getting-started screener</span>
                <SampleTag>Preview · won't change your plan</SampleTag>
              </div>
              <p className="mt-1 text-[13px] text-ink-soft">
                {family.childFirstName}'s screener was completed in week 1. Try it again to see how the goal engine explains its suggestions — one question per screen.
              </p>
            </div>
            <Button variant="outline" onClick={() => setPreview(true)}>Try the screener</Button>
          </div>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 font-display text-[21px]">Completed</h2>
        <Card className="divide-y divide-black/[0.04]">
          {done.map((q) => (
            <div key={q.id} className="flex items-center gap-3 px-5 py-3.5">
              {q.area ? <AreaIcon area={q.area} size={32} /> : <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-purple/10 text-brand-purple"><ClipboardList className="h-4 w-4" /></span>}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-medium text-ink">{runTitle(q)}</div>
                <div className="text-[12px] text-ink-faint">
                  {q.completedAt ? fmtDate(q.completedAt) : ""} · {Object.keys(q.answers).length} answers{q.completedWith === "together" ? " · done together on a call" : ""}
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-[#0B8A6B]" />
            </div>
          ))}
        </Card>
      </section>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent wide className="bg-brand-cream">
          <DialogHeader title="Getting-started screener" description="20 questions, 4 per area. One question per screen." />
          <div className="px-4 pb-6 sm:px-6">
            <ScreenerPreview familyId={family.id} onClose={() => setPreview(false)} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function QuestionnaireRunnerPage() {
  const { runId } = useParams();
  const { s, family } = useParent();
  const nav = useNavigate();
  const [results, setResults] = React.useState<RunResult[] | null>(null);
  const run = s.questionnaires.find((q) => q.id === runId);

  if (!run || run.familyId !== family.id) {
    return <EmptyState icon={<ClipboardList />} title="Questionnaire not found" action={<Button asChild variant="outline"><Link to="/parent/questionnaires">My questionnaires</Link></Button>} />;
  }

  if (results) {
    const fam = familyById(s, run.familyId)!;
    return (
      <div className="mx-auto max-w-xl">
        <div className="mb-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#E3FAF3] text-[#0B8A6B]"><CheckCircle2 className="h-7 w-7" /></span>
          <h1 className="mt-4 font-display text-[28px]">Thank you!</h1>
          <p className="mt-1 text-[15px] text-ink-soft">Here's what your answers suggest for {fam.childFirstName}.</p>
        </div>
        <ResultsList results={results} forParent childName={fam.childFirstName} />
        <Button asChild size="lg" className="mt-6 w-full"><Link to="/parent/goals">See my goals</Link></Button>
      </div>
    );
  }

  if (run.status === "completed") {
    return (
      <EmptyState
        icon={<CheckCircle2 />}
        title="This questionnaire is complete"
        body="Thank you! Your practitioner has your answers."
        action={<Button asChild variant="outline"><Link to="/parent/questionnaires">My questionnaires</Link></Button>}
      />
    );
  }

  return (
    <div>
      <Link to="/parent/questionnaires" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> My questionnaires
      </Link>
      <PersistedRunner runId={run.id} onSaved={() => nav("/parent/questionnaires")} onComplete={setResults} />
    </div>
  );
}
