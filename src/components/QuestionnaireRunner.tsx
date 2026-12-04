import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, Info, Sparkles, Wand2 } from "lucide-react";
import type { AreaId, DemoState, GoalTemplate, QuestionnaireRun, Rating } from "@/data/types";
import { AREAS, RATING_LABELS, SCREENER_AREAS } from "@/lib/areas";
import { answerQuestion, completeQuestionnaire, previewScreener, recordTiming, setQuestionIndex } from "@/store/actions";
import { useCurrentUser, useDemo } from "@/store/store";
import { familyById } from "@/store/selectors";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { ProgressBar } from "./ui/misc";
import { AreaChip, AreaIcon, RatingPicker, RatingPill, SampleTag } from "./domain";

export function questionsFor(run: Pick<QuestionnaireRun, "kind" | "area" | "level">, s: DemoState, enabled: AreaId[]): GoalTemplate[] {
  if (run.kind === "screener") {
    return SCREENER_AREAS.filter((a) => enabled.includes(a)).flatMap((a) =>
      s.goalBank.filter((t) => t.area === a && t.level === 1 && t.sequence <= 4).sort((x, y) => x.sequence - y.sequence),
    );
  }
  return s.goalBank
    .filter((t) => t.area === run.area && t.level === run.level)
    .sort((x, y) => Number(y.gateway) - Number(x.gateway) || x.sequence - y.sequence);
}

export function runTitle(run: Pick<QuestionnaireRun, "kind" | "area" | "level">) {
  return run.kind === "screener" ? "Getting-started screener" : `${AREAS[run.area!].name} · Level ${run.level} questionnaire`;
}

interface Props {
  questions: GoalTemplate[];
  childName: string;
  answers: Record<string, Rating>;
  index: number;
  onAnswer: (templateId: string, r: Rating, nextIndex: number) => void;
  onIndex: (i: number) => void;
  onSubmit: () => void;
  onSaveLater?: () => void;
  title: string;
  together?: boolean;
  submitLabel?: string;
}

/** One-question-per-screen runner (pure UI). */
export function RunnerUI({ questions, childName, answers, index, onAnswer, onIndex, onSubmit, onSaveLater, title, together, submitLabel = "Submit answers" }: Props) {
  const total = questions.length;
  const onSummary = index >= total;
  const q = questions[Math.min(index, total - 1)];
  const answered = questions.filter((x) => answers[x.id]).length;
  const [dir, setDir] = React.useState(1);

  const fillSample = () => {
    // A realistic pattern: mostly 1–2 with a couple already established
    const pattern: Rating[] = [2, 1, 3, 2, 1, 4, 2, 2, 1, 3, 2, 1, 2, 2, 3, 1, 2, 4, 1, 2];
    questions.forEach((t, i) => onAnswer(t.id, pattern[i % pattern.length], total));
    setDir(1);
    toast("Sample answers filled", { description: "Review them on the summary, then submit." });
  };

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between gap-2 text-[13px] text-ink-soft">
          <span className="truncate font-medium text-ink">{title}</span>
          <span className="shrink-0 tabular-nums">{onSummary ? "Review" : `${index + 1} of ${total}`}</span>
        </div>
        <ProgressBar value={((onSummary ? total : index) / total) * 100} color="#B935E6" height={6} />
        {together && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-blue/[0.07] px-3 py-1 text-[12px] font-medium text-[#2238C8]">
            <Info className="h-3.5 w-3.5" /> Completing together on a call — recorded as “done together”
          </div>
        )}
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        {!onSummary ? (
          <motion.div
            key={q.id}
            custom={dir}
            initial={{ opacity: 0, x: dir * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -24 }}
            transition={{ duration: 0.2 }}
            className="card p-5 sm:p-7"
          >
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <AreaChip area={q.area} />
              {q.gateway && <span className="chip bg-brand-yellow/20 text-[#8A6200]"><Sparkles className="h-3 w-3" />Gateway goal</span>}
              <span className="chip bg-black/[0.04] text-ink-faint">{q.focus}</span>
            </div>
            <p className="text-[13px] text-ink-faint">How often is this true for {childName} at the moment?</p>
            <h2 className="mb-6 mt-1.5 font-sans text-[22px] font-semibold leading-snug text-ink sm:text-[24px]">{q.parentWording}</h2>
            <RatingPicker
              size="lg"
              value={answers[q.id] ?? null}
              onChange={(r) => {
                setDir(1);
                onAnswer(q.id, r, index + 1);
              }}
            />
            <p className="mt-4 text-[12px] text-ink-faint">There are no wrong answers — this simply helps choose the right next steps.</p>
          </motion.div>
        ) : (
          <motion.div key="summary" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5 sm:p-7">
            <div className="mb-1 flex items-center gap-2 text-[#0B8A6B]"><CheckCircle2 className="h-5 w-5" /><span className="font-semibold">All done — thank you!</span></div>
            <p className="mb-5 text-sm text-ink-soft">Have a quick look over your answers. Tap any to change it.</p>
            <div className="max-h-[50vh] space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
              {questions.map((t, i) => (
                <button key={t.id} onClick={() => { setDir(-1); onIndex(i); }} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-brand-sand/50">
                  <AreaIcon area={t.area} size={28} />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{t.parentWording}</span>
                  <RatingPill rating={answers[t.id]} />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="sticky bottom-20 z-10 mt-5 flex items-center gap-2 rounded-2xl bg-background/90 py-2 backdrop-blur lg:bottom-4">
        <Button variant="outline" size="lg" className="px-4" disabled={index === 0} onClick={() => { setDir(-1); onIndex(Math.max(0, index - 1)); }} aria-label="Previous">
          <ArrowLeft />
        </Button>
        {onSummary ? (
          <Button variant="brand" size="lg" className="flex-1" disabled={answered < total} onClick={onSubmit}>
            {submitLabel} <ArrowRight />
          </Button>
        ) : (
          <Button size="lg" className="flex-1" disabled={!answers[q.id]} onClick={() => { setDir(1); onIndex(index + 1); }}>
            {index === total - 1 ? "Review answers" : "Next"} <ArrowRight />
          </Button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {onSaveLater ? (
          <Button variant="ghost" size="sm" onClick={onSaveLater}><Bookmark /> Save and finish later</Button>
        ) : <span />}
        <Button variant="ghost" size="sm" onClick={fillSample} className="text-ink-faint"><Wand2 /> Fill sample answers (demo)</Button>
      </div>
    </div>
  );
}

export interface RunResult { title: string; area: AreaId; explanation: string }

/** Runner bound to a stored questionnaire run (progress saved as you go). */
export function PersistedRunner({ runId, together, onSaved, onComplete }: { runId: string; together?: boolean; onSaved?: () => void; onComplete: (results: RunResult[]) => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const run = s.questionnaires.find((q) => q.id === runId);
  const started = React.useRef(Date.now());
  if (!run) return null;
  const fam = familyById(s, run.familyId)!;
  const questions = questionsFor(run, s, fam.enabledAreas);
  return (
    <RunnerUI
      title={runTitle(run)}
      questions={questions}
      childName={fam.childFirstName}
      answers={run.answers}
      index={run.currentIndex}
      together={together}
      onAnswer={(tid, r, next) => answerQuestion(run.id, tid, r, Math.min(next, questions.length))}
      onIndex={(i) => setQuestionIndex(run.id, i)}
      onSaveLater={() => {
        toast.success("Saved", { description: "Pick up where you left off any time." });
        onSaved?.();
      }}
      onSubmit={() => {
        const res = completeQuestionnaire(run.id, user.id, together ? "together" : "parent");
        recordTiming(`Complete ${runTitle(run)}`, Date.now() - started.current);
        onComplete(res);
      }}
    />
  );
}

export function ResultsList({ results, forParent, childName }: { results: RunResult[]; forParent?: boolean; childName: string }) {
  if (!results.length)
    return (
      <div className="card p-6 text-center">
        <div className="font-semibold">Everything here is already going well 🌱</div>
        <p className="mt-1 text-sm text-ink-soft">No new goals were needed — every answer was “Most of the time” or “Always”, or the area's goal slots are full.</p>
      </div>
    );
  return (
    <div className="space-y-3">
      {results.map((r) => (
        <motion.div key={r.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card flex gap-4 p-4">
          <AreaIcon area={r.area} size={42} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">{r.title}</span>
              <span className="chip bg-brand-purple/10 text-[#8A1DB3]">Suggested</span>
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{r.explanation}</p>
          </div>
        </motion.div>
      ))}
      <p className="text-[13px] text-ink-faint">
        {forParent ? `Your practitioner will confirm these with you before they're added to ${childName}'s plan.` : "These are waiting for your approval in Goal planning."}
      </p>
    </div>
  );
}

/** Screener preview: runs the real engine without changing the family's plan. */
export function ScreenerPreview({ familyId, onClose }: { familyId: string; onClose?: () => void }) {
  const s = useDemo();
  const fam = familyById(s, familyId)!;
  const questions = questionsFor({ kind: "screener", area: null, level: null }, s, fam.enabledAreas);
  const [answers, setAnswers] = React.useState<Record<string, Rating>>({});
  const [index, setIndex] = React.useState(0);
  const [result, setResult] = React.useState<ReturnType<typeof previewScreener> | null>(null);

  if (result) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <div className="card p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-xl">Your screener results</div>
            <SampleTag>Preview · plan unchanged</SampleTag>
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            Each area's 4 questions decide whether its full Level 1 questionnaire opens. Goals rated 3–4 are already established and are never selected.
          </p>
        </div>
        {result.map((r) => (
          <div key={r.area} className="card p-4">
            <div className="flex items-center gap-3">
              <AreaIcon area={r.area} />
              <div className="flex-1">
                <div className="font-semibold">{AREAS[r.area].name}</div>
                <div className="text-xs text-ink-faint">{r.established} already established · {r.opensFull ? "full Level 1 questionnaire opens" : "doing well — no full questionnaire needed yet"}</div>
              </div>
            </div>
            {r.chosen.length > 0 && (
              <div className="mt-3 space-y-2">
                {r.chosen.map((c) => (
                  <div key={c.template.id} className="rounded-xl bg-brand-cream px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
                      {c.template.title} {c.template.gateway && <span className="chip bg-brand-yellow/20 text-[#8A6200]">Gateway</span>}
                      <RatingPill rating={c.rating} />
                    </div>
                    <div className="mt-1 text-[12px] text-ink-soft">{c.explanation}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => { setResult(null); setAnswers({}); setIndex(0); }}>Try again</Button>
          {onClose && <Button className="flex-1" onClick={onClose}>Done</Button>}
        </div>
      </div>
    );
  }

  return (
    <RunnerUI
      title={`Screener · ${questions.length} questions`}
      questions={questions}
      childName={fam.childFirstName}
      answers={answers}
      index={index}
      onAnswer={(tid, r, next) => {
        setAnswers((a) => ({ ...a, [tid]: r }));
        setIndex(Math.min(next, questions.length));
      }}
      onIndex={setIndex}
      submitLabel="See my results"
      onSubmit={() => setResult(previewScreener(familyId, answers, s))}
    />
  );
}

export function RatingLegend({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {[1, 2, 3, 4].map((r) => <RatingPill key={r} rating={r} />)}
      <span className="sr-only">{Object.values(RATING_LABELS).join(", ")}</span>
    </div>
  );
}
