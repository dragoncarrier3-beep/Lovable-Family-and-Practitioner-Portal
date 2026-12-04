import * as React from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, PencilLine, PlayCircle } from "lucide-react";
import { AREAS } from "@/lib/areas";
import { recordTiming, submitLearning } from "@/store/actions";
import { familyCalendar, learningThisWeek, userName } from "@/store/selectors";
import { fmtDateTime } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/misc";
import { PageHeader, PrivacyNote, celebrate } from "@/components/domain";
import { Q, SuccessScreen } from "./CheckIn";
import { ResourceDialog, useParent } from "./shared";

export function LearningsForm() {
  const { s, user, family } = useParent();
  const cal = familyCalendar(family);
  const existing = learningThisWeek(s, family);
  const coach = userName(s, family.practitionerIds[0]);
  const resources = [...s.resources]
    .filter((r) => !r.area || family.enabledAreas.includes(r.area))
    .sort((a, b) => a.order - b.order);
  const weekTask = s.tasks.find((t) => t.familyId === family.id && t.week === cal.week && t.kind === "learning");
  const started = React.useRef(Date.now());
  const [editing, setEditing] = React.useState(!existing);
  const [done, setDone] = React.useState(false);
  const [resourceId, setResourceId] = React.useState(existing?.resourceId ?? weekTask?.resourceId ?? resources[0]?.id ?? "");
  const [learned, setLearned] = React.useState(existing?.learned ?? "");
  const [willTry, setWillTry] = React.useState(existing?.willTry ?? "");
  const [question, setQuestion] = React.useState(existing?.question ?? "");
  const [preview, setPreview] = React.useState(false);
  const res = s.resources.find((r) => r.id === resourceId) ?? null;

  if (done) {
    return (
      <SuccessScreen title="Lovely, thank you!" body={`Your learnings are shared with ${coach}.${question.trim() ? " They'll answer your question soon." : ""} One small change at a time.`}>
        <Button asChild size="lg"><Link to="/parent">Back to this week</Link></Button>
        <Button asChild size="lg" variant="outline"><Link to="/parent/learn">More in Learn</Link></Button>
      </SuccessScreen>
    );
  }

  if (existing && !editing) {
    const r = s.resources.find((x) => x.id === existing.resourceId);
    return (
      <div className="mx-auto max-w-2xl">
        <BackLink />
        <PageHeader eyebrow={`Week ${cal.week}`} title="Weekly learnings" subtitle={`Shared ${fmtDateTime(existing.submittedAt)} — thank you!`} actions={<Button variant="outline" onClick={() => setEditing(true)}><PencilLine /> Update</Button>} />
        <Card className="space-y-4 p-6 text-[14px]">
          <Row label="Resource">{r?.title}</Row>
          <Row label="What I learned">{existing.learned || "—"}</Row>
          <Row label="One thing I'll try">{existing.willTry || "—"}</Row>
          <Row label="My question">{existing.question || "No questions this week"}</Row>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink />
      <PageHeader eyebrow={`This week · week ${cal.week}`} title="Weekly learnings" subtitle="What stood out from this week's video or training — and one thing you'll try." />
      <div className="space-y-4">
        <Card className="p-5 sm:p-6">
          <Q n={1} title="Which resource did you complete?" />
          <Select value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} · {r.kind}{r.area ? ` · ${AREAS[r.area].short}` : ""}{r.id === weekTask?.resourceId ? " (this week)" : ""}
              </option>
            ))}
          </Select>
          {res && (
            <button onClick={() => setPreview(true)} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#8A1DB3] hover:underline">
              <PlayCircle className="h-4 w-4" /> Open “{res.title}”
            </button>
          )}
        </Card>
        <Card className="p-5 sm:p-6">
          <Q n={2} title="What did you learn?" />
          <Textarea value={learned} onChange={(e) => setLearned(e.target.value)} placeholder="e.g. “The hour before bed really matters for falling asleep.”" />
          <div className="mt-5"><Q n={3} title="What is one thing you'll try this week?" /></div>
          <Input value={willTry} onChange={(e) => setWillTry(e.target.value)} placeholder="e.g. Screens off at 6:30pm on school nights" />
          <div className="mt-5"><Q n={4} title="Do you have any questions?" hint="Optional — your practitioner will reply." /></div>
          <Textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask anything about this week's learning." className="min-h-[72px]" />
          <PrivacyNote className="mt-2" />
        </Card>
      </div>
      <div className="sticky bottom-20 z-10 mt-5 rounded-2xl bg-background/90 py-2 backdrop-blur lg:bottom-4">
        <Button
          variant="brand"
          size="lg"
          className="w-full"
          disabled={!resourceId || !learned.trim()}
          onClick={() => {
            submitLearning(family.id, user.id, { resourceId, learned: learned.trim(), willTry: willTry.trim(), question: question.trim() });
            recordTiming("Weekly learnings form", Date.now() - started.current);
            celebrate("small");
            toast.success("Learnings shared", { description: `${coach} has been notified.` });
            setDone(true);
            window.scrollTo({ top: 0 });
          }}
        >
          {existing ? "Update my learnings" : "Share my learnings"}
        </Button>
      </div>
      <ResourceDialog resource={res} open={preview} onOpenChange={setPreview} />
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/parent" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft hover:text-ink">
      <ArrowLeft className="h-4 w-4" /> This week
    </Link>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label-eyebrow mb-1">{label}</div>
      <div className="text-ink">{children}</div>
    </div>
  );
}
