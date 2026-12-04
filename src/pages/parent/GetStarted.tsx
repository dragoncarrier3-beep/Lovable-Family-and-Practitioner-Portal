import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ArrowRight, BookOpenCheck, CalendarPlus, Download, ExternalLink, FileText, Lock, PlayCircle, Sparkles } from "lucide-react";
import type { OnboardingStep } from "@/data/types";
import { toggleOnboarding } from "@/store/actions";
import { onboardingFor, programOf, userName } from "@/store/selectors";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, ProgressBar, Ring } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { PageHeader, SampleTag, TaskCheck, celebrate } from "@/components/domain";
import { ScreenerPreview } from "@/components/QuestionnaireRunner";
import { ResourceDialog, useParent } from "./shared";

const STAGES: { n: 1 | 2 | 3 | 4; title: string; color: string; blurb: string }[] = [
  { n: 1, title: "Welcome and getting to know PLECS", color: "#E62291", blurb: "A gentle start — how everything works and who's on your team." },
  { n: 2, title: "Let's get you booked in", color: "#B935E6", blurb: "Lock in your calls and sessions so the year flows." },
  { n: 3, title: "Get ready", color: "#3B54F4", blurb: "A few practical things to sort before your first bookings." },
  { n: 4, title: "Complete your questionnaires", color: "#0B8A6B", blurb: "These help us choose the right first goals for your family." },
];

export function GetStarted() {
  const { s, user, family } = useParent();
  const nav = useNavigate();
  const { steps, done, pct } = onboardingFor(s, family);
  const prog = programOf(s, family);
  const coach = userName(s, family.practitionerIds[0]);
  const [video, setVideo] = React.useState<OnboardingStep | null>(null);
  const [screener, setScreener] = React.useState(false);
  const firstOpenStage = STAGES.find((st) => steps.some((x) => x.stage === st.n && !done.has(x.id)))?.n ?? 4;

  const runAction = (st: OnboardingStep) => {
    switch (st.action) {
      case "video": setVideo(st); break;
      case "booking": toast.success("Booking link opened (simulated)", { description: "In production this opens your PLECS booking page." }); break;
      case "download": toast.success("Download started (simulated)", { description: `${st.title} — a PLECS document added by admin.` }); break;
      case "link": toast.success("Link opened (simulated)", { description: "External PLECS link — not part of this demo." }); break;
      case "form": nav("/parent/questionnaires"); break;
    }
  };

  const toggle = (st: OnboardingStep) => {
    const wasDone = done.has(st.id);
    toggleOnboarding(family.id, st.id, user.id);
    if (!wasDone) {
      const after = done.size + 1;
      if (after === steps.length) {
        celebrate("big");
        toast.success("You're all set up!", { description: "Welcome to PLECS — wonderful work." });
      } else celebrate("small");
    }
  };

  const ACTION_ICON = { video: PlayCircle, booking: CalendarPlus, download: Download, link: ExternalLink, form: FileText } as const;
  const ACTION_LABEL = { video: "Watch", booking: "Book", download: "Download", link: "Open", form: "Open" } as const;

  return (
    <div>
      <PageHeader
        eyebrow="Get Started with PLECS"
        title={`Welcome, ${user.name}!`}
        subtitle={`We're so glad ${family.childFirstName}'s family is here. Work through these steps at your own pace — ${coach} can see how you're going and will help with anything.`}
        actions={<Button asChild variant="outline"><Link to="/parent/guide"><BookOpenCheck /> Parent Guide</Link></Button>}
      />

      <Card className="relative mb-6 overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-brand-teal/10" />
        <div className="relative flex items-center gap-5">
          <Ring value={pct} size={84} stroke={9} color="#0B8A6B"><span className="text-base">{pct}%</span></Ring>
          <div className="flex-1">
            <div className="font-display text-xl text-ink">{pct === 100 ? "All done — wonderful!" : "You're on your way"}</div>
            <div className="mt-1 text-[13px] text-ink-soft">{done.size} of {steps.length} steps complete · tailored to the {prog.name} program</div>
            <ProgressBar value={pct} color="#28DFB1" className="mt-3" />
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        {STAGES.map((stage, si) => {
          const list = steps.filter((x) => x.stage === stage.n);
          if (!list.length) return null;
          const stageDone = list.filter((x) => done.has(x.id)).length;
          const complete = stageDone === list.length;
          return (
            <motion.div key={stage.n} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: si * 0.05 }}>
              <Card className={cn("overflow-hidden", stage.n === firstOpenStage && !complete && "ring-2 ring-brand-purple/15")}>
                <div className="flex items-center gap-4 px-5 py-4" style={{ background: `${stage.color}0D` }}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-lg text-white" style={{ background: stage.color }}>{stage.n}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold text-ink">{stage.title}</div>
                    <div className="text-[12px] text-ink-soft">{stage.blurb}</div>
                  </div>
                  <div className="hidden w-32 sm:block">
                    <div className="mb-1 text-right text-[12px] font-medium text-ink-soft">{stageDone}/{list.length}</div>
                    <ProgressBar value={(stageDone / list.length) * 100} color={stage.color} height={6} />
                  </div>
                  <span className="text-[12px] font-medium text-ink-soft sm:hidden">{stageDone}/{list.length}</span>
                </div>
                <ul className="divide-y divide-black/[0.04]">
                  {list.map((st) => {
                    const isDone = done.has(st.id);
                    const Icon = st.action ? ACTION_ICON[st.action] : null;
                    return (
                      <li key={st.id} className="flex items-center gap-3 px-5 py-3.5">
                        <TaskCheck done={isDone} color={stage.color} label={st.title} onClick={() => toggle(st)} />
                        <div className="min-w-0 flex-1">
                          <div className={cn("text-[14.5px] font-medium", isDone ? "text-ink-faint line-through decoration-black/20" : "text-ink")}>{st.title}</div>
                          <div className="text-[12px] text-ink-faint">{st.detail}</div>
                        </div>
                        {st.action && Icon && (
                          <Button size="sm" variant="outline" onClick={() => runAction(st)} className="shrink-0">
                            <Icon /> <span className="hidden sm:inline">{ACTION_LABEL[st.action]}</span>
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {stage.n === 3 && family.enabledAreas.includes("nutrition") && (
                  <div className="mx-5 mb-4 flex items-start gap-2 rounded-xl bg-brand-blue/[0.06] px-3 py-2.5 text-[12px] text-[#2238C8]">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Blood test results and health records go straight to your nutrition practitioner, outside this portal — nothing is uploaded here.
                  </div>
                )}
                {stage.n === 4 && (
                  <div className="mx-5 mb-4 flex flex-col gap-3 rounded-2xl bg-brand-cream p-4 sm:flex-row sm:items-center">
                    <Sparkles className="h-5 w-5 shrink-0 text-[#9A6E00]" />
                    <div className="flex-1 text-[13px] text-ink-soft"><b className="text-ink">The 20-question screener</b> decides which areas need their full questionnaire. Try it — one question per screen.</div>
                    <Button size="sm" variant="brand" onClick={() => setScreener(true)}>Try the screener <ArrowRight /></Button>
                  </div>
                )}
              </Card>
            </motion.div>
          );
        })}
      </div>

      <ResourceDialog
        resource={video ? { id: video.id, title: video.title, kind: "Video", minutes: 3, area: null, description: video.detail, order: 0 } : null}
        open={!!video}
        onOpenChange={(o) => !o && setVideo(null)}
        watched={video ? done.has(video.id) : false}
        onWatched={() => video && !done.has(video.id) && toggle(video)}
      />
      <Dialog open={screener} onOpenChange={setScreener}>
        <DialogContent wide className="bg-brand-cream">
          <DialogHeader title="Getting-started screener" description={<span className="inline-flex items-center gap-2">One question per screen <SampleTag>Preview · plan unchanged</SampleTag></span>} />
          <div className="px-4 pb-6 sm:px-6">
            <ScreenerPreview familyId={family.id} onClose={() => setScreener(false)} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
